import {reviewOrigin} from '../geometry/origin-geometry.js';
import {profileLineSources} from '../ui/profile-line-ui.js';
import {reversibleProfileLine} from '../cam/2d/profile-lines.js';
import {stepParallelFacesForModel,stepPocketFloorsForModel,stepPocketFloorAt,stepHolesForModel,stepProfilesForModel,matchSTEPProfile} from '../importers/step-profiles.js';
import {drillHoleFromProfile,detectedDrillProfile} from '../cam/2d/drilling.js';
import {selectedCADProfiles,cadProfileParameters} from '../cam/2d/profile-2d.js';
import {chamferCADId} from '../cam/2d/chamfer-geometry.js';
import {remapProjectRegions,sameChamferProfile,reviewParkedRegion} from './project-regions.js';
import {leadPositionRefs} from '../cam/leads/options.js';
import {isCADFaceAvailable} from '../geometry/selection-geometry.js';
import {rotateModel} from '../cam/engine.js';
import {assemblyWarnings,replaceAssemblySource} from '../assembly/assembly.js';
import {assemblyCamModel,updateAssemblyParameters} from '../assembly/assembly-cam.js';
import {checkAssemblyBudget} from './project.js';

// The active workspace and a linked, inactive setup must apply the exact
// same topology checks in their own coordinate systems. Cache STEP lookups
// only for this one replacement and orientation.
export function remapConfigurationRegions(previousModel,previousOriginal,previousSource,rotated,m,source){
 let profiles,previousProfiles,previousDrilling,nextDrilling,pocketFloors,parallelFaces;
 function retainedProfiles(previous){
  if(!previous.length||!source?.step)return [];
  if(!profiles){try{profiles=stepProfilesForModel(source,m,rotated);}catch{profiles=[];}}
  const matches=previous.map(profile=>matchSTEPProfile(profile,profiles));
  const counts=new Map();
  for(const match of matches)if(match)counts.set(match,(counts.get(match)??0)+1);
  return matches.filter(match=>counts.get(match)===1);
 }
 function remapChamfer(parameters,region){
  const previous=parameters.areaMode==='cad-profile'?selectedCADProfiles(parameters):[];
  if(previous.length&&!previousProfiles){
   try{previousProfiles=stepProfilesForModel(previousSource,previousOriginal,previousModel);}catch{previousProfiles=[];}
  }
  const verified=previous.filter(profile=>sameChamferProfile(profile,matchSTEPProfile(profile,previousProfiles)));
  const kept=retainedProfiles(verified),originals=new Map(verified.map(profile=>[chamferCADId(profile),profile]));
  // A uniquely resized hole stays editable, but its old side and preparation
  // cannot authorize cutting the new edge, even in automatic mode.
  const unchanged=kept.filter(profile=>sameChamferProfile(profile,originals.get(chamferCADId(profile))));
  const before=parameters.profileLines??[],lines=[];
  // Revalidate each directed pick in both source frames. An unchanged ID is
  // not proof that either the endpoints or the interior of an arc survived.
  for(const line of before)try{
   const original=profileLineSources(previousModel,{source:previousSource,original:previousOriginal,includeArcs:true},[line]);
   const [current]=profileLineSources(rotated,{source,original:m,includeArcs:true},original);
   lines.push(current);
  }catch{/* Keep independent, verified picks available for review. */}
  const updated={...region.parameters,...cadProfileParameters(kept)};
  if(lines.length){
   updated.profileLines=lines;
   if(!kept.length)updated.areaMode='model-lines';
  }
  const selected=new Set([...unchanged.map(chamferCADId),...lines.map(line=>line.id)]);
  const sides=(parameters.chamferSides??[]).filter(({id})=>selected.has(id));
  if(sides.length)updated.chamferSides=structuredClone(sides);
  const keptCount=kept.length+lines.length,lostCount=previous.length+before.length-keptCount;
  const needsAreaReview=lostCount>0||unchanged.length!==kept.length||sides.length<(parameters.chamferSides?.length??0)||!keptCount&&region.needsAreaReview;
  if(parameters.blankConfirmed)updated.blankConfirmed=!needsAreaReview;
  return {parameters:updated,needsAreaReview,keptCount,lostCount};
 }
 function remap(parameters){
  const region=remapProjectRegions(previousModel,rotated,parameters);
  if(Object.hasOwn(region.parameters,'zPrecleared'))region.parameters.zPrecleared=false;
  // STEP face matching replaces the mesh review flag. Preserve any pending
  // lead review independently, even if the face itself is still available.
  const reviewLeads=region.parameters.leads?.enabled&&leadPositionRefs(region.parameters.leads).some(ref=>ref.id==='review');
  if(parameters.operation==='chamfer'&&['model-lines','cad-profile'].includes(parameters.areaMode))return remapChamfer(parameters,region);
  if(parameters.areaMode==='model-lines'){
   const before=parameters.profileLines??[];
   try{
    const {operation,tool}=parameters,reversible=reversibleProfileLine(parameters);
    if(reversible)profileLineSources(previousModel,{source:previousSource,original:previousOriginal,operation,tool},before);
    const current=profileLineSources(rotated,{source,original:m,operation,tool},before);
    // Source lookups return canonical edges. Keep the exact, verified arrow order.
    const retained=reversible?structuredClone(before):current;
    return {...region,parameters:{...region.parameters,profileLines:retained},needsAreaReview:false,keptCount:retained.length,lostCount:0};
   }catch{return region;}
  }
  if(parameters.cadFaces?.length){
   const kept=source?.step?parameters.cadFaces.filter(id=>isCADFaceAvailable(rotated,id)):[],lostCount=parameters.cadFaces.length-kept.length;
   const updated={...region.parameters,cadFaces:kept};
   return {...region,parameters:updated,needsAreaReview:lostCount>0||!!reviewLeads||(['zContour','scallop'].includes(parameters.operation)&&!!(parameters.zRegion||parameters.areaCavities?.length)),keptCount:kept.length,lostCount};
  }
  if(parameters.cadParallelFaces?.length){
   if(!parallelFaces){
    try{parallelFaces=source?.step?stepParallelFacesForModel(source,m,rotated):[];}catch{parallelFaces=[];}
   }
   const updated={...region.parameters},kept=parameters.cadParallelFaces.filter(id=>{
    const matches=parallelFaces.filter(face=>face.id===id);return matches.length===1&&!!matches[0].outline;
   });
   if(source?.step)updated.cadParallelFaces=kept;else delete updated.cadParallelFaces;
   const lostCount=parameters.cadParallelFaces.length-kept.length;
   return {...region,parameters:updated,needsAreaReview:lostCount>0||!!reviewLeads,keptCount:kept.length,lostCount};
  }
  if(['drill','bore','thread','screwSeat','tap'].includes(parameters.operation)){
   const holes=parameters.drillHoles??[];
   if(holes.some(hole=>hole.kind==='step')&&!profiles){
    try{profiles=source?.step?stepProfilesForModel(source,m,rotated):[];}catch{profiles=[];}
   }
   const kept=[];let drillingDepthChanged=false;
   if(profiles?.length&&!previousDrilling){
    try{previousDrilling=stepHolesForModel(previousSource,previousOriginal,previousModel);}catch{previousDrilling=[];}
    try{nextDrilling=stepHolesForModel(source,m,rotated);}catch{nextDrilling=[];}
   }
   for(const hole of holes){
    if(hole.kind==='manual'){kept.push(structuredClone(hole));continue;}
    if(hole.kind!=='step')continue;
    const match=matchSTEPProfile({matchKey:hole.matchKey,z:hole.z,circle:{center:hole.xy,radius:hole.radius}},profiles??[]);
    if(!match?.circle||kept.some(other=>Math.hypot(other.xy[0]-match.circle.center[0],other.xy[1]-match.circle.center[1])<.0005))continue;
    const updatedHole=drillHoleFromProfile('step',match);kept.push(updatedHole);
    if(previousDrilling?.length){
     const old=detectedDrillProfile(hole,previousDrilling)?.drilling,next=detectedDrillProfile(updatedHole,nextDrilling)?.drilling;
     if(old?.type&&(!next?.type||old.type!==next.type||Math.abs(old.entryZ-next.entryZ)>1e-5||Math.abs(old.bottomZ-next.bottomZ)>1e-5||Math.abs(hole.radius-updatedHole.radius)>1e-5))drillingDepthChanged=true;
    }
   }
   const lostCount=holes.length-kept.length;
   return {...region,parameters:{...region.parameters,drillHoles:kept,...(parameters.blankConfirmed?{blankConfirmed:false}:{})},needsAreaReview:lostCount>0||drillingDepthChanged,lostCount,keptCount:kept.length};
  }
  if(parameters.areaMode==='cad-pocket'){
   const updated={...region.parameters};delete updated.cadPocket;delete updated.cadPockets;
   const floors=parameters.cadPockets??(parameters.cadPocket?[parameters.cadPocket]:[]),kept=[];
   if(floors.length&&source?.step){
    if(!pocketFloors){try{pocketFloors=stepPocketFloorsForModel(source,m,rotated);}catch{pocketFloors=[];}}
    for(const floor of floors){
     const matches=pocketFloors.filter(item=>item.matchKey===floor.matchKey);
     if(matches.length!==1)continue;
     const selected=stepPocketFloorAt(matches,rotated,floor.seed);
     if(selected)kept.push(selected);
    }
   }
   if(!source?.step)updated.areaMode='faces';
   if(kept.length)updated.cadPocket=kept[0];
   if(kept.length>1)updated.cadPockets=kept;
   const lostCount=floors.length-kept.length;
   return {...region,parameters:updated,needsAreaReview:lostCount>0||!!reviewLeads,lostCount,keptCount:kept.length};
  }
  if(parameters.areaMode!=='cad-profile'||!source?.step)return region;
  const previous=selectedCADProfiles(parameters);
  if(!previous.length)return region;
  const kept=retainedProfiles(previous);
  const manual=parameters.profileTabs&&parameters.profileTabPosition==='manual',lostCount=previous.length-kept.length+(manual?1:0);
  return {...region,parameters:{...region.parameters,...cadProfileParameters(kept)},needsAreaReview:lostCount>0,lostCount,keptCount:kept.length};
 }
 return remap;
}

