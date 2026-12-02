// Planar Mach3 arcs are fitted to the same rounded G54 points used by G1.
// A monotone angular projection pairs every point of each replaced chord with
// its arc: the radial extrema below bound the deviation in both directions.
// Geometry/stock clearance remains the planner's responsibility via acceptArc.
function arcWork(point,origin){const d=point.map((v,i)=>v-origin.position[i]);return (origin.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*d[i],0));}
function arcModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function arcRound(point){return point.map(v=>Number(v.toFixed(3)));}
function arcSignedAngle(a,b){return Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);}
function arcCircle(a,b,c){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],cross=ux*vy-uy*vx;
 if(Math.abs(cross)<1e-10*Math.max(1,Math.hypot(ux,uy)*Math.hypot(vx,vy)))return null;
 const u=ux*ux+uy*uy,v=vx*vx+vy*vy;
 return [a[0]+(u*vy-v*uy)/(2*cross),a[1]+(ux*v-vx*u)/(2*cross)];
}
function arcCandidate(points,start,end,tolerance){
 const a=points[start],b=points[Math.floor((start+end)/2)],c=points[end];
 if(a[2]!==c[2]||Math.hypot(c[0]-a[0],c[1]-a[1])<.002)return null;
 let center=arcCircle(a,b,c);if(!center)return null;
 // Six decimal I/J retain endpoint radius consistency with three-decimal XYZ.
 center=center.map((v,i)=>a[i]+Number((v-a[i]).toFixed(6)));
 const radius=Math.hypot(a[0]-center[0],a[1]-center[1]);if(!Number.isFinite(radius)||radius<.05||radius>1e6)return null;
 if(Math.abs(Math.hypot(c[0]-center[0],c[1]-center[1])-radius)>.000002)return null;
 let sweep=0,sign=0,maxDeviation=0;
 for(let i=start+1;i<=end;i++){
  const p=points[i-1],q=points[i];if(q[2]!==a[2])return null;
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
 return {start,end,center,clockwise:sign<0,radius,sweep:Math.abs(sweep),z:a[2],startPoint:a.slice(),endPoint:c.slice(),tolerance,maxDeviation:maxDeviation+.000002};
}
export function* mach3ArcSamples(arc,origin,maxSagitta=.001){
 const step=2*Math.acos(Math.max(-1,Math.min(1,1-maxSagitta/arc.radius))),count=Math.max(2,Math.ceil(arc.sweep/Math.max(step,1e-6))),angle=Math.atan2(arc.startPoint[1]-arc.center[1],arc.startPoint[0]-arc.center[0]);
 yield arcModel(arc.startPoint,origin);
 for(let i=1;i<=count;i++){
  const theta=angle+(arc.clockwise?-1:1)*arc.sweep*i/count;
  const point=i===count?arc.endPoint:[arc.center[0]+arc.radius*Math.cos(theta),arc.center[1]+arc.radius*Math.sin(theta),arc.z];
  yield arcModel(point,origin);
 }
}
export function fitMach3Arcs(row,origin,tolerance,acceptArc){
 if(!Array.isArray(row)||row.length<5||typeof acceptArc!=='function')return [];
 const limit=Math.min(.02,(Number.isFinite(tolerance)?tolerance:.1)/4);if(limit<.00001)return [];
 const points=row.map(point=>arcRound(arcWork(point,origin))),arcs=[];
 let start=0;
 while(start+4<points.length){
  let length=4,best=null,bestEnd=start,failed=0;
  // Bounded lookahead prevents quadratic work on million-point paths.
  const last=Math.min(points.length-1,start+512);
  while(start+length<=last){const candidate=arcCandidate(points,start,start+length,limit);if(!candidate){failed=start+length;break;}best=candidate;bestEnd=start+length;if(bestEnd===last)break;length=Math.min(length*2,last-start);}
  if(best&&failed){let lo=bestEnd+1,hi=failed-1;while(lo<=hi){const end=Math.floor((lo+hi)/2),candidate=arcCandidate(points,start,end,limit);if(candidate){best=candidate;bestEnd=end;lo=end+1;}else hi=end-1;}}
  if(best){const sampled=Array.from(mach3ArcSamples(best,origin));if(acceptArc({points:sampled,sagitta:.00101,arc:best})===true){arcs.push(best);start=best.end;continue;}}
  start++;
 }
 return arcs;
}
export function validatedPathArcs(result,index,origin){
 const row=result.paths[index],source=result.pathArcs?.[index];if(!Array.isArray(source)||!row)return [];
 const accepted=[];let previous=-1;
 for(const arc of source){
  if(!arc||!Number.isInteger(arc.start)||!Number.isInteger(arc.end)||arc.start<0||arc.start<previous||arc.end<arc.start+4||arc.end>=row.length||!Array.isArray(arc.center)||arc.center.length!==2||!arc.center.every(Number.isFinite)||typeof arc.clockwise!=='boolean'||!Number.isFinite(arc.tolerance)||arc.tolerance<=0||arc.tolerance>.02)continue;
  const points=row.slice(arc.start,arc.end+1).map(point=>arcRound(arcWork(point,origin))),checked=arcCandidate(points,0,points.length-1,arc.tolerance);
  if(!checked||checked.clockwise!==arc.clockwise||checked.center.some((v,i)=>Math.abs(v-arc.center[i])>1e-8))continue;
  accepted.push({...checked,start:arc.start,end:arc.end});previous=arc.end;
 }
 return accepted;
}
