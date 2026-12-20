import {validateHelixRow} from './helix.js';

// Planar arcs use the same rounded G54 points as G1.
// A monotone angular projection pairs every point of each replaced chord with
// its arc: the radial extrema below bound the deviation in both directions.
// Geometry/stock clearance remains the planner's responsibility via acceptArc.
function arcWork(point,origin){const d=point.map((v,i)=>v-origin.position[i]);return (origin.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*d[i],0));}
function arcModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function arcRound(point){return point.map(v=>Number(v.toFixed(3)));}
// Ordered bases are right-handed: ZX, rather than XZ, looks from +Y.
// Missing plane is the legacy G17 metadata used by older results.
export function mach3ArcPlane(arc){
 const code=typeof arc==='string'?arc:(arc?.plane??'G17');
 if(code==='G17')return {code,axes:[0,1],normal:2,offsets:['I','J']};
 if(code==='G18')return {code,axes:[2,0],normal:1,offsets:['K','I']};
 if(code==='G19')return {code,axes:[1,2],normal:0,offsets:['J','K']};
 return null;
}
function arcSignedAngle(a,b){return Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);}
function arcCircle(a,b,c){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],cross=ux*vy-uy*vx;
 if(Math.abs(cross)<1e-10*Math.max(1,Math.hypot(ux,uy)*Math.hypot(vx,vy)))return null;
 const u=ux*ux+uy*uy,v=vx*vx+vy*vy;
 return [a[0]+(u*vy-v*uy)/(2*cross),a[1]+(ux*v-vx*u)/(2*cross)];
}
function arcCandidate(workPoints,start,end,tolerance,plane='G17',knownCenter=null){
 const basis=mach3ArcPlane(plane);if(!basis)return null;
 const [u,v]=basis.axes,w=basis.normal,pointAt=index=>{const p=workPoints[index];return plane==='G17'?p:[p[u],p[v],p[w]];};
 const a=pointAt(start),b=pointAt(Math.floor((start+end)/2)),c=pointAt(end);
 if(a[2]!==c[2]||Math.hypot(c[0]-a[0],c[1]-a[1])<.002)return null;
 let center=knownCenter??arcCircle(a,b,c);if(!center)return null;
 // Six decimal I/J retain endpoint radius consistency with three-decimal XYZ.
 center=center.map((v,i)=>a[i]+Number((v-a[i]).toFixed(6)));
 const radius=Math.hypot(a[0]-center[0],a[1]-center[1]);if(!Number.isFinite(radius)||radius<.05||radius>1e6)return null;
 if(Math.abs(Math.hypot(c[0]-center[0],c[1]-center[1])-radius)>.000002)return null;
 let sweep=0,sign=0,maxDeviation=0;
 for(let i=start+1;i<=end;i++){
  const p=pointAt(i-1),q=pointAt(i);if(q[2]!==a[2])return null;
  const u=[p[0]-center[0],p[1]-center[1]],v=[q[0]-center[0],q[1]-center[1]],angle=arcSignedAngle(u,v);
  if(Math.abs(angle)<1e-10){if(Math.hypot(q[0]-p[0],q[1]-p[1])>.000002)return null;continue;}
  if(!sign)sign=Math.sign(angle);if(Math.sign(angle)!==sign||Math.abs(angle)>Math.PI/2)return null;
  sweep+=angle;if(Math.abs(sweep)>Math.PI+1e-8)return null;
  const dx=q[0]-p[0],dy=q[1]-p[1],length2=dx*dx+dy*dy,t=length2?Math.max(0,Math.min(1,-(u[0]*dx+u[1]*dy)/length2)):0;
  const low=Math.hypot(u[0]+t*dx,u[1]+t*dy),high=Math.max(Math.hypot(...u),Math.hypot(...v));
  maxDeviation=Math.max(maxDeviation,Math.abs(radius-low),Math.abs(high-radius));
  if(maxDeviation+.000002>tolerance)return null;
 }
 if(Math.abs(sweep)<Math.PI/360)return null;
 return {start,end,center,clockwise:sign<0,radius,sweep:Math.abs(sweep),...(plane==='G17'?{z:a[2]}:{plane}),startPoint:workPoints[start].slice(),endPoint:workPoints[end].slice(),tolerance,maxDeviation:maxDeviation+.000002};
}
export function* mach3ArcSamples(arc,origin,maxSagitta=.001){
 const basis=mach3ArcPlane(arc);if(!basis)return;
 const [u,v]=basis.axes,step=2*Math.acos(Math.max(-1,Math.min(1,1-maxSagitta/arc.radius))),count=Math.max(2,Math.ceil(arc.sweep/Math.max(step,1e-6))),angle=Math.atan2(arc.startPoint[v]-arc.center[1],arc.startPoint[u]-arc.center[0]);
 yield arcModel(arc.startPoint,origin);
 for(let i=1;i<=count;i++){
  const theta=angle+(arc.clockwise?-1:1)*arc.sweep*i/count;
  const point=i===count?arc.endPoint:arc.startPoint.slice();if(i!==count){
   point[u]=arc.center[0]+arc.radius*Math.cos(theta);point[v]=arc.center[1]+arc.radius*Math.sin(theta);
   if(arc.kind==='helix')point[2]+=(arc.endPoint[2]-arc.startPoint[2])*i/count;
  }
  yield arcModel(point,origin);
 }
}
export function fitMach3Arcs(row,origin,tolerance,acceptArc,options={}){
 if(!Array.isArray(row)||row.length<5||typeof acceptArc!=='function')return [];
 const limit=Math.min(.02,(Number.isFinite(tolerance)?tolerance:.1)/4);if(limit<.00001)return [];
 const planes=[...new Set(options.planes??['G17'])].filter(plane=>mach3ArcPlane(plane)),points=row.map(point=>arcRound(arcWork(point,origin))),arcs=[],blocked=new Set(options.blockedSegments??[]),feeds=options.segmentFeeds;
 if(!planes.length)return arcs;
 let start=0;
 while(start+4<points.length){
  if(blocked.has(start+1)){start++;continue;}
  let best=null;
  // Bounded lookahead prevents quadratic work on million-point paths.
  let last=Math.min(points.length-1,start+512);
  // Arc fitting must not hide a rapid transfer or a local feed transition.
  for(let i=start+2;i<=last;i++)if(blocked.has(i)||feeds&&feeds[i]!==feeds[start+1]){last=i-1;break;}
  for(const plane of planes){
   let length=4,candidateBest=null,bestEnd=start,failed=0;
   while(start+length<=last){const candidate=arcCandidate(points,start,start+length,limit,plane);if(!candidate){failed=start+length;break;}candidateBest=candidate;bestEnd=start+length;if(bestEnd===last)break;length=Math.min(length*2,last-start);}
   if(candidateBest&&failed){let lo=bestEnd+1,hi=failed-1;while(lo<=hi){const end=Math.floor((lo+hi)/2),candidate=arcCandidate(points,start,end,limit,plane);if(candidate){candidateBest=candidate;bestEnd=end;lo=end+1;}else hi=end-1;}}
   if(candidateBest&&(!best||candidateBest.end>best.end))best=candidateBest;
  }
  if(best){const sampled=Array.from(mach3ArcSamples(best,origin));if(acceptArc({points:sampled,sagitta:.00101,arc:best})===true){arcs.push(best);start=best.end;continue;}}
  start++;
 }
 return arcs;
}
// The CAD circle is already compensated and quantized in G54. Its four
// quadrant endpoints share an exact I/J radius on the NC coordinate grid.
export function stepCircleArcs(row,origin,center){
 const points=row.map(point=>arcRound(arcWork(point,origin)));
 const workCenter=arcRound(arcWork([...center,row[0][2]],origin)).slice(0,2);
 const stride=(row.length-1)/4;
 if(!Number.isInteger(stride)||stride<4)return [];
 const arcs=[];
 for(let quarter=0;quarter<4;quarter++){
  const arc=arcCandidate(points,quarter*stride,(quarter+1)*stride,.002,'G17',workCenter);
  if(!arc)return [];
  arcs.push({...arc,kind:'step-circle'});
 }
 return arcs;
}
export function validatedPathArcs(result,index,origin){
 if(result.p?.operation==='screwSeat'&&result.pathArcs?.[index]?.length===0)return [];
 if(['bore','thread','screwSeat'].includes(result.p?.operation))return validateHelixRow(result,index,origin,arcWork,arcRound);
 const row=result.paths[index],source=result.pathArcs?.[index];if(!Array.isArray(source)||!row)return [];
 const microSource=result.pathMicroLifts?.[index],blockedEnds=Array.isArray(microSource)?microSource.filter(link=>Number.isInteger(link?.end)&&link.end>0&&link.end<row.length).map(link=>link.end).sort((a,b)=>a-b):[];
 const accepted=[];let previous=-1;
 for(const arc of source){
  if(!arc||!Number.isInteger(arc.start)||!Number.isInteger(arc.end)||arc.start<0||arc.start<previous||arc.end<arc.start+4||arc.end>=row.length||!Array.isArray(arc.center)||arc.center.length!==2||!arc.center.every(Number.isFinite)||typeof arc.clockwise!=='boolean'||!Number.isFinite(arc.tolerance)||arc.tolerance<=0||arc.tolerance>.02)continue;
  if(!mach3ArcPlane(arc))continue;
  const feeds=result.p?.operation==='adaptive3d'?result.pathSegmentFeeds?.[index]:null,base=result.pathFeeds?.[index]??result.p?.feed;
  const feedAt=i=>{const value=feeds?.[i];return Number((Number.isFinite(value)&&value>0&&value<=base?value:base)?.toFixed(3));};
  let blockedLo=0,blockedHi=blockedEnds.length;while(blockedLo<blockedHi){const middle=(blockedLo+blockedHi)>>>1;if(blockedEnds[middle]<=arc.start)blockedLo=middle+1;else blockedHi=middle;}
  if(blockedEnds[blockedLo]<=arc.end)continue;
  if(Array.isArray(feeds)){let mismatch=false;const feed=feedAt(arc.start+1);for(let i=arc.start+2;i<=arc.end;i++)if(feedAt(i)!==feed){mismatch=true;break;}if(mismatch)continue;}
  const points=row.slice(arc.start,arc.end+1).map(point=>arcRound(arcWork(point,origin)));
  const stepCircle=arc.kind==='step-circle'&&result.p?.operation==='profile2d'&&result.p?.areaMode==='cad-profile'&&(arc.plane??'G17')==='G17'&&
   result.profile2d?.targetCircles?.some(circle=>circle&&arcWork([...circle.center,row[arc.start][2]],origin).slice(0,2).every((value,i)=>Math.abs(value-arc.center[i])<=.00050001));
  if(arc.kind==='step-circle'&&!stepCircle)continue;
  const checked=arcCandidate(points,0,points.length-1,arc.tolerance,arc.plane??'G17',stepCircle?arc.center:null);
  if(!checked||checked.clockwise!==arc.clockwise||checked.center.some((v,i)=>Math.abs(v-arc.center[i])>1e-8))continue;
  accepted.push({...checked,start:arc.start,end:arc.end,...(stepCircle?{kind:'step-circle'}:{})});previous=arc.end;
 }
 return accepted;
}
