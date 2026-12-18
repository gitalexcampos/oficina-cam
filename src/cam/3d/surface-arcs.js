import {fitMach3Arcs,mach3ArcPlane} from '../arc-motion.js';
import {parallelFrame} from './parallel-frame.js';

function surfaceArcModel(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]];return origin.position.map((v,i)=>v+point.reduce((s,n,j)=>s+n*axes[j][i],0));}
function surfaceArcRounded(point,origin){const axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],d=point.map((v,i)=>v-origin.position[i]);return surfaceArcModel(axes.map(axis=>+axis.reduce((s,v,i)=>s+v*d[i],0).toFixed(3)),origin);}

// At fixed cross-axis, a nonvertical circular arc is a single-valued Z(u).
// Its difference from a chord reaches an extremum at an endpoint or where
// the circle derivative equals the chord slope. This is a vertical envelope,
// not a point-sampled collision/tolerance test.
function surfaceArcEnvelope(a,b,axis,center,radius,sign){
 const lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]),span=b[axis]-a[axis];
 if(Math.abs(span)<1e-9||Math.max(Math.abs(lo-center[axis]),Math.abs(hi-center[axis]))>=radius*(1-1e-7))return null;
 const circle=u=>center[2]+sign*Math.sqrt(Math.max(0,radius*radius-(u-center[axis])**2));
 const slope=(b[2]-a[2])/span,at=u=>circle(u)-a[2]-slope*(u-a[axis]);
 const candidates=[lo,hi],critical=center[axis]-sign*slope*radius/Math.sqrt(1+slope*slope);
 if(critical>lo&&critical<hi)candidates.push(critical);
 const values=candidates.map(at);return {min:Math.min(...values),max:Math.max(...values),circle};
}

// The surface planner reserves a fifth of its vertical tolerance for arcs.
// Accept only monotone circular sections with a proved finishing-error bound
// and a continuous swept-cutter certificate against the original triangles.
export function fitSurfaceArcs(paths,p,origin,oracle,limits,progress=()=>{}){
 const frame=parallelFrame(p,origin),axis=frame.along[0]!==0?0:1;
 const tolerance=p.meshTolerance??.1,budget=tolerance*.2,stats={arcs:0,replacedSegments:0,certifiedIntervals:0,budgetExhausted:false},pathArcs=[];
 // Mach3's G18/G19 planes are cardinal. An oblique raster's vertical plane
 // cannot be represented by those circular blocks, so retain certified G1.
 if(frame.along[0]!==0&&frame.along[1]!==0)return {pathArcs:paths.map(()=>[]),stats:{...stats,reason:'oblique-scan-plane'}};
 for(let pathIndex=0;pathIndex<paths.length;pathIndex++){
  if(stats.budgetExhausted){pathArcs.push([]);continue;}
  const row=paths[pathIndex],rounded=row.map(point=>surfaceArcRounded(point,origin));
  let accepted=[];
  try{accepted=fitMach3Arcs(row,origin,tolerance,({arc})=>{
   const plane=mach3ArcPlane(arc),workCenter=arc.startPoint.slice();for(let k=0;k<2;k++)workCenter[plane.axes[k]]=arc.center[k];
   const center=surfaceArcModel(workCenter,origin),a=rounded[arc.start],b=rounded[arc.end];
   // G18/G19 are useful here. G17 would change the raster's constant cross-axis.
   if(plane.code==='G17'||Math.abs(a[1-axis]-b[1-axis])>1e-8)return false;
   const middle=rounded[Math.floor((arc.start+arc.end)/2)],sign=Math.sign(middle[2]-center[2]),direction=Math.sign(b[axis]-a[axis]);
   if(!sign||!direction||(a[2]-center[2])*sign<-.000002||(b[2]-center[2])*sign<-.000002)return false;
   const extent=surfaceArcEnvelope(a,b,axis,center,arc.radius,sign);if(!extent)return false;
   const zValues=[a[2],b[2],extent.circle(a[axis]),extent.circle(b[axis])];
   if(center[axis]>=Math.min(a[axis],b[axis])&&center[axis]<=Math.max(a[axis],b[axis]))zValues.push(center[2]+sign*arc.radius);
   let originalMin=Infinity;for(let i=arc.start;i<=arc.end;i++)originalMin=Math.min(originalMin,rounded[i][2]);
   if(Math.min(...zValues)<originalMin-1e-9||(limits.enabled&&(Math.min(...zValues)<limits.bottom-1e-9||Math.max(...zValues)>limits.top+1e-9)))return false;
   const certificate=(left,right,depth=0)=>{
    const bound=surfaceArcEnvelope(left,right,axis,center,arc.radius,sign);if(!bound)return false;
    const lower=Math.max(0,-bound.min)+.00001,aa=[...left],bb=[...right];aa[2]-=lower;bb[2]-=lower;
    const violation=oracle.violation(aa,bb,true);stats.certifiedIntervals++;
    if(violation<=1e-9)return true;
    // The whole circular interval is also below this upper envelope. A larger
    // collision cannot be cured by further subdivision of the same arc.
    if(violation>bound.max+lower+.000002||depth>=8)return false;
    const u=(left[axis]+right[axis])/2,mid=[...left];mid[axis]=u;mid[2]=bound.circle(u);
    return certificate(left,mid,depth+1)&&certificate(mid,right,depth+1);
   };
   for(let i=arc.start+1;i<=arc.end;i++){
    const left=rounded[i-1],right=rounded[i];if(direction*(right[axis]-left[axis])<=1e-9)return false;
    const envelope=surfaceArcEnvelope(left,right,axis,center,arc.radius,sign);
    if(!envelope||envelope.max>budget-.00001)return false;
    // An arc everywhere above the already-certified line preserves its cutter
    // clearance directly; otherwise certify a lower envelope against the STL.
    if(envelope.min<.00001){const aa=[...left],bb=[...right];aa[2]=envelope.circle(left[axis]);bb[2]=envelope.circle(right[axis]);if(!certificate(aa,bb))return false;}
   }
   return true;
  },{planes:['G18','G19']});}
  catch(error){if(error?.code!=='SURFACE_GEOMETRY_LIMIT')throw error;stats.budgetExhausted=true;}
  pathArcs.push(accepted);stats.arcs+=accepted.length;for(const arc of accepted)stats.replacedSegments+=arc.end-arc.start-1;
  if(pathIndex%100===0)progress({message:'Otimizando arcos do acabamento: faixa '+(pathIndex+1)+'/'+paths.length+'…'});
 }
 return {pathArcs,stats};
}
