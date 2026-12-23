import {stepProfilesForModel,stepHolesForModel,stepPocketFloorsForModel,stepContourFacesForModel,stepContourFaceAt,stepParallelFacesForModel,stepParallelFaceAt,stepParallelOutline,stepParallelJob} from '../importers/step-profiles.js';
import {adaptive2DSTEPFloor,adaptive2DSTEPFootprint,trianglesAbove} from '../cam/adaptive/adaptive-2d-cad.js';
import {createSelectionGeometry,isCADFaceAvailable} from '../geometry/selection-geometry.js';
import {selectedCADProfiles} from '../cam/2d/profile-2d.js';

// Each view contains just this instance's triangles, in the common stock
// frame. The existing STEP reader verifies the rigid transform against every
// vertex. Never normalize here, or put the original CAD bytes in worker jobs.
const views=new WeakMap();
const tag=(id,profile)=>({...profile,matchKey:id+':'+profile.matchKey});
const belongs=(key,id)=>typeof key==='string'&&key.startsWith(id+':');
const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-6;
const same=(a,b)=>Array.isArray(a)?Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i])):close(a,b);
const reject=()=>{throw Error('assembly.cadUnavailable');};

export function assemblyCAD(layout,model){
 const cached=views.get(model);
 if(cached?.layout===layout)return cached.api;
 const sources=new Map(layout.sources.map(s=>[s.id,s]));
 const pieces=new Map(layout.instances.map(i=>[i.id,i]));
 const byId=new Map(model.assemblyParts.map(part=>[part.id,part]));
 const positioned=new Map();
 function view(id){
  if(positioned.has(id))return positioned.get(id);
  const part=byId.get(id),item=pieces.get(id),data=sources.get(part?.sourceId);
  if(!part||!item||!data||item.sourceId!==data.id||model.assemblyLimited||
     part.count!==data.model.triangles.length||!!part.step!==!!data.source?.step)reject();
  const oriented={size:model.size,orientation:item.rotation,triangles:model.triangles.slice(part.start,part.start+part.count)};
  const value={id,part,oriented,args:[data.source,data.model,oriented]};
  positioned.set(id,value);
  return value;
 }
 const hitPart=hit=>hit&&model.assemblyParts.find(p=>hit.index>=p.start&&hit.index<p.start+p.count);
 const selected=ids=>ids.filter(id=>byId.get(id)?.step);
 function owner(key,ids){
  const id=ids?.find(id=>belongs(key,id));
  if(!id||!byId.get(id)?.step)reject();
  return view(id);
 }
 function fromHit(ids,hit){
  const part=hitPart(hit);
  return part?.step&&ids.includes(part.id)?view(part.id):null;
 }
 function profiles(ids,drilling=false){
  const read=drilling?stepHolesForModel:stepProfilesForModel;
  return selected(ids).flatMap(id=>read(...view(id).args).map(p=>tag(id,p)));
 }
 function pocketFloors(ids,hit){
  if(hit){
   const v=fromHit(ids,hit);
   if(!v)return [];
   ids=[v.id];
  }
  return selected(ids).flatMap(id=>stepPocketFloorsForModel(...view(id).args).map(p=>tag(id,p)));
 }
 function contourAt(ids,hit){
  const v=fromHit(ids,hit);
  if(!v)return {reason:hit?'unsupported':'miss'};
  const result=stepContourFaceAt(stepContourFacesForModel(...v.args),hit);
  return result.loops?{loops:result.loops.map(p=>tag(v.id,p))}:result;
 }
 function parallelAt(ids,hit){
  const v=fromHit(ids,hit);
  if(!v)return null;
  const face=stepParallelFaceAt(stepParallelFacesForModel(...v.args),hit);
  return face?{id:v.id+':'+face.id}:null;
 }
 function outline(keys){
  const edges=[],bounds={min:[Infinity,Infinity],max:[-Infinity,-Infinity]};
  for(const {id,step} of byId.values()){
   const ids=keys.filter(k=>belongs(k,id)).map(k=>k.slice(id.length+1));
   if(!step||!ids.length)continue;
   const part=stepParallelOutline(...view(id).args,ids);
   if(!part.bounds)continue;
   for(const edge of part.edges)edges.push(edge);
   for(let i=0;i<2;i++){
    bounds.min[i]=Math.min(bounds.min[i],part.bounds.min[i]);
    bounds.max[i]=Math.max(bounds.max[i],part.bounds.max[i]);
   }
  }
  return {edges,bounds:edges.length?bounds:null};
 }
 function parallel(p){
  const ids=selected(p.assemblyIds),keys=p.cadParallelFaces;
  if(!ids.length)return undefined;
  const contacts=[],planarFacets=[],regions=keys?new Array(keys.length):undefined;
  for(const id of ids){
   const local=keys?.filter(k=>belongs(k,id));
   const job=stepParallelJob(...view(id).args,local?.length?local.map(k=>k.slice(id.length+1)):undefined);
   for(const c of job.contacts)contacts.push(c);
   for(const t of job.planarFacets)planarFacets.push(t);
   local?.forEach((key,i)=>{regions[keys.indexOf(key)]=job.regions[i];});
  }
  if(keys?.some((_,i)=>!regions[i]))reject();
  return {contacts,planarFacets,regions};
 }
 function checkedFloor(p){
  const saved=p.cadPocket,v=owner(saved?.matchKey,p.assemblyIds);
  const floor=adaptive2DSTEPFloor(...v.args,{...saved,matchKey:saved.matchKey.slice(v.id.length+1)});
  if(!same(floor.loops,saved.loops)||!same(floor.bounds.min,saved.bounds?.min)||!same(floor.bounds.max,saved.bounds?.max))reject();
  return {floor:tag(v.id,floor),v};
 }
 // Resolve saved geometry against its original instance again before a
 // calculation. A matching key alone is insufficient after a placement change.
 function validate(p){
  for(const key of p.cadFaces??[]){
   owner(key,p.assemblyIds);
   if(!isCADFaceAvailable(model,key))reject();
  }
  for(const key of p.cadParallelFaces??[])owner(key,p.assemblyIds);
  if(p.cadPockets!==undefined){
   if(p.operation!=='contours2d'||p.areaMode!=='cad-pocket'||!Array.isArray(p.cadPockets)||!p.cadPockets.length||
      p.cadPockets.length>1000||p.cadPocket&&p.cadPockets[0]?.matchKey!==p.cadPocket.matchKey)reject();
   for(const floor of p.cadPockets)checkedFloor({...p,cadPocket:floor});
  }else if(p.cadPocket)checkedFloor(p);
  const selections=[...selectedCADProfiles(p),...(p.drillHoles??[]).filter(h=>h.kind==='step')];
  const indexes=new Map();
  for(const item of selections){
   const v=owner(item.matchKey,p.assemblyIds);
   if(!indexes.has(v)){
    const index=new Map();
    for(const profile of stepProfilesForModel(...v.args)){
     const key=v.id+':'+profile.matchKey;
     if(!index.has(key))index.set(key,[]);
     index.get(key).push(profile);
    }
    indexes.set(v,index);
   }
   const radius=item.kind==='step'?item.radius:item.circle?.radius;
   const matches=indexes.get(v).get(item.matchKey)?.filter(q=>close(q.z,item.z)&&
    (radius===undefined?!q.circle:close(q.circle?.radius,radius)));
   if(matches?.length!==1)reject();
   const [current]=matches;
   if(item.kind==='step'){
    if(!current.circle||!same(current.circle.center,item.xy)||!close(current.circle.radius,item.radius))reject();
   }else if(!same(current.points,item.points)||!!current.circle!==!!item.circle||
    current.circle&&(!same(current.circle.center,item.circle.center)||!close(current.circle.radius,item.circle.radius)))reject();
  }
 }
 function projection(ids,cutoff){
  const triangles=[];
  for(const id of ids){
   const v=view(id);
   const rows=v.part.step?adaptive2DSTEPFootprint(...v.args,cutoff).triangles:
    trianglesAbove(v.oriented.triangles,cutoff===undefined?-Infinity:cutoff+1e-8);
   for(const row of rows)triangles.push(row);
  }
  return triangles;
 }
 function boundary(ids){
  return createSelectionGeometry({triangles:projection(ids)},{areaMode:'silhouette'}).boundarySegments;
 }
 function adaptive(p,limits,cutoff){
  if(!selected(p.assemblyIds).length||p.areaMode==='cavity')return undefined;
  if(p.areaMode==='cad-pocket'){
   const {floor,v}=checkedFloor(p);
   const z=Math.max(floor.planeZ,limits.bottom-p.allowance);
   return {floor,obstacleTriangles:adaptive2DSTEPFootprint(...v.args,z).triangles};
  }
  // A saved mesh-only face selection may coexist with other checked STEP parts.
  // Keep its original scope, never expand it to all selected silhouettes.
  if(p.areaMode==='faces'&&p.areaFaces?.length&&p.areaFaces.every(index=>{
   const part=hitPart({index});
   return part&&!part.step&&p.assemblyIds.includes(part.id);
  }))return undefined;
  if(!['stock','silhouette'].includes(p.areaMode))reject();
  const triangles=projection(p.assemblyIds);
  if(p.areaMode==='silhouette'&&p.silhouetteSide==='outside')return {triangles};
  return {triangles,obstacleTriangles:projection(p.assemblyIds,cutoff)};
 }
 const api={partView:view,hitPart,profiles,pocketFloors,contourAt,parallelAt,outline,parallel,validate,boundary,adaptive};
 views.set(model,{layout,api});
 return api;
}
