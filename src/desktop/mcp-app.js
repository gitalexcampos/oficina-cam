import {createCalculationJobs} from '../application/calculation-jobs.js';
import {applyCuttingParameters,resolveNativeOperation} from '../application/operation-resolution.js';
import {inputTools,MCP_TOOLS,MCP_STRATEGIES,MCP_SETUP_SCHEMA,mcpOperationSchema,validateMCPInput} from './mcp-schema.js';
import {parseSTL,validate,rotateModel,resolveOrigin} from '../cam/engine.js';
import {setupOffsetLines} from '../postprocessors/setup-program.js';
import {resolveOutputUnit} from '../ui/units.js';
import {createProgram,programGcodeLines,operationNames,invalidateMachiningDependencies} from '../postprocessors/program.js';
import {validateOperationParameters} from '../projects/project.js';
import {checkStockSequence,assistedStockHistory} from '../projects/configuration-work.js';
import {createProjectAccess,describeProject,projectLabel} from '../application/project-access.js';
import {defaultToolForOperation} from '../tools/tool-library.js';
import {presetProposal} from '../tools/preset-library.js';
import {updateSetupParameters,rotateOperationRegions} from '../projects/setup-update.js';
import {validateMachineProfile,machineHolderKey} from '../machines/machine-profile.js';
import {getPostProcessor} from '../postprocessors/post-processors.js';
import {validateFixtures,analyzeFixtureCollisions,assertFixtureClearance} from '../safety/fixtures.js';
import {machineHolderResultMatches} from '../machines/machine-tool.js';
import {simulationMotionSegments} from '../simulation/simulation.js';

const mcpTools=new Map(MCP_TOOLS.map(tool=>[tool.name,tool]));
const toolFields=['tool','diameter','flute','flutes','taperAngle','reach','shankDiameter','feed','plunge','rpm'];
const artifactLimit=64*1024*1024,cacheLimit=128*1024*1024,artifactLifetime=30*60*1000;
function failure(code,message){return Object.assign(Error(message),{code});}
function mcpAssert(value,code,message){if(!value)throw failure(code,message);}
function output(value){return {content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value};}
function safeFilename(name,extension){return (String(name).replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[.\s]+$/,'').slice(0,100)||'oficina-cam')+extension;}
export const describeMCPProject=describeProject;

function chosenEntries(s,args){const selected=args.operationIds===undefined?s.entries.filter(item=>item.selected!==false):s.entries.filter(item=>args.operationIds.includes(item.id));if(args.operationIds)mcpAssert(selected.length===args.operationIds.length,'OPERATION_NOT_FOUND','Unknown operation ID.');mcpAssert(selected.length,'NO_OPERATIONS','Select at least one calculated operation.');mcpAssert(selected.every(item=>item.result?.paths?.length&&!item.needsAreaReview),'PATHS_REQUIRED','Calculate the selected operations and review their geometry first.');return selected;}

