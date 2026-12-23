import {tapClearanceEnvelope} from '../cam/2d/tapping.js';
import {selectedCavities} from '../cam/3d/cavity.js';
import {analyzeFixtureCollisions,assertFixtureClearance,createFixtureCollisionQuery,FIXTURE_LIMIT} from '../safety/fixtures.js';
import {createFootprintXY,footprintsConflict,footprintSweepConflict} from './assembly-clearance.js';
import {cadProfileParameters,selectedCADProfiles} from '../cam/2d/profile-2d.js';
import {simulationMotionSegments} from '../simulation/simulation.js';
import {stockMargins} from '../geometry/stock.js';

// All calculations stay in the same stock frame. Part placement has already
// been applied by the assembly builder. Never translate finished paths or
// reset the stock origin between copies (G54, rest stock, fixtures and arcs).
const epsilon=1e-7;
const fail=(reason,details)=>{const code='assembly.'+reason;throw Object.assign(Error(code),{code},details);};
const xyz=v=>Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Number.isFinite(v[i]));
const inside=(part,xy,extra=epsilon)=>Array.isArray(xy)&&[0,1].every(i=>
 xy[i]>=part.min[i]-extra&&xy[i]<=part.max[i]+extra);

// The composite mesh's size is the whole blank. Only machining references
// to the model follow the selected parts. G54, explicit stock references
// and user-supplied offsets keep their original meanings.
import {mergeChamferResults} from '../cam/2d/chamfer.js';
const heightKeys=['limitTopRef','limitTopOffset','limitBottomRef','limitBottomOffset'];
export function assemblyHeightParameters(model,p){
 if(!model?.assemblyParts||!p?.assemblyIds?.length||p.operation==='face')return p;
 const ids=new Set(p.assemblyIds),parts=model.assemblyParts.filter(part=>ids.has(part.id));
 if(!parts.length||parts.length!==ids.size)return p;
 const top=Math.max(...parts.map(part=>part.max[2])),bottom=Math.min(...parts.map(part=>part.min[2]));
 const refs={'model-top':Math.abs(top)<epsilon?0:top,
  'model-bottom':Math.abs(bottom+model.size[2])<epsilon?-model.size[2]:bottom};
 const local={...p};
 for(const prefix of ['limitTop','limitBottom']){
  const ref=p[prefix+'Ref']??(prefix==='limitTop'?'stock-top':'model-bottom');
  if(!Object.hasOwn(refs,ref))continue;
  const offset=p[prefix+'Offset']??0;
  if(!Number.isFinite(offset)||Math.abs(offset)>100000)fail('invalidLayout');
  local[prefix+'Ref']='stock-top';
  local[prefix+'Offset']=refs[ref]-(p.top??0)+offset;
 }
 return local;
}

// Never trust an index derived by the interactive layout. Rebuild lazily
// from the actual placed triangles supplied to this worker invocation.
function machiningGeometry(model){
 const shapes=new Map();
 function padding(part){
  const margin=part.cadPadding??(part.step?model.cadTessellationToleranceMM??.05:0);
  if(!Number.isFinite(margin)||margin<0||margin>100)fail('invalidLayout');
  return margin;
 }
 function shape(part){
  if(shapes.has(part))return shapes.get(part);
  const {start,count,min,max}=part,xy=new Float64Array(6*count);
  let k=0;
  for(let i=start;i<start+count;i++){
   const row=model.triangles[i];
   for(let j=0;j<9;j+=3){xy[k++]=row[j]-min[0];xy[k++]=row[j+1]-min[1];}
  }
  const value=createFootprintXY(xy,[max[0]-min[0],max[1]-min[1]],padding(part));
  shapes.set(part,value);
  return value;
 }
 function at(points,parts){
  const eligible=parts.filter(part=>points.every(q=>inside(part,q,.002)));
  if(eligible.length<2)return eligible[0];
  // Bounding rectangles in a nested layout can overlap. Avoid assigning a
  // hole or contour to the first rectangle merely because of list order.
  const matches=eligible.filter(part=>points.every(q=>footprintSweepConflict(shape(part),part.min,q,q,.002)));
  return matches.length===1?matches[0]:null;
 }
 return {shape,padding,at};
}

