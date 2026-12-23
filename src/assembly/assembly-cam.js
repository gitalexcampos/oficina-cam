import {assemblyWarnings,instanceGeometry,validateAssembly} from './assembly.js';
import {createSelectionGeometry} from '../geometry/selection-geometry.js';
import {assemblyCAD} from './assembly-cad.js';
import {assemblyChamferLines} from './assembly-chamfer.js';
import {assemblyChamferJobs} from './assembly-machining.js';
import {chamferCADId,chamferRimId,chamferSelections} from '../cam/2d/chamfer-geometry.js';
import {cadProfileParameters,selectedCADProfiles} from '../cam/2d/profile-2d.js';
import {selectedCavities} from '../cam/3d/cavity.js';
import {resolveMachiningLimits} from '../cam/engine.js';

// The layout uses distances from the bottom. Planners, G54 and the stock
// simulator use the stock top as Z0. Do not normalize a second time: that
// would erase the gap to the edges or to the upper face of the stock.
const placedMeshes=new WeakMap(),targetViews=new WeakMap();
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function sameSource(a,b){
 const left=a?.source?.step,right=b?.source?.step;
 return !!a&&a.model===b?.model&&(left===right||
  !!left&&!!right&&left.data===right.data&&same(left.translationMM??[],right.translationMM??[]));
}
export function assemblySceneChanged(a,b){
 return !same(a.size,b.size)||a.instances.length!==b.instances.length||
  a.instances.some((p,i)=>{
   const q=b.instances[i];
   return p.id!==q.id||p.sourceId!==q.sourceId||!same(p.rotation,q.rotation)||!same(p.position,q.position);
  })||a.sources.some(s=>{
   const next=b.sources.find(x=>x.id===s.id);
   return !sameSource(s,next);
  });
}
export function assemblyCamModel(layout){
 validateAssembly(layout);
 const size=layout.size.slice(),sources=new Map(layout.sources.map(s=>[s.id,s.model]));
 const assemblyLimited=layout.instances.reduce((n,i)=>n+sources.get(i.sourceId).triangles.length,0)>1000000;
 const triangles=[],assemblyParts=[],cadFaceRanges=[];
 const steps=new Map(layout.sources.filter(s=>s.source?.step).map(s=>[s.id,s.source.step]));
 let cadTessellationToleranceMM=0;
 let start=0;
 for(const item of layout.instances){
  const source=sources.get(item.sourceId),g=instanceGeometry(layout,item),min=item.position.slice();
  min[2]-=size[2];
  const count=source.triangles.length,max=min.map((v,i)=>v+g.size[i]);
  const part={id:item.id,sourceId:item.sourceId,name:item.name,min,max,start,count};
  const step=steps.get(item.sourceId);
  const padding=source.cadTessellationToleranceMM??step?.toleranceMM;
  if(padding!==undefined)part.cadPadding=padding;
  if(step){
   part.step=true;
   if(!assemblyLimited&&source.cadFaceRanges?.length){
    part.mapped=true;
    // OCCT face identifiers are source-local, while mesh indices are global.
    for(const {id,first,last} of source.cadFaceRanges){
     cadFaceRanges.push({id:item.id+':'+id,first:start+first,last:start+last});
    }
    cadTessellationToleranceMM=Math.max(cadTessellationToleranceMM,source.cadTessellationToleranceMM??step.toleranceMM??0);
   }
  }
  assemblyParts.push(part);
  start+=count;
  if(assemblyLimited)continue;
  let placed=placedMeshes.get(item);
  if(placed?.source!==source||placed.depth!==size[2]){
   const m=g.matrix,t=g.offset;t[2]-=size[2];
   const rows=source.triangles.map(row=>{
    const out=new Array(9);
    for(let i=0;i<9;i+=3){
     const x=row[i],y=row[i+1],z=row[i+2];
     for(let k=0;k<3;k++){
      const j=k*3,v=m[j]*x+m[j+1]*y+m[j+2]*z+t[k],hi=k===2?0:size[k],lo=k===2?-size[k]:0;
      out[i+k]=Math.abs(v-hi)<1e-7?hi:Math.abs(v-lo)<1e-7?lo:v;
     }
    }
    return out;
   });
   placed={source,depth:size[2],rows};placedMeshes.set(item,placed);
  }
  for(const row of placed.rows)triangles.push(row);
 }
 return {size,triangles,orientation:[0,0,0],assemblyLimited,assemblyParts,...(cadFaceRanges.length?{cadFaceRanges,cadTessellationToleranceMM}:{}),assemblyIssues:assemblyWarnings(layout)};
}