// Keep the existing program and safety checks available for local parity.
// This function is deliberately outside the MCP dispatcher and artifact cache.
export function prepareLocalProgram(s,args={},language){
 mcpAssert(!s.pendingEdits,'APP_BUSY','Save or discard pending project edits before exporting.');
 // A prepared program may target an inactive tab. The active tab's busy
 // check alone cannot establish that the requested project uses XYZ only.
 mcpAssert(!s.rotary&&!s.entries.some(e=>e.result?.p?.rotaryFinish||e.parameters?.rotaryFinish||e.result?.p?.cylinderTrace||e.parameters?.cylinderTrace||e.result?.p?.rotaryAngle!==undefined||e.parameters?.rotaryAngle!==undefined),'INDEXED_POST_REQUIRED','Export rotary programs from the application with a compatible A-axis post.');
 const post=getPostProcessor(args.postProcessor??s.postProcessor??'mach3'),program=createProgram(chosenEntries(s,args)),fixtures=validateFixtures(s.fixtures),lines=[];
 const fixtureFingerprint=JSON.stringify(fixtures);
 mcpAssert(program.operations.every(({result})=>fixtures.length?result.fixtureAvoidance?.version===1&&result.fixtureFingerprint===fixtureFingerprint:!result.fixtureFingerprint||result.fixtureFingerprint===fixtureFingerprint),'STALE_FIXTURE_PATH','Fixtures changed or toolpaths were calculated without fixture avoidance. Recalculate the selected operations before exporting.');
 // Inspect this exact selection, including transfers between operations. A
 // cached per-operation check cannot establish clearance for a new program.
 mcpAssert(machineHolderResultMatches(program,s.machine),'STALE_MACHINE_HOLDER','Machine holder geometry changed. Recalculate the selected operations.');
 const fixtureCheck=fixtures.length?analyzeFixtureCollisions(program,fixtures,{segments:simulationMotionSegments(program)}):null;
 if(fixtureCheck)assertFixtureClearance(fixtureCheck);
 const outputUnit=resolveOutputUnit(s.units);
 const source=programGcodeLines(program,{postProcessor:post.id,language,outputUnit,workOffset:s.workOffset??'G54'});
 let length=0;
 for(const line of post.custom?source:setupOffsetLines(source,s.workOffset,language,post.id)){
  length+=line.length+1;
  mcpAssert(length<=artifactLimit,'EXPORT_TOO_LARGE','Use the application export dialog for this large program.');
  lines.push(line);
 }
 const text=lines.join('\n');
 mcpAssert(new TextEncoder().encode(text).length<=artifactLimit,'EXPORT_TOO_LARGE','Use the application export dialog for this large program.');
 return {text,name:safeFilename(s.name,'.'+post.extension),projectId:s.id,postProcessor:post.name,postProcessorId:post.id,outputUnit,operationIds:program.operations.map(item=>item.id),softwareOnly:true,...(fixtureCheck?{fixtureCheck}: {})};
}

const ncDenied='NC output is local only. Review and export the program in Oficina CAM.';
const artifactErrors={
 NC_ACCESS_DENIED:ncDenied,
 ARTIFACT_NOT_FOUND:'Artifact unavailable. Export the project again.',
 INVALID_OFFSET:'Use the nextOffset from the previous read.',
 INVALID_ARGUMENT:'Check the project or artifact arguments.',
 APP_BUSY:'Wait for the application to finish.',
 PROJECT_NOT_FOUND:'Unknown project. Call list_projects.',
 PROJECT_ACCESS_DENIED:'Approve this project copy locally in Oficina CAM.',
 SETUP_NOT_FOUND:'Unknown setup. Refresh the project.',
 REVISION_CONFLICT:'Project changed. Refresh the project.',
 EXPORT_TOO_LARGE:'Use the application export dialog.',
 REQUEST_EXPIRED:'Refresh the MCP connection.'
};

