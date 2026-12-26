import {invalidateMachiningDependencies,usesMachiningDependencies,usesPreviousPlanarHeight,withPreviousPlanarHeight} from '../postprocessors/program.js';
import {updateSetupParameters} from '../projects/setup-update.js';
import {assistedStockHistory,checkStockSequence,markSetupResult,operationStockStamp} from '../projects/configuration-work.js';
import {isFlatDrill} from '../cam/2d/drilling.js';
import {fabricationStamp} from './selection-service.js';

function requireDraft(condition,code='REVISION_CONFLICT'){
 if(!condition)throw Object.assign(Error('Refresh the project and review the proposal.'),{code});
}

// Host-owned references stay here. Only a detached edit, an opaque ticket or
// a summary may cross the adapter boundary. Calculators and publish are trusted
// host ports. The worker receives structured clones, never transferred buffers.
export function createProjectDraft({state,publish,uuid=()=>crypto.randomUUID()},target,authority){
 const {projectId,setupId,expectedRevision}=target,{session,generation,owner=session}=authority;
 requireDraft(projectId&&setupId&&Number.isSafeInteger(expectedRevision)&&expectedRevision>=0,'INVALID_PROPOSAL');
 const draftId=uuid();
 let draftRevision=0,base,context,entries,closed=false,calculating=false;
 function authorized(){
  requireDraft(session&&typeof session==='object'&&Number.isSafeInteger(generation)&&generation>0&&owner&&
   authority.session===session&&authority.generation===generation&&(authority.owner??session)===owner&&authority.valid()===true,'REQUEST_EXPIRED');
 }
 function resolve(){
  authorized();
  const s=state(projectId,setupId);
  requireDraft(s&&s.id===projectId&&s.setupId===setupId&&s.revision===expectedRevision&&s.identity&&s.model&&s.originalModel);
  requireDraft(!s.pendingEdits&&!s.projectPending,'APP_BUSY');
  return s;
 }
 function stamp(s){
  return JSON.stringify([s.documentGeneration,s.modelRevision,s.catalogGeneration,s.policyId,s.activeSetupId,s.workOffset,
   s.setup,s.rotation,s.model.orientation,s.model.size,s.geometryRevision,s.machine,s.fixtures,s.postProcessor,s.source?.key,
   s.source?.step?.translationMM,s.source?.solidcraft,s.source?.format,s.stockStamp,fabricationStamp(s.fabrication),operationStockStamp(s.entries)]);
 }
 function check(ticket){
  requireDraft(!closed&&ticket?.draftId===draftId&&ticket.draftRevision===draftRevision&&ticket.projectId===projectId&&
   ticket.setupId===setupId&&ticket.expectedRevision===expectedRevision,'DRAFT_CONFLICT');
  const s=resolve();
  requireDraft(s.identity===base.identity&&s.model===base.model&&s.originalModel===base.originalModel&&
   s.model.triangles===base.triangles&&s.source?.step?.data===base.stepData&&s.entries===base.entries&&stamp(s)===context&&
   s.entries.length===base.refs.length&&s.entries.every((e,i)=>{
    const ref=base.refs[i];
    return e===ref.entry&&e.id===ref.id&&e.result===ref.result&&e.parameters===ref.parameters&&e.needsAreaReview===ref.review;
   }));
  return s;
 }
 const ticket=()=>Object.freeze({projectId,setupId,expectedRevision,draftId,draftRevision});
 function summary(key){
  check(key);
  const prior=new Map(base.entries.map((e,i)=>[e.id,{e,i}]));
  const operations=entries.flatMap((e,i)=>{
   const old=prior.get(e.id);
   if(old?.e===e&&old.i===i)return [];
   const p=e.parameters??e.result?.p;
   return [{id:e.id,from:old?.i??null,to:i,toolNumber:e.toolNumber,invalidated:!!old?.e.result&&!e.result,
    calculated:!!e.result&&old?.e.result!==e.result,previousHeightFrom:usesPreviousPlanarHeight(p)?entries[i-1]?.id??null:null,
    dependencies:usesMachiningDependencies(p)?entries.slice(0,i).map(row=>row.id):[]}];
  });
  const ids=new Set(entries.map(e=>e.id));
  return {...ticket(),operations,removed:base.entries.filter(e=>!ids.has(e.id)).map(e=>e.id)};
 }
 // Input is the ordered set of IDs and/or operations already resolved by the
 // host's operation catalog. Proposals cannot supply executable paths.
 function propose(key,rows){
  check(key);
  requireDraft(!calculating,'APP_BUSY');
  requireDraft(Array.isArray(rows)&&rows.length<=20,'INVALID_PROPOSAL');
  const saved=new Map(entries.map(e=>[e.id,e])),changed=[],seen=new Set();
  const next=rows.map(row=>{
   const id=row?.id??row;
   requireDraft(Number.isSafeInteger(id)&&id>0&&!seen.has(id),'INVALID_PROPOSAL');
   seen.add(id);
   if(row===id){requireDraft(saved.has(id),'OPERATION_NOT_FOUND');return saved.get(id);}
   requireDraft(typeof row.name==='string'&&Number.isSafeInteger(row.toolNumber)&&row.toolNumber>0&&
    row.parameters&&typeof row.parameters==='object'&&!Array.isArray(row.parameters)&&!row.result&&!saved.get(id)?.needsAreaReview,'INVALID_PROPOSAL');
   requireDraft(!isFlatDrill(row.parameters),'UNSUPPORTED_OPERATION');
   const prior=saved.get(id);
   if(prior&&!row.needsAreaReview&&JSON.stringify(prior.parameters)===JSON.stringify(row.parameters))
    return {...prior,name:row.name,toolNumber:row.toolNumber,selected:row.selected!==false};
   changed.push(id);
   return {id,name:row.name,toolNumber:row.toolNumber,selected:row.selected!==false,
    parameters:structuredClone(row.parameters),result:null,needsAreaReview:!!row.needsAreaReview};
  });
  entries=invalidateMachiningDependencies(next,entries,changed);
  draftRevision++;
  return ticket();
 }
 async function calculate(key,operationId,execute){
  const s=check(key);
  requireDraft(!calculating,'APP_BUSY');
  const history=assistedStockHistory(s);
  const targets=entries.filter(e=>operationId==null||e.id===operationId).map(e=>e.id);
  requireDraft(targets.length,'OPERATION_NOT_FOUND');
  const working=invalidateMachiningDependencies(entries.map(e=>{
   if(!targets.includes(e.id))return e;
   requireDraft(!e.needsAreaReview,'GEOMETRY_REVIEW_REQUIRED');
   requireDraft(!isFlatDrill(e.parameters??e.result?.p),'UNSUPPORTED_OPERATION');
   const p={...(e.parameters??e.result?.p),pathControl:'continuous',meshMode:'adaptive'};
   return {...e,parameters:updateSetupParameters(p,s.setup),result:null,staleReason:null};
  }),entries,targets);
  calculating=true;
  try{
   for(const [i,id] of targets.entries()){
    check(key);
    const index=working.findIndex(e=>e.id===id),entry=working[index];
    if(usesMachiningDependencies(entry.parameters)){
     const prior=working.slice(0,index);
     checkStockSequence(prior,history);
     requireDraft(prior.length||history?.previous.length||!entry.parameters.restMachining,'stockMissing');
    }
    const p=withPreviousPlanarHeight(structuredClone(entry.parameters),working,id);
    const result=await execute({id,p,entries:working,index:i,total:targets.length});
    check(key);
    requireDraft(Array.isArray(result?.paths)&&result.paths.length&&result.paths.every(row=>
     Array.isArray(row)&&row.length&&row.every(point=>Number.isFinite(point?.[0])&&Number.isFinite(point[1])&&Number.isFinite(point[2]))),'CALCULATION_FAILED');
    markSetupResult(result,history,working,id);
    working[index]={...entry,result,staleReason:null,needsAreaReview:false};
    checkStockSequence(working.slice(0,index+1),history,working.slice(0,index+1).filter(e=>e.result));
   }
   entries=working;
   draftRevision++;
   return ticket();
  }finally{calculating=false;}
 }
 function close(){closed=true;base=entries=context=null;}
 function discard(key){
  requireDraft(!closed&&key?.draftId===draftId&&key.draftRevision===draftRevision,'DRAFT_CONFLICT');
  close();
 }
 function apply(key){
  requireDraft(!calculating&&draftRevision>0,'DRAFT_CONFLICT');
  const impact=summary(key);
  const next=entries;
  const s=check(key);
  checkStockSequence(next,assistedStockHistory(s),next.filter(e=>e.result));
  authorized();
  close();
  // The host publishes synchronously, after all preparation and before any
  // view updates. Never retry a consumed ticket after a host error.
  return publish(next,impact);
 }
 const s=resolve();
 base={identity:s.identity,model:s.model,originalModel:s.originalModel,triangles:s.model.triangles,stepData:s.source?.step?.data,entries:s.entries,
  refs:s.entries.map(entry=>({entry,id:entry.id,result:entry.result,parameters:entry.parameters,review:entry.needsAreaReview}))};
 context=stamp(s);entries=s.entries;
 return {ticket:ticket(),propose,calculate,summary,apply,discard};
}