// Retain only editable inputs. An old result is never safe after any change
// to a neighbouring instance, even for operations on a different part.
function updatedInput(entry,remap){
 const {result,staleReason,...input}=entry;
 const region=remap(entry.parameters??result?.p);
 return {...input,parameters:region.parameters,needsAreaReview:!!entry.needsAreaReview||region.needsAreaReview};
}

function refreshedAssembly(state,sourceId,model,source){
 const layout=state.assembly;
 const assembly=replaceAssemblySource(layout,sourceId??layout.sources[0].id,{model,source});
 checkAssemblyBudget(assembly);
 const counts=new Map(assembly.sources.map(part=>[part.id,part.model.triangles.length]));
 if(assembly.instances.reduce((n,part)=>n+counts.get(part.sourceId),0)>1000000)
  throw Object.assign(Error('assembly.capacity'),{code:'assembly.capacity'});
 const issues=assemblyWarnings(assembly);
 if(issues.outside.length||issues.overlaps.length)
  throw Object.assign(Error('assembly.invalidLayout'),{code:'assembly.invalidLayout'});
 const root=assembly.sources[0],legacy=!Array.isArray(state.draft.parameters.assemblyIds);
 function remap(parameters){
  const {param,review}=updateAssemblyParameters(parameters,assembly,{legacy,previous:layout});
  // Older layouts do the margin / fixture migration on first activation.
  if(legacy)delete param.assemblyIds;
  if(Object.hasOwn(param,'zPrecleared'))param.zPrecleared=false;
  return {parameters:param,needsAreaReview:review};
 }
 const setup=state.setup?.originGeometry?reviewOrigin(state.setup,root.source,root.model,assemblyCamModel(assembly),assembly):state.setup;
 return {...state,setup,originalModel:root.model,modelName:root.name,source:root.source,assembly,
  draft:updatedInput(state.draft,remap),...(state.drafts?{drafts:state.drafts.map(d=>reviewParkedRegion(d,remap(d.parameters).parameters))}:{}),
  operations:state.operations.map(e=>updatedInput(e,remap))};
}

// No live CAD controller, file handle, simulation cache or operation result is
// carried over. The caller validates the entire package before committing it.
export function updateConfigurationCAD(state,sourceId,model,source){
 if(state.rotary||state.workbench==='continuous')throw Error('Projeto 3+1 inválido ou incompatível.');
 if(state.assembly)return refreshedAssembly(state,sourceId,model,source);
 if(sourceId!=null)throw Error('Montagem do projeto inválida.');
 const oriented=m=>state.rotation.every(a=>a%360===0)?{...m,orientation:[0,0,0]}:rotateModel(m,state.rotation);
 const next=oriented(model);
 const setup=reviewOrigin(state.setup,source,model,next);
 const remap=remapConfigurationRegions(oriented(state.originalModel),state.originalModel,state.source,next,model,source);
 return {...state,setup,originalModel:model,modelName:source.name,source,
  draft:updatedInput(state.draft,remap),...(state.drafts?{drafts:state.drafts.map(d=>reviewParkedRegion(d,remap(d.parameters).parameters))}:{}),
  operations:state.operations.map(e=>updatedInput(e,remap))};
}
