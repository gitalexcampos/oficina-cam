import {detectCavity,selectedCavities} from '../cam/3d/cavity.js';
import {isFinishingLeadOperation,leadGeometryKey,leadPositionRefs} from '../cam/leads/options.js';
import {cadProfileParameters,profileSilhouetteLoops,selectedCADProfiles} from '../cam/2d/profile-2d.js';
import {chamferCADId,chamferSelections} from '../cam/2d/chamfer-geometry.js';
import {resolveMachiningLimits,rotateModel} from '../cam/engine.js';
import {matchSTEPProfile,stepProfilesForModel} from '../importers/step-profiles.js';

export function usesFinishingLinkOptimization(p){
 return p?.leads?.enabled===true&&isFinishingLeadOperation(p.operation)&&
  (p.leads.optimizeTransfers===true||p.leads.reduceFragments===true);
}

// Stored preferences can be reused after a geometry edit. Permission to
// travel close to a previously roughed surface is specific to that stock.
// A parked editor cannot confirm a new model or a new orientation on the operator's behalf.
export function reviewParkedRegion(draft,parameters){
 revokeFinishingClearance(parameters);
 if(parameters.operation==='chamfer')parameters.blankConfirmed=false;
 return {...draft,parameters,needsAreaReview:true};
}

export function revokeFinishingClearance(p){
 if(p.operation==='parallel'&&p.leads)delete p.leads.precleared;
 if(p.zPrecleared)p.zPrecleared=false;
}

// Both callers have cleared the copy's selections. Check the original for
// cavities that bounded a face selection before continuing with face mapping.
export function invalidateZRegion(parameters,copy){
 if(!['zContour','scallop'].includes(copy.operation))return null;
 copy.zPrecleared=false;
 if(copy.zRegion||copy.areaMode==='faces'&&parameters.areaCavities?.length){
  delete copy.zRegion;
  return {parameters:copy,needsAreaReview:true,keptCount:0,lostCount:1};
 }
 return null;
}

