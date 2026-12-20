import {assemblyWarnings,instanceGeometry,validateAssembly} from './assembly.js';
import {createSelectionGeometry} from '../geometry/selection-geometry.js';

// The layout uses distances from the bottom. Planners, G54 and the stock
// simulator use the stock top as Z0. Do not normalize a second time: that
// would erase the gap to the edges or to the upper face of the stock.
const placedMeshes=new WeakMap(),targetViews=new WeakMap();
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function assemblySceneChanged(a,b){
 return !same(a.size,b.size)||a.instances.length!==b.instances.length||
  a.instances.some((p,i)=>{
   const q=b.instances[i];
   return p.id!==q.id||p.sourceId!==q.sourceId||!same(p.rotation,q.rotation)||!same(p.position,q.position);
  })||a.sources.some(s=>{
   const next=b.sources.find(x=>x.id===s.id);
   return s.model!==next?.model||!!s.source?.step!==!!next.source?.step;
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

export function updateAssemblyParameters(p,layout,{legacy=false}={}){
 const ids=layout.instances.map(i=>i.id),face=p.operation==='face';
 const old=p.assemblyIds??(legacy?[ids[0]]:[]);
 const assemblyIds=face?ids:old.filter(id=>ids.includes(id));
 // A saved selection in mesh coordinates cannot be silently reused when the
 // topology, position or concatenation order changes. Keep the cutting data.
 const param={...p,assemblyIds,marginX:0,marginY:0,top:0,bottomMargin:0};
 if(p.areaMode!=='faces')param.areaFaces=[];
 let review=!face&&(!assemblyIds.length||old.length!==assemblyIds.length||legacy);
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
