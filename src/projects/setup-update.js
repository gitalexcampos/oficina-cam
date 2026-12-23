import {leadGeometryKey,leadPositionRefs} from '../cam/leads/options.js';
import {selectedCavities} from '../cam/3d/cavity.js';
import {remapProjectRegions,revokeFinishingClearance,reviewChamferRimSides} from './project-regions.js';
import {chamferCADId} from '../cam/2d/chamfer-geometry.js';
import {selectedCADProfiles} from '../cam/2d/profile-2d.js';
import {isCADFaceAvailable} from '../geometry/selection-geometry.js';
import {stockMargins} from '../geometry/stock.js';

const setupUpdateKeys=['originAxis','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'];
const setupRotationCache=new WeakMap(),setupRotationEpsilon=1e-6;

// An incomplete input is deliberately copied as null, so validation can reject
// it when recalculating. Operation-specific heights, tools and feeds stay intact.
export function updateSetupParameters(parameters,setup){
 const copy=structuredClone(parameters);
 for(const key of setupUpdateKeys)if(Object.hasOwn(setup,key))copy[key]=structuredClone(setup[key]);
 // A new work zero does not change the stock, but additional material
 // invalidates the operator's confirmation about the cleared surface.
 if(copy.leads?.precleared||copy.zPrecleared&&(copy.leads?.enabled||copy.scallopRefine)){
  const before=stockMargins(parameters),after=stockMargins(copy);
  if(before.some((v,i)=>v!==after[i])||(copy.top??0)!==(parameters.top??0)||(copy.bottomMargin??0)!==(parameters.bottomMargin??0))
   revokeFinishingClearance(copy);
 }
 return copy;
}