export function assemblyTargetView(model,ids){
 const key=JSON.stringify(ids),cached=targetViews.get(model);
 if(cached?.key===key)return cached;
 const chosen=new Set(ids),indices=[],triangles=[];
 for(const part of model.assemblyParts)if(chosen.has(part.id))for(let i=part.start;i<part.start+part.count;i++){
  indices.push(i);triangles.push(model.triangles[i]);
 }
 const target={size:model.size,triangles},view={key,target,selected:new Set(indices)};
 targetViews.set(model,view);
 return view;
}
export function assemblyOutline(view){
 if(!view.boundary){
  try{view.boundary=createSelectionGeometry(view.target,{areaMode:'silhouette'}).boundarySegments;}
  catch{view.boundary=[];}
 }
 return view.boundary;
}

// Only translate a proven match within its original instance. Shape, source,
// orientation or cutting plane changes need a new choice, even if an old ID
// happens to exist on an otherwise identical copy at the previous location.
function remapChamfer(p,layout,{previous,previousModel,model}){
 const moves=new Map(),ids=p.assemblyIds;
 for(const id of ids){
  const a=previous.instances.find(i=>i.id===id),b=layout.instances.find(i=>i.id===id);
  if(!a||!b||a.sourceId!==b.sourceId||!same(a.rotation,b.rotation)||
     !sameSource(previous.sources.find(s=>s.id===a.sourceId),layout.sources.find(s=>s.id===b.sourceId))||
     Math.abs((a.position[2]-previous.size[2])-(b.position[2]-layout.size[2]))>1e-7)return null;
  const dx=b.position[0]-a.position[0],dy=b.position[1]-a.position[1];
  moves.set(id,q=>[q[0]+dx,q[1]+dy,...q.slice(2)]);
  if(dx||dy)p.blankConfirmed=false;
 }
 if(p.areaMode==='silhouette'&&!p.chamferSides?.length)return p;
 if(!['silhouette','cavity','faces','model-lines','cad-profile'].includes(p.areaMode))return null;
 model??=assemblyCamModel(layout);
 if(model.assemblyLimited)return null;
 const sides=new Map();
 if(p.areaMode==='model-lines'||p.areaMode==='cad-profile'){
  const lines=p.profileLines??[],profiles=selectedCADProfiles(p);
  if(!lines.length&&!profiles.length)return null;
  if(lines.length){
   // Get the exact oriented coordinates again. Do not accumulate rounding
   // errors after a sequence of drags, or trust a recycled STEP edge number.
   const pool=new Map(assemblyChamferLines(layout,model,ids).map(edge=>[edge.id,edge]));
   const near=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=1e-7);
   const updated=[];
   for(const line of lines){
    const shift=moves.get(line.id.split(':',1)[0]),edge=pool.get(line.id);
    if(!edge||!shift||!near(shift(line.a),edge.a)||!near(shift(line.b),edge.b)||!!edge.arc!==!!line.arc)return null;
    if(line.arc&&(!near(shift(line.arc.center),edge.arc.center)||line.arc.sweep!==edge.arc.sweep||
       line.arc.radius!==edge.arc.radius||line.points.length!==edge.points.length||
       line.points.some((q,i)=>!near(shift(q),edge.points[i]))))return null;
    updated.push(edge);sides.set(line.id,line.id);
   }
   p.profileLines=updated;
  }
  if(profiles.length){
   const translated=profiles.map(profile=>{
    const id=profile.matchKey.split(':',1)[0],shift=moves.get(id);
    const copy={...profile,points:profile.points.map(shift)};
    if(profile.circle)copy.circle={...profile.circle,center:shift(profile.circle.center)};
    sides.set(id+':'+chamferCADId(profile),id+':'+chamferCADId(copy));
    return copy;
   });
   Object.assign(p,cadProfileParameters(translated));
   assemblyCAD(layout,model).validate(p);
  }
 }else{
  previousModel??=assemblyCamModel(previous);
  const old=assemblyChamferJobs(previousModel,p);
  if(p.areaMode==='faces'){
   // Global mesh indices can change when an unrelated instance disappears.
   const byId=new Map(model.assemblyParts.map(part=>[part.id,part]));
   p.areaFaces=old.flatMap(({part,p:child})=>child.areaFaces.map(i=>byId.get(part.id).start+i));
  }
  if(p.areaMode==='cavity'){
   const owner=new Map();
   for(const {part,p:child} of old)for(const c of selectedCavities(child))owner.set(c,part.id);
   p.areaCavities=selectedCavities(p).map(c=>{
    const shift=moves.get(owner.get(c));
    return {...c,seed:shift(c.seed),loops:c.loops.map(loop=>loop.map(shift)),
     bounds:{min:shift(c.bounds.min),max:shift(c.bounds.max)}};
   });
   delete p.areaCavity;
  }
  if(!p.chamferSides?.length)return p;
  // Rim IDs are computed in stock coordinates. Pair by the entire translated
  // boundary rather than by contour order, then use the newly computed ID.
  const remapped=new Map();
  function collect(jobs,before){
   for(const {part,model:target,p:child} of jobs){
    if(!child.chamferSides?.length)continue;
    const limits=resolveMachiningLimits(target.size,child),shift=moves.get(part.id);
    for(const rim of chamferSelections(target,child,{limits})){
     const points=before?rim.points.map(shift):rim.points;
     const key=part.id+':'+chamferRimId(points.map(q=>q.map(v=>Math.round(v*1e7))),rim.z);
     const id=part.id+':'+rim.id;
     if(before){
      if(remapped.has(key))return false;
      remapped.set(key,id);
     }else if(remapped.has(key)){
      const prev=remapped.get(key);
      if(sides.has(prev))return false;
      sides.set(prev,id);
     }
    }
   }
   return true;
  }
  if(!collect(old,true)||!collect(assemblyChamferJobs(model,p),false))return null;
 }
 if(p.chamferSides?.length){
  if(p.chamferSides.some(s=>!sides.has(s.id)))return null;
  p.chamferSides=p.chamferSides.map(({id,side})=>({id:sides.get(id),side}));
 }
 return p;
}

