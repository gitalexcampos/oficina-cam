import {parseProject,serializeProject,loadConfigurationState} from '../projects/project.js';
import {validateMachineProfile} from '../machines/machine-profile.js';
import {validateFixtures} from '../safety/fixtures.js';
import {getPostProcessor} from '../postprocessors/post-processors.js';
import {resolveOutputUnit} from '../ui/units.js';

function requireAccess(condition,code,message){
 if(!condition)throw Object.assign(Error(message),{code});
}

// Only project labels and known scalar machining inputs cross this boundary.
// Project parameters can also contain CAD entities, selection loops and images.
export function projectLabel(value){
 return typeof value==='string'&&!/[\\/\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)?value.slice(0,255):'';
}
const setupFields='margin marginX marginY top bottomMargin originRef originPoint originZ originAxis originX originY originZValue'.split(' ');
const parameterFields=[...setupFields,...(
 'operation tool libraryToolId diameter flute flutes taperAngle reach shankDiameter holderDiameter holderLength feed plunge rpm step resolution safe depth allowance direction meshMode meshTolerance areaMode pathControl '+
 'limitTopRef limitTopOffset limitBottomRef limitBottomOffset faceMultiPass faceMarginX faceMarginY faceExtraPasses facePattern faceExtension faceZ faceZRef faceAngle '+
 'adaptiveLoad adaptiveFineStep adaptiveHelixDiameter adaptiveRampAngle restMachining contourHeight silhouetteSide profileDirection profilePassMode profileWidth profileRampAngle profileRampStep profileRampFeed profileFinishTurns '+
 'profileTabs profileTabShape profileTabWidth profileTabHeight profileTabPosition profileTabSpacing profileTabCount parallelAngle smoothPath smoothingTolerance'
).split(' ')];
function scalars(source,keys){
 const result={};
 for(const key of keys){
  const value=source?.[key];
  if(typeof value==='string')result[key]=projectLabel(value);
  else if(Number.isFinite(value)||typeof value==='boolean'||value===null)result[key]=value;
 }
 return result;
}
function operationSummary(entry){
 const p=entry.parameters??entry.result?.p??{};
 const geometry={faceCount:p.areaFaces?.length??0,cavityCount:p.areaCavities?.length??(p.areaCavity?1:0),manualTabCount:p.profileTabPoints?.length??0};
 const passes=entry.result?.paths?.length??0;
 return {id:entry.id,name:projectLabel(entry.name),toolNumber:entry.toolNumber,selected:entry.selected!==false,
  parameters:{...scalars(p,parameterFields),geometry},calculated:!!passes&&!entry.needsAreaReview,
  needsAreaReview:!!entry.needsAreaReview,staleReason:entry.staleReason?'RECALCULATION_REQUIRED':null,passes};
}
export function describeProject(s){
 const machine=validateMachineProfile(s.machine);
 machine.name=projectLabel(machine.name);
 const fixtures=validateFixtures(s.fixtures).map(f=>({...f,name:projectLabel(f.name)}));
 const source=s.source?.solidcraft||s.source?.solidcraftOrigin?'solidcraft':!s.source?'example':
  ['step','iges','obj','image'].includes(s.source.format)?s.source.format:'stl';
 return {projectId:s.id,revision:s.revision,setupId:s.setupId,activeSetupId:s.activeSetupId??s.setupId,
  setups:s.setups?.map(row=>({id:row.id,name:projectLabel(row.name),workOffset:row.workOffset??'G54'})),
  measurementUnit:'mm',outputUnit:resolveOutputUnit(s.units),active:!!s.active,name:projectLabel(s.name),
  workOffset:s.workOffset??'G54',postProcessor:getPostProcessor(s.postProcessor??'mach3').id,
  model:{name:projectLabel(s.modelName),size:s.model.size.slice(),triangleCount:s.model.triangles.length,source},
  setup:scalars(s.setup,setupFields),rotation:s.rotation.slice(),fixtures,machine,operations:s.entries.map(operationSummary),
  pendingEdits:!!s.pendingEdits,simulation:s.simulation?scalars(s.simulation,['open','playing','time']):null};
}

