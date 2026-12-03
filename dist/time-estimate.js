import {simulationMotionSegments} from './simulation.js';

// Worker results are immutable. Reuse their estimates while the tree is
// rendered, without retaining another array of toolpath segments.
const machiningTimeCache=new WeakMap();
export function operationTimeEstimate(result,safe=result?.p?.safe,rapidFeed=3000){
 if(!result?.paths?.length||!Number.isFinite(safe)||!Number.isFinite(rapidFeed)||rapidFeed<=0)return null;
 let cached=machiningTimeCache.get(result);if(!cached){cached=new Map();machiningTimeCache.set(result,cached);}
 const key=safe+':'+rapidFeed;if(cached.has(key))return cached.get(key);
 let estimate=null;
 try{
  const target=safe===result.p.safe?result:{...result,p:{...result.p,safe}},cursor=simulationMotionSegments(target,rapidFeed);
  let item=cursor.next(),end=null;
  while(!item.done){end=item.value.b;item=cursor.next();}
  const {duration,start}=item.value;
  if(Number.isFinite(duration)&&duration>=0)estimate={duration,start:start.slice(),end:(end??start).slice()};
 }catch{/* A stale or incomplete result has no usable estimate. */}
 cached.set(key,estimate);return estimate;
}
export function formatMachiningHours(seconds){
 if(!Number.isFinite(seconds)||seconds<0)return '—';
 const rounded=Math.round(seconds),hours=Math.floor(rounded/3600),minutes=Math.floor(rounded%3600/60),rest=rounded%60;
 return hours+' h '+String(minutes).padStart(2,'0')+' min '+String(rest).padStart(2,'0')+' s';
}
export function machiningTimeSummary(entries,{draftResult=null,editingId=null,editingDirty=false,rapidFeed=3000}={}){
 const ready=entries.filter(entry=>!entry.needsAreaReview&&entry.result?.paths?.length),safe=ready.length?Math.max(...ready.map(entry=>entry.result.p.safe)):0;
 let duration=0,computed=0,previous=null;
 for(const entry of entries){
  const estimate=!entry.needsAreaReview?operationTimeEstimate(entry.result,safe,rapidFeed):null;
  if(!estimate){previous=null;continue;}
  // Same clearance and connecting rapid as the combined program/simulation.
  if(previous)duration+=Math.hypot(...estimate.start.map((value,index)=>value-previous.end[index]))/rapidFeed*60;
  duration+=estimate.duration;computed++;previous=estimate;
 }
 const draft=(editingId===null||editingDirty)?operationTimeEstimate(draftResult,undefined,rapidFeed):null;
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
 node.title='Estimativa de todas as operações do projeto, incluindo as desmarcadas. Soma movimentos em avanço constante e rápidos de 3000 mm/min; não inclui aceleração, pausas ou tempo de troca manual. A operação atual ainda não adicionada aparece separadamente.';
 return summary;
}