function validatedParts(model,p,geometry){
 const {size,triangles,assemblyParts:parts,assemblyIssues:issues}=model??{};
 if(!p||!Array.isArray(parts)||!parts.length||parts.length>256||!xyz(size)||size.some(v=>v<=0)||
    !Array.isArray(triangles)||model.assemblyLimited||triangles.length>1000000||
    issues?.outside?.length||issues?.overlaps?.length||
    [p.top,p.bottomMargin??0,...stockMargins(p)].some(v=>v!==0))fail('invalidLayout');
 const ids=new Set();
 let offset=0;
 for(const part of parts){
  if(!part||typeof part.id!=='string'||!part.id||ids.has(part.id)||part.start!==offset||!Number.isInteger(part.count)||part.count<1||
     !xyz(part.min)||!xyz(part.max)||part.min.some((lo,i)=>lo>=part.max[i]||
      lo<(i===2?-size[2]:0)-epsilon||part.max[i]>(i===2?0:size[i])+epsilon))fail('invalidLayout');
  // The collision envelope must actually contain the mesh it protects.
  // Reject a stale or incomplete range instead of silently machining it.
  for(let i=offset;i<offset+part.count;i++){
   const row=triangles[i];
   if(!Array.isArray(row)||row.length!==9)fail('invalidLayout');
   for(let j=0;j<9;j++){
    const v=row[j],axis=j%3;
    if(!Number.isFinite(v)||v<part.min[axis]-epsilon||v>part.max[axis]+epsilon)fail('invalidLayout');
   }
  }
  ids.add(part.id);offset+=part.count;
 }
 if(offset!==triangles.length)fail('invalidLayout');
 // Disjoint heights cannot make one part under another accessible. Check
 // projected triangles when only the bounding rectangles intersect.
 for(let i=0;i<parts.length;i++)for(let j=0;j<i;j++){
  const a=parts[i],b=parts[j];
  const margin=geometry.padding(a)+geometry.padding(b);
  if([0,1].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])+margin>epsilon)&&
   footprintsConflict(geometry.shape(a),a.min,geometry.shape(b),b.min))fail('invalidLayout');
 }
 if(p.operation==='face')return parts;
 if(!Array.isArray(p.assemblyIds)||!p.assemblyIds.length||p.assemblyIds.length>parts.length)fail('selectParts');
 const selected=new Set(p.assemblyIds);
 if(selected.size!==p.assemblyIds.length||[...selected].some(id=>!ids.has(id)))fail('selectParts');
 return parts.filter(part=>selected.has(part.id));
}

