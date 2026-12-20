import {parallelFrame} from './parallel-frame.js';
import {stockMargins} from '../../geometry/stock.js';
import {fitMach3Arcs,validatedPathArcs,mach3ArcSamples} from '../arc-motion.js';

const loopSagitta=.00101;
function loopWork(point,origin){const d=point.map((v,i)=>v-origin.position[i]);return (origin.axes??[[1,0,0],[0,1,0],[0,0,1]]).map(axis=>axis.reduce((s,v,i)=>s+v*d[i],0));}
function loopModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function loopRound(point,origin){return loopModel(loopWork(point,origin).map(v=>+v.toFixed(3)),origin);}
function loopSame(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<1e-8);}
function loopStamp(result,origin){const p=result.p;return JSON.stringify([p.operation,p.tool,p.diameter,p.flute,p.taperAngle,...(p.tool==='bull'?[p.cornerRadius]:p.tool==='barrel'?[p.cornerRadius,p.barrelRadius,p.tipDiameter]:[]),p.allowance,p.step,p.parallelAngle,p.direction,p.areaMode,p.resolution,p.meshTolerance,p.top,stockMargins(p),result.modelSize,result.limits,origin.position,origin.axes,origin.axisX]);}
function loopHash(points,arcs){let hash=2166136261;const value=JSON.stringify([points,arcs]);for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);}return hash>>>0;}
function loopTouchesBox(a,b,minX,minY,maxX,maxY){let lo=0,hi=1;for(let axis=0;axis<2;axis++){const low=axis?minY:minX,high=axis?maxY:maxX,d=b[axis]-a[axis];if(Math.abs(d)<1e-14){if(a[axis]<low||a[axis]>high)return false;continue;}const u=(low-a[axis])/d,v=(high-a[axis])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(hi<lo)return false;}return true;}

// Safe selection cells already include the complete cutter disk. Test every
// cell touched by the segment plus the arc/chord deviation, not only sampled
// centers. Inflated rectangles conservatively enclose the required capsule.
function loopDomain(result,a,b,extra=0){
 const {p,limits,area}=result;
 if(!a.every(Number.isFinite)||!b.every(Number.isFinite))return false;
 if(limits?.enabled&&(Math.min(a[2],b[2])<limits.bottom-1e-9||Math.max(a[2],b[2])>limits.top+1e-9))return false;
 if(area){
  const {h,nx,ny,mask}=area;if(!(h>0)||!mask)return false;
  const x0=Math.floor((Math.min(a[0],b[0])-extra-1e-10)/h),x1=Math.floor((Math.max(a[0],b[0])+extra+1e-10)/h),y0=Math.floor((Math.min(a[1],b[1])-extra-1e-10)/h),y1=Math.floor((Math.max(a[1],b[1])+extra+1e-10)/h);
  if(x0<0||y0<0||x1>=nx||y1>=ny||(x1-x0+1)*(y1-y0+1)>100000)return false;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!mask[y*nx+x]&&loopTouchesBox(a,b,x*h-extra,y*h-extra,(x+1)*h+extra,(y+1)*h+extra))return false;
  return true;
 }
 if((p.areaMode??'stock')!=='stock')return false;
 // A stock boundary is not a selected machining boundary. Permit this short
 // cutting-feed turn in air, at most one stepover beyond the nominal stock.
 const [mx,my]=stockMargins(p),[w,h]=result.modelSize??[],extension=p.step+.002;
 return Number.isFinite(w)&&Number.isFinite(h)&&[a,b].every(q=>q[0]-extra>=-mx-extension&&q[0]+extra<=w+mx+extension&&q[1]-extra>=-my-extension&&q[1]+extra<=h+my+extension);
}
function loopTangent(row,atEnd,origin){const endpoint=loopRound(atEnd?row.at(-1):row[0],origin);for(let i=1;i<row.length;i++){const q=loopRound(atEnd?row[row.length-1-i]:row[i],origin),dx=atEnd?endpoint[0]-q[0]:q[0]-endpoint[0],dy=atEnd?endpoint[1]-q[1]:q[1]-endpoint[1],length=Math.hypot(dx,dy);if(length>.002)return [dx/length,dy/length];}return null;}
function loopAnchor(result,index,origin){const before=result.paths[index-1],after=result.paths[index];if(!before?.length||!after?.length)return null;return {from:loopRound(before.at(-1),origin),to:loopRound(after[0],origin),incoming:loopTangent(before,true,origin),outgoing:loopTangent(after,false,origin)};}

// A known circular span is checked with the same NC-lattice validator as all
// other exported arcs. Trying full halves/quarters first avoids a tiny rounded
// four-point prefix hiding a perfectly valid longer circle from the fitter.
function loopKnownArc(points,start,end,p,origin){
 if(end-start<4)return null;
 const a=loopWork(points[start],origin).map(v=>+v.toFixed(3)),b=loopWork(points[Math.floor((start+end)/2)],origin).map(v=>+v.toFixed(3)),c=loopWork(points[end],origin).map(v=>+v.toFixed(3));
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],cross=ux*vy-uy*vx;if(Math.abs(cross)<1e-14)return null;
 const uu=ux*ux+uy*uy,vv=vx*vx+vy*vy,center=[a[0]+(uu*vy-vv*uy)/(2*cross),a[1]+(ux*vv-vx*uu)/(2*cross)].map((v,i)=>a[i]+Number((v-a[i]).toFixed(6)));
 const candidate={start,end,center,clockwise:cross<0,tolerance:Math.min(.02,(p.meshTolerance??.1)/4)};
 return validatedPathArcs({p,paths:[points],pathArcs:[[candidate]]},0,origin)[0]??null;
}