// Keep only opaque identities in long-lived grants. Closing a tab releases
// its geometry, result caches and file handles even while an ID is cached.
const identities=new WeakMap();
function identityOf(object){
 if(!object)return null;
 if(!identities.has(object))identities.set(object,Symbol());
 return identities.get(object);
}

function checkedDocument(document){
 function checked(state){
  const data=loadConfigurationState(state,{externalTransfer:true});
  const draft=data.draft;
  requireAccess(!data.drafts?.length&&!draft?.editingDirty&&!draft?.pending&&!draft?.rotationPending,'APP_BUSY','Finish pending setup edits.');
  return data;
 }
 return document.configurations?{...document,configurations:document.configurations.map(entry=>({...entry,state:checked(entry.state)}))}:checked(document);
}

// Bind one instance to a host action. A grant is a live predicate, never a
// role, token or permission supplied in project arguments. Only copy may wait
// for local confirmation. Its predicate remains private to the artifact cache.
export function createProjectAccess(ports,{caller,action,grant}={}){
 function request(scope,{projectId,setupId,expectedRevision}={},name){
  if(caller&&action)return grant?.(Object.freeze({caller,action,scope,projectId,setupId,expectedRevision,name}));
 }
 function requireGrant(valid){
  requireAccess(typeof valid==='function'&&valid()===true,'PROJECT_ACCESS_DENIED','Project access requires an independent host grant.');
 }
 function resolve({projectId,setupId,expectedRevision}){
  const s=ports.state(projectId,setupId);
  requireAccess(s&&s.id===projectId,'PROJECT_NOT_FOUND','Unknown project. Call list_projects.');
  requireAccess(setupId===undefined||s.setupId===setupId,'SETUP_NOT_FOUND','Unknown setup. Refresh the project.');
  requireAccess(expectedRevision===undefined||s.revision===expectedRevision,'REVISION_CONFLICT','Project changed. Refresh the project.');
  return s;
 }
 function summary(target){
  requireGrant(request('project.summary',target));
  return describeProject(resolve(target));
 }
 async function copy({projectId,setupId,expectedRevision}){
  const target=Object.freeze({projectId,setupId,expectedRevision}),s=resolve(target);
  requireAccess(setupId&&setupId===s.setupId&&(!s.activeSetupId||setupId===s.activeSetupId)&&expectedRevision===s.revision,
   'REVISION_CONFLICT','Copy the current project revision and selected setup.');
  requireAccess(!s.pendingEdits&&!s.projectPending,'APP_BUSY','Finish pending setup edits.');
  const identity=identityOf(s.identity),model=identityOf(s.originalModel),name=projectLabel(s.name);
  const {stockStamp,documentGeneration}=s;
  const valid=await request('project.read',target,name);
  function recheck(){
   requireGrant(valid);
   const current=resolve(target);
   requireAccess(identityOf(current.identity)===identity&&identityOf(current.originalModel)===model&&current.stockStamp===stockStamp&&
    current.documentGeneration===documentGeneration&&(!current.activeSetupId||current.activeSetupId===setupId),
    'REVISION_CONFLICT','Project was replaced. Request a new copy.');
   requireAccess(!current.pendingEdits&&!current.projectPending,'APP_BUSY','Finish pending setup edits.');
  }
  recheck();
  const document=checkedDocument(ports.projectDocument(projectId));
  requireAccess(!document.activeConfigurationId||document.activeConfigurationId===setupId,'REVISION_CONFLICT','Setup changed.');
  const text=serializeProject(document);
  recheck();
  return {text,name,projectId,revision:expectedRevision,recheck};
 }
 function validateOpen(raw){
  const valid=request('project.open');
  requireGrant(valid);
  let data;
  try{data=parseProject(raw,{externalTransfer:true});}
  catch{throw Object.assign(Error('Invalid or oversized project.'),{code:'INVALID_PROJECT'});}
  requireGrant(valid);
  // Validation only. No tab, recovery or save handle is acquired here.
  return {name:projectLabel(data.name),setups:data.configurations?.length??1,operations:data.operations.length};
 }
 return {summary,copy,validateOpen};
}