// A geometry reference is scoped to an instance, not to its shared source.
// Keep checked parts with no selected feature protected as neighbors too.
// STEP features can reach slightly beyond the inscribed display mesh.
function featureOwners(model,p,parts,context,geometry){
 const op=p.operation,mode=p.areaMode??'stock';
 if(op==='face')return parts;
 if(model.dxf||['trace','vcarve','photo'].includes(op)||
    mode!=='faces'&&(p.cadFaces!==undefined||p.cadParallelFaces!==undefined)||
    !['stock','silhouette','faces','cavity','cad-pocket','cad-profile'].includes(mode)&&!(op==='chamfer'&&mode==='model-lines'))fail('unsupportedArea');
 const guard=(model.cadTessellationToleranceMM??0)+.002;
 const targets=new Set();
 function mark(part){
  if(!part)fail('wrongArea');
  targets.add(part);
  return part;
 }
 function owner(key){
  if(typeof key!=='string'||!key.includes(':')||key.endsWith(':'))fail('wrongArea');
  const part=mark(parts.find(part=>key.startsWith(part.id+':')));
  if(!part.step)fail('cadUnavailable');
  return part;
 }
 function onPart(part,points,z){
  if(!Array.isArray(points)||!points.length||!points.every(point=>inside(part,point,guard))||
     !Number.isFinite(z)||z<part.min[2]-guard||z>part.max[2]+guard)fail('wrongArea');
 }
 function checkFloor(floor){
  const part=owner(floor?.matchKey);
  if(!Array.isArray(floor.loops)||!floor.loops.length)fail('wrongArea');
  for(const loop of floor.loops)onPart(part,loop,floor.planeZ);
  if(floor.seed)onPart(part,[floor.seed],floor.planeZ);
 }
 if(op==='chamfer'){
  // Never assign a line by proximity or by a shared source. Two instances of
  // the same part can have identical source indices and opposite choices.
  const lines=p.profileLines??[],profiles=selectedCADProfiles(p);
  if(!Array.isArray(lines)||!Array.isArray(profiles)||lines.length+profiles.length>2000||
     mode==='model-lines'&&!lines.length||lines.length&&!['model-lines','cad-profile'].includes(mode)||
     (mode==='cad-profile')!==!!profiles.length||mode!=='faces'&&p.areaFaces?.length||
     mode!=='cavity'&&selectedCavities(p).length||p.dxfProfileIds?.length||p.cadPocket||p.cadPockets?.length)fail('wrongArea');
  for(const line of lines){
   const key=typeof line?.id==='string'&&/^([-a-zA-Z0-9_]{1,80}):(step|mesh)-(?:0|[1-9]\d{0,19})$/.exec(line.id);
   if(!key||!xyz(line.a)||!xyz(line.b))fail('wrongArea');
   const part=mark(parts.find(item=>item.id===key[1]));
   if(!!part.step!==(key[2]==='step'))fail('cadUnavailable');
   onPart(part,[line.a,line.b],line.a[2]);
  }
 }
 if(['drill','bore','thread','screwSeat','tap'].includes(op)){
  for(const hole of p.drillHoles??[]){
   if(hole.kind==='manual')mark(geometry.at([hole.xy],parts));
   else if(hole.kind==='step')onPart(owner(hole.matchKey),[hole.xy],hole.z);
   else fail('wrongArea');
  }
 }else if(mode==='cad-profile'){
  if(!['profile2d','chamfer'].includes(op)||p.cadProfile&&p.cadProfiles)fail('unsupportedArea');
  for(const profile of selectedCADProfiles(p)){
   const part=owner(profile?.matchKey);
   if(profile.circle){
    const {center:[x,y],radius:r}=profile.circle;
    if(!Number.isFinite(r)||r<=0)fail('wrongArea');
    onPart(part,[[x-r,y-r],[x+r,y+r]],profile.z);
   }else onPart(part,profile.points,profile.z);
  }
 }else if(mode==='cad-pocket'){
  if(!['contours2d','adaptive2d'].includes(op))fail('unsupportedArea');
  if(p.cadPockets!==undefined){
   if(op!=='contours2d'||!Array.isArray(p.cadPockets)||!p.cadPockets.length||p.cadPockets.length>1000)fail('wrongArea');
   for(const floor of p.cadPockets)checkFloor(floor);
  }else checkFloor(p.cadPocket);
  if(op==='adaptive2d'){
   const cad=context?.adaptiveCAD;
   if(cad?.floor?.matchKey!==p.cadPocket.matchKey||!Array.isArray(cad.obstacleTriangles)||
      Math.abs(cad.floor.planeZ-p.cadPocket.planeZ)>1e-5)fail('cadUnavailable');
   checkFloor(cad.floor);
  }
 }else if(mode==='faces'){
  if(p.cadFaces!==undefined){
   if(!Array.isArray(p.cadFaces)||!p.cadFaces.length)fail('wrongArea');
   const ranges=new Map();
   for(const range of model.cadFaceRanges??[])ranges.set(range.id,ranges.has(range.id)?null:range);
   for(const id of p.cadFaces){
    const part=owner(id),range=ranges.get(id);
    if(!range||!Number.isInteger(range.first)||!Number.isInteger(range.last)||range.first>range.last||
       range.first<part.start||range.last>=part.start+part.count)fail('cadUnavailable');
   }
  }else if(p.cadParallelFaces!==undefined){
   if(op!=='parallel'||!Array.isArray(p.cadParallelFaces)||!p.cadParallelFaces.length||p.areaFaces?.length)fail('wrongArea');
   const regions=context?.parallelCAD?.regions;
   if(!Array.isArray(regions)||regions.length!==p.cadParallelFaces.length)fail('cadUnavailable');
   p.cadParallelFaces.forEach((id,i)=>{
    const part=owner(id),region=regions[i];
    if(!region?.loops?.length||!region.loops.every(loop=>loop.every(q=>inside(part,q,guard))))fail('wrongArea');
   });
  }else{
   if(!Array.isArray(p.areaFaces)||!p.areaFaces.length)fail('wrongArea');
   for(const i of p.areaFaces)mark(Number.isInteger(i)&&parts.find(part=>i>=part.start&&i<part.start+part.count));
  }
 }
 if(mode==='cavity'||mode==='faces'&&['scallop','zContour'].includes(op)){
  for(const c of selectedCavities(p)){
   if(!c?.loops?.length)fail('wrongArea');
   mark(geometry.at(c.loops.flat(),parts));
  }
 }
 if(p.zRegion&&['scallop','zContour'].includes(op))
  mark(geometry.at(p.zRegion,parts));
 return targets.size?parts.filter(part=>targets.has(part)):parts;
}

