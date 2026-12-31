import {assertOriginReady,assertOriginOutput} from '../geometry/origin-geometry.js';
import {gcodeLines,ncTextChunks,resolveOrigin,toWork} from '../cam/engine.js';
import {PlungeChoices,plungeReview} from './plunge-review.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {withNcBatch} from '../postprocessors/nc-kernel.js';
import {getPostProcessor} from '../postprocessors/post-processors.js';
import {createProgram,assertProgramMotion,programGcodeLines,toolFilePrograms} from '../postprocessors/program.js';
import {setupOffsetLines,setupProgramLines,cpsSetupLines} from '../postprocessors/setup-program.js';
import {customRotaryLines,cpsTargetLines} from '../postprocessors/custom-program.js';
import {prepareToolFiles,stageNcText} from '../postprocessors/tool-files.js';
import {operationStockStamp,checkStockSequence,assistedStockHistory,setupOutputJobs} from '../projects/configuration-work.js';
import {fixtureResultMatches} from '../safety/fixture-manager.js';
import {validateFixtures,analyzeFixtureCollisions,assertFixtureClearance,componentGeometry} from '../safety/fixtures.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {resolveOutputUnit} from '../ui/units.js';
import {externalDependency} from '../projects/plugin-recipe.js';
import {nativeOperationDescriptor} from './operation-registry.js';

// Host-only. Nothing here grants access to an artifact, client or extension.
function requireOutput(ok,code,message){
 if(!ok)throw Object.assign(Error(message),{code});
}
export function localOutputSelection(state,operationIds){
 const chosen=state.entries.filter(e=>operationIds===undefined?e.selected!==false:operationIds.includes(e.id));
 if(operationIds)requireOutput(chosen.length===operationIds.length&&new Set(operationIds).size===operationIds.length,'OPERATION_NOT_FOUND','Unknown operation ID.');
 requireOutput(chosen.length,'NO_OPERATIONS','Select at least one calculated operation.');
 requireOutput(chosen.every(e=>e.result?.paths?.length&&!e.needsAreaReview),'PATHS_REQUIRED','Calculate the selected operations and review their geometry first.');
 return chosen;
}
function rotaryEntry(e){
 return [e.parameters,e.result?.p].some(p=>p?.rotaryFinish||p?.cylinderTrace||p?.rotaryAngle!==undefined);
}