// Both models use the same oriented, normalized coordinates. We deliberately
// do not guess translations or scale changes when an STL's extents change.
const projectRegionsEpsilon=1e-6,projectRegionsCache=new WeakMap();
function projectRegionsNear(a,b){return a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=projectRegionsEpsilon);}
function projectRegionsVertices(triangle){return [triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6,9)].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);}
function projectRegionsTriangleKey(triangle){return projectRegionsVertices(triangle).map(p=>p.join(',')).join('|');}
function projectRegionsCenter(triangle){return [0,1,2].map(a=>(triangle[a]+triangle[a+3]+triangle[a+6])/3);}
function projectRegionsGrid(point){return point.map(v=>Math.floor(v/projectRegionsEpsilon));}
function projectRegionsTriangleMatch(a,b){
 const av=[a.slice(0,3),a.slice(3,6),a.slice(6,9)],bv=[b.slice(0,3),b.slice(3,6),b.slice(6,9)];
 for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]])if(av.every((v,i)=>projectRegionsNear(v,bv[order[i]])))return true;
 return false;
}
function projectRegionsForModel(model){let cache=projectRegionsCache.get(model);if(!cache){cache={triangles:null,cavities:new Map()};projectRegionsCache.set(model,cache);}return cache;}
function projectRegionsTriangleIndex(model){
 const cache=projectRegionsForModel(model);if(cache.triangles)return cache.triangles;
 const exact=new Map(),grid=new Map();model.triangles.forEach((triangle,index)=>{const key=projectRegionsTriangleKey(triangle),cell=projectRegionsGrid(projectRegionsCenter(triangle)).join(',');if(!exact.has(key))exact.set(key,[]);exact.get(key).push(index);if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(index);});
 return cache.triangles={exact,grid};
}
function projectRegionsFaces(previousModel,nextModel,faces){
 const {exact,grid}=projectRegionsTriangleIndex(nextModel),mapped=[],used=new Set(),cursors=new Map();let lost=0,work=0;
 for(const oldIndex of new Set(faces)){
  const triangle=Number.isInteger(oldIndex)?previousModel.triangles[oldIndex]:null;if(!triangle){lost++;continue;}
  const key=projectRegionsTriangleKey(triangle),candidates=exact.get(key)??[];let cursor=cursors.get(key)??0;
  while(cursor<candidates.length&&used.has(candidates[cursor]))cursor++;
  let match=candidates[cursor];cursors.set(key,match===undefined?cursor:cursor+1);
  if(match===undefined){
   const cell=projectRegionsGrid(projectRegionsCenter(triangle)),matches=[];
   search:for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(const candidate of grid.get([cell[0]+x,cell[1]+y,cell[2]+z].join(','))??[]){
    if(++work>10000000)break search;if(!used.has(candidate)&&projectRegionsTriangleMatch(triangle,nextModel.triangles[candidate]))matches.push(candidate);
   }
   // Multiple near but different triangles are ambiguous. Exact duplicates are
   // already handled above; do not guess which neighboring surface was selected.
   if(work<=10000000&&matches.length===1)match=matches[0];
  }
  if(match===undefined)lost++;else{used.add(match);mapped.push(match);}
 }
 return {faces:mapped,kept:mapped.length,lost};
}
function projectRegionsCollinear(a,b,c){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1],length=Math.hypot(c[0]-a[0],c[1]-a[1]);
 return length>projectRegionsEpsilon&&Math.abs(ux*vy-uy*vx)<=projectRegionsEpsilon*length&&ux*vx+uy*vy>=0;
}
function projectRegionsSimpleLoop(loop){
 if(!Array.isArray(loop)||loop.length<3||loop.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))return null;
 const points=[];for(const p of loop){if(points.length&&projectRegionsNear(points.at(-1),p))continue;while(points.length>=2&&projectRegionsCollinear(points.at(-2),points.at(-1),p))points.pop();points.push(p);}
 if(points.length>1&&projectRegionsNear(points[0],points.at(-1)))points.pop();
 let changed=true;while(changed&&points.length>3){changed=false;if(projectRegionsCollinear(points.at(-2),points.at(-1),points[0])){points.pop();changed=true;}if(points.length>3&&projectRegionsCollinear(points.at(-1),points[0],points[1])){points.shift();changed=true;}}
 return points.length>=3?points:null;
}
function projectRegionsLoopMatch(a,b,budget){
 const oldLoop=projectRegionsSimpleLoop(a),newLoop=projectRegionsSimpleLoop(b);if(!oldLoop||!newLoop||oldLoop.length!==newLoop.length)return false;
 const size=oldLoop.length;for(let start=0;start<size;start++)if(projectRegionsNear(oldLoop[0],newLoop[start]))for(const direction of [1,-1]){
  let same=true;for(let i=0;i<size;i++){if(++budget.work>8000000)return false;if(!projectRegionsNear(oldLoop[i],newLoop[(start+direction*i+size)%size])){same=false;break;}}if(same)return true;
 }
 return false;
}
function projectRegionsCavityMatch(oldSelection,newSelection){
 if(!oldSelection||!Array.isArray(oldSelection.loops)||Math.abs(oldSelection.planeZ-newSelection.planeZ)>projectRegionsEpsilon||oldSelection.loops.length!==newSelection.loops.length||Boolean(oldSelection.clippedToModelBounds)!==Boolean(newSelection.clippedToModelBounds))return false;
 const budget={work:0};if(!projectRegionsLoopMatch(oldSelection.loops[0],newSelection.loops[0],budget))return false;
 const matched=new Set([0]);for(let i=1;i<oldSelection.loops.length;i++){let match=-1;for(let j=1;j<newSelection.loops.length;j++)if(!matched.has(j)&&projectRegionsLoopMatch(oldSelection.loops[i],newSelection.loops[j],budget)){match=j;break;}if(match<0)return false;matched.add(match);}return true;
}
function projectRegionsCavities(nextModel,selections){
 const cache=projectRegionsForModel(nextModel).cavities,kept=[];let lost=0;
 for(const selection of selections){
  if(!selection||!Array.isArray(selection.seed)||selection.seed.length!==2||!selection.seed.every(Number.isFinite)||!Number.isFinite(selection.planeZ)){lost++;continue;}
  const key=[...selection.seed,selection.planeZ].join(',');let updated;
  try{
   if(cache.has(key))updated=cache.get(key);else{updated=detectCavity(nextModel,{x:selection.seed[0],y:selection.seed[1],z:selection.planeZ});if(cache.size>=1000)cache.clear();cache.set(key,updated);}
   if(!updated||!projectRegionsCavityMatch(selection,updated)){lost++;continue;}kept.push(structuredClone(updated));
  }catch{cache.set(key,null);lost++;}
 }
 return {cavities:kept,kept:kept.length,lost};
}