function assemblyRegion(p,parts,others){
 const op=p.operation,mode=p.areaMode??'stock';
 if(op==='face')return {...p,areaMode:'stock',areaFaces:[],areaCavities:[]};
 if(op==='chamfer'&&mode==='model-lines'||mode==='cad-profile'||mode==='cad-pocket'||['drill','bore','thread','screwSeat','tap'].includes(op)||op==='zContour'||mode==='cavity'||mode==='faces'||
    p.zRegion&&op==='scallop')return p;
 if(['profile2d','chamfer'].includes(op))return {...p,areaMode:'silhouette'};
 // The "outside" pocket planners clear the *entire* remaining stock. They
 // must not interpret a subset as permission to machine the other parts.
 if(['contours2d','adaptive2d'].includes(op)&&mode==='silhouette'&&p.silhouetteSide==='outside'){
  if(others.length)fail('externalArea');
  return p;
 }
 // Keep automatic 2D heights tied to the stock or the previous operation.
 // A manually picked horizontal face has different height semantics.
 if(op==='contours2d')return {...p,areaMode:'silhouette',silhouetteSide:'inside'};
 // Reuse the existing union of projected triangles, including concavities,
 // disconnected regions and openings. Keep every body's triangles available
 // to the cutter-height, wall and remaining-stock queries.
 const areaFaces=[];
 for(const {start,count} of parts)for(let i=start;i<start+count;i++)areaFaces.push(i);
 return {...p,areaMode:'faces',areaFaces};
}

// Separate from the user's real fixtures: never save temporary boxes,
// change fixture fingerprints, or invalidate stock from preceding operations.
// Include the whole column of uncut material above a recessed part. Motion
// comes from the same rounded, arc-aware stream used for NC simulation.
function verifyOtherParts(result,others,size,geometry){
 function collision(pathIndex){
  const info=result.chamfer;
  if(info&&Number.isInteger(pathIndex)){
   const edge=info.edges[Math.floor(pathIndex/(2*info.passes))];
   if(edge)fail('partCollision',{chamferIds:(edge.members??[edge]).map(item=>item.id)});
  }
  fail('partCollision');
 }
 for(let i=0;i<others.length;i+=FIXTURE_LIMIT){
  const batch=others.slice(i,i+FIXTURE_LIMIT);
  const boxes=batch.map(({min,max},index)=>({
   id:'part-'+index,name:'Part '+(index+1),type:'box',
   x:(min[0]+max[0])/2,y:(min[1]+max[1])/2,z:-size[2],
   width:max[0]-min[0],depth:max[1]-min[1],height:size[2],clearance:.002+geometry.padding(batch[index])
  }));
  const report=analyzeFixtureCollisions(result,boxes,{segments:simulationMotionSegments(result)});
  if(!report.collisions.length)continue;
  // The bounding-box test is conclusive for a proven rectangular footprint.
  // Otherwise replay the whole motion, not just the first reported contact.
  const hits=new Set(report.collisions.map(hit=>hit.fixtureId));
  const candidates=batch.filter((_,j)=>hits.has(boxes[j].id));
  if(!candidates.length)fail('partCollision');
  const solid=candidates.find(part=>geometry.shape(part).solidBox);
  if(solid){
   const id=boxes[batch.indexOf(solid)].id;
   collision(report.collisions.find(hit=>hit.fixtureId===id)?.pathIndex);
  }
  const {components}=createFixtureCollisionQuery(result.p,[]);
  let count=0;
  for(const {a,b,arc,kind,pathIndex} of simulationMotionSegments(result)){
   count++;
   const low=Math.min(a[2],b[2]),high=Math.max(a[2],b[2]);
   // The same bound on arc sagitta as the fixture verifier. Clip by the
   // stock column and use the largest radius encountered along the move.
   const guard=.002+(arc ? .0011 : 0);
   for(const part of candidates){
    const shape=geometry.shape(part),zMargin=guard+shape.padding;
    for(const c of components){
     if(low+c.low>zMargin+epsilon||high+c.high< -size[2]-zMargin-epsilon)continue;
     const radius=c.radiusAt(Math.min(c.high,Math.max(c.low,zMargin-low)));
     if(footprintSweepConflict(shape,part.min,a,b,radius+guard,kind==='rapid'))collision(pathIndex);
    }
   }
  }
  if(!count)fail('partCollision');
 }
}