function setupRotationMatrix(model){
 const angles=model.orientation??[0,0,0];
 if(!Array.isArray(angles)||angles.length!==3||!angles.every(Number.isFinite))return null;
 const [[cx,sx],[cy,sy],[cz,sz]]=angles.map(a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)]);
 return [[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx],[sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx],[-sy,cy*sx,cy*cx]];
}
export function setupRotationPoint(transform,point){return transform.matrix.map((row,i)=>row.reduce((sum,value,j)=>sum+value*point[j],transform.shift[i]));}
export function setupRotationTransform(previousModel,nextModel){
 if(!previousModel||!nextModel)return null;
 let nextCache=setupRotationCache.get(previousModel);if(!nextCache){nextCache=new WeakMap();setupRotationCache.set(previousModel,nextCache);}
 if(nextCache.has(nextModel))return nextCache.get(nextModel);
 // Models are immutable snapshots from rotateModel. Validate correspondence
 // once per pair, rather than trusting equal triangle counts or cached indices.
 const reject=()=>{nextCache.set(nextModel,null);return null;},previous=previousModel.triangles,next=nextModel.triangles;
 if(!Array.isArray(previous)||!Array.isArray(next)||!previous.length||previous.length!==next.length)return reject();
 const a=setupRotationMatrix(previousModel),b=setupRotationMatrix(nextModel);if(!a||!b)return reject();
 const matrix=b.map(row=>a.map(other=>row.reduce((sum,value,k)=>sum+value*other[k],0)));
 if(!Array.isArray(previous[0])||!Array.isArray(next[0]))return reject();
 const transform={matrix,shift:[0,0,0]};transform.shift=next[0].slice(0,3).map((value,i)=>value-setupRotationPoint(transform,previous[0].slice(0,3))[i]);
 for(let i=0;i<previous.length;i++){
  const oldTriangle=previous[i],newTriangle=next[i];
  if(!Array.isArray(oldTriangle)||!Array.isArray(newTriangle)||oldTriangle.length!==9||newTriangle.length!==9||!oldTriangle.every(Number.isFinite)||!newTriangle.every(Number.isFinite))return reject();
  for(let j=0;j<9;j+=3){const point=setupRotationPoint(transform,oldTriangle.slice(j,j+3));if(point.some((value,k)=>Math.abs(value-newTriangle[j+k])>setupRotationEpsilon))return reject();}
 }
 transform.preservesUp=matrix[2].every((value,i)=>Math.abs(value-(i===2?1:0))<1e-10)&&Math.abs(matrix[0][2])<1e-10&&Math.abs(matrix[1][2])<1e-10;
 nextCache.set(nextModel,transform);return transform;
}
function setupRotationProjectable(triangle){
 const u=[0,1,2].map(i=>triangle[i+3]-triangle[i]),v=[0,1,2].map(i=>triangle[i+6]-triangle[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 return Math.abs(n[2])>=Math.hypot(...n)*1e-5&&Math.abs(n[2])>0;
}
function setupRotationCavity(selection,transform){
 if(!selection||!Number.isFinite(selection.planeZ)||!Array.isArray(selection.seed)||selection.seed.length!==2||!selection.seed.every(Number.isFinite)||!Array.isArray(selection.loops)||!selection.loops.length)return null;
 const move=point=>setupRotationPoint(transform,[...point,selection.planeZ]),loops=[];
 for(const loop of selection.loops){
  if(!Array.isArray(loop)||loop.length<3||loop.some(point=>!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)))return null;
  loops.push(loop.map(point=>move(point).slice(0,2)));
 }
 const seed=move(selection.seed),bounds={min:[Infinity,Infinity],max:[-Infinity,-Infinity]};
 for(const point of loops[0])for(let i=0;i<2;i++){bounds.min[i]=Math.min(bounds.min[i],point[i]);bounds.max[i]=Math.max(bounds.max[i],point[i]);}
 return {...structuredClone(selection),seed:seed.slice(0,2),planeZ:seed[2],loops,bounds};
}

// Face indices survive rotateModel; XY cavity chains only survive transformations
// that keep the opening horizontal and facing +Z. Every retained cavity is then
// detected again on the new mesh, including its islands, before authorizing it.
export function rotateOperationRegions(previousModel,nextModel,parameters){
 const region=reviewChamferRimSides(nextModel,rotateSelectedGeometry(previousModel,nextModel,parameters));
 const copy=region.parameters;
 if(!copy.leads?.enabled)return region;
 revokeFinishingClearance(copy);
 const refs=leadPositionRefs(copy.leads);
 if(!refs.length)return region;
 const transform=setupRotationTransform(previousModel,nextModel);
 // Only the same, proven, upward-facing geometry can carry a point. Do
 // not silently validate a selection already invalid before the rotation.
 const previousKey=leadGeometryKey(parameters);
 if(!transform?.preservesUp||region.needsAreaReview||refs.some(ref=>ref.id&&ref.id!==previousKey)){
  for(const ref of refs)ref.id='review';
  return {...region,needsAreaReview:true};
 }
 const id=leadGeometryKey(copy);
 for(const ref of refs){
  [ref.x,ref.y]=setupRotationPoint(transform,[ref.x,ref.y,0]);
  ref.id=id;
 }
 return region;
}
function rotateSelectedGeometry(previousModel,nextModel,parameters){
 const copy=structuredClone(parameters),mode=copy.areaMode??'stock';
 // Rotating a line may reverse the reference arrow and therefore its cut
 // side. Require re-selection instead of guessing the new orientation.
 if(mode==='model-lines'){
  const count=copy.profileLines?.length??0;copy.profileLines=[];
  delete copy.chamferSides;
  return {parameters:copy,needsAreaReview:count>0,keptCount:0,lostCount:count};
 }
 copy.areaFaces=[];copy.areaCavities=[];delete copy.areaCavity;
 let keptCount=0,lostCount=0;
 if(['zContour','scallop'].includes(copy.operation)){
  copy.zPrecleared=false;
  if(copy.zRegion||mode==='faces'&&parameters.areaCavities?.length){
   delete copy.zRegion;
   return {parameters:copy,needsAreaReview:true,keptCount:0,lostCount:1};
  }
 }
 if(['drill','bore','thread','screwSeat','tap'].includes(copy.operation)){
  if(copy.blankConfirmed)copy.blankConfirmed=false;
  const holes=copy.drillHoles??[];
  const transform=holes.length?setupRotationTransform(previousModel,nextModel):null;
  copy.drillHoles=transform?.preservesUp?holes.map(hole=>{
   const [x,y,z]=setupRotationPoint(transform,[...hole.xy,hole.z??0]);
   return {...hole,xy:[x,y],...(hole.kind==='step'?{z}:{})};
  }):[];
  keptCount=copy.drillHoles.length;lostCount=holes.length-keptCount;
  return {parameters:copy,needsAreaReview:lostCount>0,keptCount,lostCount};
 }
 if(mode==='cad-pocket'){
  const floors=copy.cadPockets??(copy.cadPocket?[copy.cadPocket]:[]);
  const transform=floors.length?setupRotationTransform(previousModel,nextModel):null;
  const kept=transform?.preservesUp?floors.map(f=>setupRotationCavity(f,transform)).filter(Boolean):[];
  delete copy.cadPocket;delete copy.cadPockets;
  if(kept.length)copy.cadPocket=kept[0];
  if(kept.length>1)copy.cadPockets=kept;
  const lostCount=floors.length-kept.length;
  return {parameters:copy,needsAreaReview:lostCount>0,keptCount:kept.length,lostCount};
 }
 if(mode==='cad-profile'){
  const transform=setupRotationTransform(previousModel,nextModel),profiles=selectedCADProfiles(copy);
  if(!transform?.preservesUp||!profiles.length)return remapProjectRegions(previousModel,nextModel,copy);
  const place=point=>setupRotationPoint(transform,[...point,0]).slice(0,2);
  for(const profile of profiles){
   profile.points=profile.points.map(place);
   if(profile.circle)profile.circle.center=place(profile.circle.center);
   profile.z=setupRotationPoint(transform,[0,0,profile.z])[2];
  }
  if(copy.profileTabPoints)copy.profileTabPoints=copy.profileTabPoints.map(place);
  // A planar rotation preserves the inside/outside of a proven closed wire.
  // The canonical arrow of each separately selected line or arc may flip.
  const lostCount=copy.profileLines?.length??0;
  delete copy.profileLines;
  if(copy.chamferSides?.length){
   const ids=new Map(selectedCADProfiles(parameters).map((profile,i)=>[chamferCADId(profile),chamferCADId(profiles[i])]));
   const sides=copy.chamferSides.filter(pick=>ids.has(pick.id)).map(pick=>({...pick,id:ids.get(pick.id)}));
   if(sides.length)copy.chamferSides=sides;else delete copy.chamferSides;
  }
  const needsAreaReview=lostCount>0||(copy.chamferSides?.length??0)<(parameters.chamferSides?.length??0);
  return {parameters:copy,needsAreaReview,keptCount:profiles.length,lostCount};
 }
 if(['profile2d','chamfer'].includes(copy.operation)&&mode==='silhouette'){
  const points=Array.isArray(copy.profileTabPoints)?copy.profileTabPoints:[],active=copy.profileTabs===true&&copy.profileTabPosition==='manual';copy.profileTabPoints=[];
  if(!active)return {parameters:copy,needsAreaReview:false,keptCount,lostCount};
  const transform=setupRotationTransform(previousModel,nextModel);
  if(!transform?.preservesUp)return {parameters:copy,needsAreaReview:true,keptCount:0,lostCount:points.length};
  copy.profileTabPoints=points.map(point=>setupRotationPoint(transform,[...point,0]).slice(0,2));
  return remapProjectRegions(nextModel,nextModel,copy);
 }
 if(mode!=='faces'&&mode!=='cavity')return {parameters:copy,needsAreaReview:false,keptCount,lostCount};
 const transform=setupRotationTransform(previousModel,nextModel);
 if(mode==='faces'&&parameters.cadFaces){
  copy.cadFaces=parameters.cadFaces.filter(id=>isCADFaceAvailable(nextModel,id));
  const keptCount=copy.cadFaces.length,lostCount=parameters.cadFaces.length-keptCount;
  return {parameters:copy,needsAreaReview:lostCount>0,keptCount,lostCount};
 }
 if(mode==='faces'&&parameters.cadParallelFaces){
  const faceIds=parameters.cadParallelFaces;
  if(transform?.preservesUp)return {parameters:copy,needsAreaReview:false,keptCount:faceIds.length,lostCount:0};
  delete copy.cadParallelFaces;
  return {parameters:copy,needsAreaReview:faceIds.length>0,keptCount:0,lostCount:faceIds.length};
 }
 if(mode==='faces'){
  const faces=Array.isArray(parameters.areaFaces)?[...new Set(parameters.areaFaces)]:[];
  for(const index of faces){if(transform&&Number.isInteger(index)&&nextModel.triangles[index]&&setupRotationProjectable(nextModel.triangles[index]))copy.areaFaces.push(index);else lostCount++;}
  keptCount=copy.areaFaces.length;
 }else{
  let selections;try{selections=selectedCavities(parameters);}catch{selections=[];lostCount=1;}
  if(transform?.preservesUp){
   if(Number.isFinite(copy.cavityHeight))copy.cavityHeight=setupRotationPoint(transform,[0,0,copy.cavityHeight])[2];
   for(const selection of selections){const transformed=setupRotationCavity(selection,transform);if(transformed)copy.areaCavities.push(transformed);else lostCount++;}
   const checked=remapProjectRegions(nextModel,nextModel,copy);copy.areaCavities=checked.parameters.areaCavities;keptCount=checked.keptCount;lostCount+=checked.lostCount;
  }else{
   lostCount+=selections.length;
   // A manual section plane cannot follow a tilt as a scalar Z value. Reset
   // only the next-pick height; keep the selected mode empty for explicit review.
   copy.cavityHeightMode='auto';copy.cavityHeight=0;
  }
 }
 return {parameters:copy,needsAreaReview:lostCount>0||keptCount===0,keptCount,lostCount};
}