// UI integration is a narrow adapter. Geometry/planning/export still use the
// exact same validators and post-processor as manual programming.
export function createMCPApplication(ports,{uuid=()=>crypto.randomUUID(),now=()=>Date.now()}={}){
 let mutating=false,confirming=false,artifactGeneration=0,artifactSession,artifactPolicy;
 const jobs=ports.jobs??createCalculationJobs({uuid,now}),artifacts=new Map();
 let inputs,loading;
 function inputError(code,revision=null){
  if(inputs)return inputs.failure({code},revision);
  if(!['REQUEST_EXPIRED','UNSUPPORTED_VERSION'].includes(code))code='INVALID_ARGUMENT';
  return {code,field:code==='INVALID_ARGUMENT'?'arguments':'contractVersion',entityId:null,revision,retryable:false,
   evidenceRef:null,action:'Check the session and contract version.'};
 }
 function bindArtifacts({generation,session,allowChanges}){
  mcpAssert(session&&typeof session==='object'&&Number.isSafeInteger(generation)&&generation>0&&generation>=artifactGeneration,'REQUEST_EXPIRED','Refresh the MCP connection before requesting project artifacts.');
  if(generation!==artifactGeneration||session!==artifactSession||allowChanges!==artifactPolicy){
   artifacts.clear();artifactGeneration=generation;artifactSession=session;artifactPolicy=allowChanges;
  }
 }
 const state=id=>{const s=ports.state(id);mcpAssert(s,'PROJECT_NOT_FOUND','Unknown projectId. Call list_projects.');return s;};
 const current=context=>context.isCurrent?.()!==false&&!context.signal?.aborted&&now()<(context.sessionExpiresAt??Infinity);
 const ensure=context=>mcpAssert(current(context),'REQUEST_EXPIRED','The request expired or MCP access was changed. Read the project again before retrying.');
 function checkTarget(args,{active=true,revision=true}={}){const s=state(args.projectId);if(active)mcpAssert(s.active,'PROJECT_NOT_ACTIVE','Activate this project explicitly before changing it.');if(revision)mcpAssert(s.revision===args.expectedRevision,'REVISION_CONFLICT','Project changed. Call get_project and use its current revision.');return s;}
 function idle({simulation=false}={}){const reason=ports.busy({simulation});mcpAssert(!reason,'APP_BUSY',reason||'The application is busy.');}
 function defaults(s,strategy){
  const t=defaultToolForOperation(ports.libraries().tools,strategy),p={...s.defaults,...s.setup,operation:strategy,...Object.fromEntries(toolFields.map(key=>[key,t[key]??(['reach','shankDiameter'].includes(key)?null:key==='flutes'?2:5)])),libraryToolId:t.id??'',
   allowance:['parallel','contours2d','profile2d','face'].includes(strategy)?0:.4,areaMode:['contours2d','profile2d'].includes(strategy)?'silhouette':'stock',areaFaces:[],areaCavities:[],faceSelectionMode:'curved',pathControl:'continuous',meshMode:'adaptive',
   parallelAngle:0,contourHeight:'previous',silhouetteSide:strategy==='profile2d'?'outside':'inside',faceMultiPass:false,faceZ:0,faceZRef:'stock-top',faceMarginX:0,faceMarginY:0,faceExtraPasses:1,
   restMachining:false,smoothPath:false,smoothingTolerance:.01,profileTabs:false,profilePassMode:'multiple',profileWidth:0,profileRampAngle:2,profileTabShape:'rectangular',profileTabWidth:4,profileTabHeight:1,profileTabPosition:'distance',profileTabSpacing:32,profileTabCount:4,profileTabPoints:[]};
  // Resolve continuous ramp defaults only after tool, preset and plunge overrides.
  delete p.profileRampStep;delete p.profileRampFeed;delete p.profileFinishTurns;
  p.step=Math.min(p.step,t.diameter*.8);return {parameters:p,toolNumber:t.toolNumber};
 }
 function operationCandidate(s,args,previous,context){
  const strategy=previous?.parameters.operation??args.operation;
  const base=previous?{parameters:structuredClone(previous.parameters),toolNumber:previous.toolNumber}:defaults(s,strategy);
  let p=updateSetupParameters(base.parameters,s.setup),toolNumber=args.toolNumber??base.toolNumber;
  const libraries=ports.libraries();
  if(args.toolId){
   const t=libraries.tools.find(item=>item.id===args.toolId);mcpAssert(t,'TOOL_NOT_FOUND','Unknown toolId. Call get_libraries.');
   for(const key of toolFields)p[key]=t[key]??(['reach','shankDiameter'].includes(key)?null:key==='flutes'?2:5);
   if(strategy==='face')for(const key of ['cornerRadius','leadAngle','bodyDiameter','bodyLength']){
    if(t[key]!==undefined)p[key]=t[key];else delete p[key];
   }
   p.libraryToolId=t.id;if(args.toolNumber===undefined)toolNumber=t.toolNumber;
  }
  if(args.presetMaterial){const preset=libraries.presets.find(item=>item.toolId===p.libraryToolId&&item.material===args.presetMaterial);mcpAssert(preset,'PRESET_NOT_FOUND','No preset for this tool/material.');const proposal=presetProposal(preset,p,{tools:libraries.tools});mcpAssert(!proposal.blocked,'PRESET_INCOMPATIBLE',proposal.blocked);Object.assign(p,proposal.changes);}
  const patch=args.parameters??{};
  if(strategy==='face'){
   p=resolveNativeOperation(strategy,1,{channel:'mcp',mode:s.rotary?'rotary':s.assembly?'assembly':'xyz',model:s.model,snapshot:p,
    authorize:()=>context.allowChanges===true&&current(context)&&s.active&&!s.pendingEdits},patch);
  }else{
   validateMCPInput(patch,mcpOperationSchema(strategy),'parameters');
   p=applyCuttingParameters(p,patch);
  }
  if(strategy==='profile2d'){
   // Editing a ramp must not replace the selected contour with the entire silhouette.
   if(p.profilePassMode==='continuous'){
    p.profileRampStep??=.5;p.profileRampFeed??=p.plunge;p.profileFinishTurns??=1;
   }else if(!previous||(patch.areaMode!==undefined&&patch.areaMode!==previous.parameters.areaMode)){
    p.areaMode='silhouette';p.areaFaces=[];
   }
  }
  if(strategy!=='face'){p=validateOperationParameters(p,s.model.triangles.length);validate(p,s.model);}
  if(p.areaMode==='faces')mcpAssert(p.areaFaces?.length,'GEOMETRY_REQUIRED','Select faces in the interface or supply valid triangle IDs.');
  // Existing cavity chains are retained, but MCP cannot invent unverified ones.
  if(p.areaMode==='cavity')mcpAssert(p.areaCavities?.length,'GEOMETRY_REQUIRED','Select cavities in the interface before updating this operation.');
  mcpAssert(!previous?.needsAreaReview,'GEOMETRY_REVIEW_REQUIRED','Review and confirm the changed model selection in the interface.');
  return {id:previous?.id??s.nextOperationId,name:args.name?.trim()||previous?.name||operationNames[strategy],toolNumber,selected:previous?.selected!==false,parameters:p,result:null,needsAreaReview:false,staleReason:'MCP: parâmetros alterados'};
 }
 function pruneArtifacts(){for(const [id,item]of artifacts)if(now()-item.createdAt>=artifactLifetime)artifacts.delete(id);}
 function artifactLease({generation,session,allowChanges,signal,sessionExpiresAt}){
  return ()=>generation===artifactGeneration&&session===artifactSession&&!signal?.aborted&&now()<(sessionExpiresAt??Infinity)&&allowChanges===artifactPolicy;
 }
 async function projectArtifact(args,context){
  idle({simulation:true});
  const s=state(args.projectId),valid=artifactLease(context);
  const access=createProjectAccess(ports,{caller:'mcp',action:'export_project',grant:async request=>{
   if(request.scope!=='project.read'||typeof context.confirmProjectCopy!=='function')return;
   mcpAssert(!confirming,'APP_BUSY','A copy request is pending.');
   confirming=true;
   try{
    const ok=await context.confirmProjectCopy(request);
    ensure(context);
    mcpAssert(valid(),'REQUEST_EXPIRED','Session changed.');
    idle({simulation:true});
    if(ok===true)return valid;
   }finally{confirming=false;}
  }});
  const {text,name,projectId,revision,recheck}=await access.copy({projectId:s.id,setupId:args.setupId??s.setupId,
   expectedRevision:args.expectedRevision??s.revision});
  recheck();
  ensure(context);
  const bytes=new TextEncoder().encode(text);mcpAssert(bytes.length<=artifactLimit,'EXPORT_TOO_LARGE','Export exceeds64MiB. Use the application export dialog.');pruneArtifacts();
  let total=[...artifacts.values()].reduce((n,item)=>n+item.bytes.length,0);
  while(artifacts.size>=4||total+bytes.length>cacheLimit){const key=artifacts.keys().next().value;total-=artifacts.get(key).bytes.length;artifacts.delete(key);}
  const item={artifactId:uuid(),kind:'ofcam',projectId,revision,name:safeFilename(name,'.ofcam'),mimeType:'application/json',byteLength:bytes.length,createdAt:now(),bytes};artifacts.set(item.artifactId,{...item,recheck,owner:context.owner??context.session});
  const {bytes:_,...metadata}=item;return {...metadata,expiresAt:Math.min(item.createdAt+artifactLifetime,context.sessionExpiresAt??Infinity),nextOffset:0};
 }
 async function execute(name,args,context){
  if(name==='get_status')return {ready:true,activeProjectId:ports.activeProjectId(),busy:ports.busy({simulation:true})||null,softwareOnly:true};
  if(name==='list_projects')return {projects:ports.projects().map(({projectId,revision,name,active,operations,pendingEdits})=>
   ({projectId,revision,name:projectLabel(name),active,operations,pendingEdits}))};
  if(name==='get_project')return createProjectAccess(ports,{caller:'mcp',action:name,
   grant:({scope})=>scope==='project.summary'?()=>current(context):null}).summary(args);
  if(name==='get_libraries'){const libraries=ports.libraries(),offset=args.offset??0,limit=args.limit??50,result={offset,limit};for(const kind of args.kind&&args.kind!=='all'?[args.kind]:['tools','presets','machines'])result[kind]={total:libraries[kind].length,items:structuredClone(libraries[kind].slice(offset,offset+limit))};return result;}
  if(name==='get_operation_schema'){
   const s=state(ports.activeProjectId()),base=defaults(s,args.operation),parameters=mcpOperationSchema(args.operation);
   // Returned defaults are a valid parameters input, not an internal project
   // snapshot. Setup, tool linkage and other strategies have separate scopes.
   const supportedDefaults=Object.fromEntries(Object.keys(parameters.properties).filter(key=>base.parameters[key]!==undefined).map(key=>[key,base.parameters[key]]));
   return {operation:args.operation,label:operationNames[args.operation],parameters,defaults:structuredClone(supportedDefaults),defaultToolId:base.parameters.libraryToolId||null,defaultToolNumber:base.toolNumber,notes:['Units are mm, mm/min, rpm, mm/tooth and Vc m/min.','Setup belongs to the project; use update_setup.','Existing operation strategy is immutable.']};
  }
  if(name==='get_job')return jobs.get(args.jobId,context);
  if(name==='cancel_job')return jobs.cancel(args.jobId,context);
  if(name==='read_artifact'){
   pruneArtifacts();const item=artifacts.get(args.artifactId);mcpAssert(item&&item.owner===(context.owner??context.session),'ARTIFACT_NOT_FOUND','Artifact expired, was evicted or belongs to another application session. Export again.');
   mcpAssert(item.kind==='ofcam'&&item.mimeType==='application/json','NC_ACCESS_DENIED',ncDenied);
   try{item.recheck();}catch{artifacts.delete(args.artifactId);throw failure('ARTIFACT_NOT_FOUND','Request a new project copy.');}
   const start=args.offset??0;let end=Math.min(item.bytes.length,start+(args.length??32768));mcpAssert(start<=item.bytes.length&&(start===item.bytes.length||(item.bytes[start]&0xc0)!==0x80),'INVALID_OFFSET','Use the nextOffset returned by the previous read.');
   while(end<item.bytes.length&&(item.bytes[end]&0xc0)===0x80)end--;return {artifactId:item.artifactId,kind:item.kind,projectId:item.projectId,revision:item.revision,name:item.name,mimeType:item.mimeType,byteLength:item.bytes.length,offset:start,nextOffset:end,eof:end===item.bytes.length,text:new TextDecoder('utf-8',{fatal:true}).decode(item.bytes.subarray(start,end))};
  }
  if(name==='export_project')return projectArtifact(args,context);
  if(name==='capture_view'){const s=checkTarget(args,{revision:false});const png=ports.captureView();mcpAssert(png.startsWith('data:image/png;base64,')&&png.length<3.5*1024*1024,'PREVIEW_UNAVAILABLE','The viewport image is unavailable or too large.');return {content:[{type:'image',mimeType:'image/png',data:png.slice(png.indexOf(',')+1)}],structuredContent:{projectId:s.id,revision:s.revision,softwareOnly:true}};}
  if(name==='create_project'){idle();ensure(context);const ok=await ports.newProject(args.name,()=>current(context));ensure(context);mcpAssert(ok,'APP_BUSY','Could not create the project. Check pending work.');return describeMCPProject(state(ports.activeProjectId()));}
  if(name==='activate_project'){checkTarget(args,{active:false});idle();ensure(context);const ok=await ports.activate(args.projectId,()=>current(context));ensure(context);mcpAssert(ok,'APP_BUSY','Could not activate the project.');return describeMCPProject(state(args.projectId));}
  const s=checkTarget(args);idle({simulation:name==='close_simulation'||name==='set_view'});ensure(context);
  if(name==='import_stl'){
   mcpAssert(/\.stl$/i.test(args.name)&&!/[\\/]/.test(args.name),'INVALID_ARGUMENT','Use an STL filename without a filesystem path.');
   mcpAssert(args.replaceExisting===true||!s.source&&!s.entries.length,'MODEL_EXISTS','Use replaceExisting=true to update this project model, or create a new project.');
   mcpAssert(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(args.dataBase64),'INVALID_ARGUMENT','Invalid STL base64.');
   const raw=atob(args.dataBase64);mcpAssert(raw.length<=25*1024*1024,'MODEL_TOO_LARGE','STL exceeds25MiB.');const bytes=Uint8Array.from(raw,char=>char.charCodeAt(0)),model=parseSTL(bytes.buffer);ensure(context);ports.importModel(model,args.name,bytes.length,args.replaceExisting===true,()=>current(context));return {...describeMCPProject(state(s.id)),sourceUnit:'mm',scaleToMm:1};
  }
  if(name==='update_setup'){
   const setup={...s.setup,...args.setup},rotation=args.rotation??s.rotation,model=args.rotation?rotateModel(s.originalModel,rotation):s.model;
   resolveOrigin(model.size,setup);const machine=args.machineId?ports.libraries().machines.find(item=>item.id===args.machineId):s.machine;mcpAssert(machine,'MACHINE_NOT_FOUND','Unknown machineId.');const normalizedMachine=validateMachineProfile(machine);
   const geometryChanged=JSON.stringify(setup)!==JSON.stringify(s.setup)||JSON.stringify(rotation)!==JSON.stringify(s.rotation)||machineHolderKey(normalizedMachine)!==machineHolderKey(s.machine);
   const regions=geometryChanged?s.entries.map(entry=>{const region=args.rotation?rotateOperationRegions(s.model,model,entry.parameters):{parameters:entry.parameters,needsAreaReview:false};return {...entry,parameters:updateSetupParameters(region.parameters,setup),result:null,staleReason:'MCP: montagem alterada',needsAreaReview:!!entry.needsAreaReview||!!region.needsAreaReview};}):s.entries;
   ensure(context);ports.commitSetup({setup,rotation,model,machine:normalizedMachine,name:args.name??s.name,entries:regions,geometryChanged});return describeMCPProject(state(s.id));
  }
  if(name==='add_operation'||name==='update_operation'){
   const previous=name==='update_operation'?s.entries.find(entry=>entry.id===args.operationId):null;if(name==='update_operation')mcpAssert(previous,'OPERATION_NOT_FOUND','Unknown operationId.');
   mcpAssert(previous||s.entries.length<20,'OPERATION_LIMIT','The project already contains20operations.');
   const metadataOnly=previous&&!args.toolId&&!args.presetMaterial&&!Object.keys(args.parameters??{}).length;
   if(metadataOnly)mcpAssert(!previous.needsAreaReview,'GEOMETRY_REVIEW_REQUIRED','Review and confirm the changed model selection in the interface.');
   const candidate=metadataOnly?{...previous,name:args.name?.trim()||previous.name,toolNumber:args.toolNumber??previous.toolNumber}:operationCandidate(s,args,previous,context);
   const next=previous?s.entries.map(entry=>entry.id===previous.id?candidate:entry):[...s.entries,candidate];
   ensure(context);ports.commitOperations(metadataOnly?next:invalidateMachiningDependencies(next,s.entries,previous?[previous.id]:[]),()=>current(context));
   return {...describeMCPProject(state(s.id)),operationId:candidate.id};
  }
  if(name==='remove_operation'){mcpAssert(s.entries.some(entry=>entry.id===args.operationId),'OPERATION_NOT_FOUND','Unknown operationId.');ports.commitOperations(invalidateMachiningDependencies(s.entries.filter(entry=>entry.id!==args.operationId),s.entries),()=>current(context));return describeMCPProject(state(s.id));}
  if(name==='reorder_operations'){mcpAssert(args.operationIds.length===s.entries.length&&args.operationIds.every(id=>s.entries.some(entry=>entry.id===id)),'INVALID_ARGUMENT','Supply every operation ID exactly once.');ports.commitOperations(invalidateMachiningDependencies(args.operationIds.map(id=>s.entries.find(entry=>entry.id===id)),s.entries),()=>current(context));return describeMCPProject(state(s.id));}
  if(name==='select_operations'){mcpAssert(args.operationIds.every(id=>s.entries.some(entry=>entry.id===id)),'OPERATION_NOT_FOUND','Unknown operationId.');ports.commitSelection(args.operationIds);return describeMCPProject(state(s.id));}
  if(name==='calculate_operations'){
   mcpAssert(s.entries.length,'NO_OPERATIONS','Add an operation first.');if(args.operationId!==undefined)mcpAssert(s.entries.some(entry=>entry.id===args.operationId),'OPERATION_NOT_FOUND','Unknown operationId.');
   mcpAssert(!s.pendingEdits&&!s.projectPending,'APP_BUSY','Finish pending edits first.');
   const {operationId}=args;
   return jobs.start(s,operationId,context,control=>{
    // A local edit, replacement or second request may have won the race
    // while the native transport was acknowledging the job ID.
    const fresh=checkTarget({projectId:s.id,expectedRevision:s.revision});
    mcpAssert(fresh.identity===s.identity&&fresh.documentGeneration===s.documentGeneration&&fresh.setupId===s.setupId&&
     fresh.originalModel===s.originalModel&&fresh.model===s.model&&fresh.entries===s.entries&&fresh.stockStamp===s.stockStamp,'REVISION_CONFLICT','Refresh the project.');
    idle();
    return ports.calculate(operationId,control);
   });
  }
  if(name==='set_view'){ports.setView(args.view);return describeMCPProject(state(s.id));}
  if(name==='show_simulation'){
   const chosen=chosenEntries(s,{});
   checkStockSequence(s.entries,assistedStockHistory(s),chosen);
   createProgram(chosen);ports.simulation(true,args.play===true);return describeMCPProject(state(s.id));
  }
  if(name==='close_simulation'){ports.simulation(false);return describeMCPProject(state(s.id));}
  throw failure('UNKNOWN_TOOL','Unknown MCP tool.');
 }
 async function call(name,args={},context={}){
  let acquired=false;
  const versioned=inputTools.has(name)||Object.hasOwn(args??{},'contractVersion')||Object.hasOwn(args??{},'draftId');
  try{
   const tool=mcpTools.get(name);mcpAssert(tool,'UNKNOWN_TOOL','Unknown MCP tool.');
   if(!versioned&&['get_job','cancel_job'].includes(name)&&context.signal?.aborted)throw failure('JOB_NOT_FOUND','Unknown or expired job.');
   ensure(context);
   mcpAssert(name!=='export_gcode','NC_ACCESS_DENIED',ncDenied);
   if(versioned){
    if(args?.contractVersion!==undefined&&args.contractVersion!==2)throw failure('UNSUPPORTED_VERSION');
    try{validateMCPInput(args,tool.inputSchema);}
    catch{return {...output({error:inputError('INVALID_ARGUMENT')}),protocolError:true,isError:true};}
    if(!inputs){
     loading??=import('./mcp-model-input.js').then(module=>module.createDesktopInputHost(ports,{jobs,uuid,now}));
     inputs=await loading;
     ensure(context);
    }
    const result=inputs.dispatch(name,structuredClone(args),context);
    ensure(context);
    return output(result);
   }
   if(inputs?.negotiated(context)&&name==='list_projects'){
    validateMCPInput(args,tool.inputSchema);
    return output({projects:ports.projects().map(({projectId,revision,active,pendingEdits})=>
     ({projectId,setupId:state(projectId).setupId,revision,active,pendingEdits}))});
   }
   if(inputs?.negotiated(context)&&name!=='get_status')
    return {...output({error:inputError('POLICY_DENIED')}),isError:true};
   validateMCPInput(args,tool.inputSchema);
   if(name==='export_project'||name==='read_artifact')bindArtifacts(context);
   if(!tool.annotations.readOnlyHint){mcpAssert(context.allowChanges===true,'READ_ONLY','Enable Allow project changes in desktop MCP settings.');mcpAssert(!mutating,'APP_BUSY','Another MCP change is in progress.');mutating=true;acquired=true;}
   const value=await execute(name,args,context);ensure(context);return value?.content?value:output(value);
  }catch(error){
   if(versioned){
    const revision=Number.isSafeInteger(args?.expectedRevision)?args.expectedRevision:null;
    return {...output({error:inputError(error?.code,revision)}),isError:true};
   }
   // Serialization and post validation may include private data in exceptions.
   if(name==='get_project'||name==='export_project'||name==='export_gcode'||name==='read_artifact'){
    const code=typeof error?.code==='string'&&Object.hasOwn(artifactErrors,error.code)?error.code:'INVALID_ARGUMENT';
    return {...output({error:{code,message:artifactErrors[code]}}),isError:true};
   }
   return {...output({error:{code:error.code??'INVALID_ARGUMENT',message:String(error.message??error)}}),isError:true};
  }
  finally{if(acquired)mutating=false;}
 }
 return {call};
}