// Strip exactly one instance prefix for the single-part kernels. A STEP
// profile keeps its own scoped matchKey so that CAD identity is unchanged.
function localSelections(rows,parts,limit){
 const byId=new Map(parts.map(part=>[part.id,[]]));
 if(rows===undefined)return byId;
 if(!Array.isArray(rows)||rows.length>limit)fail('wrongArea');
 const seen=new Set();
 for(const row of rows){
  const id=row?.id,split=typeof id==='string'?id.indexOf(':'):-1;
  if(split<1||split===id.length-1||seen.has(id))fail('wrongArea');
  const group=byId.get(id.slice(0,split));
  if(!group)fail('wrongArea');
  seen.add(id);
  group.push({...row,id:id.slice(split+1)});
 }
 return byId;
}

// One compensated silhouette per part. Offsetting all at once can fuse
// adjacent outlines even if a cutter fits between the finished parts.
// Each child's first approach and last retract already use the same safe Z.
function profileJobs(stock,settings,parts,jobContext,geometry){
 const chamfer=settings.operation==='chamfer';
 const lines=chamfer&&localSelections(settings.profileLines,parts,2000);
 const sides=chamfer&&localSelections(settings.chamferSides,parts,40000);
 const sources=chamfer&&settings.profileLines?.length&&localSelections(jobContext?.profileLineSources,parts,2000);
 const jobs=[];
 for(const part of parts){
  const {start,count,id}=part;
  const p={...settings};
  let job=jobContext;
  if(chamfer){
   delete p.profileLines;delete p.chamferSides;
   if(lines.get(id).length){
    p.profileLines=lines.get(id);
    job={...jobContext,profileLineSources:sources.get(id)};
   }
   if(sides.get(id).length)p.chamferSides=sides.get(id);
  }
  if(settings.areaMode==='faces'){
   p.areaFaces=settings.areaFaces.filter(i=>i>=start&&i<start+count).map(i=>i-start);
   if(!p.areaFaces.length)continue;
  }else if(settings.areaMode==='cavity'){
   p.areaCavities=selectedCavities(settings).filter(c=>geometry.at(c.loops.flat(),parts)===part);
   if(!p.areaCavities.length)continue;
  }else if(settings.areaMode==='cad-profile'){
   const selected=selectedCADProfiles(settings).filter(profile=>profile.matchKey.startsWith(id+':'));
   if(!selected.length&&!(chamfer&&p.profileLines?.length))continue;
   delete p.cadProfile;delete p.cadProfiles;
   if(selected.length)Object.assign(p,cadProfileParameters(selected));
   else p.areaMode='model-lines';
  }
  const model={...stock,triangles:stock.triangles.slice(start,start+count)};
  delete model.cadFaceRanges; // composite offsets are invalid on this slice
  jobs.push({part,model,p,job});
 }
 if(!jobs.length||chamfer&&jobs.length!==parts.length)fail('wrongArea');
 return jobs;
}

