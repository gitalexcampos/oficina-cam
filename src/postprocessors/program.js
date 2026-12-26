import {customProgramLines} from './custom-program.js';
import {extraPositioning,positionedNativeLines} from './safe-retract.js';
import {retractText} from '../i18n/retract-text.js';
import {estlcamM6,estlcamToolNote,estlcamEquipment} from './estlcam-options.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {tappingMachineKey} from '../machines/machine-profile.js';
import {assertTapPost} from '../cam/2d/tapping.js';
import {isFlatDrill,needsDrillPilot} from '../cam/2d/drilling.js';
import {assertVerticalProfileMotion} from '../cam/2d/profile-2d.js';
import {sameDrillSetup,singlePartXYZ} from '../cam/2d/future-drill-caps.js';
import {assertFormSequence,formSequenceError} from '../cam/3d/form-program.js';
import {assertJointSequence} from '../cam/2d/dovetail-trace.js';
import {cutterProfile,getToolReach,isLateralForm} from '../tools/cutter.js';
import {stockMargins,stockBottom} from '../geometry/stock.js';
import {assertDovetailMotion,assertFlatDrillMotion,assertThreeAxisExport,postOperationLines,ncTextChunks,resolveOrigin,workAxes,toWork,validate} from '../cam/engine.js';
import {validatedPathArcs,mach3ArcPlane} from '../cam/arc-motion.js';
import {getPostProcessor,ncCommentLines,manualPauseLines,checkPostOptions,coolantLines,ncOutputFormat} from './post-processors.js';
import {ncDefaultNames,ncTranslator,ncToolName,ncOperationName} from './nc-language.js';
import {ncProgramMessages} from './nc-program-messages.js';

