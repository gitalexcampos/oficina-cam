import {nativeOperationDescriptor,validateOperationInput,vectorEditorDescriptor} from './operation-registry.js';
import {stepHoleFaces,stepHolesForModel,stepPocketFloorsForModel,stepPocketFloorAt,stepPocketEvidence,stepSelectionBody} from '../importers/step-profiles.js';
import {drillHoleFromProfile,suggestDrillingHeights,validateDrillGeometry} from '../cam/2d/drilling.js';
import {resolveOrigin,resolveMachiningLimits,toWork,fromWork,validate} from '../cam/engine.js';
import {stockMargins,stockBottom} from '../geometry/stock.js';
import {validateOperationParameters} from '../projects/project.js';
import {updateSetupParameters} from '../projects/setup-update.js';
import {validateLibraryTool} from '../tools/tool-library.js';

// Reconstruct every reference from the current native drawing. A guest
// never supplies a profile ID, coordinates, cutter, depth or permission.
export function resolveVectorEditor(request,{mode,channel,authorize,paths,thickness}){
 const descriptor=vectorEditorDescriptor(request);
 if(descriptor.mode!==mode||!descriptor.channels.includes(channel)||authorize?.(descriptor)!==true)
  throw Error('OPERATION_DENIED');
 if(!Number.isFinite(thickness)||thickness<.002||!paths?.length||paths.length>64||paths.some(p=>!['open','closed'].includes(p.kind))||
    new Set(paths.map(p=>p.id)).size!==paths.length)throw Error('INVALID_SELECTION');
 const {operation,selection}=request;
 const depth=Math.floor(Math.min(operation==='trace'?0.1:1,thickness/2)*1000)/1000;
 const defaults={operation,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:-depth};
 if(operation==='trace')defaults.depth=depth;
 if(operation==='contours2d')Object.assign(defaults,{contourDepthMode:'fixed',contourDepth:depth});
 if(operation==='profile2d')defaults.silhouetteSide='outside';
 const circles=paths.filter(p=>p.circle||p.drillCircle);
 if(operation==='drill'){
  const centers=circles.map(p=>drillHoleFromProfile('dxf',p));
  const radii=[...new Set(centers.map(h=>h.radius))].sort((a,b)=>a-b);
  if(radii.length!==2||radii[1]-radii[0]<.0005)throw Error('INVALID_SELECTION');
  const radius=radii[selection==='smaller'?0:1];
  return {...defaults,areaMode:'stock',diameter:2*radius,drillHoles:centers.filter(h=>h.radius===radius)};
 }
 const selected=paths.filter(p=>p.kind===(selection==='open'?'open':'closed')&&!circles.includes(p));
 if(!selected.length||selection==='outline'&&selected.length!==1||
    operation==='contours2d'&&paths.length!==1)throw Error('INVALID_SELECTION');
 return {...defaults,areaMode:'dxf-profile',dxfProfileIds:selected.map(p=>p.id)};
}

const eps=1e-5;
const vector=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(Number.isFinite);
const same=(a,b)=>vector(a,b.length)&&a.every((value,i)=>Math.abs(value-b[i])<=eps);
const named=value=>typeof value==='string'&&value.trim().length>0;
function requireSelection(ok,code){
 if(!ok)throw Object.assign(Error('Review the STEP selection, setup and approved tooling.'),{code});
}

// The editor may still show unproved or blind bores for manual review.
export function stepDrillCandidate(profile,origin){
 const hole=drillHoleFromProfile('step',profile);
 return {hole,work:toWork([...hole.xy,profile.z],origin)};
}

// Keep only the inputs used below in revision checks, never the source mesh,
// application objects or the rest of a user's library.
const physicalFields='tool diameter flute reach flutes shankDiameter holderDiameter holderLength drillAngle drillKind'.split(' ');
export function fabricationStamp(f){
 if(!f)return null;
 const {stock,origin,support}=f;
 return [stock?.confirmed,stock?.material,stock?.size,origin?.confirmed,origin?.position,origin?.axisX,
  support?.id,support?.confirmed,support?.bounds,support?.top,support?.maxPenetration,
  f.tools?.map(t=>[t.id,t.toolNumber,t.measured,...physicalFields.map(key=>t[key])]),
  f.presets?.map(p=>[p.id,p.toolId,p.approved,p.material,p.operation,
   Object.entries(p.parameters??{}).filter(([,v])=>typeof v!=='object')])];
}

