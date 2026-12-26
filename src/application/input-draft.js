import {createReleaseHost} from './plate-release.js';
import {createPlatePlanner} from './plate-plan.js';
import {createPlateBudget,plateLimits} from './plate-comparison.js';
import {createProjectDraft} from './project-draft.js';
import {createInputJobs,inputFailure} from './input-jobs.js';
import {draftSummary,linkedIdentity,preparationPending,prepareChange,scopedProject} from './input-setup.js';
import {inputFrame,resolveInputSelection} from './input-geometry.js';
import {libraryPage,localCatalog,requireInput} from './input-resources.js';
import {modelFileFormat,MODEL_MAX_BYTES} from '../importers/model-import.js';

const lifetime=30*60*1000;
const canonical=value=>JSON.stringify(value,(_,item)=>item&&typeof item==='object'&&!Array.isArray(item)?
 Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
const safeId=value=>typeof value==='string'&&/^[A-Za-z0-9_.:-]{1,100}$/.test(value);
const defaultSetup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+'};

async function importInput(ports,base,args,modelId,signal,phase){
 const {sourceRef,format,unit,bodyId,projectId,draftId}=args;
 const link=sourceRef==='linked-body'?linkedIdentity(base.source):null;
 phase('local-consent');
 const grant=await ports.pickModel({projectId,draftId,format,unit,linked:link,signal});
 requireInput(grant,'FILE_NOT_APPROVED');
 phase('reading',0,3);
 const profile=structuredClone(grant.profile);
 const machineStamp=profile&&canonical(ports.libraries().machines.find(m=>m.id===profile.machineId));
 const input={modelId,format,unit,bodyId};
 if(link)input.linked={source:base.source,originalModel:base.originalModel};
 else{
  const file=grant.file;
  requireInput(file?.size>0&&file.size<=MODEL_MAX_BYTES&&modelFileFormat(file.name)===format,'INVALID_GEOMETRY');
  input.buffer=await file.arrayBuffer();
  requireInput(input.buffer.byteLength===file.size,'INVALID_GEOMETRY');
  phase('converting',1,3);
  if(format==='step')input.mesh=await ports.importCAD(input.buffer,signal);
 }
 phase('checking',2,3);
 const value=await ports.runInput('import',input,signal);
 return {...value,profile,machineStamp,needsInput:format==='stl'};
}

function begin(ports,client,args,uuid){
 const {projectId,setupId,expectedRevision:baseRevision,newProject=false}=args;
 const base=ports.state(projectId,setupId);
 requireInput(base?.active&&base.setupId===setupId&&base.activeSetupId===setupId&&base.revision===baseRevision,'REVISION_CONFLICT');
 requireInput(!base.rotary&&!base.assembly&&!base.model.dxf&&!base.model.assemblyParts&&!base.stockHistory,'UNSUPPORTED_SETUP');
 const fence=createProjectDraft({state:ports.state,uuid},args,client);
 const id=fence.ticket.draftId;
 let closed=false;
 function close(){closed=true;client.drafts.delete(id);fence.discard(fence.ticket);}
 const state={id:projectId,setupId,activeSetupId:setupId,revision:0,identity:{},rotation:[0,0,0],workOffset:'G54',
  metadata:null,fixtureRevision:0,fixtures:[],entries:[],frame:null};
 if(!newProject){
  state.entries=base.entries.map(({id,name,parameters,toolNumber,selected,needsAreaReview})=>({id,name,toolNumber,selected,needsAreaReview,
   parameters:structuredClone(parameters),result:null}));
  state.fixtures=structuredClone(base.fixtures??[]);
  const receivedKind=base.source?.step?'step':['iges','obj','image'].includes(base.source?.format)?base.source.format:'stl';
  if(base.source)Object.assign(state,{model:base.model,originalModel:base.originalModel,source:base.source,setup:structuredClone(base.setup),
   rotation:base.rotation.slice(),workOffset:base.workOffset,frame:inputFrame(base),modelRevision:0,
   metadata:{modelId:uuid(),sourceKind:base.source.solidcraft||base.source.solidcraftOrigin?'solidcraft':receivedKind,
    receivedKind,linked:linkedIdentity(base.source),alerts:['LOCAL_PROFILE_REQUIRED']}});
 }
 const baseEntries=state.entries.length;
 function check(revision){
  requireInput(!closed&&client.valid(),'REQUEST_EXPIRED');
  requireInput(state.revision===revision,'REVISION_CONFLICT');
  fence.summary(fence.ticket);
  requireInput(ports.activeProjectId?ports.activeProjectId()===projectId:base.active,'REVISION_CONFLICT');
  requireInput(!ports.busy(),'APP_BUSY');
  if(state.catalog){
   const machines=ports.libraries().machines.filter(row=>row.id===state.catalog.machine.id);
   requireInput(machines.length===1&&canonical(machines[0])===state.machineStamp,'REVISION_CONFLICT');
  }
 }
 check(0);
 const planner=createPlatePlanner({state,base,newProject,baseRevision,client,ports,uuid,check,close});
 function change(patch,name,expectedRevision){
  const entries=state.entries.map(row=>({...row,result:null,needsAreaReview:row.needsAreaReview||name==='import_model'||
   name==='update_setup'&&!sameRotation(state.rotation,patch.rotation)}));
  check(expectedRevision);
  planner.reset();
  Object.assign(state,patch,{entries:baseEntries?entries:[],revision:expectedRevision+1,analysis:null});
  return {...draftSummary({state,id,baseRevision},['pending',...({
   import_model:['model','setup'],set_resources:['resources'],update_setup:['stock','setup'],set_fixtures:['fixtures']
  })[name]]),invalidated:entries.map(row=>row.id)};
 }
 function sameRotation(a,b){return a.every((v,i)=>v===b[i]);}
 function imported({profile,machineStamp,source,originalModel,metadata},revision){
  const machines=ports.libraries().machines;
  const catalog=localCatalog(profile,machines,uuid());
  requireInput(!catalog||machineStamp===canonical(machines.find(m=>m.id===catalog.machine.id)),'REVISION_CONFLICT');
  const setup={...defaultSetup},frame=inputFrame({originalModel,model:originalModel,setup});
  return change({model:originalModel,originalModel,metadata,source,setup,frame,catalog,machineStamp,modelRevision:revision+1,
   rotation:[0,0,0],workOffset:'G54',fixtures:[],fixtureRevision:state.fixtureRevision+1,setupEdited:false,fixturesEdited:false,
   resources:null,fabrication:null,machine:null,postProcessor:null},'import_model',revision);
 }
 function analyze(args,context){
  const {expectedRevision:revision}=args;
  requireInput(state.metadata?.modelId===args.modelId&&state.modelRevision>0,'MODEL_REQUIRED');
  const {model,originalModel,metadata,rotation,setup,source,workOffset}=state;
  const pending=preparationPending(state);
  const input={id:projectId,setupId,activeSetupId:setupId,identity:{},revision,model,originalModel,metadata,rotation,setup,source,workOffset,pending};
  return client.jobs.start(args,context,()=>check(revision),async(signal,phase)=>{
   phase('recognition');
   const analysis=await ports.runInput('analyze',input,signal);
   return {...analysis,needsInput:analysis.pending.length>0};
  },analysis=>{
   const sourceRef={modelId:metadata.modelId,modelRevision:state.modelRevision,setupId,bodyId:metadata.bodyId,revision,
    kind:metadata.sourceKind,receivedKind:metadata.receivedKind,sourceRevision:metadata.sourceRevision??null};
   analysis.features=analysis.features.map((feature,index)=>{
    const old=state.analysis?.features[index];
    const reuse=old&&old.kind===feature.kind&&canonical(old.parameters)===canonical(feature.parameters);
    return {...feature,sourceRef,featureId:reuse?old.featureId:uuid(),selectionRef:analysis.needsInput?null:reuse?old.selectionRef:uuid(),
     status:analysis.needsInput?'review':'identified',blockers:analysis.pending,measuredResidualMm:null,alternatives:[]};
   });
   check(revision);
   planner.reset();
   if(!baseEntries)state.entries=[];
   state.analysis=analysis;
   return {draftRevision:revision,modelId:metadata.modelId,pending:analysis.pending,count:analysis.features.length};
  });
 }
 function execute(name,args,context){
  const {expectedRevision:revision}=args;
  if(name==='discard_draft'){
   requireInput(revision===state.revision&&args.baseRevision===baseRevision,'REVISION_CONFLICT');
   client.jobs.discard(id);close();
   return {draftId:id,draftRevision:revision,discarded:true};
  }
  check(revision);
  if(['get_operation_schema','propose_plan','validate_plan','apply_plan','calculate_operations','simulate_plan','get_report','commit_draft'].includes(name))
   return planner.execute(name,args,context);
  if(name==='get_project')return draftSummary({state,id,baseRevision},args.fields);
  if(name==='get_libraries')return libraryPage(state.catalog,args);
  if(name==='list_features'){
   requireInput(state.analysis&&state.metadata.modelId===args.modelId,'ANALYSIS_REQUIRED');
   const {cursor=0,limit=50,kind}=args;
   const rows=state.analysis.features.filter(row=>!kind||row.kind===kind);
   requireInput(cursor<=rows.length,'INVALID_ARGUMENT');
   return {draftRevision:revision,modelId:args.modelId,total:rows.length,items:rows.slice(cursor,cursor+limit),
    nextCursor:cursor+limit<rows.length?cursor+limit:null,pending:state.analysis.pending};
  }
  if(name==='import_model'){
   requireInput(args.mode==='replace'||!state.metadata,'MODEL_EXISTS');
   const linked=args.sourceRef==='linked-body';
   requireInput(linked?linkedIdentity(base.source)?.bodyId===args.bodyId&&!!args.bodyId&&
    (base.source.step?'step':'stl')===args.format:args.bodyId===undefined||args.format==='step'&&/^#\d+$/.test(args.bodyId),'UNSUPPORTED_BODY');
   return client.jobs.start(args,context,()=>check(revision),(signal,phase)=>importInput(ports,base,args,uuid(),signal,phase),value=>imported(value,revision));
  }
  if(name==='analyze_geometry'){
   requireInput(baseEntries||!state.entries.length,'INVALID_SEQUENCE');
   return analyze(args,context);
  }
  return change(prepareChange(state,name,args),name,revision);
 }
 // Trusted, synchronous consumer only. Neither source data nor a resolver
 // is ever a tool result. Recheck the live base before each native resolution.
 function handoff(revision,consume){
  check(revision);
  const analysis=state.analysis;
  requireInput(analysis&&!analysis.pending.length&&!preparationPending(state).length,'ANALYSIS_REQUIRED');
  const valid=()=>{check(revision);return state.analysis===analysis;};
  return consume(structuredClone({...state,analysis:undefined}),{newProject,baseRevision,valid,
   resolve:(strategy,request)=>resolveInputSelection(state,analysis,strategy,request,valid)});
 }
 return {id,execute,handoff,summary:()=>({...draftSummary({state,id,baseRevision},['pending','model']),newProject})};
}

export function createInputDraftHost(ports,{jobs,now,uuid}){
 const clients=new Map();
 function prune(){
  for(const c of clients.values())if(!c.valid())c.close();
 }
 function negotiate({scope},context){
  const {session,owner,generation,signal,allowChanges,sessionExpiresAt}=context;
  requireInput(session&&typeof session==='object'&&Number.isSafeInteger(owner)&&owner>0&&Number.isSafeInteger(generation)&&generation>0&&
   signal&&!signal.aborted&&Number.isSafeInteger(sessionExpiresAt)&&sessionExpiresAt>now(),'REQUEST_EXPIRED');
  let c=clients.get(owner);
  if(!c){
   requireInput(clients.size<64,'LIMIT_REACHED');
   const expiresAt=Math.min(sessionExpiresAt,now()+lifetime),life=new AbortController();
   const valid=()=>!signal.aborted&&!life.signal.aborted&&now()<expiresAt;
   const close=()=>{clearTimeout(timer);signal.removeEventListener('abort',close);life.abort();clients.delete(owner);};
   const timer=setTimeout(close,expiresAt-now());timer.unref?.();signal.addEventListener('abort',close,{once:true});
   c={session,owner,generation,signal,policyId:uuid(),expiresAt,allowChanges,scope:scope==='prepare'&&allowChanges?'prepare':'read',
    valid,close,intents:new Map(),drafts:new Map(),jobs:createInputJobs({jobs,uuid,now,signal:life.signal,expiresAt})};
   c.releases=createReleaseHost(ports,c,{uuid,now,signal:life.signal});
   c.plateBudget=createPlateBudget();
   clients.set(owner,c);
  }
  authorize(c,context);
  requireInput(c.scope===(scope==='prepare'&&allowChanges?'prepare':'read'),'POLICY_DENIED');
  const capabilities={contractVersion:2,edition:'desktop',scope:c.scope,policyId:c.policyId,expiresAt:c.expiresAt,
   permissions:{read:true,draft:c.scope==='prepare',liveWrite:false,nc:false,physicalApproval:false},
   pilot:{id:'P01',releaseReview:c.scope==='prepare',releasePosts:['mach3'],localCommit:c.scope==='prepare',assistedRelease:false,order:['contours2d','drill'],regions:5,
    simulation:c.scope==='prepare',reportSections:['summary','operations','regions','contacts','checks'],
    comparison:c.scope==='prepare'?{...plateLimits,parameter:'drillOrder',analyticalOnly:true}:false},
   formats:{step:'single-body',stl:'diagnostic-mm-or-in'},operations:['contours2d','drill'],access:['+Z'],workOffsets:['G54'],
   checks:['body','scale','mesh','topology','stock','origin','support'],tasks:false,jobPolling:true,
   limits:{maxBytes:MODEL_MAX_BYTES,maxTriangles:250000,maxDrafts:2,maxIntents:128,maxJobs:32,jobTimeoutMs:120000,replayUntil:c.expiresAt}};
  if(c.scope!=='prepare'||!ports.discoverXYZ)return {...capabilities,candidates:[]};
  return ports.discoverXYZ(c).catch(()=>[]).then(offers=>{
   authorize(c,context);
   c.offers=offers.filter(offer=>offer.current());
   return {...capabilities,candidates:c.offers.map(offer=>offer.description)};
  });
 }
 function authorize(c,context){
  requireInput(c&&c.valid()&&c.session===context.session&&c.owner===context.owner&&c.generation===context.generation&&c.signal===context.signal&&
   c.allowChanges===context.allowChanges&&context.isCurrent?.()!==false,'NEGOTIATION_REQUIRED');
 }
 function dispatch(name,args,context){
  prune();
  requireInput(args.contractVersion===2,'UNSUPPORTED_VERSION');
  if(name==='get_capabilities')return negotiate(args,context);
  const c=clients.get(context.owner);authorize(c,context);
  requireInput(safeId(args.projectId)&&safeId(args.setupId),'INVALID_ARGUMENT');
  const draft=c.drafts.get(args.draftId);
  const offer=name==='begin_draft'&&args.candidate?
   c.offers?.find(o=>o.description.catalogVersion===args.catalogVersion&&o.description.operation===args.candidate):null;
  const replayId=c.intents.get(args.intentId)?.candidateDraftId;
  const candidate=draft?.candidate??c.drafts.get(replayId)?.candidate??offer;
  if(candidate&&!['discard_draft','cancel_job'].includes(name)){
   return candidate.refresh().then(()=>{
    authorize(c,context);
    if(name!=='get_job')requireInput(candidate.current(),'REVISION_CONFLICT');
    return execute(c,name,args,context,offer);
   });
  }
  return execute(c,name,args,context,offer);
 }
 function execute(c,name,args,context,offer){
  if(name==='get_project'&&!args.draftId)return structuredClone(scopedProject(ports,args,()=>c.valid()&&context.isCurrent?.()!==false));
  if(name==='get_job'){
   const job=c.jobs.get(args);
   if(job.state==='succeeded'&&job.result?.candidate&&!c.drafts.get(args.draftId)?.candidate?.current()){
    delete job.result;
    return {...job,state:'stale',error:inputFailure({code:'REVISION_CONFLICT'},job.expectedRevision,job.draftId)};
   }
   return c.releases.refresh(job);
  }
  if(name==='list_posts')return c.releases.list(args);
  const draft=c.drafts.get(args.draftId);
  if(['get_project','list_features','get_libraries','get_operation_schema','validate_plan','get_report'].includes(name)){
   requireInput(draft?.matches(args),'DRAFT_NOT_FOUND');return structuredClone(draft.execute(name,args,context));
  }
  requireInput(c.scope==='prepare'&&args.policyId===c.policyId&&safeId(args.intentId),'POLICY_DENIED');
  const signature=canonical([name,args]),prior=c.intents.get(args.intentId);
  if(prior){
   requireInput(prior.signature===signature,'INTENT_CONFLICT');
   if(prior.error)throw prior.error;
   if(prior.candidateDraftId)requireInput(c.drafts.get(prior.candidateDraftId)?.candidate?.current(),'REVISION_CONFLICT');
   return structuredClone(prior.value);
  }
  if(name==='import_model')requireInput(args.format==='step'?args.unit===undefined:
   args.sourceRef==='linked-body'?args.unit==='mm':!!args.unit,'SCALE_MISMATCH');
  requireInput(c.intents.size<128,'LIMIT_REACHED');
  const entry={signature};c.intents.set(args.intentId,entry);
  try{
   if(name==='prepare_release')entry.value=c.releases.prepare(args,context);
   else if(name==='cancel_job'&&c.releases.owns(args.jobId)){
    entry.value=c.jobs.cancel(args);
    c.releases.revoke(args.jobId);
   }else if(name==='begin_draft'){
    requireInput(c.drafts.size<2&&[...clients.values()].reduce((n,row)=>n+row.drafts.size,0)<4,'LIMIT_REACHED');
    if(args.candidate)requireInput(offer&&c.offers.includes(offer),'POLICY_DENIED');
    const d=offer?offer.begin(args):begin(ports,c,args,uuid);
    if(d.candidate)entry.candidateDraftId=d.id;
    const {projectId,setupId}=args;
    d.matches=target=>target.projectId===projectId&&target.setupId===setupId;
    c.drafts.set(d.id,d);
    entry.value={...d.summary(),policyId:c.policyId,expiresAt:c.expiresAt};
   }else{
    requireInput(draft?.matches(args),'DRAFT_NOT_FOUND');
    if(draft.candidate&&!['cancel_job','discard_draft'].includes(name))entry.candidateDraftId=draft.id;
    entry.value=name==='cancel_job'?c.jobs.cancel(args):draft.execute(name,args,context);
   }
   return structuredClone(entry.value);
  }catch(error){entry.error={code:error?.code};throw error;}
 }
 function handoff(args,context,consume){
  const c=clients.get(context.owner);authorize(c,context);
  const d=c.drafts.get(args.draftId);
  requireInput(c.scope==='prepare'&&args.policyId===c.policyId&&d?.matches(args),'POLICY_DENIED');
  requireInput(!d.candidate,'POLICY_DENIED');
  return d.handoff(args.expectedRevision,consume);
 }
 return {dispatch,handoff,negotiated:context=>clients.get(context.owner)?.valid()===true};
}