// A request contains detached small settings and in-process identities of the
// immutable, potentially very large model and toolpath arrays. Never stringify
// the mesh, stock grid, STEP bytes, or all path points to check a picker result.
const identities=new WeakMap();
let nextIdentity=0;
function identity(value){
 if(!value||typeof value!=='object')return null;
 if(!identities.has(value))identities.set(value,++nextIdentity);
 return identities.get(value);
}
function setupRequest(row,doc,entries){
 return {id:row.id,name:row.name,stockFrom:row.stockFrom??null,external:identity(row.externalOperation),workOffset:row.workOffset??'G54',
  model:identity(doc?.originalModel),triangles:identity(doc?.originalModel?.triangles),
  source:doc?.source?.key,step:identity(doc?.source?.step?.data),translation:doc?.source?.step?.translationMM,
  rotation:doc?.rotation,setup:doc?.setup,fixtures:doc?.fixtures,machine:doc?.machine,postProcessor:doc?.postProcessor,
  editing:doc?.draft?.editingDirty||!!doc?.drafts?.some(d=>d.editingDirty),rotationPending:doc?.draft?.rotationPending,
  stamp:operationStockStamp(entries),operations:entries.map(({id,name,coolant,toolNumber,selected,result})=>({
   id,name,coolant,toolNumber,selected:selected!==false,operation:result?.p?.operation,origin:result?.origin,
   result:identity(result),schemaVersion:result?.schemaVersion,algorithmRevision:result?.algorithmRevision,stock:result?.setupStockStamp,
   stockIds:result?.setupStockIds,grid:result?.restStock&&[identity(result.restStock),identity(result.restStock.heights),
    result.restStock.heights?.length,result.restStock.nx,result.restStock.ny,result.restStock.h],
   predecessors:result?.restMachining?.sourceOperationIds??result?.contours?.wallClearance?.sourceOperationIds,
   localStock:result?.localStockStamp,fixture:result?.fixtureFingerprint,holder:result?.machineHolderFingerprint
  }))};
}
// Observe mutable controls and result identities only. Resolving units, post
// options, fixture normalization and ordering happens once per request.
function observe(s,post){
 const active=s.activeSetupId??s.setupId??s.id,setupId=s.setupId??active;
 const rows=s.setups??s.book?.items??[{id:setupId,workOffset:s.workOffset}];
 const entries=s.entries.length||!s.result?s.entries:[{result:s.result,toolNumber:s.toolNumber,name:s.operationName}];
 const setups=rows.map(row=>row.id===setupId?setupRequest(row,s,entries):setupRequest(row,row.state,row.session?.entries??[]));
 return {projectId:s.id,assisted:!!s.assisted,owner:identity(s.identity),setupId,activeSetupId:active,revision:s.revision,
  documentGeneration:s.documentGeneration,modelRevision:s.modelRevision,geometryRevision:s.geometryRevision,
  model:identity(s.model),mesh:identity(s.model?.triangles),orientation:s.model?.orientation,size:s.model?.size,
  pending:!!s.pendingEdits,busy:!!s.busy,rotary:s.rotary,stockStamp:s.stockStamp,units:s.units,
  post:{id:post.id,version:post.profile?.version??post.version??s.appVersion??null,profile:post.profile},
  workOffset:s.workOffset,toolNumber:s.toolNumber,operationName:s.operationName,uiLanguage:s.uiLanguage,options:s.options,setups};
}
export function localOutputStamp(state){
 return JSON.stringify(observe(state,getPostProcessor(state.postProcessor)));
}
function snapshot(s,selection,observed){
 const {operationIds,setupIds}=selection,{setups,setupId,post}=observed;
 const ordered=setupIds?setups.filter(row=>setupIds.includes(row.id)):setups.filter(row=>row.id===setupId);
 const sequence=ordered.map(row=>({setupId:row.id,operationIds:row.operations.filter(e=>operationIds?operationIds.includes(e.id):e.selected).map(e=>e.id)}));
 const options={...s.options,postProcessor:post.id,language:selection.language??s.options?.language,
  outputUnit:resolveOutputUnit(s.units),uiLanguage:s.uiLanguage??s.options?.uiLanguage,
  workOffset:s.workOffset??'G54',machine:s.machine,fixtures:validateFixtures(s.fixtures),
  toolNumber:s.toolNumber,operationName:s.operationName||s.result?.p?.operation};
 return structuredClone({...observed,options,sequence});
}
// A known span can disprove fit even when the machine position of the work
// offset is unknown. Passing this necessary condition never proves placement.
export function inspectTravel(program,options){
 const ref=options.machine?.retractReference;
 if(!ref||program.rotaryNC)return;
 const origin=program.origin??resolveOrigin(program.modelSize,program.p);
 const limits=[ref.parkXY,ref.parkXY,ref],axes=['X','Y','Z'];
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const segment of simulationMotionSegments(program)){
  for(const point of [segment.a,segment.b]){
   const work=toWork(point,origin);
   for(let i=0;i<3;i++)if(limits[i]){
    lo[i]=Math.min(lo[i],work[i]);hi[i]=Math.max(hi[i],work[i]);
    const min=limits[i]['min'+axes[i]],max=limits[i]['max'+axes[i]];
    const zero=i===2?options.machineReturn?.zeroZ:undefined;
    if(hi[i]-lo[i]>max-min+1e-8||Number.isFinite(zero)&&(zero+lo[i]<min-1e-8||zero+hi[i]>max+1e-8))
     throw Object.assign(Error('Percurso fora dos limites da máquina.'),{code:'TRAVEL_EXCEEDED',axis:axes[i],operationIndex:segment.operationIndex??0});
   }
  }
 }
}
function outputPlan(read,selection,rotaryTarget,review=false,candidate,manualPlunges=false){
 const s=read();
 if(!selection.setupIds)assertOriginReady(s.setup);
 const selected=selection.setupIds??[s.setupId??s.id];
 const rows=s.setups??s.book?.items;
 const blocked=selected.some(id=>externalDependency(rows,id));
 if(blocked){
  const own=rows.find(row=>row.id===s.setupId);
  requireOutput(candidate&&!review&&!selection.setupIds&&own?.externalOperation&&!own.stockFrom&&
   !own.externalOperation.dependencies.length,'OUTPUT_INCOMPLETE','External review required.');
 }
 requireOutput(review||!s.assisted,'NC_ACCESS_DENIED','MCP · P01 · NC 🔒 · prepare_release');
 requireOutput(!s.pendingEdits&&!s.busy,'APP_BUSY','Save or discard pending project edits before exporting.');
 requireOutput((selection.projectId===undefined||selection.projectId===s.id)&&(selection.setupId===undefined||selection.setupId===(s.setupId??s.id)),
  'OUTPUT_CHANGED','O projeto mudou durante a troca de configuração. Tente novamente.');
 const post=getPostProcessor(selection.postProcessor??s.postProcessor??'mach3');
 const observed=observe(s,post),key=JSON.stringify(observed),request=snapshot(s,selection,observed);
 const plunges=[];
 const sessionFor=(state,id)=>id===observed.setupId?state.plungeChoices:
  (state.setups??state.book?.items)?.find(row=>row.id===id)?.session?.plungeChoices;
 const isCurrent=()=>{
  try{
   const current=read();
   return JSON.stringify(observe(current,post.custom?getPostProcessor(post.id):post))===key&&
    plunges.every(({setupId,choices,p,toolNumber,id})=>sessionFor(current,setupId)===choices&&PlungeChoices.reviewed(choices,p,toolNumber,id));
  }catch{return false;}
 };
 const check=()=>requireOutput(isCurrent(),'OUTPUT_CHANGED','O projeto mudou durante a troca de configuração. Tente novamente.');
 const {options}=request,checks=[];
 const record=(control,status,reason,details)=>checks.push({control,status,reason,...details});
 const report={request,checks,softwareOnly:true,assistedRelease:false};
 try{
  requireOutput(request.sequence.length,'SETUP_NOT_FOUND','Unknown setup.');
  let jobs,chosen,target;
  if(selection.setupIds){
   jobs=setupOutputJobs(s.book,s.live(),selection.setupIds,post.id,s.machine);
   record('stock','passed','complete setup chain and executed prefixes');
  }else{
   const rotary=!!s.rotary||s.entries.some(rotaryEntry)||!s.entries.length&&rotaryEntry({result:s.result});
   requireOutput(rotary?rotaryTarget?.rotaryNC:!rotaryTarget,'INDEXED_POST_REQUIRED','Export rotary programs from the application with a compatible A-axis post.');
   chosen=s.entries.length?localOutputSelection(s,selection.operationIds):[];
   if(rotary)target=rotaryTarget;
   else if(chosen.length)target=createProgram(chosen);
   else{
    requireOutput(s.result?.paths?.length&&selection.operationIds===undefined,'NO_OPERATIONS','Select at least one calculated operation.');
    target=s.result;
    if((target.jointProgram||target.formProgram)&&options.operationCoolant!==undefined){
     const operations=target.operations.map(e=>({...e,coolant:options.operationCoolant}));
     target={...target,operations};
    }
   }
   if(!target.rotaryNC){
    const history=candidate&&blocked?null:assistedStockHistory(s);
    const results=chosen.length?chosen.map(e=>e.result):[target];
    assertOriginOutput(s,results);
    requireOutput(results.every(r=>r.setupStockStamp===history?.stamp),'stockRecalculate','Conclua a edição e recalcule as operações desta configuração primeiro.');
    // An initial manual REST may assume a real omitted prefix. Recheck that
    // prefix and every grid; never assume a gap later in the sequence.
    const start=chosen[0]?.result?.restStock?s.entries.indexOf(chosen[0]):0;
    if(chosen.length)checkStockSequence(s.entries,history,start?[...s.entries.slice(0,start),...chosen]:chosen);
    record('stock',chosen.length&&!start?'passed':'incomplete',start?'initial REST assumes prior stock':
     chosen.length?'selected prefix matches recorded dependencies':'standalone operation');
   }else record('stock','incomplete','rotary stock is outside XYZ verification');
   requireOutput(fixtureResultMatches(target,options.fixtures),'STALE_FIXTURE_PATH','Fixtures changed. Recalculate the selected operations before exporting.');
   requireOutput(machineHolderResultMatches(target,s.machine),'STALE_MACHINE_HOLDER','Machine holder geometry changed. Recalculate the selected operations.');
  }
  const programs=jobs?.map(job=>job.program)??[target];
  const operations=programs.flatMap(p=>p.operations??[{result:p,toolNumber:s.toolNumber}]);
  const results=operations.map(e=>e.result);
  // Combined output follows book order, including inactive setups. Their
  // operation IDs and T numbers may be identical, but their choices are not.
  for(const [index,program] of programs.entries()){
   const setupId=request.sequence[index].setupId,choices=sessionFor(s,setupId);
   for(const entry of program.operations??[{result:program,toolNumber:s.toolNumber}]){
    const p=entry.result.p,rule=plungeReview(p);
    if(!rule)continue;
    requireOutput(manualPlunges&&!candidate&&!review&&!s.rotary&&!s.assembly&&!target?.rotaryNC&&
     PlungeChoices.reviewed(choices,p,entry.toolNumber,entry.id),'NC_ACCESS_DENIED',rule.error);
    rule.validate(p);
    plunges.push({setupId,choices,p,toolNumber:entry.toolNumber,id:entry.id});
   }
  }
  // Never route a transient external operation through a saved, multi-setup,
  // automated or unverified output path. The adapter owns the full replay.
  if(candidate||target?.external||results.some(r=>r.external||r.p?.operation==='external')){
   const rotary=target.rotaryNC;
   requireOutput(candidate&&target===candidate.result&&target.external&&!jobs&&!review&&!s.entries.length&&
    (rotary?candidate.rotary===rotary&&s.rotary&&results.every(r=>r.external===target.external):
     !target.operations&&!candidate.rotary)&&post.id==='mach3'&&typeof candidate.verify==='function','OUTPUT_INCOMPLETE','External review required.');
  }
  for(const program of programs){
   if(program.operations&&!program.rotaryNC)assertProgramMotion(program);
   inspectTravel(program,options);
  }
  const sequenceChecked=programs.every(program=>program.operations&&!program.rotaryNC);
  record('motion',sequenceChecked?'passed':'incomplete',sequenceChecked?'native program sequence constraints':'separate standalone or rotary guards');
  const missing=results.flatMap((r,operationIndex)=>{
   if(target?.rotaryNC)return [];
   if(!s.machine?.holderDiameter||!s.machine?.holderLength)return [{operationIndex,component:'holder'}];
   const {missing}=componentGeometry({...r.p,holderDiameter:s.machine?.holderDiameter,holderLength:s.machine?.holderLength});
   return missing.map(component=>({operationIndex,component}));
  });
  const holderKnown=s.machine&&!target?.rotaryNC&&!missing.length;
  record('holder',holderKnown?'passed':'incomplete',holderKnown?'mounted geometry present and current':'mounted geometry not fully verified',{missing});
  for(const r of results)if(r.algorithmRevision!==undefined){
   const descriptor=nativeOperationDescriptor(r.p.operation,r.schemaVersion??1);
   requireOutput(r.algorithmRevision===descriptor.algorithmRevision,'STALE_ALGORITHM','Recalculate the selected operations.');
  }
  const known=results.every(r=>r.algorithmRevision!==undefined);
  record('algorithm',known?'passed':'incomplete',known?'native revisions match':'calculation revision unavailable');
  record('stockClearance','incomplete','full removal and rapid sweep not established');
  record('travel','incomplete','machine position of the work offset and initial position unverified');
  record('dialect','incomplete','final controller motion not qualified');
  return {target,jobs,options,post,report,check,isCurrent,record,hasPlunges:plunges.length>0};
 }catch(error){
  record(error.code==='TRAVEL_EXCEEDED'?'travel':'plan','failed',error.code??error.message,{axis:error.axis,operationIndex:error.operationIndex});
  error.outputReport=report;
  throw error;
 }
}

