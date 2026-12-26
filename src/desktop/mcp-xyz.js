import {createProjectDraft} from '../application/project-draft.js';
import {requireInput} from '../application/input-resources.js';
import {inspectTravel} from '../application/local-output.js';
import {dxfPaths,dxfStockModel} from '../importers/dxf.js';
import {validateMachineProfile} from '../machines/machine-profile.js';
import {installedPlugins,pluginSupervisor} from '../plugins/plugin-runtime.js';
import {pluginRegistry} from '../plugins/plugin-registry.js';
import {acceptCuts,currentJob,cutContract,cutterFields,matchesCalculation,prepareCuts,rectangleSelection} from '../plugins/plugin-cuts.js';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const current=value=>requireInput(value,'REVISION_CONFLICT');

// Only match an explicit host pin against signed data from the editor registry.
// No plugin action runs on discovery. A catalog lease binds hidden/disabled
// changes as well as updates, even when the version strings are unchanged.
export async function discoverCandidates(ports,qualifications,client,uuid){
 const catalog=installedPlugins(),registry=pluginRegistry(await catalog.presentation(),'en');
 const offers=[],records=qualifications();
 if(records.length>8)return [];
 for(const record of records){
  const {calculation:c,generation,signal}=record;
  const command=registry.commands.get(c.packageId+':'+c.action);
  if(!command||command.operation?.family!=='xyz'||command.generation!==generation||
   command.identity!==c.identity||!(signal instanceof AbortSignal)||signal.aborted)continue;
  try{
   const lease=await catalog.lease(command.token,command.id,command.action);
   if(lease.edition!=='desktop')continue;
   const contract=cutContract(command,lease,ports.xyzCandidate.context());
   if(!matchesCalculation(contract,c))continue;
   const offer=createOffer({ports,qualifications,client,uuid,command,lease,contract,record});
   offers.push(offer);
  }catch{} // Ineligible local setup, mismatched approval or unavailable package.
 }
 return offers;
}

function createOffer({ports,qualifications,client,uuid,command,lease,contract,record}){
 const {read,engine,context}=ports.xyzCandidate;
 const {generation,signal,cutter:approved}=record,cutter=structuredClone(approved);
 current(Object.keys(cutter).length===Object.keys(cutterFields).length&&
  Object.keys(cutterFields).every(key=>Object.hasOwn(cutter,key)&&Number.isFinite(cutter[key])));
 const projectId=ports.activeProjectId(),base=ports.state(projectId);
 const {setupId,revision:baseRevision}=base;
 const drawing=base.model.dxf;
 current(drawing?.segments.length===8);
 const view={drawing,paths:dxfPaths(drawing),size:dxfStockModel(drawing).size};
 const [outer,island]=rectangleSelection(view);
 const {operation:op}=contract,operation=command.id+':'+op.id,catalogVersion=uuid();
 const defaults={},properties={};
 for(const [key,{min,max,initial}] of Object.entries(op.strategy.parameters)){
  defaults[key]=initial;
  properties[key]={type:'number',minimum:min,maximum:max,multipleOf:.001,description:'mm'};
 }
 const description={operation,catalogVersion,projectId,setupId,baseRevision,generation,packageId:command.id,
  version:command.version,algorithm:op.algorithm,schema:op.schema,mode:'xyz',unit:'mm',geometry:'dxf-rectangle-island',
  tool:'flat',executor:'plugin',effects:['propose','calculate'],softwareOnly:true,physicalApproval:false,nc:false};
 const fence=createProjectDraft({state:ports.state,uuid},{projectId,setupId,expectedRevision:baseRevision},client);
 let stale=false;
 function capture(){
  current(!stale&&client.valid()&&client.scope==='prepare'&&client.allowChanges===true&&
   !signal.aborted&&!lease.signal.aborted&&ports.activeProjectId()===projectId&&!ports.busy());
  const approvals=qualifications().filter(row=>row.calculation.packageId===command.id&&row.calculation.action===command.action);
  current(approvals.length===1&&approvals[0].signal===signal&&approvals[0].generation===generation&&
   matchesCalculation(contract,approvals[0].calculation)&&same(approvals[0].cutter,cutter));
  fence.summary(fence.ticket);
  const state=ports.state(projectId,setupId),local=read(),target=context();
  current(state.active&&state.activeSetupId===setupId&&!state.rotary&&!state.assembly&&!state.assisted&&
   !state.model.assemblyParts&&!state.stockHistory&&!state.entries.length&&!state.setups?.some(row=>row.externalOperation)&&
   local.id===projectId&&local.setupId===setupId&&local.model===state.model&&local.identity===state.identity&&
   same(local.machine,state.machine)&&same(local.fixtures,state.fixtures)&&same(target,contract.context)&&
   target.projectId===projectId&&target.setupId===setupId&&local.revision===target.revision);
  return local;
 }
 function prepare(parameters){
  return prepareCuts(engine,contract,capture(),view,{...cutter,outer:outer.id,island:island.id,...parameters});
 }
 validateMachineProfile(base.machine);
 const pin=prepare(defaults);
 function live(){
  try{currentJob(pin,capture());return true;}
  catch{stale=true;return false;}
 }
 async function refresh(){
  if(!live())return;
  try{await lease.assertCurrent();}catch{stale=true;}
 }
 function begin(args){
  current(live()&&args.projectId===projectId&&args.setupId===setupId&&args.expectedRevision===baseRevision);
  return candidateDraft({client,uuid,engine,context,command,signal,prepare,live,refresh,description,properties,defaults,cutter,machine:base.machine});
 }
 return {description,current:live,refresh,begin};
}

