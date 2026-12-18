import {createSurfaceOracle,surfaceSegmentWithinTolerance} from './3d/surface-resolution.js';
import {validatedPathArcs} from './arc-motion.js';
import {restrictArea} from './2d/area.js';

function smoothingDistance(point,a,b){const v=b.map((value,k)=>value-a[k]),q=v.reduce((sum,value)=>sum+value*value,0),t=q?Math.max(0,Math.min(1,point.reduce((sum,value,k)=>sum+(value-a[k])*v[k],0)/q)):0;return Math.hypot(...point.map((value,k)=>value-a[k]-t*v[k]));}
function smoothingRound(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],d=point.map((value,k)=>value-origin.position[k]),work=axes.map(axis=>+axis.reduce((sum,value,k)=>sum+value*d[k],0).toFixed(3));return origin.position.map((value,k)=>value+work.reduce((sum,n,j)=>sum+n*axes[j][k],0));}

export function validatePathSmoothing(p){
 if(p.smoothPath!==undefined&&typeof p.smoothPath!=='boolean')throw Error('Opção de suavização do percurso inválida.');
 if(!p.smoothPath)return;
 if(p.operation!=='parallel')throw Error('Suavização do percurso está disponível no Paralelo 3D.');
 const tolerance=p.smoothingTolerance===undefined?.01:p.smoothingTolerance;if(!Number.isFinite(tolerance)||tolerance<=0)throw Error('Tolerância da suavização: informe um valor positivo em mm.');
}

// Iterative RDP with mandatory barriers and a whole-segment certificate.
// Distance to a convex segment is convex along every source edge, so bounding
// ALL source vertices bounds the entire original polyline, not sparse probes.
// Both endpoints survive, and no accepted chord crosses a semantic barrier.
export function simplifyCertifiedPath(row,{tolerance,certify,protectedIndices=[],segmentStates}={}){
 if(!Array.isArray(row)||!row.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite))||!Number.isFinite(tolerance)||tolerance<0||typeof certify!=='function')throw Error('Dados inválidos para simplificar o percurso.');
 const stats={pointsBefore:row.length,pointsAfter:row.length,removedPoints:0,maxDeviation:0,testedShortcuts:0,certifiedShortcuts:0,blockedShortcuts:0};
 if(row.length<3)return {points:row,indices:row.map((_,i)=>i),stats};
 const barriers=new Set([0,row.length-1,...protectedIndices.filter(index=>Number.isInteger(index)&&index>=0&&index<row.length)]);
 if(Array.isArray(segmentStates))for(let i=1;i+1<row.length;i++)if(segmentStates[i]!==segmentStates[i+1])barriers.add(i);
 const anchors=[...barriers].sort((a,b)=>a-b),keep=new Set(anchors);
 for(let span=1;span<anchors.length;span++){
  const stack=[[anchors[span-1],anchors[span]]];
  while(stack.length){
   const [lo,hi]=stack.pop();if(hi<=lo+1)continue;
   let deviation=-1,split=(lo+hi)>>1;for(let i=lo+1;i<hi;i++){const distance=smoothingDistance(row[i],row[lo],row[hi]);if(distance>deviation){deviation=distance;split=i;}}
   if(deviation<=tolerance+1e-12){stats.testedShortcuts++;if(certify(row[lo],row[hi],lo,hi)===true){stats.certifiedShortcuts++;stats.maxDeviation=Math.max(stats.maxDeviation,deviation);continue;}stats.blockedShortcuts++;}
   if(deviation<1e-12)split=(lo+hi)>>1;keep.add(split);stack.push([split,hi],[lo,split]);
  }
 }
 const indices=[...keep].sort((a,b)=>a-b),points=indices.length===row.length?row:indices.map(index=>row[index]);stats.pointsAfter=points.length;stats.removedPoints=row.length-points.length;
 return {points,indices,stats};
}