function verifyOutput(plan,fixtureCheck){
 const {jobs,options,report,record}=plan;
 if(jobs){
  const fixtures=report.request.setups.some(row=>row.fixtures?.length&&report.request.sequence.some(e=>e.setupId===row.id));
  record('fixtures',fixtures?'passed':'not_applicable',fixtures?'complete per-setup checks':'no fixtures configured');
  record('setupTransfers','incomplete','manual repositioning between work offsets');
 }else if(!options.fixtures.length)record('fixtures','not_applicable','no fixtures configured');
 else{
  assertFixtureClearance(fixtureCheck);
  const complete=fixtureCheck.status==='clear'&&fixtureCheck.complete&&fixtureCheck.checkedSegments>0;
  record('fixtures',complete?'passed':'incomplete',complete?'checked selection including transfers':'missing motion or components',
   {segments:fixtureCheck.checkedSegments,missing:fixtureCheck.missingComponents});
 }
}
// Legacy iterators cannot publish the temporary projection directly.
const reviewedProjection=Symbol(),reviewedPlunges=Symbol();
export function localOutputLines(target,options,ncBatch,authority){
 if(authority!==reviewedPlunges){
  const rule=plungeReview(target.p)??target.operations?.map(e=>plungeReview(e.result?.p)).find(Boolean);
  requireOutput(!rule,'NC_ACCESS_DENIED',rule?.error);
 }
 const external=r=>r?.external||r?.p?.operation==='external';
 requireOutput(authority===reviewedProjection||!external(target)&&!target.operations?.some(e=>external(e.result)),
  'OUTPUT_INCOMPLETE','External review required.');
 const post=getPostProcessor(options.postProcessor);
 if(target.rotaryNC){
  requireOutput(target.rotaryNC.postProcessor===post.id,'OUTPUT_CHANGED','Pós-processador alterado. Tente exportar novamente.');
  return post.custom?customRotaryLines(target.rotaryNC,post.profile,options):target.rotaryNC.lines(options);
 }
 if(!target.operations&&options.estlcamChange&&options.estlcamChange!=='off')
  target=createProgram([{result:target,coolant:options.operationCoolant,toolNumber:options.toolNumber,name:options.operationName}]);
 const lines=target.operations?programGcodeLines(target,options,ncBatch):gcodeLines(target,options);
 return post.custom?lines:setupOffsetLines(lines,options.workOffset,options.language,post.id);
}
function inspectFixtures(plan){
 const {options,target}=plan;
 return options.fixtures.length?analyzeFixtureCollisions(target,options.fixtures,{segments:simulationMotionSegments(target)}):null;
}
// Private, synchronous XYZ review. Keep the optional verifier out of the
// normal web/portable startup graph and use the same B7 guards as export.
export function localReviewPlan(read){
 let state;
 const plan=outputPlan(()=>{
  const current=read();
  state??=current;
  return current;
 },{},undefined,true);
 const fixtureCheck=inspectFixtures(plan);
 verifyOutput(plan,fixtureCheck);
 plan.check();
 return {...plan,state,fixtureCheck};
}
function outputFailure(plan,error){
 plan.record(error.fixtureReport?'fixtures':'output','failed',error.code??error.message);
 error.outputReport=plan.report;
 throw error;
}
// Small synchronous parity reference. Never called from the MCP dispatcher.
export function localOutputReference(state,selection,limit){
 const plan=outputPlan(()=>state,selection);
 const {target,options,post,report,check}=plan;
 try{
  const fixtureCheck=inspectFixtures(plan);
  verifyOutput(plan,fixtureCheck);
  const chunks=[];
  let size=0;
  for(const chunk of ncTextChunks(localOutputLines(target,options))){
   size+=new TextEncoder().encode(chunk).length;
   requireOutput(size<=limit,'EXPORT_TOO_LARGE','Use the application export dialog for this large program.');
   chunks.push(chunk);
  }
  check();
  return {text:chunks.join(''),post,report,fixtureCheck,operationIds:target.operations.map(e=>e.id),outputUnit:options.outputUnit};
 }catch(error){outputFailure(plan,error);}
}
export async function stageLocalOutput(read,{rotaryTarget,setupIds,preview=false,assertFixtures,confirmRotary,mode='manual',candidate}={}){
 const plan=outputPlan(read,{setupIds:setupIds?.slice()},rotaryTarget,false,candidate,mode==='manual');
 const {jobs,options,post,report,check,isCurrent}=plan;
 const r=plan.target;
 try{
  let fixtureCheck;
  if(!jobs){
   if(assertFixtures){fixtureCheck=await assertFixtures(r);check();}
   else fixtureCheck=inspectFixtures(plan);
  }
  verifyOutput(plan,fixtureCheck);
  // No local approval or final dialect proof exists yet. A strict review
  // can report gaps, never issue bytes or downgrade to the manual path.
  if(mode!=='manual')throw Object.assign(Error('Local review required.'),{code:'OUTPUT_INCOMPLETE'});
  if(r?.rotaryNC){
   if(!await confirmRotary?.(r.rotaryNC))return;
   check();
  }
  const authority=candidate?reviewedProjection:plan.hasPlunges?reviewedPlunges:undefined;
  const batch=r?.operations&&!r.rotaryNC&&toolFilePrograms(r,post,options);
  function generate(program){
   if(!post.profile?.cps)return {lines:jobs?setupProgramLines(jobs,options):localOutputLines(program,options,undefined,authority)};
   let notice;
   const opts={...options,onCpsReport:value=>{notice=value;}};
   const pending=jobs?cpsSetupLines(jobs,opts):cpsTargetLines(program,post.profile,opts);
   return pending.then(lines=>({lines,notice}));
  }
  const output={r,jobs,post,report,check,isCurrent};
  // Native iterators are synchronous and private. Check the complete batch
  // once at the await boundary. CPS also needs a guard between sandbox calls.
  if(post.id==='mach3'&&!r?.rotaryNC&&r?.operations?.length>1){
   const staged=withNcBatch(token=>batch?
    prepareToolFiles(batch,post,options.language,preview,program=>({lines:localOutputLines(program,options,token,authority)}),null):
    stageNcText(localOutputLines(r,options,token,authority),preview));
   if(batch)output.files=await staged;
   else Object.assign(output,staged);
  }else if(batch)output.files=await prepareToolFiles(batch,post,options.language,preview,generate,post.profile?.cps?check:null);
  else{
   const {lines,notice}=post.profile?.cps?await generate(r):generate(r);
   if(post.profile?.cps)check();
   Object.assign(output,stageNcText(lines,preview),{notice});
  }
  check();
  if(candidate){
   requireOutput(!output.files&&!output.limited&&!options.separateTools,'OUTPUT_INCOMPLETE','Single complete output required.');
   const text=preview?output.text:await output.blob.text();
   check();
   await candidate.verify(text,options);
   check();
  }
  report.items=(output.files??[output]).map(file=>({name:file.name,bytes:file.blob?.size,preview}));
  return output;
 }catch(error){
  if(error.code==='OUTPUT_INCOMPLETE'){error.outputReport=report;throw error;}
  outputFailure(plan,error);
 }
}
