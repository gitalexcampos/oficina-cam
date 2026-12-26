import {requireInput} from './input-resources.js';
import {localOutputStamp} from './local-output.js';
import {sealProgram,startLocalReview} from './local-release.js';

const dialect='P01-Mach3-v1',duration=5*60*1000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const known=new Set(('OUTPUT_CHANGED APP_BUSY PATHS_REQUIRED STALE_FIXTURE_PATH STALE_MACHINE_HOLDER '+
 'STALE_ALGORITHM TRAVEL_EXCEEDED SIMULATION_LIMIT SIMULATION_FAILED UNSUPPORTED_GEOMETRY POST_FAILED '+
 'POST_PROFILE POST_POCKET POST_HOLES POST_LIMIT POST_INSTRUCTION POST_SEQUENCE POST_MOTION POST_ARC POST_MODAL '+
 'POST_OFFSET POST_TOOL POST_RAPID POST_RETRACT POST_DIVERGENCE POST_FEED POST_SPINDLE POST_DWELL POST_BLOCK '+
 'POST_END POST_OPTIONS POST_SETUP POST_SOURCE POST_SAFETY STEP_UNVERIFIED SETUP_UNVERIFIED TOOL_LABEL_UNVERIFIED '+
 'TOOL_UNVERIFIED PRESET_UNVERIFIED ALGORITHM_UNVERIFIED DWELL_UNIT_UNVERIFIED TIP_ZERO_UNVERIFIED SPINDLE_RANGE '+
 'INITIAL_TOOL INITIAL_APPROACH INITIAL_POSITION TOOL_CHANGE_MOTION RESUME_POSITION FINAL_RETURN CONTACT GOUGE RESIDUAL_STOCK').split(' '));

// A detached, minimal worker message. No editor functions, handles, file
// contents, mesh copies or authority. P01 has no upstream stock or other setup.
function sourceStamp({step,...source}){
 return JSON.stringify({...source,step:{...step,data:undefined}});
}
function workerInput(s,binding){
 const {id,setupId,revision,activeSetupId,setups,rotation,setup,machine,entries,workOffset,options,units,
  postProcessor,appVersion,uiLanguage,fixtures,toolNumber,operationName,model,source}=s;
 return {id,setupId,revision,activeSetupId,setups:setups?.map(({id,workOffset})=>({id,workOffset})),
  rotation,setup,machine,entries,workOffset,options,units,postProcessor,appVersion,uiLanguage,fixtures,toolNumber,operationName,
  model:{size:model.size,orientation:model.orientation},source:{format:source.format,step:!!source.step},
  metadata:binding.metadata,fabrication:binding.fabrication,assisted:true};
}

function findings(report,pending){
 requireInput(Array.isArray(report?.issues)&&report.issues.length<=512&&typeof report.matched==='boolean','RELEASE_FAILED');
 return report.issues.map(({code,line,operationId})=>{
  requireInput((known.has(code)||pending.includes(code))&&Number.isSafeInteger(line)&&line>0&&line<=1000000&&
   (operationId===1||operationId===2),'RELEASE_FAILED');
  return {code,line,operationId};
 });
}