export const operationNames=ncDefaultNames;
export function usesPreviousPlanarHeight(p){return p?.operation==='contours2d'&&!p.contourMultiLayer&&!['dxf-profile','cad-pocket'].includes(p.areaMode)&&(p.contourHeight??'previous')==='previous';}
export function usesPreviousStock(p){return p?.operation==='adaptive3d'&&p.restMachining===true;}
export function usesPlanarWallStock(p){return p?.operation==='contours2d';}
export function usesMachiningDependencies(p){return usesPlanarWallStock(p)||usesPreviousStock(p)||p?.rotaryFinish?.useRest===true;}
function usesDrillPlans(p){
 return p?.areaMode==='faces'&&['contours2d','adaptive3d'].includes(p.operation)&&singlePartXYZ(p);
}
// An edited operation has a detached preview. If the sequence invalidated
// its saved cut, that copy must not be saved back over the pending result.
export function machiningPreviewInvalidated(p,entries,editingId){
 return usesMachiningDependencies(p)||editingId!==null&&usesDrillPlans(p)&&!entries.find(e=>e.id===editingId)?.result;
}
// Only saved intent flows backwards. Inherited setup rows are result-only
// predecessors. Never inspect a later path or require it to be calculated.
function plannedDrills(p,entries,index,model){
 if(!usesDrillPlans(p)||!entries[index]||index===entries.length-1||model?.assemblyParts||model?.dxf)return [];
 const ids=new Set();
 for(const entry of entries){
  if(entry.id==null||ids.has(entry.id))return [];
  ids.add(entry.id);
 }
 const current=entries[index],plans=[];
 for(const entry of entries.slice(index+1)){
  if(entry.setupId!==current.setupId||entry.workOffset!==current.workOffset)break;
  const d=entry.parameters;
  if(entry.needsAreaReview||entry.disabled||entry.hidden||entry.excluded||entry.enabled===false||!d||d.operation!=='drill'||d.tool!=='drill'||
     (d.drillKind??'twist')!=='twist'||!['simple','peck'].includes(d.drillCycle)||!singlePartXYZ(d)||
     (d.areaMode??'stock')!=='stock'||!Array.isArray(d.drillHoles)||!d.drillHoles.length||!sameDrillSetup(p,d))continue;
  // A bad future operation must neither authorize a cut nor block the
  // conservative calculation. The engine validates again against its mesh.
  if(model)try{validate(d,model);}catch{continue;}
  plans.push(d);
 }
 return plans;
}
function drillPlanKey(p,entries,index,model){
 return JSON.stringify(plannedDrills(p,entries,index,model).map(d=>[
  d.diameter,d.drillAngle,d.drillCycle,d.limitTopRef,d.limitTopOffset,d.limitBottomRef,d.limitBottomOffset,d.drillHoles
 ]));
}
// The physical sequence includes unchecked entries: visibility/export selection
// does not change the stock the programmer says will precede this operation.
// Context is transient worker input, never nested into project parameters.
export function prepareMachiningContext(p,entries,operationId=null,model=null){
 const planar=usesPlanarWallStock(p);
 if(!usesPreviousStock(p)&&!planar&&!usesDrillPlans(p))return {};
 const index=operationId===null?entries.length:entries.findIndex(entry=>entry.id===operationId);
 if(index<0)throw Error('Operação não encontrada na sequência.');
 const futureDrills=plannedDrills(p,entries,index,model),context=futureDrills.length?{futureDrills}:{};
 if(!usesPreviousStock(p)&&!planar)return context;
 if(index===0){if(planar)return {...context,previousOperations:[]};throw Error('Usar estoque das operações anteriores exige pelo menos uma operação anterior calculada.');}
 const label=planar?'Proteção das paredes':'Estoque restante';
 const before=entries.slice(0,index),first=before[0]?.result;
 for(const entry of before){
  const r=entry.result;
  if(entry.needsAreaReview||!r?.paths?.some(row=>row.length>1))throw Error(label+': recalcule primeiro a operação “'+entry.name+'”.');
  const o=r.origin??resolveOrigin(r.modelSize,r.p),currentOrigin=resolveOrigin(r.modelSize,p);
  if(stockMargins(r.p).some((value,i)=>value!==stockMargins(p)[i])||(r.p.bottomMargin??0)!==(p.bottomMargin??0)||r.p.top!==p.top||JSON.stringify(workAxes(o))!==JSON.stringify(workAxes(currentOrigin))||o.position.some((value,i)=>Math.abs(value-currentOrigin.position[i])>1e-9)||r.modelSize.some((value,i)=>value!==first.modelSize[i])||(r.orientation??[0,0,0]).some((value,i)=>Math.abs(value-(first.orientation?.[i]??0))>1e-9))throw Error(label+': a operação “'+entry.name+'” usa outra montagem. Recalcule as operações no mesmo bloco e G54.');
 }
 return {...context,previousOperations:before.map(({id,name,result})=>({id,name,result}))};
}
// Read the actual exported cutting geometry, excluding safe moves. In vertical
// planes an arc can reach lower than either endpoint, so include its extremum.
export function minimumCutHeight(result){
 if(!result?.paths?.length)return null;
 const origin=result.sourceSetupOrigin??result.origin??resolveOrigin(result.modelSize,result.p);let lowest=Infinity;
 const take=point=>{lowest=Math.min(lowest,Number(toWork(point,origin)[2].toFixed(3)));};
 for(let index=0;index<result.paths.length;index++){
  const row=result.paths[index],arcs=new Map(validatedPathArcs(result,index,origin).map(arc=>[arc.start,arc]));
  if(row.length)take(row[0]);
  for(let i=1;i<row.length;i++){
   const arc=arcs.get(i-1);if(!arc){take(row[i]);continue;}
   lowest=Math.min(lowest,arc.startPoint[2],arc.endPoint[2]);
   const basis=mach3ArcPlane(arc),zAxis=basis.axes.indexOf(2);
   if(zAxis!==-1){
    const angle=Math.atan2(arc.startPoint[basis.axes[1]]-arc.center[1],arc.startPoint[basis.axes[0]]-arc.center[0]),bottom=zAxis===0?Math.PI:Math.PI*1.5;
    const distance=((arc.clockwise?angle-bottom:bottom-angle)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
    if(distance<=arc.sweep+1e-10)lowest=Math.min(lowest,arc.center[zAxis]-arc.radius);
   }
   i=arc.end;
  }
 }
 // A bottom bearing projects below the cutting edge and leaves stock intact.
 const pilot=result.p?.tool==='form'&&isLateralForm(result.p)?cutterProfile(result.p).cutLow:0;
 return Number.isFinite(lowest)?origin.position[2]+lowest+pilot:null;
}
export function withPreviousPlanarHeight(p,entries,operationId=null){
 const clean={...p};delete clean.contourPreviousZ;delete clean.contourPreviousName;
 if(!usesPreviousPlanarHeight(clean))return clean;
 const index=operationId===null?entries.length:entries.findIndex(entry=>entry.id===operationId);
 if(index<0)throw Error('Operação não encontrada na sequência.');
 const previous=entries[index-1];if(!previous)return clean;
 if(previous.needsAreaReview||!previous.result?.paths?.length)throw Error('Recalcule primeiro a operação anterior: '+previous.name+'.');
 const z=minimumCutHeight(previous.result);
 if(!Number.isFinite(z))throw Error('A operação anterior não tem uma altura de corte válida. Recalcule '+previous.name+'.');
 return {...clean,contourPreviousZ:z,contourPreviousName:previous.name};
}
// Reordering/removing/recalculating a predecessor invalidates the dependent
// finish and any finishes that depend on it. Visibility checkboxes do not matter.
export function invalidatePlanarDependencies(next,previous,changedIds=[]){
 const changed=new Set(changedIds),old=new Map(previous.map((entry,index)=>[entry.id,{entry,before:previous[index-1]}]));
 return next.map((entry,index)=>{
  if(!usesPreviousPlanarHeight(entry.parameters??entry.result?.p))return entry;
  const before=next[index-1],saved=old.get(entry.id);
  if(saved&&((saved.before?.id??null)!==(before?.id??null)||before&&(changed.has(before.id)||saved.before?.result!==before.result||!before.result?.paths?.length||before.needsAreaReview))){
   changed.add(entry.id);return {...entry,result:null,staleReason:'Altura da operação anterior alterada. Recalcule o acabamento.'};
  }
  return entry;
 });
}
// Traverse in execution order so a changed rest operation also invalidates a
// following planar-height reference, and vice versa. Compare entire preceding
// sequences for stock: a changed non-adjacent operation matters just as much.
export function invalidateMachiningDependencies(next,previous,changedIds=[]){
 const changed=new Set(changedIds),oldIndex=new Map(previous.map((entry,index)=>[entry.id,index])),done=[];
 const parameters=entry=>entry?.parameters??entry?.result?.p;
 const changedEntry=(entry,old)=>!old||changed.has(entry.id)||entry.result!==old.result||entry.needsAreaReview||!entry.result?.paths?.length||JSON.stringify(parameters(entry))!==JSON.stringify(parameters(old));
 for(const entry of next){
  const index=done.length,savedIndex=oldIndex.get(entry.id);let reason=null;
  if(savedIndex!==undefined){
   if(usesMachiningDependencies(parameters(entry))){
    const oldBefore=previous.slice(0,savedIndex);
    if(oldBefore.length!==index||done.some((before,i)=>before.id!==oldBefore[i]?.id||changedEntry(before,oldBefore[i])))reason=usesPlanarWallStock(parameters(entry))?'Estoque das paredes alterado. Recalcule o acabamento.':'Estoque das operações anteriores alterado. Recalcule o desbaste restante.';
   }
   // Compare intent before the forward stock cascade. Recalculating a drill
   // with unchanged parameters never feeds back into the roughing pass.
   const p=parameters(entry);
   if(!reason&&entry.result&&usesDrillPlans(p)){
    const model=entry.result.modelSize?{size:entry.result.modelSize}:null;
    if(drillPlanKey(p,previous,savedIndex,model)!==drillPlanKey(p,next,index,model))
     reason='Furação posterior alterada. Recalcule o desbaste.';
   }
  }
  if(reason){changed.add(entry.id);done.push({...entry,result:null,staleReason:reason});}else done.push(entry);
 }
 return done;
}
// Generated rows/points are immutable after the worker returns. Keep editable
// metadata independent without duplicating the full toolpath on save or edit.
export function snapshotOperationResult(result){const {paths,...metadata}=result;return {...structuredClone(metadata),paths:paths.slice()};}
export function toolSignature(p){return [p.tool,p.diameter,p.flute,getToolReach(p),p.flutes??2,...(p.tool==='tap'?[p.tapKind,p.threadPitch,p.threadHand,p.tapLeadLength,p.shankDiameter]:p.tool==='threadMill'?
  [p.neckDiameter,p.neckLength,p.shankDiameter,p.threadAngle,p.threadTeeth,p.threadPitchMin,p.threadPitchMax]:
  p.tool==='form'?[JSON.stringify(p.formProfile.points.map(({r,z,bulge})=>[r,z,bulge??0])),p.shankDiameter,
  p.formProfile.neck?.diameter,p.formProfile.neck?.height,p.formProfile.bearing?.position,p.formProfile.bearing?.diameter,p.formProfile.bearing?.height]:p.tool==='barrel'?[p.cornerRadius,p.barrelRadius,p.tipDiameter,p.shankDiameter]:['bull','roundover'].includes(p.tool)?[p.cornerRadius,p.shankDiameter]:p.tool==='tapered-flat'?[p.taperAngle,p.shankDiameter]:p.tool==='face-mill'?[p.leadAngle,p.bodyDiameter,p.bodyLength,p.shankDiameter]:['t-slot','keyhole'].includes(p.tool)?[p.neckDiameter,p.neckLength,p.shankDiameter,!!p.neckCutting,!!p.keyholePlunge]:p.tool==='dovetail'?[p.dovetailAngle,p.neckDiameter,p.neckLength,p.shankDiameter]:p.tool==='vbit'?[p.vAngle,p.tipDiameter]:p.tool==='tapered-ball'?[p.taperAngle]:p.tool==='drill'?[p.drillAngle,...(p.drillKind&&p.drillKind!=='twist'?[p.drillKind,p.drillTipDiameter,p.drillPilotAngle,p.drillPilotLength,p.shankDiameter]:[])]:[])].join(':');}
// T numbers are labels in operation-local snapshots, not unique tool records.
// A different physical cutter still requires a manual change when T is reused.
export function requiresToolChange(previousEntry,nextEntry){
 if(!previousEntry||!nextEntry)return false;
 if(previousEntry.toolNumber!==nextEntry.toolNumber)return true;
 const a=previousEntry.result?.p??previousEntry.parameters,b=nextEntry.result?.p??nextEntry.parameters;
 const signature=isFlatDrill(a)||isFlatDrill(b)?controllerToolSignature:toolSignature;
 return signature(a)!==signature(b);
}
function stockDependency(result){return usesPreviousStock(result?.p)?result.restMachining:result?.contours?.wallClearance?.source==='previous-operations'&&result.contours.wallClearance.resolution!=null?result.contours.wallClearance:null;}
export function createProgram(entries){
 // The tree keeps a single editable Trace. Executable programs expose both
 // actual cutters so existing tool changes and post restrictions still apply.
 if(entries.some(e=>e.result?.jointProgram||e.result?.formProgram))entries=entries.flatMap(e=>{
  if(e.result?.formProgram){
   const stages=e.result.operations;
   if(stages?.length!==2||stages[1].toolNumber!==e.toolNumber||stages[0].result?.formStage!=='rough'||stages[1].result?.formStage!=='finish')throw formSequenceError();
   return [{...stages[0]},{...stages[1],id:e.id,name:e.name||stages[1].name}];
  }
  if(!e.result?.jointProgram)return [e];
  const [rough,finish]=e.result.operations;
  if(e.result.operations.length!==2||finish?.toolNumber!==e.toolNumber||rough?.result?.jointStage!=='rough'||finish?.result?.jointStage!=='finish')
   throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
  return [{...rough,name:e.name||rough.name},{...finish,id:e.id,name:e.name||finish.name}];
 });
 assertJointSequence(entries);
 assertFormSequence(entries);
 if(!entries.length)throw Error('Adicione pelo menos uma operação calculada.');
 if(entries.length>20)throw Error('Limite de 20 operações por programa.');
 const first=entries[0].result;if(!first?.paths?.length)throw Error('Calcule todas as operações antes de gerar o programa.');
 for(const entry of entries)if(usesPreviousStock(entry.result?.p)||stockDependency(entry.result)){
  const ids=stockDependency(entry.result)?.sourceOperationIds;
  if(!entry.result?.restStock||!Array.isArray(ids)||!ids.length||ids.some(id=>id===null||id===undefined||typeof id!=='string'&&typeof id!=='number')||new Set(ids).size!==ids.length)throw Error((usesPlanarWallStock(entry.result?.p)?'Recalcule a proteção das paredes da operação “':'Recalcule o estoque restante da operação “')+entry.name+'”: fontes de estoque indisponíveis.');
 }
 // Starting with a rest operation explicitly assumes its predecessor stock.
 // A partially selected sequence must not silently acquire missing machining
 // halfway through playback/export: include those entries or start at REST.
 const executed=new Set(first.restStock?stockDependency(first)?.sourceOperationIds??[]:[]);
 // External operations precede this entire setup. Never authorize a missing
 // local operation through the external namespace.
 for(const id of first.setupStockIds??[])if(typeof id==='string'&&id.startsWith('setup/'))executed.add(id);
 for(const entry of entries){
  const ids=stockDependency(entry.result)?.sourceOperationIds??[];
  const missing=ids.find(id=>!executed.has(id));
  if(missing!==undefined)throw Error((usesPlanarWallStock(entry.result?.p)?'Proteção das paredes de “':'Estoque restante de “')+entry.name+'”: a seleção omite uma operação anterior necessária. Inclua as anteriores ou inicie a seleção por essa operação para usar o estoque previsto.');
  executed.add(entry.id);
 }
 const origin=first.origin??resolveOrigin(first.modelSize,first.p);let nonContourPoints=0;
 for(const entry of entries){
  const r=entry.result;if(!r?.paths?.length)throw Error('Há uma operação sem percurso. Calcule e atualize a operação.');
  const o=r.origin??resolveOrigin(r.modelSize,r.p);
  if(JSON.stringify(workAxes(o))!==JSON.stringify(workAxes(origin)))throw Error('Todas as operações devem usar os mesmos sentidos dos eixos G54.');
  if((r.orientation??[0,0,0]).some((v,i)=>Math.abs(v-(first.orientation?.[i]??0))>1e-9))throw Error('Todas as operações devem usar a mesma orientação da peça.');
  if(r.modelSize.some((v,i)=>v!==first.modelSize[i])||stockMargins(r.p).some((v,i)=>v!==stockMargins(first.p)[i])||(r.p.bottomMargin??0)!==(first.p.bottomMargin??0)||r.p.top!==first.p.top||o.position.some((v,i)=>Math.abs(v-origin.position[i])>1e-9))throw Error('Todas as operações devem usar o mesmo modelo, bloco e ponto zero G54.');
  if(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>999)throw Error('Número da ferramenta deve ser inteiro de 1 a 999.');
  const flutes=Object.hasOwn(r.p,'flutes')?r.p.flutes:2;
  if(!Number.isInteger(flutes)||flutes<1||flutes>12)throw Error('Número de cortes da ferramenta: informe um inteiro de 1 a 12.');
  // Detailed parallel finishing and 3D contours stream their movements without
  // an arbitrary point cap. Keep the existing budget for other strategies.
  if(!['adaptive3d','parallel'].includes(r.p.operation))for(const row of r.paths)nonContourPoints+=row.length;
  if(nonContourPoints>2000000)throw Error('Limite de 2 milhões de pontos das demais operações no programa (Desbaste 3D e Paralelo 3D não entram nessa contagem). Reduza essas operações ou aumente o passo/resolução.');
 }
 // One shared clearance keeps every inter-operation XY move above all setups.
 const safe=Math.max(...entries.map(e=>e.result.p.safe));
 const operations=entries.map((e,i)=>({...e,name:(e.name||operationNames[e.result.p.operation]||'Operação').slice(0,80),result:{...e.result,p:{...e.result.p,flutes:e.result.p.flutes??2,safe}},index:i}));
 // The motion writer already travels between holes at the joint safe Z.
 // Keep the authored retracts in sync for replay, without raising the R
 // plane of a peck in the same hole (even when R was the old safe Z).
 for(const entry of operations)if(entry.result.drilling){
  const r=entry.result,prior=entries[entry.index].result.p.safe;
  if(prior===safe||!Array.isArray(r.pathRetractHeights))continue;
  r.pathRetractHeights=r.pathRetractHeights.map((z,i)=>{
   const a=r.paths[i-1]?.[0],b=r.paths[i]?.[0];
   const repeat=r.p.drillCycle==='peck'&&a&&b&&a[0]===b[0]&&a[1]===b[1];
   return !repeat&&z===prior?safe:z;
  });
 }
 const paths=operations.flatMap(e=>e.result.paths),p={...first.p,flutes:first.p.flutes??2,safe,resolution:Math.min(...entries.map(e=>e.result.p.resolution))};
 return {operations,paths,p,origin,modelSize:first.modelSize,limits:{enabled:false,stockTop:p.top,top:p.top,bottom:stockBottom(first.modelSize,p),assumesClearedAbove:false},toolChanges:operations.slice(1).filter((e,i)=>requiresToolChange(operations[i],e)).length};
}
// A tool number must denote a single assembly, including its non-cutting parts.
function controllerToolSignature(p){return [toolSignature(p),p.shankDiameter??'',p.holderDiameter??'',p.holderLength??''].join(':');}

// Splitting belongs to the file layer. A single NC stream must still reject
// mixed tools on controllers without a tool-change protocol.
export function usesToolFiles(post,options={}){
 if(options.manualPause||options.controllerTools||estlcamM6(options))return false;
 return !post.supportsToolChanges||options.separateTools===true&&['mach3','mach4'].includes(post.id);
}
export function consecutiveToolGroups(operations){
 const groups=[];
 let previous;
 for(const entry of operations){
  const key=entry.toolNumber+'|'+controllerToolSignature(entry.result.p);
  if(key!==previous)groups.push([]);
  groups.at(-1).push(entry);
  previous=key;
 }
 return groups;
}

// Rough/finish stages of a joint or form tool can only be checked as a pair.
// This context is private to the export, never loaded from project data.
const toolFileSequences=new WeakMap();
export function toolFilePrograms(program,post,options={}){
 if(program.rotaryNC||!program.operations||!usesToolFiles(post,options))return null;
 const groups=consecutiveToolGroups(program.operations);
 if(groups.length<2)return null;
 // Cross-tool checks (notably programmed pilots) precede partitioning.
 assertProgramMotion(program);
 const sequence=Object.freeze(program.operations.slice());
 return groups.map(group=>{
  const operations=Object.freeze(group);
  const first=operations[0].result;
  if(operations.some(e=>e.result.jointStage||e.result.formStage))toolFileSequences.set(operations,sequence);
  // createProgram already normalized safe Z, adjusted drill retracts and
  // verified stock dependencies against the complete selection. Keep them.
  return {operations,paths:operations.flatMap(e=>e.result.paths),toolChanges:0,
   p:{...first.p,resolution:program.p.resolution},modelSize:program.modelSize,
   limits:program.limits,origin:program.origin};
 });
}
// Keep the same conservative tool range across the Mach4 XYZ and rotary
// exports. A tool number must identify one physical assembly throughout the
// program, even if another cutter is selected between its two occurrences.
export function validateMach4Tools(entries){
 if(!entries?.length)throw Error('Adicione pelo menos uma operação calculada.');
 const tools=new Map();
 for(const entry of entries){
  const n=entry.toolNumber,p=entry.result?.p??entry.parameters;
  if(!Number.isInteger(n)||n<1||n>255)throw Error('Mach4: use números de ferramenta de 1 a 255.');
  if(!p)throw Error('Calcule todas as operações antes de gerar o programa.');
  const signature=controllerToolSignature(p);
  if(tools.has(n)&&tools.get(n)!==signature)throw Error('Use um número de ferramenta diferente para cada geometria de fresa.');
  tools.set(n,signature);
 }
}
export function validateControllerProgram(program,post,manualPause=false,controllerTools=false,estlcamChange='off'){
 checkPostOptions(post,{manualPause,controllerTools,estlcamChange},true,true);
 const manual=post.manualPause&&manualPause===true,tools=new Map();
 let tapKey=null;
 if(!program?.operations?.length)throw Error('Adicione pelo menos uma operação calculada.');
 if(post.id==='mach4')validateMach4Tools(program.operations);
 const first=program.operations[0];
 for(const entry of program.operations){
  if(!entry.result?.paths?.length)throw Error('Há uma operação sem percurso. Calcule e atualize a operação.');
  if(entry.result.p.operation==='tap'||entry.result.p.tool==='tap'||entry.result.tapping){
   assertTapPost(post.id);
   const key=entry.result.tapping?.key;
   if(!key||tapKey!==null&&tapKey!==key)throw Error('A máquina mudou. Recalcule o rosqueamento com macho.');
   tapKey=key;
  }
  if(post.id==='mach4')continue;
  if(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>999)throw Error('Número da ferramenta deve ser inteiro de 1 a 999.');
  if(post.id==='masso'&&entry.toolNumber>100)throw Error('MASSO G3: use T1 a T100 para o spindle principal.');
  if(manual||controllerTools===true||estlcamM6({estlcamChange})){
   const signature=controllerToolSignature(entry.result.p);
   if(tools.has(entry.toolNumber)&&tools.get(entry.toolNumber)!==signature)throw Error('Use um número de ferramenta diferente para cada geometria de fresa.');
   tools.set(entry.toolNumber,signature);continue;
  }
  if(entry.toolNumber!==first.toolNumber||controllerToolSignature(entry.result.p)!==controllerToolSignature(first.result.p)){
   if(post.id==='masso')throw Error('MASSO G3: exporte uma ferramenta por arquivo ou, em operações XYZ, configure a troca Tn M6 no controlador e ative a opção na exportação.');
   if(post.id==='estlcam')throw Error('Estlcam: exporte uma ferramenta por arquivo ou selecione o formato M6 compatível com seu controlador.');
   throw Error(post.name+': exporte uma ferramenta por arquivo. Selecione apenas operações com o mesmo número e a mesma geometria de fresa; zere a ponta no G54 antes de iniciar cada arquivo.');
  }
 }
}
// No automatic tool motion is inferred here. M6 runs the operator's
// configured sequence. Start clear, repeat the modal setup after it, and
// take the first Z move with the NEW length. FluidNC can already have a
// measured offset even when M6 is a no-op for the current tool.
function* toolTableLines(lines,post,number,change,format){
 const modes=format.unit+' G17 G90 G94 G40 G80';
 let initialized=false,ready=false;
 const invalid=()=>{throw Error(post.name+': percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');};
 for(const line of lines){
  if(line.startsWith('(')){yield line;continue;}
  if(line===format.unit+' G17 G90 G94 G40 G49 G80'){
   if(initialized)invalid();
   initialized=true;
   if(change)yield* ['M5',modes,'G54','T'+number+' M6','M5'];
   yield modes;
  }else{
   if(!initialized||/\bG49\b/.test(line)||!ready&&!/^(?:G91\.1|G97|G54(?: .*)?)$/.test(line))invalid();
   yield line;
   if(/^G54(?: |$)/.test(line)){
    if(ready)invalid();
    if(change&&post.id==='linuxcnc')yield 'G43 H'+number;
    ready=true;
   }
  }
 }
 if(!ready)invalid();
}
// MASSO's configured M6 handles both manual changes and ATCs, including
// Auto Tool Zero or the measured F4 offsets. Never cancel them with G49.
// https://docs.masso.com.au/supported-m-codes/m06-tool-change
const massoToolMessages={
 tools:['T M6 - TROCADOR MANUAL OU AUTOMATICO DO MASSO - CONFERIR AUTO TOOL ZERO OU MEDIDAS F4','T M6 - MASSO MANUAL OR AUTOMATIC TOOL CHANGER - VERIFY AUTO TOOL ZERO OR F4 OFFSETS','T M6 - CAMBIADOR MANUAL O AUTOMATICO DE MASSO - COMPROBAR AUTO TOOL ZERO O AJUSTES F4','T M6 - MANUELLER ODER AUTOMATISCHER MASSO-WECHSLER - AUTO TOOL ZERO ODER F4-KORREKTUREN PRUEFEN','T M6 - CAMBIO MANUALE O AUTOMATICO MASSO - VERIFICARE AUTO TOOL ZERO O OFFSET F4','T M6 - CHANGEUR MANUEL OU AUTOMATIQUE MASSO - VERIFIER AUTO TOOL ZERO OU CORRECTIONS F4']
};
export function massoToolChange(number,offset='G54',format=ncOutputFormat()){
 if(!Number.isInteger(number)||number<1||number>100)throw Error('MASSO G3: use T1 a T100 para o spindle principal.');
 if(typeof offset!=='string'||!/^G5[4-9]$/.test(offset))throw Error('MASSO G3: comando ou valor inválido. Recalcule a operação antes de exportar.');
 return [format.unit,'G17','G90','G94','G40','G80',offset,'M5','T'+number+' M6','M5'];
}
function* massoToolLines(lines,entry,change,format){
 const {result,toolNumber}=entry,{p}=result;
 const invalid=()=>{throw Error('MASSO G3: comando ou valor inválido. Recalcule a operação antes de exportar.');};
 const oz=(result.origin??resolveOrigin(result.modelSize,p)).position[2],safe=(p.safe-oz).toFixed(3);
 if(!(Number(safe)+oz>(p.top??0)))invalid();
 const retract='G0 Z'+format.z(p.safe-oz);
 let init=false,ready=false,started=false,retracted=false,stopped=false,ended=false;
 for(const line of lines){
  if(line.startsWith('(')){yield line;continue;}
  if(ended)invalid();
  if(!init){
   if(line!==format.unit)invalid();
   // Start clear of stock. Do not issue a Z move with an unknown previous
   // tool. The full modal setup and the new tool's Z move follow M6.
   if(change)yield* massoToolChange(toolNumber,'G54',format);
   init=true;
  }
  if(line==='G54')ready=true;
  if(/^(?:G[0123] |G9[89] |G8[123] |S\d)/.test(line)){
   if(!ready||stopped||!started&&line!==retract)invalid();
   started=true;retracted=line===retract;
  }
  if(line==='M5'){
   if(!retracted)invalid();
   stopped=true;
  }
  if(line==='M30')ended=true;
  yield line;
 }
 if(!started||!retracted||!stopped||!ended)invalid();
}
function* controllerProgramLines(program,post,manual,options){
 const {language,ddcsArcs}=options,managed=options.controllerTools===true,massoCycles=options.massoCycles===true;
 const format=ncOutputFormat(options);
 const tr=ncTranslator(language,ncProgramMessages);
 const comment=text=>ncCommentLines(text,post,language);
 yield* comment('OFICINA CAM - '+post.name+' - '+tr('full'));
 const toolMode=estlcamM6(options)?estlcamToolNote(language):managed&&post.id==='masso'?ncTranslator(language,massoToolMessages)('tools'):tr(managed?(post.id==='linuxcnc'?'tableTools':'macroTools'):manual?'manual':'single');
 yield* comment(program.operations.length+' '+tr('operations')+' / '+toolMode);
 if(managed||estlcamM6(options))yield* comment(tr('changeClear'));
 else if(post.id!=='estlcam'&&post.id!=='masso')yield* comment((post.id==='ddcs31'?tr('noOffset'):'G49')+' - '+tr('start'));
 for(const [i,entry] of program.operations.entries()){
  const p=entry.result.p;
  yield* comment(tr('operation')+' '+(i+1)+': '+ncOperationName(entry,language));
  yield* comment(tr('tool')+' T'+entry.toolNumber+' / '+ncToolName(p.tool==='drill'&&p.drillKind&&p.drillKind!=='twist'?p.drillKind:p.tool,language)+' / D'+format.description(p.diameter)+(format.inch?' IN':''));
  if(manual&&i&&requiresToolChange(program.operations[i-1],entry))yield* manualPauseLines(entry.toolNumber,language);
  const lines=postOperationLines(entry.result,{postProcessor:post.id,language,outputUnit:options.outputUnit,ddcsArcs,controllerTools:managed,massoCycles,
   estlcamInchConfirmed:options.estlcamInchConfirmed,linearArcs:post.id==='estlcam'&&options.linearArcs===true},true);
  const previous=program.operations[i-1];
  if(post.id==='estlcam'){
   const origin=entry.result.origin??resolveOrigin(entry.result.modelSize,p);
   const safe=Number((p.safe-origin.position[2]).toFixed(3));
   if(!(safe+origin.position[2]>(p.top??0)))throw Error('Estlcam: percurso contém um comando ou valor inválido. Recalcule a operação antes de exportar.');
   const tool=estlcamM6(options)&&(!previous||requiresToolChange(previous,entry))?entry.toolNumber:null;
   yield* estlcamEquipment(lines,options,Number(format.z(safe)),tool,previous?Math.round(previous.result.p.rpm):null);
   continue;
  }
  const change=managed&&(!i||requiresToolChange(previous,entry));
  const blocks=!managed?lines:post.id==='masso'?massoToolLines(lines,entry,change,format):toolTableLines(lines,post,entry.toolNumber,change,format);
  for(const line of blocks)if(line!==(post.id==='linuxcnc'?'M2':'M30'))yield line;
 }
 if(post.id!=='estlcam')yield post.id==='linuxcnc'?'M2':'M30';
}
// A confirmation can describe a previously prepared blank. It must never
// override a conflicting pilot explicitly programmed in this same setup.
// Compare centers on the NC output grid, including a translated work zero.
function assertPilotSequence(program){
 if(!program.operations.some(e=>e.result?.p?.pilotDiameter>0&&(needsDrillPilot(e.result.p)||['bore','thread','screwSeat','tap'].includes(e.result.p.operation))))return;
 const prepared=new Map();
 for(const {result} of program.operations){
  const {p,limits,modelSize}=result;
  if(!['drill','bore','thread','screwSeat','tap'].includes(p.operation))continue;
  const origin=result.origin??program.origin,stockFloor=stockBottom(modelSize,p);
  for(const hole of p.drillHoles){
   const key=toWork([...hole.xy,0],origin).slice(0,2).map(v=>Number(v.toFixed(3))).join('/');
   const earlier=prepared.get(key)??[];
   // A second pass would require phase matching that is not certified
   // across operation boundaries, even for the same nominal tap.
   if(p.operation==='tap'&&earlier.some(cut=>cut.tapped))throw Error('Há centros de furação repetidos.');
   if(p.pilotDiameter>0&&earlier.length&&(needsDrillPilot(p)||['bore','thread','screwSeat','tap'].includes(p.operation))&&!(p.operation==='thread'&&p.threadSide==='external')){
    const required=Math.max(stockFloor,p.operation==='tap'||needsDrillPilot(p)?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom+(p.operation==='bore'?p.axialAllowance:-p.holeClearance));
    const matching=earlier.some(cut=>Math.abs(cut.diameter-p.pilotDiameter)<.0005&&cut.bottom<=required+1e-8);
    if(!matching||earlier.some(cut=>cut.diameter>p.pilotDiameter+.0005))
     throw Error('O pré-furo programado não corresponde ao diâmetro ou à profundidade exigidos. Revise a sequência.');
   }
   if(p.operation==='drill'&&!['center','countersink'].includes(p.drillCycle)){
    earlier.push({diameter:p.diameter,bottom:limits.bottom+result.drilling.pointLength});
   }else if(p.operation==='bore'){
    const diameter=(p.boreDiameter||hole.radius*2)+2*(p.radialCorrection-p.allowance);
    const bottom=origin.position[2]+Math.ceil((limits.bottom+p.axialAllowance-origin.position[2])*1000-1e-8)/1000;
    earlier.push({diameter,bottom});
   }
   if(p.operation==='tap')earlier.push({tapped:true,diameter:p.diameter,bottom:limits.bottom});
   prepared.set(key,earlier);
  }
 }
}
export function programDwellUnit(operations){
 const units=new Set(operations.filter(e=>e.result?.p?.operation==='drill'&&e.result.p.drillCycle==='dwell').map(e=>e.result.p.drillDwellUnit));
 if(units.size>1)throw Error('Use a mesma unidade de pausa do Mach3 em todas as operações.');
 return units.values().next().value;
}

export function assertProgramMotion(program){
 for(const {result} of program.operations){
  assertFlatDrillMotion(result);
  assertVerticalProfileMotion(result);
 }
 assertPilotSequence(program);
 assertThreeAxisExport(program);
 const sequence=toolFileSequences.get(program.operations)??program.operations;
 assertJointSequence(sequence);
 assertFormSequence(sequence);
 for(const {result} of program.operations)if(result?.dovetailTrace||result?.formLateral||isLateralForm(result?.p)||['dovetail','t-slot','keyhole'].includes(result?.p?.tool))assertDovetailMotion(result);
}
export function* programGcodeLines(program,options={},ncBatch){
 const post=getPostProcessor(options.postProcessor);
 if(post.custom){yield* customProgramLines([{program,workOffset:options.workOffset??'G54'}],post.profile,{...options,single:false});return;}
 if(extraPositioning(options)){
  if(program.operations.some((entry,i)=>requiresToolChange(program.operations[i-1],entry)))throw Error(retractText('limited',options.uiLanguage??options.language));
  yield* positionedNativeLines(inner=>programGcodeLines(program,inner),program,post,options,program.origin);
  return;
 }
 assertProgramMotion(program);
 const taps=program.operations.filter(({result})=>result.p.operation==='tap'||result.p.tool==='tap'||result.tapping);
 if(taps.length){
  assertTapPost(post.id);
  const expected=options.machine===undefined?taps[0].result.tapping?.key:tappingMachineKey(options.machine);
  if(!expected||taps.some(({result})=>result.tapping?.key!==expected||options.machine!==undefined&&!machineHolderResultMatches(result,options.machine)))throw Error('A máquina mudou. Recalcule o rosqueamento com macho.');
 }
 checkPostOptions(post,options,true);
 const manual=post.manualPause&&options.manualPause===true;
 if(post.id!=='mach3'||manual){
  const managed=options.controllerTools===true;
  validateControllerProgram(program,post,manual,managed,options.estlcamChange);
  const emit=()=>coolantLines(post.id==='mach4'?machProgramLines(program,post,manual,options):controllerProgramLines(program,post,manual,options),options.coolant);
  // Two bounded-memory passes catch even a malformed late operation before
  // the download/stream receives its first line. No full NC copy is retained.
  for(const line of emit()){/* Preflight. */}
  yield* emit();return;
 }
 // T was previously a comment-only label (1..999). A real Mach3 tool-select
 // word is limited to 0..255; keep old projects readable, but reject an invalid
 // export before yielding any NC, including when a later operation is invalid.
 for(const entry of program.operations)if(!Number.isInteger(entry.toolNumber)||entry.toolNumber<1||entry.toolNumber>255)throw Error(`Mach3: número de ferramenta fora do intervalo 1 a 255: T${entry.toolNumber} (“${entry.name}”). Altere o número da ferramenta nessa operação antes de exportar M6.`);
 if(options.outputUnit==='in')for(const line of machProgramLines(program,post,false,options)){/* Preflight. */}
 yield* machProgramLines(program,post,false,options,ncBatch);
}
function* machProgramLines(program,post,manual,{language,setupDrillDwellUnit:setupUnit,outputUnit},ncBatch){
 const format=ncOutputFormat({outputUnit}),raw=v=>format.inch?format.description(v):v;
 const drillDwellUnit=post.id==='mach3'?(programDwellUnit(program.operations)??setupUnit):undefined;
 const mach4=post.id==='mach4',tr=ncTranslator(language,ncProgramMessages);
 const clean=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 ._\/-]/g,' ').slice(0,80);
 const comment=(key,...params)=>'('+tr(key,...params)+')';
 yield '(OFICINA CAM - '+(mach4?'MACH4 - ':'')+tr('full')+')';
 yield '('+program.operations.length+' '+tr('operations')+' / '+program.toolChanges+' '+tr('changes')+')';
 yield comment('stock');
 yield comment('reZero');
 for(const key of mach4?['macro','install','stopAfter']:['spindle','m6','repeat'])yield comment(key);
 for(const [i,entry] of program.operations.entries()){
  const {result:r,toolNumber}=entry,p=r.p;
  const drill=p.tool==='drill'&&(mach4||language);
  let type=language||['bull','tapered-flat','face-mill','roundover','barrel','form','threadMill'].includes(p.tool)?ncToolName(p.tool,language||'pt'):p.tool==='t-slot'?'CANAL T':p.tool==='keyhole'?'KEYHOLE':p.tool==='dovetail'?'RABO DE ANDORINHA':p.tool==='vbit'?'EM V':p.tool==='tapered-ball'?'CONICA ESFERICA':p.tool==='ball'?'ESFERICA':drill?'BROCA':'PLANA';
  if(p.tool==='vbit')type+=' / '+tr('angle')+' '+p.vAngle+' / '+tr('tip')+' D'+raw(p.tipDiameter);
  else if(p.tool==='barrel')type+=' / R1 '+raw(p.cornerRadius)+' / R2 '+raw(p.barrelRadius)+' / D0 '+raw(p.tipDiameter);
  else if(['bull','roundover'].includes(p.tool))type+=' / R'+raw(p.cornerRadius);
  else if(p.tool==='face-mill')type+=' / '+tr('angle')+' '+p.leadAngle;
  else if(p.tool==='dovetail')type+=' / '+tr('taper')+' '+p.dovetailAngle;
  else if(p.tool==='threadMill')type+=' / '+tr('angle')+' '+p.threadAngle;
  else if(p.tool==='drill'&&p.drillKind&&p.drillKind!=='twist')type=ncToolName(p.drillKind,language||'pt')+' / '+tr('angle')+' '+p.drillAngle;
  else if(drill)type+=' / '+tr('angle')+' '+p.drillAngle;
  const taper=['tapered-ball','tapered-flat'].includes(p.tool)?' / '+tr('taper')+' '+p.taperAngle.toFixed(3):'';
  const reach=p.reach==null||p.reach===''?tr('unknown'):format.description(p.reach);
  const detail=tr('tool')+' T'+toolNumber+(format.inch?' / IN':'')+' / '+type+' / D'+format.description(p.diameter)+' / '+tr('flute')+' '+format.description(p.flute)+taper+' / '+tr('reach')+' '+reach;
  yield '('+tr('operation')+' '+(i+1)+': '+clean(ncOperationName(entry,language))+')';
  if(mach4||language)yield* ncCommentLines(detail,post,language);
  else yield '('+detail+')';
  if(i&&requiresToolChange(program.operations[i-1],entry)){
   if(toolNumber===program.operations[i-1].toolNumber)yield comment('same',toolNumber);
   yield* [comment('change',toolNumber),comment('keep'),`T${toolNumber} M6`];
   // A configurable Mach4 M6 macro might not stop, or might enable a
   // length offset. Require confirmation in the actual tip-zero frame.
   if(mach4)yield* ['G90 G54 G49',comment('confirm',toolNumber),'M0'];
  }
  else if(!i){
   // A bare T selects the requested cutter; it does not execute M6Start or
   // synchronize a controller's current-tool register. No extra initial pause.
   yield* [comment('first',toolNumber),comment('select',toolNumber,post.name.toUpperCase()),`T${toolNumber}`];
  }
  // Every operation ends at the shared safe Z with M5. Only the program ends M30.
  for(const line of postOperationLines(r,{postProcessor:post.id,language,drillDwellUnit,outputUnit},true,ncBatch))if(line!=='M30')yield line;
 }
 yield 'M30';
}

export function programGcode(program,options={}){return Array.from(ncTextChunks(programGcodeLines(program,options))).join('');}