export function applyPathSmoothing(model,result,progress=()=>{},sharedOracle=null){
 const {p,origin}=result;if(!p.smoothPath)return result;validatePathSmoothing(p);
 // Lower approaches and rapid certificates describe removal by an earlier
 // trajectory. This pass belongs BEFORE linking; never reuse those proofs
 // after changing the volume swept by a polyline.
 if(result.pathDirectLinks||result.pathSmoothLinks||result.pathEntryHeights||result.pathRetractHeights||result.pathMicroLifts)throw Error('A suavização deve ser calculada antes das entradas e ligações do percurso.');
 const requested=p.smoothingTolerance??.01,operationTolerance=Number.isFinite(p.meshTolerance)&&p.meshTolerance>0?p.meshTolerance:.1,tolerance=Math.min(requested,operationTolerance),oracle=sharedOracle??createSurfaceOracle(model,p,progress);
 const stats={enabled:true,requestedTolerance:requested,effectiveTolerance:tolerance,operationTolerance,pointsBefore:0,pointsAfter:0,removedPoints:0,maxDeviation:0,testedShortcuts:0,certifiedShortcuts:0,blockedShortcuts:0,preservedArcs:0,budgetExhausted:false,method:'certified-rdp-3d'};
 const rows=[],arcRows=result.pathArcs?[]:null,feedRows=result.pathSegmentFeeds?[]:null,rampEnds=result.pathRampEnds?[]:null;
 oracle.beginArcOptimization();
 try{for(let pathIndex=0;pathIndex<result.paths.length;pathIndex++){
  const row=result.paths[pathIndex],rounded=row.map(point=>smoothingRound(point,origin)),rawArcs=result.pathArcs?.[pathIndex]??[],arcs=validatedPathArcs(result,pathIndex,origin),protectedIndices=new Set([0,1,row.length-2,row.length-1]);
  stats.pointsBefore+=row.length;stats.preservedArcs+=arcs.length;
  for(const arc of arcs)for(let i=arc.start;i<=arc.end;i++)protectedIndices.add(i);
  const rampEnd=result.pathRampEnds?.[pathIndex]??0;for(let i=0;i<=rampEnd;i++)protectedIndices.add(i);
  // Vertical transitions at discontinuities are approach/clearance geometry,
  // not candidates for a diagonal finishing shortcut across a wall.
  for(let i=1;i<rounded.length;i++)if(Math.hypot(rounded[i][0]-rounded[i-1][0],rounded[i][1]-rounded[i-1][1])<1e-9&&Math.abs(rounded[i][2]-rounded[i-1][2])>1e-9){protectedIndices.add(i-1);protectedIndices.add(i);}
  const states=result.pathSegmentFeeds?.[pathIndex],unchanged=()=>({points:rounded,indices:rounded.map((_,i)=>i),stats:{removedPoints:0,maxDeviation:0,testedShortcuts:0,certifiedShortcuts:0,blockedShortcuts:0}});
  const reduced=stats.budgetExhausted||arcs.length!==rawArcs.length?unchanged():simplifyCertifiedPath(rounded,{tolerance,protectedIndices:[...protectedIndices],segmentStates:states,certify:(a,b)=>{
   if(stats.budgetExhausted)return false;
   if(result.limits?.enabled&&(Math.min(a[2],b[2])<result.limits.bottom-1e-9||Math.max(a[2],b[2])>result.limits.top+1e-9))return false;
   if(result.area){const pieces=restrictArea([[a,b]],result.area,true);let position=a;for(const piece of pieces){if(Math.hypot(...piece[0].map((value,k)=>value-position[k]))>1e-8)return false;position=piece.at(-1);}if(Math.hypot(...b.map((value,k)=>value-position[k]))>1e-8)return false;}
   try{return oracle.violation(a,b,true)<=1e-8&&surfaceSegmentWithinTolerance(oracle,p,a,b,operationTolerance);}
   catch(error){if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;stats.budgetExhausted=true;return false;}
  }});
  // Keep original coordinates at retained vertices; the acceptance proof used
  // exactly their NC-lattice equivalents. Protected arcs retain ALL vertices.
  rows.push(reduced.indices.length===row.length?row:reduced.indices.map(index=>row[index]));
  const remap=new Map(reduced.indices.map((index,next)=>[index,next]));
  if(arcRows)arcRows.push(reduced.indices.length===row.length?rawArcs:rawArcs.map(arc=>({...arc,start:remap.get(arc.start),end:remap.get(arc.end)})));
  if(feedRows)feedRows.push(states?reduced.indices.map(index=>states[index]):states);
  if(rampEnds)rampEnds.push(remap.get(rampEnd)??rampEnd);
  stats.pointsAfter+=reduced.indices.length;stats.maxDeviation=Math.max(stats.maxDeviation,reduced.stats.maxDeviation);
  for(const key of ['removedPoints','testedShortcuts','certifiedShortcuts','blockedShortcuts'])stats[key]+=reduced.stats[key];
  if(pathIndex%100===0)progress({message:'Suavizando percurso: faixa '+(pathIndex+1)+'/'+result.paths.length+'…'});
 }}finally{oracle.endArcOptimization();}
 result.paths=rows;if(arcRows)result.pathArcs=arcRows;if(feedRows)result.pathSegmentFeeds=feedRows;if(rampEnds)result.pathRampEnds=rampEnds;result.pathSmoothing=stats;return result;
}