export function createReleaseHost(ports,client,{uuid,now,signal}){
 // Switching tabs advances documentGeneration. Only the last incorporated
 // document of this owner can still be current. Keep at most one review.
 let binding,active;
 const owned=new Set();
 function bind({projectId,setupId,revision},{draftId,planId},state,p,document){
  active?.review.revoke();binding=null;
  const s=ports.releaseState();
  requireInput(s.assisted&&s.id===projectId&&s.setupId===setupId&&s.revision===revision&&s.entries===state.entries&&
   s.model===state.model&&s.source===document.source&&s.originalModel===state.originalModel&&s.source.step?.data&&
   s.workOffset==='G54'&&s.postProcessor==='mach3'&&!s.rotary&&!s.model.dxf&&!s.model.assemblyParts&&
   s.setups?.length===1&&!s.setups[0].stockFrom,'RELEASE_UNAVAILABLE');
  const receipt=p.evidence?.receipt;
  if(receipt)requireInput(receipt.draftId===draftId&&receipt.planId===planId&&receipt.policyId===client.policyId&&
   receipt.draftRevision===state.revision&&receipt.modelId===state.metadata.modelId&&receipt.catalogVersion===state.catalog.version&&
   same(receipt.toolpathIds,p.reports.map(row=>row.toolpathId)),'REPORT_NOT_FOUND');
  const {metadata,fabrication,resources}=structuredClone({metadata:state.metadata,fabrication:state.fabrication,resources:state.resources});
  const page=section=>receipt&&p.evidence.page({reportId:receipt.reportId,section}).items;
  binding={projectId,setupId,revision,draftId,planId,receipt,metadata,fabrication,resources,
   summary:page('summary')?.[0],checks:page('checks'),machine:JSON.stringify(ports.libraries().machines.filter(m=>m.id===resources.machineId)),
   stamp:localOutputStamp(s),step:s.source.step.data,source:sourceStamp(s.source),entries:JSON.stringify(s.entries),
   policyId:client.policyId,generation:client.generation,owner:client.owner,session:client.session};
 }
 function read(b){
  requireInput(client.valid()&&!signal.aborted,'REQUEST_EXPIRED');
  const s=ports.releaseState();
  requireInput(b===binding&&s.assisted&&s.id===b.projectId&&s.setupId===b.setupId&&s.revision===b.revision&&
   s.activeSetupId===s.setupId&&!s.pendingEdits&&!s.busy&&!ports.busy()&&s.source?.step?.data===b.step&&
   client.allowChanges&&client.scope==='prepare'&&client.policyId===b.policyId&&client.owner===b.owner&&
   client.generation===b.generation&&client.session===b.session&&sourceStamp(s.source)===b.source&&
   localOutputStamp(s)===b.stamp&&JSON.stringify(s.entries)===b.entries&&
   JSON.stringify(ports.libraries().machines.filter(m=>m.id===b.resources.machineId))===b.machine,'REVISION_CONFLICT');
  return s;
 }
 function target(args){
  const b=binding;
  requireInput(b&&client.scope==='prepare'&&['projectId','setupId','draftId','planId'].every(k=>b[k]===args[k]),'RELEASE_UNAVAILABLE');
  requireInput(b.revision===args.expectedRevision,'REVISION_CONFLICT');
  read(b);
  return b;
 }
 function list(args){
  const b=target(args);
  return {revision:b.revision,items:[{postId:'mach3',version:dialect,unit:'mm',workOffset:'G54',operationIds:[1,2],
   compatible:true,blockers:b.receipt?.pending.slice()??['REPORT_REQUIRED']}],nc:false};
 }
 function prepare(args,context){
  const b=target(args);
  requireInput(args.postId==='mach3'&&same(args.operationIds,[1,2]),'INVALID_SEQUENCE');
  requireInput(b.receipt&&args.reportId===b.receipt.reportId,'REPORT_NOT_FOUND');
  const check=()=>read(b);
  const job=client.jobs.start(args,context,check,async(signal,phase)=>{
   phase('preflight',0,5);
   const input=workerInput(check(),b);
   const {report,complete,text}=await ports.runInput('release',input,signal,phase);
   phase('sealing',5,5);
   const issues=findings(report,b.receipt.pending);
   requireInput(report.matched?report.examinedSegments===b.summary.examinedSegments&&report.segmentCount===b.summary.segments:
    issues.length>0&&!text,'RELEASE_FAILED');
   const seal=report.matched?await sealProgram(text):null;
   const blockers=[...new Set([...b.receipt.pending,...issues.map(i=>i.code)])];
   if(complete!==true||b.receipt.complete!==true||!seal)blockers.push('INCOMPLETE_EVIDENCE');
   return {issues,seal,blockers};
  },({issues,seal,blockers})=>{
   const s=check();
   const expiresAt=Math.min(client.expiresAt,now()+duration);
   const receipt={releaseId:uuid(),status:blockers.length?'blocked':'awaiting_operator',findings:issues,blockers,expiresAt,nc:false};
   const {projectId,setupId,revision,planId,resources,metadata,fabrication,summary,checks}=b;
   const audit={projectId,setupId,revision,planId,reportId:b.receipt.reportId,post:dialect,version:s.appVersion,
    policyId:client.policyId,catalogVersion:resources.catalogVersion,expiresAt};
   const details={audit,resources,modelId:metadata.modelId,bodyId:metadata.bodyId,fabrication,summary,checks,
    machineName:s.machine.name,modelName:s.source.name,sequence:s.entries.map(e=>e.toolNumber)};
   active?.review.revoke();
   const review=startLocalReview({ports,now,signal,check,receipt,details,seal});
   active={jobId:job.jobId,review};
   return receipt;
  });
  owned.add(job.jobId);
  return job;
 }
 function refresh(job){
  if(active?.jobId===job.jobId){
   active.review.refresh();
   return client.jobs.get(job);
  }
  return job;
 }
 return {bind,list,prepare,refresh,owns:id=>owned.has(id),revoke:id=>{if(active?.jobId===id)active.review.revoke();}};
}