export function updateAssemblyParameters(p,layout,options={}){
 const {legacy=false,previous}=options;
 const ids=layout.instances.map(i=>i.id),face=p.operation==='face';
 const old=p.assemblyIds??(legacy?[ids[0]]:[]);
 const assemblyIds=face?ids:old.filter(id=>ids.includes(id));
 // A saved selection in mesh coordinates cannot be silently reused when the
 // topology, position or concatenation order changes. Keep the cutting data.
 const param={...p,assemblyIds,marginX:0,marginY:0,top:0,bottomMargin:0};
 if(p.areaMode!=='faces')param.areaFaces=[];
 let review=!face&&(!assemblyIds.length||old.length!==assemblyIds.length||legacy);
 if(p.operation==='chamfer'){
  if(!review&&previous){
   try{
    const updated=remapChamfer({...param},layout,options);
    if(updated)return {param:updated,review:false};
   }catch{/* Unavailable or ambiguous geometry requires explicit review. */}
   review=true;
  }
  if(p.chamferSides?.length||p.profileLines?.length)review=true;
  if(review)param.blankConfirmed=false;
  delete param.chamferSides;delete param.profileLines;
 }
 if(face||!['silhouette','stock',undefined].includes(p.areaMode)||p.zRegion||p.drillHoles?.length||p.profileTabPoints?.length){
  review||=!face;
  for(const k of ['cadPocket','cadPockets','cadFaces','cadParallelFaces','cadProfiles','cadProfile','areaCavity','areaCavities','zRegion','dxfProfileIds'])delete param[k];
  param.areaMode=['profile2d','chamfer'].includes(p.operation)?'silhouette':'stock';
  param.areaFaces=[];
  if(p.drillHoles)param.drillHoles=[];
  if(p.profileTabPoints)param.profileTabPoints=[];
 }
 return {param,review};
}