// A STEP key describes the wire in source coordinates. The normalized
// placement can still change, even if the source key survives an edit.
export function sameChamferProfile(a,b,requireSamples=false){
 return !!b&&a.matchKey===b.matchKey&&Math.abs(a.z-b.z)<=projectRegionsEpsilon&&
  !!a.circle===!!b.circle&&(!a.circle||projectRegionsNear(a.circle.center,b.circle.center)&&
   Math.abs(a.circle.radius-b.circle.radius)<=projectRegionsEpsilon)&&
  (requireSamples?a.points.length===b.points.length&&a.points.every((q,i)=>projectRegionsNear(q,b.points[i])):
   projectRegionsLoopMatch(a.points,b.points,{work:0}));
}

// Saved points are editable JSON. Before allowing the first calculation,
// prove every sample against the embedded STEP, including the closing span.
// Work in each source's oriented frame without building a combined mesh.
export function reviewSavedChamferProfiles(state){
 const {assembly}=state,frames=new Map();
 function valid(profile,owner){
  const part=assembly?.instances.find(i=>i.id===owner);
  if(assembly&&!part)return false;
  const {model,source}=part?assembly.sources.find(s=>s.id===part.sourceId):{model:state.originalModel,source:state.source};
  if(!source?.step)return false;
  const angles=part?.rotation??state.rotation,key=JSON.stringify([part?.sourceId,angles]);
  if(!frames.has(key)){
   try{
    const view=angles.every(a=>a%360===0)?model:rotateModel(model,angles);
    frames.set(key,{profiles:stepProfilesForModel(source,model,view),height:view.size[2]});
   }catch{frames.set(key,null);}
  }
  const frame=frames.get(key);
  if(!frame)return false;
  let saved=profile;
  if(part){
   const [x,y,z]=part.position,local=([u,v])=>[u-x,v-y];
   saved={...profile,matchKey:profile.matchKey.slice(owner.length+1),points:profile.points.map(local),
    z:profile.z-(z+frame.height-assembly.size[2])};
   if(profile.circle)saved.circle={...profile.circle,center:local(profile.circle.center)};
  }
  return sameChamferProfile(saved,matchSTEPProfile(saved,frame.profiles),true);
 }
 for(const item of [state.draft,...(state.drafts??[]),...state.operations]){
  const p=item.parameters;
  if(p.operation!=='chamfer'||p.areaMode!=='cad-profile')continue;
  const rejected=new Set(),kept=selectedCADProfiles(p).filter(profile=>{
   const owner=assembly?profile.matchKey.split(':',1)[0]:'';
   if((!assembly||p.assemblyIds?.includes(owner))&&valid(profile,owner))return true;
   rejected.add((assembly?owner+':':'')+chamferCADId(profile));
   return false;
  });
  if(!rejected.size)continue;
  item.needsAreaReview=true;p.blankConfirmed=false;
  delete p.cadProfile;delete p.cadProfiles;
  Object.assign(p,cadProfileParameters(kept));
  if(!kept.length&&p.profileLines?.length)p.areaMode='model-lines';
  if(p.chamferSides){
   p.chamferSides=p.chamferSides.filter(side=>!rejected.has(side.id));
   if(!p.chamferSides.length)delete p.chamferSides;
  }
 }
}

function chamferRimCounts(model,p){
 const counts=new Map();
 try{
  const limits=resolveMachiningLimits(model.size,p);
  for(const {id} of chamferSelections(model,p,{limits}))counts.set(id,(counts.get(id)??0)+1);
 }catch{counts.clear();}
 return counts;
}