// Share the per-footprint acceleration structures only within a preview.
// The worker always verifies the complete submitted stock independently.
const previewGeometry=new WeakMap();

// Preview and worker use identical targets, elevations and part-local picks.
// Never detach the triangles from their actual stock-space coordinates.
export function assemblyChamferJobs(model,p,jobContext={}){
 if(p.operation!=='chamfer')fail('unsupportedArea');
 const geometry=machiningGeometry(model);
 const selected=validatedParts(model,p,geometry),parts=featureOwners(model,p,selected,jobContext,geometry);
 const {assemblyParts,assemblyIssues,...stock}=model;
 const {assemblyIds,...settings}=assemblyHeightParameters(model,p);
 const jobs=profileJobs(stock,assemblyRegion(settings,parts,[]),parts,jobContext,geometry);
 previewGeometry.set(model,geometry);
 return jobs;
}

export function checkChamferNeighbors(model,part,result){
 if(!model.assemblyParts.includes(part)||!result?.chamfer)fail('wrongArea');
 verifyOtherParts(result,model.assemblyParts.filter(other=>other!==part),model.size,previewGeometry.get(model)??machiningGeometry(model));
}

function profiles(stock,settings,parts,all,progress,jobContext,generate,geometry,selection){
 const manual=settings.profileTabs&&settings.profileTabPosition==='manual';
 const jobs=profileJobs(stock,settings,parts,jobContext,geometry);
 if(manual&&(!Array.isArray(settings.profileTabPoints)||
    settings.profileTabPoints.some(point=>jobs.filter(({part})=>inside(part,point,.002)).length!==1)))
  fail('wrongArea');
 const children=jobs.map(({part,p,model,job})=>{
  if(manual)p.profileTabPoints=settings.profileTabPoints.filter(point=>inside(part,point,.002));
  const child=generate(model,p,progress,job);
  verifyOtherParts(child,all.filter(item=>item!==part),stock.size,geometry);
  return child;
 });
 if(settings.operation==='chamfer')return mergeChamferResults(children,settings,jobContext?.fixtures,{
  ...selection,owners:jobs.map(({part})=>part.id)
 });
 const result={...children[0]},info={...result.profile2d};
 if(manual)result.p={...result.p,profileTabPoints:settings.profileTabPoints};
 if(children.length===1)return result;
 for(const key of ['paths','pathFeeds','pathEntryHeights','pathRetractHeights','pathRampEnds','pathContinuations','pathArcs'])
  result[key]=children.flatMap(r=>r[key]);
 // A profile planner can only join successive layers of the same outline.
 // Explicitly keep inter-part transfers independent of local link metadata.
 for(const key of ['pathSmoothLinks','pathDirectLinks','pathMicroLifts'])delete result[key];
 for(const key of ['silhouettes','tabPositions','originalContours','targetContours','targetCircles','ramps'])
  if(Array.isArray(info[key]))info[key]=children.flatMap(r=>r.profile2d[key]);
 if(info.targetCircle)info.targetCircle=null;
 for(const key of ['tabs','unsupportedTabs','cutLoops'])info[key]=children.reduce((n,r)=>n+r.profile2d[key],0);
 info.tabsBelowModelBase=children.some(r=>r.profile2d.tabsBelowModelBase);
 result.profile2d=info;
 result.mesh={...result.mesh};
 for(const key of ['projectedPoints','subdivisions','simplifiedPoints','refinedContours','unrefinedContours'])
  result.mesh[key]=children.reduce((n,r)=>n+r.mesh[key],0);
 result.mesh.minSegmentLength=Math.min(...children.map(r=>r.mesh.minSegmentLength));
 for(const key of ['maxSegmentLength','testedChordError'])result.mesh[key]=Math.max(...children.map(r=>r.mesh[key]));
 if(result.fixtureAvoidance){
  const stats={...result.fixtureAvoidance};
  for(const key of ['inputPaths','outputPaths','splitPaths','skippedPaths','skippedGroups','omittedLength','testedSegments','fullRetracts'])
   stats[key]=children.reduce((n,r)=>n+(r.fixtureAvoidance[key]??0),0);
  stats.limitations=[...new Set(children.flatMap(r=>r.fixtureAvoidance.limitations))];
  result.fixtureAvoidance=stats;
  result.fixtureReport=analyzeFixtureCollisions(result,jobContext.fixtures,{segments:simulationMotionSegments(result)});
  assertFixtureClearance(result.fixtureReport);
 }
 return result;
}

