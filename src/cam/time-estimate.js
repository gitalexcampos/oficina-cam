import {simulationMotionSegments,simulationTimingSummary} from '../simulation/simulation.js';
import {machineProfileKey} from '../machines/machine-profile.js';

function atSharedHeight(entry,safe){
 const result=entry.result;
 return {...entry,toolNumber:entry.toolNumber??1,result:result.p.safe===safe?result:{...result,p:{...result.p,safe}}};
}

// Worker results are immutable. Reuse their estimates while the tree is
// rendered, without retaining another array of toolpath segments.
const machiningTimeCache=new WeakMap();
export function operationTimeEstimate(result,safe=result?.p?.safe,rapidFeed=3000,motionPost=result?.motionPost){
 const machine=rapidFeed&&typeof rapidFeed==='object'?rapidFeed:null;
 if(!result?.paths?.length||!Number.isFinite(safe)||!machine&&(!Number.isFinite(rapidFeed)||rapidFeed<=0))return null;
 let cached=machiningTimeCache.get(result);if(!cached){cached=new Map();machiningTimeCache.set(result,cached);}
 let key;try{key=safe+':'+(machine?machineProfileKey(machine):rapidFeed)+':'+(motionPost??'mach3');}catch{return null;}if(cached.has(key))return cached.get(key);
 let estimate=null;
 try{
  const target=safe===result.p.safe&&motionPost===result.motionPost?result:{...result,motionPost,p:{...result.p,safe},
   ...(result.jointProgram||result.formProgram?{operations:result.operations.map(e=>atSharedHeight(e,safe))}:{})};
  if(machine){const summary=simulationTimingSummary(target,machine);if(Number.isFinite(summary.duration)&&summary.duration>=0)estimate={duration:summary.duration,start:summary.start.slice(),end:summary.end.slice(),timingModel:summary.timingModel};}
  else {const cursor=simulationMotionSegments(target,rapidFeed);
  let item=cursor.next(),end=null;
  while(!item.done){end=item.value.b;item=cursor.next();}
  const {duration,start}=item.value;
  if(Number.isFinite(duration)&&duration>=0)estimate={duration,start:start.slice(),end:(end??start).slice()};}
 }catch{/* A stale or incomplete result has no usable estimate. */}
 cached.set(key,estimate);return estimate;
}
export function formatMachiningHours(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return '—';
 const rounded=Math.round(seconds),hours=Math.floor(rounded/3600),minutes=Math.floor(rounded%3600/60),rest=rounded%60;
 return hours+' h '+String(minutes).padStart(2,'0')+' min '+String(rest).padStart(2,'0')+' s';
}
let machiningMachineSummaryCache=null;
function machineSequenceSummary(entries,machine,safe,motionPost){
 const key=machineProfileKey(machine)+':'+safe+':'+(motionPost??''),signature=entries.map(entry=>[entry.id,entry.result,!!entry.needsAreaReview,entry.toolNumber??1,entry.result?.motionPost]);
 const saved=machiningMachineSummaryCache;if(saved?.key===key&&saved.signature.length===signature.length&&signature.every((row,i)=>row.every((value,j)=>value===saved.signature[i][j])))return saved.value;
 const perOperation=entries.map(entry=>({id:entry.id,duration:null}));let duration=0,computed=0,group=[];
 const flush=()=>{if(!group.length)return;try{
  // A two-tool Trace still owns one row and one time estimate in the tree.
  const stages=group.map(({entry})=>entry.result.jointProgram||entry.result.formProgram?entry.result.operations:[entry]);
  const operations=stages.flat().map(entry=>atSharedHeight(entry,safe));
  const summary=simulationTimingSummary({operations,motionPost},machine);
  let cursor=0;
  for(let i=0;i<group.length;i++){
   let seconds=0;
   for(const stage of stages[i])seconds+=summary.operationDurations[cursor++]??0;
   perOperation[group[i].index].duration=seconds;computed++;duration+=seconds;
  }
 }catch{/* Keep stale/invalid groups pending instead of displaying a false time. */}group=[];};
 entries.forEach((entry,index)=>{if(!entry.needsAreaReview&&entry.result?.paths?.length)group.push({entry,index});else flush();});flush();
 const value={duration,computed,perOperation};machiningMachineSummaryCache={key,signature,value};return value;
}
export function machiningTimeSummary(entries,{draftResult=null,editingId=null,editingDirty=false,rapidFeed=3000,machine=null,motionPost}={}){
 const ready=entries.filter(entry=>!entry.needsAreaReview&&entry.result?.paths?.length),safe=ready.length?Math.max(...ready.map(entry=>entry.result.p.safe)):0;
 if(machine){const summary=machineSequenceSummary(entries,machine,safe,motionPost),draft=(editingId===null||editingDirty)?operationTimeEstimate(draftResult,undefined,machine,motionPost):null;return {...summary,pending:entries.length-summary.computed,count:entries.length,draft,draftIsEdit:editingId!==null&&editingDirty,timingModel:'acceleration-lookahead'};}
 let duration=0,computed=0,previous=null;
 for(const entry of entries){
  const estimate=!entry.needsAreaReview?operationTimeEstimate(entry.result,safe,rapidFeed,motionPost):null;
  if(!estimate){previous=null;continue;}
  // Same clearance and connecting rapid as the combined program/simulation.
  if(previous)duration+=Math.hypot(...estimate.start.map((value,index)=>value-previous.end[index]))/rapidFeed*60;
  duration+=estimate.duration;computed++;previous=estimate;
 }
 const draft=(editingId===null||editingDirty)?operationTimeEstimate(draftResult,undefined,rapidFeed,motionPost):null;
 return {duration,computed,pending:entries.length-computed,count:entries.length,draft,draftIsEdit:editingId!==null&&editingDirty};
}
export function renderMachiningEstimate(node,entries,options={}){
 if(!node)return;
 const summary=machiningTimeSummary(entries,options),parts=[];
 if(summary.count){
  const label=summary.pending?'Subtotal calculado':summary.draftIsEdit?'Total salvo':'Total';
  parts.push(summary.computed?label+': '+formatMachiningHours(summary.duration):'Total: aguardando cálculo');
  if(summary.pending)parts.push(summary.pending+' pendente'+(summary.pending===1?'':'s'));
 }
 if(summary.draft)parts.push((summary.count?(summary.draftIsEdit?'Edição':'Nova operação'):'Operação atual')+': '+formatMachiningHours(summary.draft.duration));
 node.hidden=!parts.length;node.textContent=parts.join(' · ');
 node.title=options.machine?'Estimativa de todas as operações, incluindo as desmarcadas, com limites de avanço/eixos, aceleração, aproximação das junções contínuas, pausas G4 de 3 segundos e o tempo de troca manual cadastrado. As conexões e pausas entram no tempo da operação seguinte. Não configura o CV do Mach3 nem prevê todas as limitações reais do controlador. A operação atual não adicionada aparece separadamente.':'Estimativa de todas as operações do projeto, incluindo as desmarcadas. Soma movimentos em avanço constante e rápidos de 3000 mm/min; não inclui aceleração, pausas ou tempo de troca manual. A operação atual ainda não adicionada aparece separadamente.';
 return summary;
}