// A side belongs to a unique loop in both frames. Matching the new model
// alone could activate a stale choice for a rim that did not exist before.
export function reviewChamferRimSides(model,region,previousModel,previous){
 const p=region.parameters;
 if(p.operation!=='chamfer')return region;
 if((p.chamferSides?.length||p.blankConfirmed)&&['silhouette','faces','cavity'].includes(p.areaMode)){
  const before=chamferRimCounts(previousModel,previous),after=chamferRimCounts(model,p);
  // Implicit selection includes all rims, even ones without a manual side.
  if(!before.size||before.size!==after.size||[...before].some(([id,n])=>n!==1||after.get(id)!==1))
   region.needsAreaReview=true;
  const sides=p.chamferSides??[],kept=sides.filter(({id})=>before.get(id)===1&&after.get(id)===1);
  if(kept.length!==sides.length)region.needsAreaReview=true;
  if(kept.length)p.chamferSides=kept;else delete p.chamferSides;
 }
 if(region.needsAreaReview)p.blankConfirmed=false;
 return region;
}

export function remapProjectRegions(previousModel,nextModel,parameters){
 return reviewChamferRimSides(nextModel,remapRegionSelections(previousModel,nextModel,parameters),previousModel,parameters);
}

function remapRegionSelections(previousModel,nextModel,parameters){
 const copy=structuredClone(parameters),mode=copy.areaMode??'stock';let keptCount=0,lostCount=0;
 // A silhouette is implicit and vector IDs can be recycled after an edit.
 // Keep the marker visible but require a fresh pick on the new geometry.
 const markLeadReview=()=>{
  const refs=copy.leads?.enabled?leadPositionRefs(copy.leads):[];
  for(const ref of refs)ref.id='review';
  return refs.length>0;
 };
 if(mode==='model-lines'){
  lostCount=copy.profileLines?.length??0;copy.profileLines=[];
  delete copy.cadProfile;delete copy.cadProfiles;delete copy.chamferSides;
  return {parameters:copy,needsAreaReview:lostCount>0,keptCount,lostCount};
 }
 // Clear inactive selections too: they refer to the old triangulation and must
 // not reappear later merely by switching the region mode.
 copy.areaFaces=[];delete copy.areaCavity;copy.areaCavities=[];
 // A matching XY opening or CAD face ID does not prove that the surface
 // under a finishing point, or the adjacent wall, stayed at the same Z.
 // Proven rotations are handled separately by rotateOperationRegions.
 const reviewFinish=previousModel!==nextModel&&
  (isFinishingLeadOperation(copy.operation)||copy.operation==='adaptive2d')&&markLeadReview();
 if(previousModel!==nextModel)revokeFinishingClearance(copy);
 if(copy.operation==='contours2d'&&['stock','silhouette'].includes(mode)&&previousModel!==nextModel&&markLeadReview())
  return {parameters:copy,needsAreaReview:true,keptCount,lostCount};
 const invalidated=invalidateZRegion(parameters,copy);
 if(invalidated)return invalidated;
 if(mode==='dxf-profile'&&copy.operation==='chamfer'&&(!previousModel.dxf||!nextModel.dxf)){
  lostCount=copy.dxfProfileIds?.length??0;copy.dxfProfileIds=[];delete copy.chamferSides;
  return {parameters:copy,needsAreaReview:true,keptCount,lostCount};
 }
 if(mode==='dxf-profile'&&previousModel.dxf&&nextModel.dxf){
  // Vector IDs are segment positions. A different silhouette (even with the
  // same IDs) can invert a V-Carve region or move a manually placed tab.
  const cache=projectRegionsForModel(nextModel);
  if(cache.comparedDrawing!==previousModel.dxf){
   const geometry=d=>JSON.stringify([d.originMM,d.segments,d.vectorPaths]);
   cache.identicalDrawing=geometry(previousModel.dxf)===geometry(nextModel.dxf);
   cache.comparedDrawing=previousModel.dxf;
  }
  const ids=copy.dxfProfileIds??[],tabs=copy.profileTabPoints??[];
  if(cache.identicalDrawing)return {parameters:copy,needsAreaReview:reviewFinish,keptCount:ids.length,lostCount:0};
  markLeadReview();
  lostCount=ids.length+tabs.length;
  copy.dxfProfileIds=[];
  delete copy.dxfPocketIslands;
  delete copy.chamferSides;
  if(copy.profileTabPoints)copy.profileTabPoints=[];
  return {parameters:copy,needsAreaReview:lostCount>0,keptCount,lostCount};
 }
 if(mode==='cad-profile'){
  const lostCount=selectedCADProfiles(copy).length+(copy.profileLines?.length??0);
  delete copy.cadProfile;delete copy.cadProfiles;
  delete copy.profileLines;delete copy.chamferSides;
  copy.profileTabPoints=[];
  return {parameters:copy,needsAreaReview:true,keptCount:0,lostCount};
 }
 if(['profile2d','chamfer'].includes(copy.operation)&&mode==='silhouette'){
  const points=Array.isArray(copy.profileTabPoints)?copy.profileTabPoints:[],active=copy.profileTabs===true&&copy.profileTabPosition==='manual';copy.profileTabPoints=[];
  const review=previousModel!==nextModel&&markLeadReview();
  if(!active)return {parameters:copy,needsAreaReview:review,keptCount,lostCount};
  // A manual bridge is attached to an exterior contour, not an arbitrary XY
  // point. Never silently project a lost bridge onto a different wall.
  const cache=projectRegionsForModel(nextModel);
  if(cache.profileLoops===undefined){try{cache.profileLoops=profileSilhouetteLoops(nextModel);}catch{cache.profileLoops=null;}}
  for(const point of points){
   let distance=Infinity;
   if(Array.isArray(point)&&point.length===2&&point.every(Number.isFinite))for(const loop of cache.profileLoops??[])for(let i=1;i<loop.length;i++){
    const a=loop[i-1],b=loop[i],dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/q)):0;
    distance=Math.min(distance,Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy));
   }
   if(distance<=projectRegionsEpsilon){copy.profileTabPoints.push(point.slice());keptCount++;}else lostCount++;
  }
  return {parameters:copy,needsAreaReview:review||lostCount>0||keptCount===0,keptCount,lostCount};
 }
 if(mode==='faces'){
  const faces=Array.isArray(parameters.areaFaces)?parameters.areaFaces:[],mapped=projectRegionsFaces(previousModel,nextModel,faces);copy.areaFaces=mapped.faces;keptCount=mapped.kept;lostCount=mapped.lost;
  if(copy.operation==='profile2d'&&copy.profileTabs&&copy.profileTabPosition==='manual'){copy.profileTabPoints=[];lostCount++;}
  return {parameters:copy,needsAreaReview:reviewFinish||lostCount>0||keptCount===0,keptCount,lostCount};
 }
 if(mode==='cavity'){
  let selected;try{selected=selectedCavities(parameters);}catch{selected=[];lostCount=1;}
  const mapped=projectRegionsCavities(nextModel,selected);copy.areaCavities=mapped.cavities;keptCount=mapped.kept;lostCount+=mapped.lost;if(copy.operation==='profile2d'&&copy.profileTabs&&copy.profileTabPosition==='manual'){copy.profileTabPoints=[];lostCount++;}
  // Re-detection may order equivalent loops differently. Rebind a 3D
  // preference only when every cavity and island was matched in model XY.
  // Rotations map the points explicitly in rotateOperationRegions.
  if(copy.operation==='adaptive3d'&&copy.leads?.enabled&&previousModel!==nextModel){
   const refs=leadPositionRefs(copy.leads);
   if(refs.length){
    const key=leadGeometryKey(parameters);
    if(lostCount||!keptCount||refs.some(ref=>ref.id&&ref.id!==key)){
     markLeadReview();
     return {parameters:copy,needsAreaReview:true,keptCount,lostCount};
    }
    const current=leadGeometryKey(copy);
    for(const ref of refs)ref.id=current;
   }
  }
  return {parameters:copy,needsAreaReview:reviewFinish||lostCount>0||keptCount===0,keptCount,lostCount};
 }
 return {parameters:copy,needsAreaReview:reviewFinish,keptCount,lostCount};
}