function confirmedOrigin(s){
 const {stock,origin}=s.fabrication??{},p=s.setup,size=s.model.size,[mx,my]=stockMargins(p);
 const dimensions=[size[0]+2*mx,size[1]+2*my,p.top-stockBottom(size,p)];
 requireSelection(stock?.confirmed===true&&named(stock.material)&&[p.marginX,p.marginY,p.top,p.bottomMargin].every(x=>Number.isFinite(x)&&x>=0)&&
  same(stock.size,dimensions),'STOCK_REQUIRED');
 const resolved=resolveOrigin(size,p);
 requireSelection(s.workOffset==='G54'&&origin?.confirmed===true&&same(origin.position,resolved.position)&&origin.axisX===resolved.axisX,'ORIGIN_REQUIRED');
 return resolved;
}

function approvedParameters(s,descriptor,{toolId,presetId}){
 const {tools=[],presets=[],stock}=s.fabrication;
 const selected=tools.filter(t=>t.id===toolId),tool=selected[0];
 requireSelection(selected.length===1&&tool.measured===true&&descriptor.tools.includes(tool.tool)&&
  Number.isFinite(tool.reach)&&Number.isInteger(tool.flutes)&&tools.filter(t=>t.toolNumber===tool.toolNumber).length===1,'TOOL_MISMATCH');
 const approved=presets.filter(p=>p.id===presetId),preset=approved[0];
 requireSelection(approved.length===1&&preset.approved===true&&preset.material===stock.material&&
  preset.toolId===toolId&&preset.operation===descriptor.id,'PRESET_REQUIRED');
 const controls=validateOperationInput(preset.parameters,descriptor.preset,'preset');
 const physical=Object.fromEntries(physicalFields.filter(key=>Object.hasOwn(tool,key)).map(key=>[key,tool[key]]));
 const {name,notes,toolNumber,...cutting}=validateLibraryTool({...physical,toolNumber:tool.toolNumber,name:toolId,...controls});
 const parameters=updateSetupParameters({operation:descriptor.id,areaMode:descriptor.areaMode,pathControl:'continuous',meshMode:'adaptive',
  allowance:0,limitTopRef:'stock-top',limitTopOffset:0,...cutting,...controls},s.setup);
 return {toolNumber,parameters};
}

function checkThrough(s,p,profiles,origin,limits){
 const suggested=suggestDrillingHeights(p.drillHoles,profiles,p.top,origin.position[2]);
 requireSelection(suggested.type==='through'&&Math.abs(suggested.diameter-p.diameter)<=eps,'TOOL_MISMATCH');
 // Use the actual inward-rounded G54 limit, including the full conical tip.
 const bottom=stockBottom(s.model.size,p),penetration=bottom-limits.bottom,support=s.fabrication.support;
 requireSelection(penetration>validateDrillGeometry(p),'INCOMPLETE_BREAKTHROUGH');
 requireSelection(support?.confirmed===true&&named(support.id)&&Number.isFinite(support.top)&&Math.abs(support.top-bottom)<=eps&&
  Number.isFinite(support.maxPenetration)&&penetration<=support.maxPenetration+1e-9&&vector(support.bounds,4),'SUPPORT_REQUIRED');
 const [xmin,ymin,xmax,ymax]=support.bounds;
 for(const hole of p.drillHoles){
  const work=toWork([...hole.xy,hole.z],origin);
  const [x,y]=fromWork(work.map(v=>Number(v.toFixed(3))),origin);
  requireSelection(Math.min(x-xmin,xmax-x,y-ymin,ymax-y)>=p.diameter/2,'SUPPORT_REQUIRED');
 }
}

function candidates(s,id,origin){
 const {source,originalModel,model}=s;
 if(id==='drill'){
  const profiles=stepHolesForModel(source,originalModel,model);
  return profiles.flatMap(profile=>{
   const {type,entryZ,bottomZ}=profile.drilling;
   if(type!=='through'||!Number.isFinite(entryZ)||!Number.isFinite(bottomZ)||Math.abs(entryZ)>eps||Math.abs(bottomZ+model.size[2])>eps||
    profiles.some(other=>other!==profile&&same(other.circle.center,profile.circle.center)))return [];
   const {hole,work}=stepDrillCandidate(profile,origin);
   return [{geometry:hole,profile,summary:{entry:work,diameter:2*hole.radius,exitZ:bottomZ-origin.position[2],depth:entryZ-bottomZ,faces:stepHoleFaces(profile)}}];
  });
 }
 const floors=stepPocketFloorsForModel(source,originalModel,model);
 return floors.flatMap(floor=>{
  const evidence=stepPocketEvidence(floor);
  if(!evidence)return [];
  const {min,max}=floor.bounds,seed=min.map((x,i)=>(x+max[i])/2);
  const geometry=stepPocketFloorAt(floors,model,seed);
  if(geometry?.matchKey!==floor.matchKey)return [];
  const a=toWork([...min,floor.planeZ],origin),b=toWork([...max,0],origin);
  const bounds={min:a.map((x,i)=>Math.min(x,b[i])),max:a.map((x,i)=>Math.max(x,b[i]))};
  return [{geometry,...evidence,summary:{floor:toWork([...seed,floor.planeZ],origin),minRadius:evidence.minRadius,
   depth:-floor.planeZ,bounds,dimensions:bounds.max.map((x,i)=>x-bounds.min[i]),area:evidence.area,faces:[evidence.faceId]}}];
 });
}