// Private one-operation transaction. There is no publication, post, save,
// simulation, stock transfer or assisted release port on this draft.
function candidateDraft({client,uuid,engine,context,command,signal,prepare,live,refresh,description,properties,defaults,cutter,machine}){
 const {operation,catalogVersion,projectId,setupId,baseRevision}=description;
 const id=uuid(),selectionRef=uuid(),operationIds=[1];
 let revision=0,plan,closed=false;
 const valid=()=>!closed&&live();
 const summary=()=>({draftId:id,projectId,setupId,baseRevision,draftRevision:revision,candidate:operation,catalogVersion,
  softwareOnly:true,physicalApproval:false,nc:false});
 function describe(){
  return {...summary(),planId:plan.id,operationIds,parameters:plan.parameters,validated:plan.validated,
   applied:revision===1,calculated:!!plan.result};
 }
 function calculate(args,transport){
  const p=plan;
  const guard=()=>current(valid()&&p===plan&&revision===1);
  return client.jobs.start(args,transport,guard,async(abort,phase)=>{
   const supervisor=pluginSupervisor(()=>{guard();return context();});
   const stop=()=>supervisor.cancel();
   signal.addEventListener('abort',stop);
   abort.addEventListener('abort',stop);
   try{
    phase('checking');
    await refresh();
    phase('calculating');
    const {token,id,action}=command;
    const batch=await supervisor.run({token,id,action,input:p.job.input});
    phase('checking_motion');
    const result=acceptCuts(engine,p.job,batch);
    inspectTravel(result,{machine});
    await refresh();
    guard();
    return result;
   }catch{
    guard();
    requireInput(false,'CALCULATION_FAILED');
   }finally{
    abort.removeEventListener('abort',stop);
    signal.removeEventListener('abort',stop);
   }
  },result=>{
   guard();
   p.result=result;
   return {...describe(),toolpathId:uuid(),paths:result.paths.length,softwareOnly:true};
  });
 }
 function execute(name,args,transport){
  current(args.expectedRevision===revision);
  if(name==='discard_draft'){
   current(args.baseRevision===baseRevision);
   closed=true;plan=null;
   client.jobs.discard(id);client.drafts.delete(id);
   return {draftId:id,draftRevision:revision,discarded:true};
  }
  current(valid());
  if(name==='get_project')return {...summary(),...(args.fields.includes('operations')?{operations:revision?[describe()]:[]}:{})};
  if(name==='validate_plan'){
   requireInput(plan&&args.planId===plan.id,'PLAN_NOT_FOUND');
   plan.validated=true;
   return {...describe(),valid:true,errors:[]};
  }
  requireInput(args.catalogVersion===catalogVersion,'RESOURCE_MISMATCH');
  if(name==='get_operation_schema'){
   requireInput(args.operation===operation,'INVALID_SELECTION');
   return {...description,...summary(),selectionRef,cutter,defaults,
    parameters:{type:'object',properties,required:['pitch','depth'],additionalProperties:false}};
  }
  if(name==='propose_plan'){
   requireInput(!revision&&args.operations.length===1,'INVALID_SEQUENCE');
   const [row]=args.operations;
   requireInput(row.operation===operation&&row.selectionRef===selectionRef,'INVALID_SELECTION');
   const {pitch,depth}=row.parameters,parameters={pitch,depth};
   let job;
   try{job=prepare(parameters);}catch{requireInput(false,'INVALID_ARGUMENT');}
   plan={id:uuid(),job,parameters,validated:false};
   return describe();
  }
  requireInput(plan&&args.planId===plan.id,'PLAN_NOT_FOUND');
  requireInput(plan.validated,'VALIDATION_REQUIRED');
  requireInput(same(args.operationIds,operationIds),'INVALID_SEQUENCE');
  if(name==='apply_plan'){
   requireInput(!revision,'INVALID_SEQUENCE');
   revision++;
   return describe();
  }
  requireInput(name==='calculate_operations'&&revision&&!plan.result,'INVALID_SEQUENCE');
  return calculate(args,transport);
 }
 return {id,summary,execute,candidate:{current:valid,refresh}};
}