export function generateAssemblyMachining(model,p,progress,jobContext,generate){
 const geometry=machiningGeometry(model);
 const selected=validatedParts(model,p,geometry),parts=featureOwners(model,p,selected,jobContext,geometry);
 const {assemblyParts,assemblyIssues,...stock}=model,others=assemblyParts.filter(part=>!parts.includes(part));
 const {assemblyIds,...settings}=assemblyHeightParameters(model,p);
 const scoped=assemblyRegion(settings,parts,others);
 if(!parts.some(part=>part.step)){
  // A STEP neighbor must not switch an STL-only operation to CAD mode.
  delete stock.cadFaceRanges;delete stock.cadTessellationToleranceMM;
  jobContext={...jobContext,parallelCAD:undefined,adaptiveCAD:undefined};
 }else if(p.operation==='parallel'){
  const cad=jobContext?.parallelCAD;
  if(!Array.isArray(cad?.contacts)||!Array.isArray(cad.planarFacets))fail('cadUnavailable');
 }else if(p.operation==='adaptive2d'&&!['cad-pocket','cavity'].includes(scoped.areaMode)){
  const cad=jobContext?.adaptiveCAD;
  if(!Array.isArray(cad?.triangles)||!cad.triangles.length||
     !(scoped.areaMode==='silhouette'&&scoped.silhouetteSide==='outside')&&!Array.isArray(cad.obstacleTriangles))
   fail('cadUnavailable');
 }
 const profile=['profile2d','chamfer'].includes(p.operation);
 if(scoped!==settings&&p.operation==='contours2d'&&others.length)
  stock.triangles=parts.flatMap(({start,count})=>stock.triangles.slice(start,start+count));
 const selection=p.operation==='chamfer'?{ids:assemblyIds,parts:selected.map(({id,min,max})=>({id,min:min.slice(),max:max.slice()}))}:null;
 const result=profile?profiles(stock,scoped,parts,assemblyParts,progress,jobContext,generate,geometry,selection):generate(stock,scoped,progress,jobContext);
 if(p.operation==='face'){
  if(result.face.target<Math.max(...parts.map(part=>part.max[2]))-epsilon)fail('facingDepth');
 }else if(scoped!==settings&&!profile){
  // Do not report an apparently successful whole-part operation if a small
  // part disappeared entirely in the support grid or at the requested Z.
  for(const part of parts)if(!result.paths.some(row=>row.some(point=>inside(part,point))))fail('noCuts');
 }
 // Keep the tool and feed adjustments made by the actual planner, but do
 // not persist the expanded face lists calculated for this mesh revision.
 if(scoped!==settings||profile)for(const key of ['areaMode','areaFaces','areaCavities','silhouetteSide','cadProfile','cadProfiles']){
  if(Object.hasOwn(settings,key))result.p[key]=settings[key];else delete result.p[key];
 }
 for(const key of heightKeys){
  if(Object.hasOwn(p,key))result.p[key]=p[key];else delete result.p[key];
 }
 // Drilling is validated a second time at export, without the mesh. Keep
 // its compact bounds so that preflight resolves the very same references.
 if(['drill','bore','thread','screwSeat','tap'].includes(p.operation))result.assemblyDrillParts=selected.map(({id,min,max})=>({id,min:min.slice(),max:max.slice()}));
 result.p.assemblyIds=p.operation==='face'?parts.map(part=>part.id):assemblyIds.slice();
 verifyOtherParts(tapClearanceEnvelope(result),others,model.size,geometry);
 return result;
}