// certify(a,b,sagitta) must prove the continuous full-cutter sweep. For an arc
// it certifies an expanded cutter along each chord, covering its whole bulge.
export function createParallelLoop(result,index,certify){
 // A custom meridian cannot be inflated by changing diameter and flute.
 // There is no swept turn certificate for the prior stock in this case.
 const {p,origin}=result;if(p.operation!=='parallel'||p.tool==='form'||index<1||typeof certify!=='function'||!(p.step>0))return null;
 const anchor=loopAnchor(result,index,origin);if(!anchor?.incoming||!anchor.outgoing)return null;
 const frame=parallelFrame(p,origin),a=frame.toScan(anchor.from),b=frame.toScan(anchor.to),sign=Math.sign(anchor.incoming[0]*frame.along[0]+anchor.incoming[1]*frame.along[1]),dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
 if(!sign||dot(anchor.incoming,frame.along)*sign<.999||dot(anchor.outgoing,frame.along)*sign>-.999)return null;
 const across=b[1]-a[1],radius=Math.abs(across)/2;
 if(Math.abs(across)<.0005||Math.abs(across)>p.step+.002||Math.abs(a[0]-b[0])>p.step+.002)return null;
 const u=sign>0?Math.max(a[0],b[0]):Math.min(a[0],b[0]),v=(a[1]+b[1])/2,tolerance=Math.max(.0001,Math.min(.001,(p.meshTolerance??.1)/16));
 const count=Math.max(16,Math.ceil(Math.PI/Math.max(1e-6,2*Math.acos(Math.max(-1,1-tolerance/radius)))));
 const divisions=Math.ceil(count/4)*4;if(divisions>256)return null;
 const points=[anchor.from],append=point=>{const rounded=loopRound(point,origin);if(!loopSame(points.at(-1),rounded))points.push(rounded);};
 append(frame.fromScan([u,a[1],a[2]]));const start=points.length-1;
 for(let i=1;i<=divisions;i++){const t=i/divisions,theta=Math.PI*t;append(frame.fromScan([u+sign*radius*Math.sin(theta),v-across*.5*Math.cos(theta),a[2]+(b[2]-a[2])*t]));}
 const end=points.length-1;append(anchor.to);
 // Preserve every original pass, including its endpoint. No corner cutting or
 // inward shortening is allowed to make a turn fit a tight boundary.
 if(points.length<5||!loopSame(points[0],anchor.from)||!loopSame(points.at(-1),anchor.to))return null;
 for(let i=1;i<points.length;i++)if(!loopDomain(result,points[i-1],points[i])||!certify(points[i-1],points[i],0))return null;
 const checkArc=arc=>{let previous=null;for(const point of mach3ArcSamples(arc,origin)){if(previous&&(!loopDomain(result,previous,point,loopSagitta)||!certify(previous,point,loopSagitta)))return false;previous=point;}return true;};
 let arcs=[];
 if(anchor.from[2]===anchor.to[2]){
  const full=loopKnownArc(points,start,end,p,origin);
  if(full&&checkArc(full))arcs=[full];
  else {const middle=Math.floor((start+end)/2);for(const [lo,hi] of [[start,middle],[middle,end]]){const arc=loopKnownArc(points,lo,hi,p,origin);if(arc&&checkArc(arc))arcs.push(arc);}}
  if(!arcs.length)arcs=fitMach3Arcs(points,origin,p.meshTolerance??.1,({arc})=>checkArc(arc),{planes:['G17']});
 }
 return {version:1,...anchor,points,arcs,stamp:loopStamp(result,origin),geometryHash:loopHash(points,arcs)};
}

// Certificates are data, not authority: changed tools/heights, coordinates,
// origins, selections or malformed arcs invalidate the WHOLE link. The caller
// retains its independently certified straight link or normal retract.
export function validatedParallelLoop(result,index,origin=result?.origin){
 const source=result?.pathSmoothLinks?.[index];if(!source||source.version!==1||result.p?.operation!=='parallel'||result.p.tool==='form'||!origin||index<1)return null;
 if(!Array.isArray(source.points)||source.points.length<5||source.points.length>260||!Array.isArray(source.arcs)||source.arcs.length>source.points.length||source.stamp!==loopStamp(result,origin))return null;
 if(source.points.some(point=>!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)))return null;
 const anchor=loopAnchor(result,index,origin);if(!anchor||!loopSame(anchor.from,source.from)||!loopSame(anchor.to,source.to)||!loopSame(source.points[0],anchor.from)||!loopSame(source.points.at(-1),anchor.to)||JSON.stringify(anchor.incoming)!==JSON.stringify(source.incoming)||JSON.stringify(anchor.outgoing)!==JSON.stringify(source.outgoing))return null;
 if(source.geometryHash!==loopHash(source.points,source.arcs))return null;
 for(let i=1;i<source.points.length;i++)if(!loopDomain(result,source.points[i-1],source.points[i]))return null;
 const arcs=validatedPathArcs({p:result.p,paths:[source.points],pathArcs:[source.arcs]},0,origin);if(arcs.length!==source.arcs.length||arcs.some(arc=>(arc.plane??'G17')!=='G17'))return null;
 for(const arc of arcs){let previous=null;for(const point of mach3ArcSamples(arc,origin)){if(previous&&!loopDomain(result,previous,point,loopSagitta))return null;previous=point;}}
 return {points:source.points,arcs};
}