// One host-created scope per target and channel. Only list summaries and
// closed-schema requests cross adapters. The resolved row stays in the host
// for createProjectDraft.propose, without an editor write or a calculation.
export function createNativeSelectionService({state,channel,mode,authorize},{projectId,setupId,expectedRevision}){
 const issued=new Map();
 let scope;
 function read(id,version,inspect=false){
  const descriptor=nativeOperationDescriptor(id,version);
  requireSelection(descriptor.preset&&descriptor.channels.includes(channel)&&mode===descriptor.mode&&authorize?.(descriptor)===true,'OPERATION_DENIED');
  const s=state(projectId,setupId);
  requireSelection(projectId&&setupId&&s?.id===projectId&&s.identity&&s.setupId===setupId&&s.activeSetupId===setupId&&
   Number.isSafeInteger(expectedRevision)&&expectedRevision>=0&&s.revision===expectedRevision&&!s.pendingEdits&&!s.projectPending,'REVISION_CONFLICT');
  const {model,originalModel,source}=s;
  requireSelection(!s.rotary&&!s.assembly&&!model.assemblyParts&&!model.dxf&&source?.format==='step'&&source.step&&
   vector(s.rotation,3)&&same(s.rotation,model.orientation??[0,0,0])&&vector(model.size,3)&&model.size.every(v=>v>0),'UNSUPPORTED_SETUP');
  const origin=inspect?resolveOrigin(s.model.size,s.setup):confirmedOrigin(s);
  const stamp=JSON.stringify([s.documentGeneration,s.modelRevision,s.geometryRevision,s.rotation,model.orientation,model.size,s.setup,
   source.key,source.step.translationMM,s.catalogGeneration,s.stockStamp,fabricationStamp(s.fabrication)]);
  const identity=[s.identity,model,originalModel,model.triangles,originalModel.triangles,source.step,source.step.data,stamp];
  if(!scope){
   const body=stepSelectionBody(source.step);
   requireSelection(body,'UNSUPPORTED_BODY');
   scope={body,identity};
  }
  requireSelection(identity.every((value,i)=>value===scope.identity[i]),'REVISION_CONFLICT');
  const regions=candidates(s,id,origin);
  return {s,descriptor,origin,regions};
 }
 function list(id,version){
  const {regions}=read(id,version);
  return regions.map(({summary,geometry})=>{
   const signature=JSON.stringify([scope.body,id,geometry]);
   if(!issued.has(signature))issued.set(signature,crypto.randomUUID());
   return {selectionRef:issued.get(signature),...summary};
  });
 }
 function resolve(id,version,request){
  const {s,descriptor,origin,regions}=read(id,version);
  validateOperationInput(request,descriptor.parameters);
  const current=new Map(regions.map(region=>[issued.get(JSON.stringify([scope.body,id,region.geometry])),region]));
  const selected=request.selectionRefs.map(ref=>current.get(ref));
  requireSelection(selected.every(Boolean),'INVALID_SELECTION');
  const {toolNumber,parameters}=approvedParameters(s,descriptor,request);
  if(id==='drill')parameters.drillHoles=selected.map(row=>row.geometry);
  else parameters.cadPocket=selected[0].geometry;
  const p=validateOperationParameters(parameters,s.model.triangles.length);
  validate(p,s.model);
  const limits=resolveMachiningLimits(s.model.size,p);
  if(id==='drill')checkThrough(s,p,regions.map(row=>row.profile),origin,limits);
  else{
   const {planeZ,bounds}=p.cadPocket;
   requireSelection(limits.bottom<=planeZ+eps&&p.top-planeZ<=p.flute&&p.diameter/2<=selected[0].minRadius&&
    bounds.min.every((value,i)=>bounds.max[i]-value>p.diameter),'UNREACHABLE_POCKET');
  }
  return {toolNumber,parameters:p};
 }
 // Diagnostics can describe regions in an unconfirmed setup. They cannot
 // issue selections or bypass the physical checks in list and resolve.
 function inspect(id,version){
  return read(id,version,true).regions.map(({summary})=>structuredClone(summary));
 }
 return {list,resolve,inspect};
}
