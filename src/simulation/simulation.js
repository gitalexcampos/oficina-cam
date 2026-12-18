import {bindSimulationStock,simulationSweep} from './simulation-kernel.js';
import {stockMargins,stockBottom} from '../geometry/stock.js';
import {cutterProfile} from '../tools/cutter.js';
import {resolveOrigin,toWork,fromWork,pathEntryHeight,pathContinues,pathRetractHeight,pathDirectLink,pathSegmentFeed,pathMicroLiftRuns,motionFeedValue,validatedHybridStops,hybridRowStops} from '../cam/engine.js';
import {validatedPathArcs,mach3ArcSamples,mach3ArcPlane} from '../cam/arc-motion.js';
import {requiresToolChange} from '../postprocessors/program.js';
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
 if(rapidFeed&&typeof rapidFeed==='object'){const {factory,timing}=simulationMachineTiming(result,rapidFeed);return yield* timedMachineMotionSegments(factory,timing);}
 if(!Number.isFinite(rapidFeed)||rapidFeed<=0)throw Error('Avanço rápido inválido.');
 return yield* (result.operations?simulationProgramSegments(result,rapidFeed):simulationOperationSegments(result,rapidFeed));
}
const simulationMachineCache=new WeakMap();
function simulationMachineTiming(result,input){
 const machine=validateMachineProfile(input),key=machineProfileKey(machine);let cache=simulationMachineCache.get(result);if(!cache){cache=new Map();simulationMachineCache.set(result,cache);}
 if(cache.has(key))return cache.get(key);
 const planner=createTimingKernel(machine);
 const factory=()=>result.operations?simulationProgramSegments(result,machine.rapidFeed,machine,planner):simulationOperationSegments(result,machine.rapidFeed,machine,true,planner);
 const timing=createMachineMotionTiming(factory,machine,planner),entry={factory,timing};
 // Avoid accumulating many full timing tables while editing machine settings.
 if(cache.size>=2)cache.delete(cache.keys().next().value);cache.set(key,entry);return entry;
}
function simulationLineGeometry(a,b,origin,commandId,exactStop,knownLength){const delta=b.map((x,i)=>x-a[i]),length=knownLength??Math.hypot(...delta),axes=origin.axes??[[1,0,0],[0,1,0],[0,0,1]],tangent=axes.map(axis=>axis.reduce((s,x,i)=>s+x*delta[i],0)/(length||1));return {length,tangentStart:tangent,tangentEnd:tangent,commandId,exactStop};}
function simulationArcGeometry(arc,index,count,commandId,exactStop){const basis=mach3ArcPlane(arc),[u,v]=basis.axes,angle=Math.atan2(arc.startPoint[v]-arc.center[1],arc.startPoint[u]-arc.center[0]),sign=arc.clockwise?-1:1,tangent=at=>{const theta=angle+sign*arc.sweep*at/count,out=[0,0,0];out[u]=-sign*Math.sin(theta);out[v]=sign*Math.cos(theta);return out;};return {length:arc.radius*arc.sweep/count,tangentStart:tangent(index-1),tangentEnd:tangent(index),radius:arc.radius,arcAxes:basis.axes,commandId,exactStop};}
function simulationStartPoint(result){
 const {paths,p}=result;if(!paths.length||!paths[0].length)throw Error('Percurso vazio.');
 const origin=result.origin??resolveOrigin(result.modelSize,p),first=paths[0][0];
 return fromWork(toWork([first[0],first[1],p.safe],origin).map(n=>Number(n.toFixed(3))),origin);
}
function* simulationOperationSegments(result,rapidFeed,machine=null,includeDwell=true,planner=null){
 const {paths,p}=result,origin=result.origin??resolveOrigin(result.modelSize,p);
 const reference=point=>fromWork(toWork(point,origin).map(n=>Number(n.toFixed(3))),origin);
 const round=planner?planner.rounder(origin,reference):reference;
 const start=simulationStartPoint(result);let pos=start.slice(),time=0,pathIndex=0,commandIndex=0;
 const hybridStops=machine?validatedHybridStops(result):null;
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
  const arcs=new Map(validatedPathArcs(result,pathIndex,origin).map(arc=>[arc.start,arc]));
  for(let index=firstPoint;index<row.length;index++){
   const lift=microLifts.get(index-1);if(lift){yield* microLiftSegments(lift);index=lift.end;continue;}
   const arc=arcs.get(index-1),feed=pathSegmentFeed(result,pathIndex,index,arc?.end??index);
   if(arc){const points=Array.from(mach3ArcSamples(arc,origin)),length=arc.radius*arc.sweep/(points.length-1),command='arc-'+commandIndex++;for(let i=1;i<points.length;i++){segment=add(points[i],'cut',feed,length,machine?simulationArcGeometry(arc,i,points.length-1,command,p.pathControl==='exact'):null);if(segment)yield {...segment,pointIndex:arc.end,arc:true};}index=arc.end;}
   else{
    segment=add(row[index],'cut',feed);
    if(!segment)continue;
    if(stops){
     segment.motionGeometry.exactStop=stops.has(index);
     segment.motionGeometry.destinationOnly=true;
    }
    yield {...segment,pointIndex:index};
   }
  }
 }
 const segment=add([pos[0],pos[1],p.safe],'rapid',rapidFeed);if(segment)yield segment;
 return {duration:time,start,rapidFeed};
}
function* simulationProgramSegments(result,rapidFeed,machine=null,planner=null){
 const boundaries=[];let time=0,pos=null,start=null,pathOffset=0;
 for(let operationIndex=0;operationIndex<result.operations.length;operationIndex++){
  const entry=result.operations[operationIndex],opStart=simulationStartPoint(entry.result);if(!start)start=opStart.slice();
  boundaries.push({operationIndex,time,toolNumber:entry.toolNumber,toolChange:requiresToolChange(result.operations[operationIndex-1],entry)});
  if(machine){const point=(pos??opStart).slice(),toolChange=requiresToolChange(result.operations[operationIndex-1],entry);if(toolChange&&machine.toolChangeSeconds>0){yield {a:point,b:point.slice(),kind:'dwell',pauseReason:'tool-change',pauseSeconds:machine.toolChangeSeconds,feed:0,pathIndex:pathOffset,operationIndex,start:time,end:time+machine.toolChangeSeconds};time+=machine.toolChangeSeconds;}yield {a:point,b:point.slice(),kind:'dwell',pauseReason:'spindle',pauseSeconds:3,feed:0,pathIndex:pathOffset,operationIndex,start:time,end:time+3};time+=3;}
  if(pos){const duration=Math.hypot(...opStart.map((v,i)=>v-pos[i]))/rapidFeed*60;if(duration>1e-9){const segment={a:pos,b:opStart.slice(),kind:'rapid',feed:rapidFeed,pathIndex:pathOffset,operationIndex,start:time,end:time+duration};if(machine)segment.motionGeometry=simulationLineGeometry(pos,opStart,entry.result.origin??resolveOrigin(entry.result.modelSize,entry.result.p),'connector',entry.result.p.pathControl==='exact');yield segment;time+=duration;}}
  const offset=time,cursor=simulationOperationSegments(entry.result,rapidFeed,machine,false,planner);let item=cursor.next();pos=opStart;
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
// Convex profile along a segment: minimize over its intersection with the cutter disk.
export function sweptTaperHeight(x,y,a,b,profile){
 const ux=b[0]-a[0],uy=b[1]-a[1],dz=b[2]-a[2],vx=x-a[0],vy=y-a[1],q=ux*ux+uy*uy,r=profile.radius;
 if(q<1e-18){const d=Math.hypot(vx,vy);return d>r?Infinity:Math.min(a[2],b[2])+profile.offset(d);}
 const t0=(vx*ux+vy*uy)/q,perp=Math.max(0,vx*vx+vy*vy-t0*t0*q),R=r*r-perp;
 if(R<0)return Infinity;
 const span=Math.sqrt(R/q);let lo=Math.max(0,t0-span),hi=Math.min(1,t0+span);if(lo>hi)return Infinity;
 const at=t=>a[2]+dz*t+profile.offset(Math.hypot(vx-ux*t,vy-uy*t));
 if(dz===0)return at(Math.max(lo,Math.min(hi,t0)));
 let best=Math.min(at(lo),at(hi));
 // Golden-section search; no sampling gaps on short or steep XYZ segments.
 const k=(Math.sqrt(5)-1)/2;let l=hi-k*(hi-lo),h=lo+k*(hi-lo),fl=at(l),fh=at(h);
 for(let n=0;n<40;n++){if(fl<fh){hi=h;h=l;fh=fl;l=hi-k*(hi-lo);fl=at(l);}else{lo=l;l=h;fl=fh;h=lo+k*(hi-lo);fh=at(h);}}
 return Math.min(best,fl,fh,at((lo+hi)/2));
}
function stockSampling(result,options,width,depth){
 const quality=options.quality??'standard';
 if(!['standard','detail','finish'].includes(quality))throw Error('Qualidade de simulação inválida.');
 const maxAxisSamples={standard:100,detail:400,finish:900}[quality];
 const extent=Math.max(width,depth);let requestedSpacing=result.p.resolution;
 if(quality!=='standard'){
  const parameters=result.operations?.map(entry=>entry.result.p)??[result.p],diameterDivisor=quality==='finish'?24:12,stepDivisor=quality==='finish'?8:4;
  requestedSpacing=extent/(maxAxisSamples/2);
  for(const p of parameters){
   // For a tapered ball cutter, diameter describes its spherical tip. That
   // fine feature, rather than the much wider shank, sets the sampling target.
   const width=p.tool==='vbit'?2*cutterProfile(p).radiusAtHeight(p.depth):p.diameter;
   if(Number.isFinite(width)&&width>0)requestedSpacing=Math.min(requestedSpacing,width/diameterDivisor);
   if(p.operation==='parallel'&&Number.isFinite(p.step)&&p.step>0)requestedSpacing=Math.min(requestedSpacing,p.step/stepDivisor);
  }
 }
 // Keep the legacy default exactly; quality changes only the preview samples,
 // never the machining resolution, toolpath, cutter profile or exported NC.
 const h=Math.max(requestedSpacing,extent/maxAxisSamples),count=length=>Math.max(1,quality==='standard'?Math.ceil(length/h):Math.min(maxAxisSamples,Math.ceil(length/h))),nx=count(width),ny=count(depth);
 const effectiveSpacing=Math.max(width/nx,depth/ny);
 return {quality,requestedSpacing,effectiveSpacing,samplingLimited:effectiveSpacing>requestedSpacing*(1+1e-9),sampleCount:nx*ny,maxAxisSamples,nx,ny};
}
export function createStock(result,options={}){
 const [w,d,z]=result.modelSize,{p}=result,[mx,my]=stockMargins(p);
 const region=options.region;
 // Restrict only the sample domain. In particular, never crop or translate
 // machine moves, the G54 origin, the envelope or any previous stock.
 if(region&&(![region.x0,region.y0,region.x1,region.y1].every(Number.isFinite)||
  region.x0< -mx||region.y0< -my||region.x1>w+mx||region.y1>d+my||
  region.x0>=region.x1||region.y0>=region.y1))throw Error('Qualidade de simulação inválida.');
 const x0=region?.x0??-mx,y0=region?.y0??-my;
 const width=region?region.x1-x0:w+2*mx,depth=region?region.y1-y0:d+2*my;
 const sampling=stockSampling(result,region?{quality:'finish'}:options,width,depth);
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
 let maxInitialHeight=-Infinity;for(const height of heights)maxInitialHeight=Math.max(maxInitialHeight,height);
 return bindSimulationStock({...sampling,dx,dy,x0,y0,bottom:stockBottom(result.modelSize,p),top,initialHeights:heights,maxInitialHeight,removed:0,revision:0,...(restSeed?{initialState:'previous-operations',sourceResolution:restSeed.h}: {})});
}
export function removeSweep(stock,a,b,p){
 const {nx,ny,dx,dy,x0,y0,heights}=stock,profile=cutterProfile(p),r=profile.radius;
 let boundsRadius=r;
 if(p.tool==='tapered-ball'||p.tool==='vbit'){
  let highest=stock.maxInitialHeight;if(!Number.isFinite(highest)){highest=-Infinity;for(const height of stock.initialHeights??heights)highest=Math.max(highest,height);}
  const axialHeight=highest-Math.min(a[2],b[2]);if(axialHeight<=0)return;
  // Material only decreases. The upper cone, above every initial stock point,
  // cannot remove anything. Restrict candidates, retain the exact full profile.
  boundsRadius=Math.min(r,profile.radiusAtHeight(axialHeight)+1e-7);
 }
 const region=stock.region;
 if(region&&(Math.max(a[0],b[0])+boundsRadius<x0||Math.min(a[0],b[0])-boundsRadius>region.x1||
  Math.max(a[1],b[1])+boundsRadius<y0||Math.min(a[1],b[1])-boundsRadius>region.y1))return;
 if(simulationSweep(stock,a,b,p,profile,boundsRadius))return;
 const i0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-boundsRadius-x0)/dx-.5)),i1=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+boundsRadius-x0)/dx-.5));
 const j0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-boundsRadius-y0)/dy-.5)),j1=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+boundsRadius-y0)/dy-.5));
 let changed=false;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const index=j*nx+i,cut=(p.tool==='tapered-ball'||p.tool==='drill'||p.tool==='vbit')?sweptTaperHeight(x0+(i+.5)*dx,y0+(j+.5)*dy,a,b,profile):sweptHeight(x0+(i+.5)*dx,y0+(j+.5)*dy,a,b,r,p.tool==='ball'),next=Math.max(stock.bottom,Math.min(heights[index],cut));if(next<heights[index])changed=true;stock.removed+=(heights[index]-next)*dx*dy;heights[index]=next;}
 if(changed)stock.revision=(stock.revision??0)+1;
}
export class Simulation {
 constructor(result,options={}){this.result=result;this.timingProfile=options.machine?validateMachineProfile(options.machine):3000;this.options={...options,...(options.machine?{machine:this.timingProfile}:{})};this.plan=simulationPlanSummary(result,this.timingProfile);this.stock=createStock(result,this.options);this.reset();}
 reset(){this.safety?.reset();this.stock.heights.set(this.stock.initialHeights);this.stock.removed=0;this.stock.revision=(this.stock.revision??0)+1;this.time=0;this.index=0;this.position=this.plan.start.slice();this.kind='ready';this.pathIndex=0;this.operationIndex=0;this.cursor=simulationMotionSegments(this.result,this.timingProfile);this.segment=null;this.lastSegment=null;}
 get currentSegment(){if(!this.segment&&this.index<this.plan.segmentCount)this.segment=this.cursor.next().value;return this.segment??this.lastSegment;}
 get currentParameters(){return this.result.operations?.[this.operationIndex].result.p??this.result.p;}
 advance(target,maxSegments=300,budgetMs=12){
 target=Math.max(0,Math.min(this.plan.duration,target));if(target<this.time-1e-8)this.reset();
  if(this.safety?.paused)return Math.abs(target-this.time)<1e-7;
 const started=performance.now();let count=0;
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
