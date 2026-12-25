import {MCP_TOOLS,MCP_STRATEGIES,MCP_SETUP_SCHEMA,mcpOperationSchema,validateMCPInput} from './mcp-schema.js';
import {parseSTL,validate,rotateModel,resolveOrigin} from '../cam/engine.js';
import {setupOffsetLines} from '../postprocessors/setup-program.js';
import {resolveOutputUnit} from '../ui/units.js';
import {createProgram,programGcodeLines,operationNames,invalidateMachiningDependencies} from '../postprocessors/program.js';
import {validateOperationParameters,serializeProject,loadConfigurationState} from '../projects/project.js';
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
function publicParameters(parameters){const {areaFaces,areaCavity,areaCavities,profileTabPoints,...p}=parameters;return {...p,geometry:{faceCount:areaFaces?.length??0,cavityCount:areaCavities?.length??(areaCavity?1:0),manualTabCount:profileTabPoints?.length??0}};}
function output(value){return {content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value};}
function safeFilename(name,extension){return (String(name).replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-').replace(/[.\s]+$/,'').slice(0,100)||'oficina-cam')+extension;}
function publicOperation(entry){return {id:entry.id,name:entry.name,toolNumber:entry.toolNumber,selected:entry.selected!==false,parameters:publicParameters(entry.parameters??entry.result?.p??{}),calculated:!!entry.result?.paths?.length&&!entry.needsAreaReview,needsAreaReview:!!entry.needsAreaReview,staleReason:entry.staleReason??null,passes:entry.result?.paths?.length??0};}
export function describeMCPProject(s){return {projectId:s.id,revision:s.revision,measurementUnit:'mm',outputUnit:resolveOutputUnit(s.units),active:s.active,name:s.name,workOffset:s.workOffset??'G54',postProcessor:getPostProcessor(s.postProcessor??'mach3').id,model:{name:s.modelName,size:s.model.size,triangleCount:s.model.triangles.length,source:s.source?.solidcraft||s.source?.solidcraftOrigin?'solidcraft':s.source?'stl':'example'},setup:structuredClone(s.setup),rotation:s.rotation.slice(),fixtures:validateFixtures(s.fixtures),machine:structuredClone(s.machine),operations:s.entries.map(publicOperation),pendingEdits:!!s.pendingEdits,simulation:s.simulation??null};}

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
 EXPORT_TOO_LARGE:'Use the application export dialog.',
 REQUEST_EXPIRED:'Refresh the MCP connection.'
};
function projectText(document){
 // Custom post profiles embed literal NC blocks. Check every configuration,
 // including deferred states, before the project writer can compress them.
 function checked(state){
  const data=loadConfigurationState(state);
  mcpAssert(!data.postProfile&&!data.postProcessor?.startsWith('custom-'),'NC_ACCESS_DENIED',ncDenied);
  return data;
 }
 const input=document.configurations?{...document,configurations:document.configurations.map(entry=>({...entry,state:checked(entry.state)}))}:checked(document);
 return serializeProject(input);
}

// UI integration is a narrow adapter. Geometry/planning/export still use the
// exact same validators and post-processor as manual programming.
export function createMCPApplication(ports,{uuid=()=>crypto.randomUUID(),now=()=>Date.now()}={}){
 let mutating=false,artifactGeneration=0,artifactSession,artifactPolicy;
 const jobs=new Map(),artifacts=new Map();
 function bindArtifacts({generation,session,allowChanges}){
  mcpAssert(Number.isSafeInteger(generation)&&generation>0&&generation>=artifactGeneration,'REQUEST_EXPIRED','Refresh the MCP connection before requesting project artifacts.');
  if(generation!==artifactGeneration||session!==artifactSession||allowChanges!==artifactPolicy){
   artifacts.clear();artifactGeneration=generation;artifactSession=session;artifactPolicy=allowChanges;
  }
 }
 const state=id=>{const s=ports.state(id);mcpAssert(s,'PROJECT_NOT_FOUND','Unknown projectId. Call list_projects.');return s;};
 const current=context=>context.isCurrent?.()!==false;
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
 function operationCandidate(s,args,previous){
  const strategy=previous?.parameters.operation??args.operation;
  const base=previous?{parameters:structuredClone(previous.parameters),toolNumber:previous.toolNumber}:defaults(s,strategy);
  let p=updateSetupParameters(base.parameters,s.setup),toolNumber=args.toolNumber??base.toolNumber;
  const libraries=ports.libraries();
  if(args.toolId){const t=libraries.tools.find(item=>item.id===args.toolId);mcpAssert(t,'TOOL_NOT_FOUND','Unknown toolId. Call get_libraries.');for(const key of toolFields)p[key]=t[key]??(['reach','shankDiameter'].includes(key)?null:key==='flutes'?2:5);p.libraryToolId=t.id;if(args.toolNumber===undefined)toolNumber=t.toolNumber;}
  if(args.presetMaterial){const preset=libraries.presets.find(item=>item.toolId===p.libraryToolId&&item.material===args.presetMaterial);mcpAssert(preset,'PRESET_NOT_FOUND','No preset for this tool/material.');const proposal=presetProposal(preset,p,{tools:libraries.tools});mcpAssert(!proposal.blocked,'PRESET_INCOMPATIBLE',proposal.blocked);Object.assign(p,proposal.changes);}
  const patch=args.parameters??{};validateMCPInput(patch,mcpOperationSchema(strategy),'parameters');
  mcpAssert(!(patch.feed!==undefined&&patch.feedPerTooth!==undefined),'INVALID_ARGUMENT','Specify feed or feedPerTooth, not both.');
  mcpAssert(!(patch.rpm!==undefined&&patch.cuttingSpeed!==undefined),'INVALID_ARGUMENT','Specify rpm or cuttingSpeed, not both.');
  const tooth=p.feed/(p.rpm*p.flutes);Object.assign(p,patch);
  if(patch.cuttingSpeed!==undefined)p.rpm=patch.cuttingSpeed*1000/(Math.PI*p.diameter);
  if(patch.feedPerTooth!==undefined)p.feed=patch.feedPerTooth*p.rpm*p.flutes;
  else if(patch.feed===undefined&&(patch.rpm!==undefined||patch.flutes!==undefined||patch.cuttingSpeed!==undefined))p.feed=tooth*p.rpm*p.flutes;
  delete p.feedPerTooth;delete p.cuttingSpeed;
  if(strategy==='face'){p.allowance=0;p.faceZ=0;p.faceZRef='stock-top';}
  if(strategy==='profile2d'){
   // Editing a ramp must not replace the selected contour with the entire silhouette.
   if(p.profilePassMode==='continuous'){
    p.profileRampStep??=.5;p.profileRampFeed??=p.plunge;p.profileFinishTurns??=1;
   }else if(!previous||(patch.areaMode!==undefined&&patch.areaMode!==previous.parameters.areaMode)){
    p.areaMode='silhouette';p.areaFaces=[];
   }
  }
  p=validateOperationParameters(p,s.model.triangles.length);validate(p,s.model);
  if(p.areaMode==='faces')mcpAssert(p.areaFaces?.length,'GEOMETRY_REQUIRED','Select faces in the interface or supply valid triangle IDs.');
  // Existing cavity chains are retained, but MCP cannot invent unverified ones.
  if(p.areaMode==='cavity')mcpAssert(p.areaCavities?.length,'GEOMETRY_REQUIRED','Select cavities in the interface before updating this operation.');
  mcpAssert(!previous?.needsAreaReview,'GEOMETRY_REVIEW_REQUIRED','Review and confirm the changed model selection in the interface.');
  return {id:previous?.id??s.nextOperationId,name:args.name?.trim()||previous?.name||operationNames[strategy],toolNumber,selected:previous?.selected!==false,parameters:p,result:null,needsAreaReview:false,staleReason:'MCP: parâmetros alterados'};
 }
 function pruneArtifacts(){for(const [id,item]of artifacts)if(now()-item.createdAt>artifactLifetime)artifacts.delete(id);}
 function projectArtifact(s,document,context){
  const text=projectText(document);
  ensure(context);
  const bytes=new TextEncoder().encode(text);mcpAssert(bytes.length<=artifactLimit,'EXPORT_TOO_LARGE','Export exceeds64MiB. Use the application export dialog.');pruneArtifacts();
  let total=[...artifacts.values()].reduce((n,item)=>n+item.bytes.length,0);
  while(artifacts.size>=4||total+bytes.length>cacheLimit){const key=artifacts.keys().next().value;total-=artifacts.get(key).bytes.length;artifacts.delete(key);}
  const item={artifactId:uuid(),kind:'ofcam',projectId:s.id,revision:s.revision,name:safeFilename(s.name,'.ofcam'),mimeType:'application/json',byteLength:bytes.length,createdAt:now(),bytes};artifacts.set(item.artifactId,item);
  const {bytes:_,...metadata}=item;return {...metadata,expiresAt:item.createdAt+artifactLifetime,nextOffset:0};
 }
 async function execute(name,args,context){
  if(name==='get_status')return {ready:true,activeProjectId:ports.activeProjectId(),busy:ports.busy({simulation:true})||null,softwareOnly:true};
  if(name==='list_projects')return {projects:ports.projects()};
  if(name==='get_project')return describeMCPProject(state(args.projectId));
  if(name==='get_libraries'){const libraries=ports.libraries(),offset=args.offset??0,limit=args.limit??50,result={offset,limit};for(const kind of args.kind&&args.kind!=='all'?[args.kind]:['tools','presets','machines'])result[kind]={total:libraries[kind].length,items:structuredClone(libraries[kind].slice(offset,offset+limit))};return result;}
  if(name==='get_operation_schema'){
   const s=state(ports.activeProjectId()),base=defaults(s,args.operation),parameters=mcpOperationSchema(args.operation);
   // Returned defaults are a valid parameters input, not an internal project
   // snapshot. Setup, tool linkage and other strategies have separate scopes.
   const supportedDefaults=Object.fromEntries(Object.keys(parameters.properties).filter(key=>base.parameters[key]!==undefined).map(key=>[key,base.parameters[key]]));
   return {operation:args.operation,label:operationNames[args.operation],parameters,defaults:structuredClone(supportedDefaults),defaultToolId:base.parameters.libraryToolId||null,defaultToolNumber:base.toolNumber,notes:['Units are mm, mm/min, rpm, mm/tooth and Vc m/min.','Setup belongs to the project; use update_setup.','Existing operation strategy is immutable.']};
  }
  if(name==='get_job'){const job=jobs.get(args.jobId);mcpAssert(job,'JOB_NOT_FOUND','Unknown or expired jobId.');const {run,...info}=job;return {...info,progress:job.state==='running'?structuredClone(run.progress()):info.progress};}
  if(name==='cancel_job'){const job=jobs.get(args.jobId);mcpAssert(job,'JOB_NOT_FOUND','Unknown jobId.');ensure(context);if(job.state==='running'){job.run.cancel();job.state='cancelled';job.finishedAt=now();job.progress=structuredClone(job.run.progress());}return {jobId:job.jobId,state:job.state};}
  if(name==='read_artifact'){
   pruneArtifacts();const item=artifacts.get(args.artifactId);mcpAssert(item,'ARTIFACT_NOT_FOUND','Artifact expired, was evicted or belongs to another application session. Export again.');
   mcpAssert(item.kind==='ofcam'&&item.mimeType==='application/json','NC_ACCESS_DENIED',ncDenied);
   const start=args.offset??0;let end=Math.min(item.bytes.length,start+(args.length??32768));mcpAssert(start<=item.bytes.length&&(start===item.bytes.length||(item.bytes[start]&0xc0)!==0x80),'INVALID_OFFSET','Use the nextOffset returned by the previous read.');
   while(end<item.bytes.length&&(item.bytes[end]&0xc0)===0x80)end--;return {artifactId:item.artifactId,kind:item.kind,projectId:item.projectId,revision:item.revision,name:item.name,mimeType:item.mimeType,byteLength:item.bytes.length,offset:start,nextOffset:end,eof:end===item.bytes.length,text:new TextDecoder('utf-8',{fatal:true}).decode(item.bytes.subarray(start,end))};
  }
  if(name==='export_project'){idle({simulation:true});const s=state(args.projectId);return projectArtifact(s,ports.projectDocument(s.id),context);}
  if(name==='capture_view'){const s=checkTarget(args,{revision:false});const png=ports.captureView();mcpAssert(png.startsWith('data:image/png;base64,')&&png.length<3.5*1024*1024,'PREVIEW_UNAVAILABLE','The viewport image is unavailable or too large.');return {content:[{type:'image',mimeType:'image/png',data:png.slice(png.indexOf(',')+1)}],structuredContent:{projectId:s.id,revision:s.revision,softwareOnly:true}};}
  if(name==='create_project'){idle();ensure(context);const ok=await ports.newProject(args.name,()=>current(context));ensure(context);mcpAssert(ok,'APP_BUSY','Could not create the project. Check pending work.');return describeMCPProject(state(ports.activeProjectId()));}
  if(name==='activate_project'){checkTarget(args,{active:false});idle();ensure(context);const ok=await ports.activate(args.projectId,()=>current(context));ensure(context);mcpAssert(ok,'APP_BUSY','Could not activate the project.');return describeMCPProject(state(args.projectId));}
  const s=checkTarget(args);idle({simulation:name==='close_simulation'||name==='set_view'});ensure(context);
  if(name==='import_stl'){
   mcpAssert(/\.stl$/i.test(args.name)&&!/[\\/]/.test(args.name),'INVALID_ARGUMENT','Use an STL filename without a filesystem path.');
   mcpAssert(args.replaceExisting===true||!s.source&&!s.entries.length,'MODEL_EXISTS','Use replaceExisting=true to update this project model, or create a new project.');
   mcpAssert(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(args.dataBase64),'INVALID_ARGUMENT','Invalid STL base64.');
   const raw=atob(args.dataBase64);mcpAssert(raw.length<=25*1024*1024,'MODEL_TOO_LARGE','STL exceeds25MiB.');const bytes=Uint8Array.from(raw,char=>char.charCodeAt(0)),model=parseSTL(bytes.buffer);ensure(context);ports.importModel(model,args.name,bytes.length,args.replaceExisting===true,()=>current(context));return describeMCPProject(state(s.id));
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
   mcpAssert(previous||s.entries.length<20,'OPERATION_LIMIT','The project already contains20operations.');const candidate=operationCandidate(s,args,previous),next=previous?s.entries.map(entry=>entry.id===previous.id?candidate:entry):[...s.entries,candidate];ensure(context);ports.commitOperations(invalidateMachiningDependencies(next,s.entries,previous?[previous.id]:[]),()=>current(context));return {...describeMCPProject(state(s.id)),operationId:candidate.id};
  }
  if(name==='remove_operation'){mcpAssert(s.entries.some(entry=>entry.id===args.operationId),'OPERATION_NOT_FOUND','Unknown operationId.');ports.commitOperations(invalidateMachiningDependencies(s.entries.filter(entry=>entry.id!==args.operationId),s.entries),()=>current(context));return describeMCPProject(state(s.id));}
  if(name==='reorder_operations'){mcpAssert(args.operationIds.length===s.entries.length&&args.operationIds.every(id=>s.entries.some(entry=>entry.id===id)),'INVALID_ARGUMENT','Supply every operation ID exactly once.');ports.commitOperations(invalidateMachiningDependencies(args.operationIds.map(id=>s.entries.find(entry=>entry.id===id)),s.entries),()=>current(context));return describeMCPProject(state(s.id));}
  if(name==='select_operations'){mcpAssert(args.operationIds.every(id=>s.entries.some(entry=>entry.id===id)),'OPERATION_NOT_FOUND','Unknown operationId.');ports.commitSelection(args.operationIds);return describeMCPProject(state(s.id));}
  if(name==='calculate_operations'){
   mcpAssert(s.entries.length,'NO_OPERATIONS','Add an operation first.');if(args.operationId!==undefined)mcpAssert(s.entries.some(entry=>entry.id===args.operationId),'OPERATION_NOT_FOUND','Unknown operationId.');
   while(jobs.size>=30){const expired=[...jobs].find(([,item])=>item.state!=='running');if(!expired)break;jobs.delete(expired[0]);}
   const job={jobId:uuid(),projectId:s.id,revision:s.revision,state:'running',startedAt:now(),progress:null},run=ports.calculate(args.operationId);job.run=run;jobs.set(job.jobId,job);
   Promise.resolve(run.completion).then(()=>{if(job.state!=='running')return;job.progress=structuredClone(run.progress());job.state=job.progress?.state==='cancelled'?'cancelled':job.progress?.state==='error'?'failed':'completed';job.finishedAt=now();job.revision=ports.state(job.projectId)?.revision??job.revision;},error=>{if(job.state!=='running')return;job.state='failed';job.error=String(error.message??error);job.finishedAt=now();});return {jobId:job.jobId,projectId:s.id,revision:state(s.id).revision,state:'running'};
  }
  if(name==='set_view'){ports.setView(args.view);return describeMCPProject(state(s.id));}
  if(name==='show_simulation'){createProgram(chosenEntries(s,{}));ports.simulation(true,args.play===true);return describeMCPProject(state(s.id));}
  if(name==='close_simulation'){ports.simulation(false);return describeMCPProject(state(s.id));}
  throw failure('UNKNOWN_TOOL','Unknown MCP tool.');
 }
 async function call(name,args={},context={}){
  let acquired=false;
  try{
   const tool=mcpTools.get(name);mcpAssert(tool,'UNKNOWN_TOOL','Unknown MCP tool.');ensure(context);
   mcpAssert(name!=='export_gcode','NC_ACCESS_DENIED',ncDenied);
   validateMCPInput(args,tool.inputSchema);
   if(name==='export_project'||name==='read_artifact')bindArtifacts(context);
   if(!tool.annotations.readOnlyHint){mcpAssert(context.allowChanges===true,'READ_ONLY','Enable Allow project changes in desktop MCP settings.');mcpAssert(!mutating,'APP_BUSY','Another MCP change is in progress.');mutating=true;acquired=true;}
   const value=await execute(name,args,context);ensure(context);return value?.content?value:output(value);
  }catch(error){
   // Serialization and post validation may include private data in exceptions.
   if(name==='export_project'||name==='export_gcode'||name==='read_artifact'){
    const code=typeof error?.code==='string'&&Object.hasOwn(artifactErrors,error.code)?error.code:'INVALID_ARGUMENT';
    return {...output({error:{code,message:artifactErrors[code]}}),isError:true};
   }
   return {...output({error:{code:error.code??'INVALID_ARGUMENT',message:String(error.message??error)}}),isError:true};
  }
  finally{if(acquired)mutating=false;}
 }
 return {call};
}
