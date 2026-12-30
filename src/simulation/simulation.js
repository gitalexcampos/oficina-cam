import {tapFeed} from '../tools/tap-tool.js';
import {bindSimulationStock,simulationSweep} from './simulation-kernel.js';
import {stockMargins,stockBottom} from '../geometry/stock.js';
import {cutterProfile,isSlotTool,isSpecialMill} from '../tools/cutter.js';
import {assertDovetailMotion,resolveOrigin,toWork,fromWork,pathEntryHeight,pathContinues,pathRetractHeight,pathDirectLink,pathSegmentFeed,pathMicroLiftRuns,motionFeedValue,validatedHybridStops,hybridRowStops} from '../cam/engine.js';
import {validatedPathArcs,mach3ArcSamples,mach3ArcPlane} from '../cam/arc-motion.js';
import {helixPostEnabled} from '../cam/helix.js';
import {getPostProcessor} from '../postprocessors/post-processors.js';
import {contourSimulationArcs} from '../postprocessors/custom-motion.js';
import {requiresToolChange} from '../postprocessors/program.js';
import {assertFormSequence,assertFormStage} from '../cam/3d/form-program.js';
import {assertJointSequence} from '../cam/2d/dovetail-trace.js';
import {validatedParallelLoop} from '../cam/3d/parallel-loops.js';
import {createTimingKernel} from '../cam/timing-kernel.js';
import {createMachineMotionTiming,timedMachineMotionSegments,segmentMotionFraction} from '../machines/machine-motion.js';
import {validateMachineProfile,machineProfileKey} from '../machines/machine-profile.js';
// The simulation follows rounded tool-tip coordinates used in the Mach3 export.
// The optional playback monitor reads the live material before each sweep.
export function motionPlan(result, rapidFeed=3000){
 const segments=[],cursor=simulationMotionSegments(result,rapidFeed);let item=cursor.next();
 while(!item.done){segments.push(item.value);item=cursor.next();}
 return {...item.value,segments};
}
// One segment at a time: neither playback nor a program needs a second copy of
// every toolpath point. motionPlan keeps its eager inspection API for callers.
export function* simulationMotionSegments(result,rapidFeed=3000){
 if(!result.operations)assertFormStage(result);
 if(result.jointStage||result.jointProgram&&!result.operations)throw Error('O desbaste e o acabamento exigem ferramentas diferentes. Recalcule o encaixe.');
 if(rapidFeed&&typeof rapidFeed==='object'){const {factory,timing}=simulationMachineTiming(result,rapidFeed);return yield* timedMachineMotionSegments(factory,timing);}
 if(!Number.isFinite(rapidFeed)||rapidFeed<=0)throw Error('Avanço rápido inválido.');
 return yield* (result.operations?simulationProgramSegments(result,rapidFeed):simulationOperationSegments(result,rapidFeed));
}
const simulationMachineCache=new WeakMap();
function simulationMachineTiming(result,input){
 if(!result.operations)assertFormStage(result);
 const machine=validateMachineProfile(input),key=machineProfileKey(machine)+'|'+(result.motionPost??'mach3');let cache=simulationMachineCache.get(result);if(!cache){cache=new Map();simulationMachineCache.set(result,cache);}
 if(cache.has(key))return cache.get(key);
 const planner=createTimingKernel(machine);
 const factory=()=>result.operations?simulationProgramSegments(result,machine.rapidFeed,machine,planner):simulationOperationSegments(result,machine.rapidFeed,machine,true,planner);
 const timing=createMachineMotionTiming(factory,machine,planner),entry={factory,timing};
 // Avoid accumulating many full timing tables while editing machine settings.
 if(cache.size>=2)cache.delete(cache.keys().next().value);cache.set(key,entry);return entry;
}
function simulationLineGeometry(a,b,origin,commandId,exactStop,knownLength){const delta=b.map((x,i)=>x-a[i]),length=knownLength??Math.hypot(...delta),axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],tangent=axes.map(axis=>axis.reduce((s,x,i)=>s+x*delta[i],0)/(length||1));return {length,tangentStart:tangent,tangentEnd:tangent,commandId,exactStop};}
function simulationArcLength(arc){
 const planar=arc.radius*arc.sweep;
 return arc.kind==='helix'?Math.hypot(planar,arc.endPoint[2]-arc.startPoint[2]):planar;
}
function simulationArcGeometry(arc,index,count,commandId,exactStop){
 const basis=mach3ArcPlane(arc),[u,v]=basis.axes,angle=Math.atan2(arc.startPoint[v]-arc.center[1],arc.startPoint[u]-arc.center[0]),sign=arc.clockwise?-1:1;
 const length=simulationArcLength(arc),rise=arc.kind==='helix'?arc.endPoint[2]-arc.startPoint[2]:0;
 const scale=rise?arc.radius*arc.sweep/length:1;
 const tangent=at=>{
  const theta=angle+sign*arc.sweep*at/count,out=[0,0,0];
  out[u]=-sign*Math.sin(theta)*scale;out[v]=sign*Math.cos(theta)*scale;
  if(rise)out[2]=rise/length;
  return out;
 };
 // Include Z in the per-axis safety caps used by both timing backends.
 return {length:length/count,tangentStart:tangent(index-1),tangentEnd:tangent(index),
  radius:arc.radius,arcAxes:rise?[0,1,2]:basis.axes,commandId,exactStop};
}
function simulationStartPoint(result){
 const {paths,p}=result;if(!paths.length||!paths[0].length)throw Error('Percurso vazio.');
 const origin=result.origin??resolveOrigin(result.modelSize,p),first=paths[0][0];
 return fromWork(toWork([first[0],first[1],p.safe],origin).map(n=>Number(n.toFixed(3))),origin);
}
function* simulationOperationSegments(result,rapidFeed,machine=null,includeDwell=true,planner=null){
 // A tool trapped under an overhang is invisible to a height-only monitor.
 // Require the same lateral entry/exit proof as the NC writer.
 assertDovetailMotion(result);
 const {paths,p}=result,origin=result.origin??resolveOrigin(result.modelSize,p);
 const reference=point=>fromWork(toWork(point,origin).map(n=>Number(n.toFixed(3))),origin);
 const round=planner?planner.rounder(origin,reference):reference;
 const start=simulationStartPoint(result);let pos=start.slice(),time=0,pathIndex=0,commandIndex=0;
 const hybridStops=machine?validatedHybridStops(result):null;
 // A rigid tap is a feed-per-revolution move in both directions. Its
 // nominal time excludes spindle reversal and index acquisition latency.
 const synchronizedFeed=p.operation==='tap'?tapFeed(p):null;
 const add=(to,kind,feed,arcLength,geometry)=>{to=arcLength===undefined?round(to):to;const length=arcLength??Math.hypot(...to.map((v,i)=>v-pos[i]));let segment=null;if(length>1e-9){const duration=length/feed*60;segment={a:pos.slice(),b:to,kind,feed,pathIndex,start:time,end:time+duration};if(machine)segment.motionGeometry=geometry??simulationLineGeometry(pos,to,origin,commandIndex++,p.pathControl==='exact',length);time+=duration;}pos=to;return segment;};
 if(machine&&includeDwell){yield {a:pos.slice(),b:pos.slice(),kind:'dwell',pauseReason:'spindle',pauseSeconds:3,feed:0,pathIndex:0,start:time,end:time+3};time+=3;}
 function* microLiftSegments(link){let segment=add([pos[0],pos[1],link.z],'rapid',rapidFeed);if(segment)yield {...segment,microLift:true};for(const point of link.points){segment=add([point[0],point[1],link.z],'rapid',rapidFeed);if(segment)yield {...segment,microLift:true};}segment=add(link.to,'plunge',motionFeedValue(p.plunge));if(segment)yield {...segment,microLift:true,pointIndex:link.end};}
 function* smoothLoopSegments(loop){const arcs=new Map(loop.arcs.map(arc=>[arc.start,arc])),feed=motionFeedValue(p.feed);for(let i=1;i<loop.points.length;i++){const arc=arcs.get(i-1);if(arc){const points=Array.from(mach3ArcSamples(arc,origin)),length=arc.radius*arc.sweep/(points.length-1),command='arc-'+commandIndex++;for(let k=1;k<points.length;k++){const segment=add(points[k],'cut',feed,length,machine?simulationArcGeometry(arc,k,points.length-1,command,p.pathControl==='exact'):null);if(segment)yield {...segment,pointIndex:0,link:true,smoothLoop:true,arc:true};}i=arc.end;}else{const segment=add(loop.points[i],'cut',feed);if(segment)yield {...segment,pointIndex:0,link:true,smoothLoop:true};}}}
 for(pathIndex=0;pathIndex<paths.length;pathIndex++){
  const row=paths[pathIndex];let segment;
  const microLifts=new Map(pathMicroLiftRuns(result,pathIndex,origin).map(link=>[link.start,link]));let firstPoint=1;
  if(microLifts.has(-1)){const lift=microLifts.get(-1);yield* microLiftSegments(lift);firstPoint=lift.end+1;}
  else if(pathDirectLink(result,pathIndex)){
   const loop=validatedParallelLoop(result,pathIndex,origin);if(loop)yield* smoothLoopSegments(loop);else{segment=add(row[0],'cut',motionFeedValue(p.feed));if(segment)yield {...segment,pointIndex:0,link:true};}
  }else if(!pathContinues(result,pathIndex)){
   const retract=pathRetractHeight(result,pathIndex);
   segment=add([pos[0],pos[1],retract],'rapid',rapidFeed);if(segment)yield segment;
   segment=add([row[0][0],row[0][1],retract],'rapid',rapidFeed);if(segment)yield segment;
   segment=add([row[0][0],row[0][1],pathEntryHeight(result,pathIndex)],'rapid',rapidFeed);if(segment)yield segment;
   segment=add(row[0],'plunge',motionFeedValue(p.plunge));if(segment)yield segment;
  }
  const stops=hybridRowStops(result,hybridStops,pathIndex,origin);
  const checked=validatedPathArcs(result,pathIndex,origin);
  const custom=p.operation==='profile2d'&&result.motionPost?.startsWith('custom-')&&checked[0]?.kind==='helix';
  const planned=custom?contourSimulationArcs(checked,result,getPostProcessor(result.motionPost).profile)
   :checked.filter(arc=>arc.kind!=='helix'||helixPostEnabled(result.motionPost));
  const arcs=new Map(planned.map(arc=>[arc.start,arc]));
  for(let index=firstPoint;index<row.length;index++){
   const lift=microLifts.get(index-1);if(lift){yield* microLiftSegments(lift);index=lift.end;continue;}
   const arc=arcs.get(index-1),feed=synchronizedFeed??pathSegmentFeed(result,pathIndex,index,arc?.end??index);
   if(arc){const points=Array.from(mach3ArcSamples(arc,origin)),length=simulationArcLength(arc)/(points.length-1),command='arc-'+commandIndex++;for(let i=1;i<points.length;i++){segment=add(points[i],'cut',feed,length,machine?simulationArcGeometry(arc,i,points.length-1,command,p.pathControl==='exact'):null);if(segment)yield {...segment,pointIndex:arc.end,arc:true};}index=arc.end;}
   else{
    segment=add(row[index],'cut',feed);
    if(!segment)continue;
    if(stops){
     segment.motionGeometry.exactStop=stops.has(index);
     segment.motionGeometry.destinationOnly=true;
    }
    if(synchronizedFeed!==null){
     segment.synchronized=true;
     segment.threadPitch=p.threadPitch;
     segment.tapReturn=segment.b[2]>segment.a[2];
     if(segment.motionGeometry)segment.motionGeometry.exactStop=true;
    }
    yield {...segment,pointIndex:index};
   }
  }
  if(p.operation==='drill'&&p.drillCycle==='dwell'){
   const seconds=result.drilling.dwellSeconds;
   yield {a:pos.slice(),b:pos.slice(),kind:'dwell',pauseReason:'drill',pauseSeconds:seconds,feed:0,pathIndex,start:time,end:time+seconds};
   time+=seconds;
  }
 }
 const segment=add([pos[0],pos[1],p.safe],'rapid',rapidFeed);if(segment)yield segment;
 return {duration:time,start,rapidFeed};
}
function* simulationProgramSegments(result,rapidFeed,machine=null,planner=null){
 assertJointSequence(result.operations);
 assertFormSequence(result.operations);
 const boundaries=[];let time=0,pos=null,start=null,pathOffset=0;
 for(let operationIndex=0;operationIndex<result.operations.length;operationIndex++){
  const entry=result.operations[operationIndex],opStart=simulationStartPoint(entry.result);if(!start)start=opStart.slice();
  boundaries.push({operationIndex,time,toolNumber:entry.toolNumber,toolChange:requiresToolChange(result.operations[operationIndex-1],entry)});
  if(machine){const point=(pos??opStart).slice(),toolChange=requiresToolChange(result.operations[operationIndex-1],entry);if(toolChange&&machine.toolChangeSeconds>0){yield {a:point,b:point.slice(),kind:'dwell',pauseReason:'tool-change',pauseSeconds:machine.toolChangeSeconds,feed:0,pathIndex:pathOffset,operationIndex,start:time,end:time+machine.toolChangeSeconds};time+=machine.toolChangeSeconds;}yield {a:point,b:point.slice(),kind:'dwell',pauseReason:'spindle',pauseSeconds:3,feed:0,pathIndex:pathOffset,operationIndex,start:time,end:time+3};time+=3;}
  if(pos){const duration=Math.hypot(...opStart.map((v,i)=>v-pos[i]))/rapidFeed*60;if(duration>1e-9){const segment={a:pos,b:opStart.slice(),kind:'rapid',feed:rapidFeed,pathIndex:pathOffset,operationIndex,start:time,end:time+duration};if(machine)segment.motionGeometry=simulationLineGeometry(pos,opStart,entry.result.origin??resolveOrigin(entry.result.modelSize,entry.result.p),'connector',entry.result.p.pathControl==='exact');yield segment;time+=duration;}}
  const operation=result.motionPost?{...entry.result,motionPost:result.motionPost}:entry.result;
  const offset=time,cursor=simulationOperationSegments(operation,rapidFeed,machine,false,planner);let item=cursor.next();pos=opStart;
  while(!item.done){const s=item.value;yield {...s,operationIndex,localPathIndex:s.pathIndex,pathIndex:s.pathIndex+pathOffset,start:s.start+offset,end:s.end+offset};pos=s.b;item=cursor.next();}
  time+=item.value.duration;pathOffset+=entry.result.paths.length;
 }
 return {duration:time,start,rapidFeed,boundaries};
}
export function simulationTimingSummary(result,rapidFeed=3000){
 if(rapidFeed&&typeof rapidFeed==='object')return simulationMachineTiming(result,rapidFeed).timing.summary;
 const cursor=simulationMotionSegments(result,rapidFeed);let item=cursor.next(),segmentCount=0;
 while(!item.done){segmentCount++;item=cursor.next();}
 const summary={...item.value,segmentCount};
 // Preserve the inspection interface without allocating it during playback.
 Object.defineProperty(summary,'segments',{enumerable:false,configurable:true,get(){const segments=motionPlan(result,rapidFeed).segments;Object.defineProperty(summary,'segments',{value:segments,enumerable:false});return segments;}});
 return summary;
}
function simulationPlanSummary(result,rapidFeed=3000){const summary={...simulationTimingSummary(result,rapidFeed)};if(!Object.getOwnPropertyDescriptor(summary,'segments'))Object.defineProperty(summary,'segments',{enumerable:false,configurable:true,get(){const segments=motionPlan(result,rapidFeed).segments;Object.defineProperty(summary,'segments',{value:segments,enumerable:false});return segments;}});return summary;}
// Minimum cutter surface at (x,y) swept along a linear XYZ motion.
export function sweptHeight(x,y,a,b,r,ball){
 const ux=b[0]-a[0],uy=b[1]-a[1],dz=b[2]-a[2],vx=x-a[0],vy=y-a[1],q=ux*ux+uy*uy;
 if(q<1e-18){let d2=vx*vx+vy*vy;if(d2>r*r)return Infinity;return Math.min(a[2],b[2])+(ball?r-Math.sqrt(Math.max(0,r*r-d2)):0);}
 const t0=(vx*ux+vy*uy)/q,perp=Math.max(0,vx*vx+vy*vy-t0*t0*q),R=r*r-perp;if(R<0)return Infinity;
 const span=Math.sqrt(R/q),lo=Math.max(0,t0-span),hi=Math.min(1,t0+span);if(lo>hi)return Infinity;
 let t=ball?t0-dz*Math.sqrt(R)/(Math.sqrt(q)*Math.sqrt(q+dz*dz)):(dz>=0?lo:hi);t=Math.max(lo,Math.min(hi,t));
 return a[2]+dz*t+(ball?r-Math.sqrt(Math.max(0,R-q*(t-t0)**2)):0);
}
// A concave roundover can leave a lower mark near the tip than at either
// end of a ramp. Minimize height in the axial section at a normal distance
// b from the path. Here d is the radial distance and x=M-d, M the outer
// radius. For offset=sqrt(R²-x²) the second derivative along the path has
// the sign of b²(R²M-x³)-R²d³, decreasing with d. Only the center interval
// can have an interior minimum. The two outer intervals are concave.
function roundoverRampHeight(profile,lo,hi,t0,q,b2,aZ,dz,at){
 const M=profile.radius,R=profile.cornerRadius,base=profile.flatRadius;
 let best=Math.min(at(lo),at(hi));
 if(b2<=base*base){
  // The path crosses the flat or the cusp. Its endpoints at the arc
  // junctions have zero offset; include both without subtractive error.
  const span=Math.sqrt((base*base-b2)/q);
  for(const t of [t0-span,t0+span])if(t>=lo&&t<=hi)best=Math.min(best,aZ+dz*t);
  return best;
 }
 const b=Math.sqrt(b2),R2=R*R;
 let l=b,h=M;
 for(let i=0;i<40;i++){
  const d=(l+h)/2;
  if(b2*(R2*M-(M-d)**3)>R2*d**3)l=d;else h=d;
 }
 const span=Math.sqrt(Math.max(0,(h*h-b2)/q));
 l=Math.max(lo,t0-span);h=Math.min(hi,t0+span);
 if(l>h)return best;
 for(let i=0;i<42;i++){
  const t=(l+h)/2,d=Math.sqrt(b2+q*(t-t0)**2),x=M-d;
  // Multiply through by the positive denominators, including at a
  // near-cusp where directly evaluating the derivative loses precision.
  if(dz*d*Math.sqrt(Math.max(0,R2-x*x))+x*q*(t-t0)>0)h=t;else l=t;
 }
 return Math.min(best,at((l+h)/2));
}
// In a plane through the stock sample, let x be distance along the
// descending direction from the closest point of the infinite tool path.
// The lower surface is Z0 - slope*x + offset(hypot(x,perpendicular)).
// For x<=0 it decreases. Beyond that point every form segment needs
// its own minimum. A single ternary search misses shoulders and cusps.
function formRampHeight(profile,lo,hi,t0,q,b2,aZ,dz,at){
 const length=Math.sqrt(q),sign=dz<0?1:-1,slope=Math.abs(dz)/length;
 const x0=Math.max(0,(sign>0?lo-t0:t0-hi)*length),x1=(sign>0?hi-t0:t0-lo)*length;
 let best=Math.min(at(lo),at(hi));
 if(x1<=0)return best;
 const tipZ=x=>aZ+dz*(t0+sign*x/length);
 const minR=Math.sqrt(x0*x0+b2),maxR=Math.sqrt(x1*x1+b2);
 const along=r=>Math.sqrt(Math.max(0,r*r-b2));
 if(t0>=lo&&t0<=hi)best=Math.min(best,at(t0));
 if(profile.flatRadius>=minR)best=Math.min(best,tipZ(Math.min(x1,along(profile.flatRadius))));
 for(const {a,b,center,radius} of profile.segments){
  if(a.r>maxR)break;
  if(b.r<minR)continue;
  const l=Math.max(x0,along(a.r)),h=Math.min(x1,along(b.r));
  // Use the exact vertices, including both sides of a vertical step.
  if(a.r>=minR)best=Math.min(best,tipZ(l)+a.z);
  if(b.r<=maxR)best=Math.min(best,tipZ(h)+b.z);
  if(h<=l||b.r===a.r)continue;
  if(!center){
   const rise=(b.z-a.z)/(b.r-a.r);
   if(rise>slope){
    const x=slope*Math.sqrt(b2/((rise-slope)*(rise+slope)));
    if(l<x&&x<h)best=Math.min(best,tipZ(x)+a.z+rise*(Math.sqrt(b2+x*x)-a.r));
   }
   continue;
  }
  const concave=a.bulge<0,R2=radius*radius;
  let left=l,right=h;
  // For a concave arc the second derivative has the sign of
  // b²[R²*C-(C-d)³]-R²*d³ (C=center radius, d=radial distance).
  // This decreases with d>=sqrt(b²). Only the positive side can
  // contain an interior minimum. A convex arc has no such split.
  if(concave){
   const convexAt=x=>{
    const d=Math.sqrt(b2+x*x);
    return b2*(R2*center.r-(center.r-d)**3)>R2*d**3;
   };
   if(!convexAt(l))continue;
   if(!convexAt(h)){
    let u=l;
    for(let i=0;i<44;i++){
     const x=(u+right)/2;
     if(convexAt(x))u=x;else right=x;
    }
   }
  }
  for(let i=0;i<44;i++){
   const x=(left+right)/2,d=Math.sqrt(b2+x*x),v=Math.abs(center.r-d);
   if(v*x>slope*d*Math.sqrt(Math.max(0,(radius-v)*(radius+v))))right=x;else left=x;
  }
  const x=(left+right)/2;
  best=Math.min(best,tipZ(x)+profile.offset(Math.min(b.r,Math.sqrt(b2+x*x))));
 }
 return best;
}
// Minimize over the intersection of the trajectory and the cutter disk.
export function sweptTaperHeight(x,y,a,b,profile){
 const ux=b[0]-a[0],uy=b[1]-a[1],dz=b[2]-a[2],vx=x-a[0],vy=y-a[1],q=ux*ux+uy*uy,r=profile.radius;
 // A single height cannot certify a clearance or an open column below
 // a surviving lip. Lateral forms use interval subtraction in removeSweep.
 if(profile.lateral||profile.threadMill)return Infinity;
 if(q<1e-18){const d=Math.hypot(vx,vy);return d>r?Infinity:Math.min(a[2],b[2])+profile.offset(d);}
 const t0=(vx*ux+vy*uy)/q,perp=profile.roundover||profile.form||profile.barrel?(vx*uy-vy*ux)**2/q:Math.max(0,vx*vx+vy*vy-t0*t0*q),R=r*r-perp;
 if(R<0)return Infinity;
 const span=Math.sqrt(R/q);let lo=Math.max(0,t0-span),hi=Math.min(1,t0+span);if(lo>hi)return Infinity;
 const at=t=>a[2]+dz*t+profile.offset(Math.hypot(vx-ux*t,vy-uy*t));
 if(dz===0)return at(Math.max(lo,Math.min(hi,t0)));
 if(profile.roundover)return roundoverRampHeight(profile,lo,hi,t0,q,perp,a[2],dz,at);
 if(profile.form)return formRampHeight(profile,lo,hi,t0,q,perp,a[2],dz,at);
 let best=Math.min(at(lo),at(hi));
 // Golden-section search; no sampling gaps on short or steep XYZ segments.
 const k=(Math.sqrt(5)-1)/2;let l=hi-k*(hi-lo),h=lo+k*(hi-lo),fl=at(l),fh=at(h);
 for(let n=0;n<40;n++){if(fl<fh){hi=h;h=l;fh=fl;l=hi-k*(hi-lo);fl=at(l);}else{lo=l;l=h;fl=fh;h=lo+k*(hi-lo);fh=at(h);}}
 return Math.min(best,fl,fh,at((lo+hi)/2));
}
function stockSampling(result,options,width,depth,original){
 const quality=options.quality??'standard';
 if(!['standard','detail','finish'].includes(quality))throw Error('Qualidade de simulação inválida.');
 const stages=result.operations?.map(entry=>entry.result)??[result];
 const barrelBands=stages.some(({p})=>p.tool==='barrel');
 const undercut=barrelBands||stages.some(({p})=>p.tool==='threadMill'||p.tool==='dovetail'||isSlotTool(p)||p.tool==='form'&&cutterProfile(p).lateral);
 const maxAxisSamples=(undercut?{standard:400,detail:640,finish:900}:{standard:100,detail:400,finish:900})[quality];
 const extent=Math.max(width,depth);let requestedSpacing=result.p.resolution;
 if(quality!=='standard'){
  const diameterDivisor=quality==='finish'?24:12,stepDivisor=quality==='finish'?8:4;
  requestedSpacing=extent/(maxAxisSamples/2);
  for(const stage of stages){
   const p=stage.p;
   // For a tapered ball cutter, diameter describes its spherical tip. That
   // fine feature, rather than the much wider shank, sets the sampling target.
   const sectionDepth=p.tool==='dovetail'?p.top-stage.paths[0][0][2]:p.depth;
   const form=p.tool==='form'?cutterProfile(p):null;
   const width=form?2*form.radiusAtHeight((sectionDepth??form.cutHigh)-form.cutLow):
    p.tool==='bull'||p.tool==='roundover'||p.tool==='barrel'?2*p.cornerRadius:isSlotTool(p)?p.neckDiameter:
    p.tool==='vbit'||p.tool==='dovetail'?2*cutterProfile(p).radiusAtHeight(sectionDepth):p.diameter;
   if(Number.isFinite(width)&&width>0)requestedSpacing=Math.min(requestedSpacing,width/diameterDivisor);
   if(p.operation==='parallel'&&Number.isFinite(p.step)&&p.step>0)requestedSpacing=Math.min(requestedSpacing,p.step/stepDivisor);
  }
 }
 // Resolve the lip, which may be much narrower than the cutter diameter.
 // The finer grid is confined to simulations containing undercuts.
 if(undercut){
  requestedSpacing=Math.min(requestedSpacing,extent/(maxAxisSamples/2));
  for(const {p,paths} of stages){
   const barrel=p.tool==='barrel'?cutterProfile(p):null;
   const lip=p.tool==='dovetail'?Math.min(p.flute,p.top-paths[0][0][2])*Math.tan(p.dovetailAngle*Math.PI/180):
    isSlotTool(p)||p.tool==='threadMill'?(p.diameter-p.neckDiameter)/2:barrel?barrel.radius-barrel.radiusAtHeight(barrel.height):0;
   if(lip>0)requestedSpacing=Math.min(requestedSpacing,lip/({standard:5,detail:9,finish:14}[quality]));
  }
 }
 // Keep one identical spacing in X and Y until the last rounding. Search
 // on integer cell counts, since sqrt(area / budget) can exceed the cap.
 const h=Math.max(requestedSpacing,extent/maxAxisSamples);
 const count=(length,spacing,limit)=>Math.max(1,Math.min(limit,Math.ceil(length/spacing)));
 const oldLimit=quality==='standard'?Infinity:maxAxisSamples;
 const oldX=count(width,h,oldLimit),oldY=count(depth,h,oldLimit);
 let nx=oldX,ny=oldY;
 const budget=maxAxisSamples*maxAxisSamples;
 if(!original&&options.indexedColumns===undefined&&!options.region&&result.p.rotaryAngle===undefined&&
    !result.p.rotaryFinish&&!result.p.cylinderTrace&&requestedSpacing<h&&nx*ny<budget){
  // A material texture is one texel per cell. Bound extreme ribbon shapes
  // independently of the square-equivalent quality budget.
  const textureLimit=4096;
  let low=Math.max(requestedSpacing,extent/textureLimit),high=h;
  const fits=s=>count(width,s,textureLimit)*count(depth,s,textureLimit)<=budget;
  if(fits(low))high=low;
  else for(let i=0;i<40;i++){
   const mid=(low+high)/2;
   if(fits(mid))high=mid;
   else low=mid;
  }
  nx=count(width,high,textureLimit);
  ny=count(depth,high,textureLimit);
 }
 const effectiveSpacing=Math.max(width/nx,depth/ny);
 return {quality,requestedSpacing,effectiveSpacing,samplingLimited:effectiveSpacing>requestedSpacing*(1+1e-9),sampleCount:nx*ny,maxAxisSamples,nx,ny,
  ...(nx!==oldX||ny!==oldY?{refined:true}:{}),...(undercut?{undercut:true}:{}),...(barrelBands?{barrelBands:true}:{})};
}
// Start a standalone undercut with the preparation the user confirmed. It
// is part of the initial stock, so it is not counted as removal by a smooth
// neck. Never clear material retrospectively for a later operation.
function seedSlotPreparation(stock,stage){
 const {p,paths,dovetailTrace}=stage;
 if(!isSlotTool(p)||!p.slotPrepared||!dovetailTrace||!paths?.length)return;
 if(p.jointType==='male'){
  if(p.jointRoughing!=='none')return;
  const {height,topWidth,offset}=dovetailTrace.section;
  const [[a,b]]=dovetailTrace.channels,cross=Math.abs(a[1]-b[1])<1e-8?1:0;
  // Only the swept shoulder bands are known to be open. Leave the central
  // tongue and material beyond the head's reach intact.
  const {nx,ny,dx,dy,x0,y0,heights}=stock;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const d=Math.abs((cross?y0+(j+.5)*dy:x0+(i+.5)*dx)-a[cross]);
   if(d>topWidth/2&&d<=offset+p.diameter/2)heights[j*nx+i]=Math.min(heights[j*nx+i],p.top-height+p.flute);
  }
 }else if(!p.neckCutting&&p.slotWidth>0){
  const pilot={tool:'flat',diameter:p.slotWidth};
  for(const row of paths)for(let i=1;i<row.length;i++)removeSweep(stock,row[i-1],row[i],pilot);
 }
}
// Standalone hole milling starts with the blank the operator confirmed.
// Do not create a pilot retrospectively after any other operation. For an
// external thread only the confirmed annulus is empty, not the entire block.
function seedHolePreparation(stock,stage){
 const {p,limits}=stage;
 const preparedDrill=p.operation==='tap'||p.operation==='drill'&&['ream','countersink'].includes(p.drillCycle);
 if(!preparedDrill&&!['bore','thread','screwSeat'].includes(p.operation)||!p.blankConfirmed||!(p.pilotDiameter>0))return;
 const {nx,ny,dx,dy,x0,y0,heights}=stock,external=p.operation==='thread'&&p.threadSide==='external';
 const pilot=p.pilotDiameter/2,radius=pilot+(external?p.holeClearance:0);
 const bottom=Math.max(stock.bottom,preparedDrill?p.top-p.drillPilotDepth:p.operation==='screwSeat'?p.top-p.seatPilotDepth:limits.bottom-(p.operation==='thread'&&!external?p.holeClearance:0));
 const holes=p.drillHoles;
 const protectedBoss=external&&holes.length>1?new Uint8Array(heights.length):null;
 function visit(hole,r,mark){
  const [x,y]=hole.xy;
  const i0=Math.max(0,Math.ceil((x-r-x0)/dx-.5)),i1=Math.min(nx-1,Math.floor((x+r-x0)/dx-.5));
  const j0=Math.max(0,Math.ceil((y-r-y0)/dy-.5)),j1=Math.min(ny-1,Math.floor((y+r-y0)/dy-.5));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const index=j*nx+i,d2=(x0+(i+.5)*dx-x)**2+(y0+(j+.5)*dy-y)**2;
   if(d2>r*r)continue;
   if(mark)protectedBoss[index]=1;
   else if(!external||d2>pilot*pilot&&!protectedBoss?.[index])heights[index]=Math.min(heights[index],bottom);
  }
 }
 if(protectedBoss)for(const hole of holes)visit(hole,pilot,true);
 for(const hole of holes)visit(hole,radius,false);
}
export function createStock(result,options={},original=false){
 const [w,d,z]=result.modelSize,{p}=result,[mx,my]=stockMargins(p);
 const region=options.region;
 // Restrict only the sample domain. In particular, never crop or translate
 // machine moves, the G54 origin, the envelope or any previous stock.
 if(region&&(![region.x0,region.y0,region.x1,region.y1].every(Number.isFinite)||
  region.x0< -mx||region.y0< -my||region.x1>w+mx||region.y1>d+my||
  region.x0>=region.x1||region.y0>=region.y1))throw Error('Qualidade de simulação inválida.');
 const x0=region?.x0??-mx,y0=region?.y0??-my;
 const width=region?region.x1-x0:w+2*mx,depth=region?region.y1-y0:d+2*my;
 const sampling=stockSampling(result,region?{quality:'finish',region}:options,width,depth,original);
 // A rotation about X leaves every material column at the very same X.
 // Sample those exact centres so a neighbouring cut does not project into
 // protected end stock. Y and Z still follow the rotated section.
 if(!region&&p.rotaryAngle!==undefined&&options.indexedColumns!==undefined){
  const n=options.indexedColumns;
  if(!Number.isInteger(n)||n<1||n>768)throw Error('Qualidade de simulação inválida.');
  sampling.nx=n;sampling.sampleCount=n*sampling.ny;
  sampling.effectiveSpacing=Math.max(width/n,depth/sampling.ny);
  sampling.samplingLimited=sampling.effectiveSpacing>sampling.requestedSpacing*(1+1e-9);
 }
 const {nx,ny}=sampling;
 if(region)sampling.region={...region};
 const restSeed=result.restStock??result.operations?.[0]?.result?.restStock;
 const top=restSeed?p.top:result.limits?.stockTop??p.top,dx=width/nx,dy=depth/ny,heights=new Float64Array(nx*ny).fill(top),envelope=result.stockEnvelope;
 // Preparing the accessible material down to the top limit does not erase
 // protected peaks of the STL. Keep their conservative height in the preview.
 if(envelope){for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const xa=Math.max(0,x0+i*dx),xb=Math.min(w,x0+(i+1)*dx),ya=Math.max(0,y0+j*dy),yb=Math.min(d,y0+(j+1)*dy);if(xa>=xb||ya>=yb)continue;
  let surface=-z;for(let yy=Math.max(0,Math.floor(ya/envelope.h));yy<=Math.min(envelope.ny-1,Math.ceil(yb/envelope.h)-1);yy++)for(let xx=Math.max(0,Math.floor(xa/envelope.h));xx<=Math.min(envelope.nx-1,Math.ceil(xb/envelope.h)-1);xx++)surface=Math.max(surface,envelope.cells[yy*envelope.nx+xx]);
  heights[j*nx+i]=Math.max(top,Math.min(p.top,surface+p.allowance));
 }}
 // A standalone rest operation starts with the certified predecessor stock.
 // A combined program seeds only its FIRST operation; never reset accumulated
 // removal when reaching a later rest operation. Display cells take the maximum
 // of every intersecting source cell, preserving thin residual strips.
 if(restSeed){
  const s=restSeed;
  if(!(s.h>0)||!Number.isInteger(s.nx)||!Number.isInteger(s.ny)||s.nx*s.ny!==s.heights?.length||![s.x0,s.y0].every(Number.isFinite))throw Error('Estoque restante inválido. Recalcule a operação.');
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const xa=x0+i*dx,xb=xa+dx,ya=y0+j*dy,yb=ya+dy;
   const loX=Math.floor((xa-s.x0)/s.h+1e-10),hiX=Math.ceil((xb-s.x0)/s.h-1e-10)-1,loY=Math.floor((ya-s.y0)/s.h+1e-10),hiY=Math.ceil((yb-s.y0)/s.h-1e-10)-1;
   let height=-Infinity;
   if(loX<0||loY<0||hiX>=s.nx||hiY>=s.ny)height=top;
   else for(let yy=loY;yy<=hiY;yy++)for(let xx=loX;xx<=hiX;xx++){const value=s.heights[yy*s.nx+xx];height=Math.max(height,Number.isFinite(value)?value:top);}
   heights[j*nx+i]=Math.max(stockBottom(result.modelSize,p),Math.min(top,Number.isFinite(height)?height:top));
  }
 }
 if(!restSeed){
  const seed={nx,ny,dx,dy,x0,y0,top,heights,bottom:stockBottom(result.modelSize,p),removed:0},stage=result.operations?.[0]?.result??result;
  seedSlotPreparation(seed,stage);
  seedHolePreparation(seed,stage);
 }
 let maxInitialHeight=-Infinity;for(const height of heights)maxInitialHeight=Math.max(maxInitialHeight,height);
 return bindSimulationStock({...sampling,dx,dy,x0,y0,bottom:stockBottom(result.modelSize,p),top,initialHeights:heights,maxInitialHeight,removed:0,revision:0,...(restSeed?{initialState:'previous-operations',sourceResolution:restSeed.h}: {})});
}
// The barrel and its linear sweep are convex. Each XY sample thus cuts
// one continuous band. On a ramp its highest and lowest contacts may occur
// at different instants. Reflect Z to minimize the upper envelope with
// the same bounded solver as the lower one, without sampling the ramp.
function barrelCeiling(profile,a,b){
 const start=[a[0],a[1],-a[2]],end=[b[0],b[1],-b[2]];
 const reflected={barrel:true,radius:profile.radius,offset:d=>-profile.upperOffset(d)};
 return (x,y)=>-sweptTaperHeight(x,y,start,end,reflected);
}
// Subtract a single axial band from one sampled column. Only trapped
// cavities need extra storage. Opening one from above exposes its floor,
// but never counts the already empty span a second time.
function removeColumnBand(stock,index,lo,hi){
 const top=stock.heights[index];
 lo=Math.max(stock.bottom,lo);hi=Math.min(hi,top);
 if(!(hi>lo))return false;
 const holes=stock.formVoids?.get(index);
 let depth=hi-lo,start=0,end=0;
 if(holes){
  while(start<holes.length&&holes[start+1]<lo)start+=2;
  end=start;
  while(end<holes.length&&holes[end]<=hi){
   depth-=Math.min(holes[end+1],hi)-Math.max(holes[end],lo);
   lo=Math.min(lo,holes[end]);hi=Math.max(hi,holes[end+1]);end+=2;
  }
 }
 if(depth<=1e-10)return false;
 // A subsurface change can leave the height snapshot identical. Keep a
 // per-cell revision for the renderer only when such changes actually occur.
 if(holes||hi<top){
  (stock.voidChanges??=new Float64Array(stock.heights.length))[index]=(stock.revision??0)+1;
 }
 if(hi>=top){
  stock.heights[index]=lo;
  if(holes&&end>start){
   holes.splice(start,end-start);
   if(!holes.length)stock.formVoids.delete(index);
  }
 }else if(holes)holes.splice(start,end-start,lo,hi);
 else (stock.formVoids??=new Map()).set(index,[lo,hi]);
 stock.removed+=depth*stock.dx*stock.dy;
 return true;
}
// The thread teeth are sharp, symmetric V sections. For each sampled XY
// column, intersect the chord with the cutting disk and solve the extrema of
// Z(t) ± slope * (radius - max(root, distance(t))). The extrema can occur on
// different sides of the closest approach. This handles both helix directions
// and leaves the valleys between successive teeth as solid material.
function threadSweep(stock,a,b,p,profile,ux,uy,length2){
 const {radius,cutLow,firstTooth,count,spacing}=profile,root=p.neckDiameter/2;
 const slope=Math.tan(p.threadAngle*Math.PI/360),length=Math.sqrt(length2);
 const rate=(b[2]-a[2])/length,denom=slope*slope-rate*rate,low=Math.min(a[2],b[2])+cutLow;
 return (index,x,y)=>{
  if(stock.heights[index]<=low)return false;
  const vx=x-a[0],vy=y-a[1],projection=(vx*ux+vy*uy)/length;
  const perp2=(vx*uy-vy*ux)**2/length2;
  if(perp2>=radius*radius)return false;
  const half=Math.sqrt(radius*radius-perp2),s0=Math.max(-half,-projection),s1=Math.min(half,length-projection);
  if(s0>=s1)return false;
  const stationary=denom>0?Math.abs(rate)*Math.sqrt(perp2/denom):half;
  const distance=Math.max(stationary,Math.sqrt(Math.max(0,root*root-perp2)))*Math.sign(rate);
  const minS=Math.max(s0,Math.min(s1,-distance)),maxS=Math.max(s0,Math.min(s1,distance));
  const z=a[2]+firstTooth+projection*rate;
  const lo=z+minS*rate-slope*(radius-Math.max(root,Math.sqrt(perp2+minS*minS)));
  const hi=z+maxS*rate+slope*(radius-Math.max(root,Math.sqrt(perp2+maxS*maxS)));
  let changed=false;
  for(let tooth=0;tooth<count;tooth++){
   const h=tooth*spacing;
   if(removeColumnBand(stock,index,lo+h,hi+h))changed=true;
  }
  return changed;
 };
}
export function removeSweep(stock,a,b,p){
 // Thread flanks and material displacement cannot be represented by one
 // surface height. Keep the confirmed pilot, never mill the major diameter.
 if(p.tool==='tap')return;
 const {nx,ny,dx,dy,x0,y0,heights}=stock,profile=cutterProfile(p),r=profile.radius;
 // For a hanging slot the wide head enters once at the actual plunge point.
 // Do not infer that point from the drawing: the user can reverse the path.
 const dovetail=p.tool==='dovetail',slot=isSlotTool(p);
 const plunge=slot&&p.tool==='keyhole'&&p.slotMode==='hanger'&&p.keyholePlunge&&
  b[2]<a[2]&&Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8;
 if((dovetail||slot)&&!plunge&&(Math.abs(a[2]-b[2])>1e-8||a[2]>=stock.top))return;
 // A lateral tool never cuts while lowering, lifting, or stationary.
 const ux=b[0]-a[0],uy=b[1]-a[1],length2=ux*ux+uy*uy;
 if(profile.threadMill&&(!length2||Math.min(a[2],b[2])+profile.cutLow>=(stock.maxInitialHeight??stock.top)))return;
 if(profile.lateral&&(a[2]!==b[2]||!length2||a[2]+profile.cutLow>=(stock.maxInitialHeight??stock.top)))return;
 const special=isSpecialMill(p);
 let boundsRadius=r;
 if(special||p.tool==='tapered-ball'||p.tool==='vbit'){
  let highest=stock.maxInitialHeight;if(!Number.isFinite(highest)){highest=-Infinity;for(const height of stock.initialHeights??heights)highest=Math.max(highest,height);}
  const axialHeight=highest-Math.min(a[2],b[2]);if(axialHeight<=0)return;
  // Material only decreases. The upper cone, above every initial stock point,
  // cannot remove anything. Restrict candidates, retain the exact full profile.
  boundsRadius=profile.lateral||profile.barrel&&axialHeight>=profile.peakHeight?r:Math.min(r,profile.radiusAtHeight(axialHeight)+1e-7);
 }
 const region=stock.region;
 if(region&&(Math.max(a[0],b[0])+boundsRadius<x0||Math.min(a[0],b[0])-boundsRadius>region.x1||
  Math.max(a[1],b[1])+boundsRadius<y0||Math.min(a[1],b[1])-boundsRadius>region.y1))return;
 const i0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-boundsRadius-x0)/dx-.5)),i1=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+boundsRadius-x0)/dx-.5));
 const j0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-boundsRadius-y0)/dy-.5)),j1=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+boundsRadius-y0)/dy-.5));
 const before=stock.revision;
 if(!dovetail&&!slot&&!special&&!profile.threadMill&&!stock.formVoids?.size&&simulationSweep(stock,a,b,p,profile,boundsRadius)){
  if(stock.revision!==before)stock.markSweep?.(i0,i1,j0,j1);
  return;
 }
 let changed=false;
 const thread=profile.threadMill?threadSweep(stock,a,b,p,profile,ux,uy,length2):null;
 const useProfile=special||p.tool==='tapered-ball'||p.tool==='drill'||p.tool==='vbit';
 const equator=profile.barrel?Math.min(a[2],b[2])+profile.peakHeight:Infinity;
 const ceiling=profile.barrel&&equator<(stock.maxInitialHeight??stock.top??Infinity)?barrelCeiling(profile,a,b):null;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
  const index=j*nx+i,x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;
  if(thread){if(thread(index,x,y))changed=true;continue;}
  if(profile.lateral||dovetail||slot&&!plunge){
   // At fixed Z every horizontal cutter section sweeps a capsule.
   // The closest point on its centreline determines all cut intervals,
   // even for multiple lobes. The bearing and neck are never included.
   if(!length2)continue;
   const vx=x-a[0],vy=y-a[1],t=Math.max(0,Math.min(1,(vx*ux+vy*uy)/length2));
   const distance=Math.hypot(vx-t*ux,vy-t*uy),z=a[2]+(profile.lateral?profile.cutLow:0);
   if(distance<=r)for(const [low,high] of profile.axialIntervalsAtRadius(distance)){
    const end=slot&&!p.neckCutting?Math.min(high,p.flute):high;
    if(removeColumnBand(stock,index,z+low,z+end))changed=true;
   }
   continue;
  }
  const cut=useProfile?sweptTaperHeight(x,y,a,b,profile):sweptHeight(x,y,a,b,r,p.tool==='ball');
  // If the entire equator stays above this sample's surface, any cut
  // already reaches the surface. Only deeper passes need both bounds.
  if(ceiling&&equator<heights[index]){
   if(cut<heights[index]&&removeColumnBand(stock,index,cut,ceiling(x,y)))changed=true;
   continue;
  }
  const next=Math.max(stock.bottom,Math.min(heights[index],cut));
  if(stock.formVoids?.has(index)){
   if(removeColumnBand(stock,index,next,heights[index]))changed=true;
   continue;
  }
  if(next<heights[index])changed=true;
  stock.removed+=(heights[index]-next)*dx*dy;heights[index]=next;
 }
 if(changed){
  stock.revision=(stock.revision??0)+1;
  stock.markSweep?.(i0,i1,j0,j1);
 }
}
export class Simulation {
 constructor(result,options={}){this.result=result;this.timingProfile=options.machine?validateMachineProfile(options.machine):3000;this.options={...options,...(options.machine?{machine:this.timingProfile}:{})};this.plan=simulationPlanSummary(result,this.timingProfile);this.stock=createStock(result,this.options);
  // The visual grid must never change a safety stop, report, volume or
  // playback time. Keep the original grid only if the samples differ.
  if(this.stock.refined){
   this.displayStock=this.stock;
   this.stock=createStock(result,this.options,true);
  }
  this.reset();
 }
 reset(){
  this.background?.cancel();this.rebuild=null;this.safety?.reset();
  for(const s of [this.stock,this.displayStock]){
   if(!s)continue;
   s.heights.set(s.initialHeights);s.formVoids?.clear();s.removed=0;
   s.revision=(s.revision??0)+1;s.voidChanges?.fill(s.revision);
  }
  this.time=0;this.index=0;this.position=this.plan.start.slice();this.kind='ready';this.pathIndex=0;this.operationIndex=0;this.cursor=simulationMotionSegments(this.result,this.timingProfile);this.segment=null;this.lastSegment=null;}
 get currentSegment(){if(!this.segment&&this.index<this.plan.segmentCount)this.segment=this.cursor.next().value;return this.segment??this.lastSegment;}
 get currentParameters(){return this.result.operations?.[this.operationIndex].result.p??this.result.p;}
 frameState(){
  const {time,position,index,kind,pathIndex,operationIndex,currentSegment}=this;
  const {removed,revision}=this.stock;
  return {time,position,index,kind,pathIndex,operationIndex,currentSegment,removed,revision,
   monitor:this.safety.checkpoint()};
 }
 restoreFrame(state){
  const {time,position,index,kind,pathIndex,operationIndex,currentSegment,removed,revision,monitor}=state;
  Object.assign(this.stock,{revision,removed});
  Object.assign(this,{time,position,index,kind,pathIndex,operationIndex});
  this.segment=index<this.plan.segmentCount?currentSegment:null;
  this.lastSegment=currentSegment;this.cursor=null;this.rebuild=null;
  this.safety.restore(monitor);
 }
 // Rebuild the generator at the acknowledged segment without milling twice.
 // Bound this work on the UI thread. A worker can do it in one turn.
 restoreCursor(maxSegments=Infinity,budgetMs=Infinity,started=performance.now()){
  const state=this.rebuild??={cursor:simulationMotionSegments(this.result,this.timingProfile),index:0};
  let count=0;
  while(state.index<this.index){
   state.last=state.cursor.next().value;
   state.index++;
   if(++count>=maxSegments||performance.now()-started>=budgetMs)return false;
  }
  this.cursor=state.cursor;
  this.lastSegment=state.last;
  this.segment=null;
  this.rebuild=null;
  return true;
 }
 advance(target,maxSegments=300,budgetMs=12){
 target=Math.max(0,Math.min(this.plan.duration,target));if(target<this.time-1e-8)this.reset();
  if(this.safety?.paused)return Math.abs(target-this.time)<1e-7;
 const started=performance.now();let count=0;
 if(!this.cursor){
  if(this.time>=target-1e-9)return true;
  if(!this.restoreCursor(maxSegments,budgetMs,started))return false;
 }
 while(this.time<target-1e-9&&this.index<this.plan.segmentCount){
  const s=this.currentSegment;
  let end=Math.min(target,s.end);
  const t=segmentMotionFraction(s,end);
  // Keep the exact NC endpoint: even a few ulps of XY drift at the end
  // of a cut make the next vertical retract look like a lateral rapid.
  let next=end===s.end?s.b.slice():s.a.map((v,i)=>v+(s.b[i]-v)*t);
  this.operationIndex=s.operationIndex??0;
  if(this.safety){
   const fraction=this.safety.check(this.currentParameters,this.position,next,s.kind,0,0,null,null,!!s.arc);
   if(fraction<1){
    // Recover the machine clock, including acceleration, at the first contact.
    const start=segmentMotionFraction(s,this.time),stop=start+(t-start)*fraction;
    let lo=this.time,hi=end;
    for(let k=0;k<40&&hi-lo>1e-10;k++){
     const mid=(lo+hi)/2;
     if(segmentMotionFraction(s,mid)<stop)lo=mid;else hi=mid;
    }
    end=fraction===0?this.time:hi;
    next=this.position.map((v,i)=>v+(next[i]-v)*fraction);
   }
  }
  if(end>this.time&&s.kind!=='rapid'&&s.kind!=='dwell'){
   removeSweep(this.stock,this.position,next,this.currentParameters);
   if(this.displayStock)removeSweep(this.displayStock,this.position,next,this.currentParameters);
   this.safety?.swept?.(this.currentParameters,this.position,next,!!s.arc);
  }
  this.position=next;this.kind=s.kind;this.pathIndex=s.pathIndex;this.time=end;
  if(end>=s.end-1e-9){this.index++;this.lastSegment=s;this.segment=null;}
  if(this.safety?.paused)break;
 if(++count>=maxSegments||performance.now()-started>=budgetMs)break;
 }
 if(this.time>=this.plan.duration-1e-9)this.kind='done';return Math.abs(this.time-target)<1e-7;
 }
}
