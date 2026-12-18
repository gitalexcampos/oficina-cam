// Timing only. Junction deviation is an estimator for controller blending; it
// neither rounds the exported path nor changes any machine/CV configuration.
import {validateMachineProfile,machineProfileKey} from './machine-profile.js';
import {createTimingKernel} from '../cam/timing-kernel.js';

const machineMotionAxes=['x','y','z'];
const machineMotionNorm=v=>Math.hypot(...v);
const machineMotionDot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const machineMotionUnit=v=>{const length=machineMotionNorm(v);return length?v.map(x=>x/length):[0,0,0];};
const machineMotionPageSize=16384;
class MachineMotionTable {
 constructor(){this.pages=[];this.length=0;}
 append(values){const index=this.length++,page=Math.floor(index/machineMotionPageSize),offset=index%machineMotionPageSize;if(!this.pages[page])this.pages[page]=Array.from({length:6},()=>new Float64Array(machineMotionPageSize));for(let field=0;field<6;field++)this.pages[page][field][offset]=values[field]??0;}
 get(index,field){return this.pages[Math.floor(index/machineMotionPageSize)][field][index%machineMotionPageSize];}
 set(index,field,value){this.pages[Math.floor(index/machineMotionPageSize)][field][index%machineMotionPageSize]=value;}
}
// Fields: distance, speed cap, tangential acceleration, entry speed, pause,
// cumulative end time. Pages avoid growth copies and one object per NC move.
function machineMotionLimits(segment,machine){
 const geometry=segment.motionGeometry,delta=segment.b.map((v,i)=>v-segment.a[i]),length=geometry?.length??machineMotionNorm(delta);
 const start=geometry?.tangentStart??machineMotionUnit(delta),end=geometry?.tangentEnd??start;
 let speed=Math.min(machine.maxFeed,segment.kind==='rapid'?machine.rapidFeed:segment.feed)/60,acceleration=machine.acceleration;
 if(!(speed>0)||!Number.isFinite(speed)||!(length>=0)||!Number.isFinite(length))throw Error('Movimento inválido para estimar o tempo de usinagem.');
 if(geometry?.radius>0){
  // One limit for the whole NC arc, independent of its display tessellation.
  // Radial/tangential budgets form a vector bounded by the configured accel.
  for(const axis of geometry.arcAxes??[0,1,2]){const p=machine.axes?.[machineMotionAxes[axis]];speed=Math.min(speed,(p?.maxFeed??machine.maxFeed)/60);acceleration=Math.min(acceleration,p?.acceleration??machine.acceleration);}
  const budget=acceleration/Math.SQRT2;speed=Math.min(speed,Math.sqrt(budget*geometry.radius));acceleration=budget;
 }else for(let i=0;i<3;i++){const component=Math.abs(start[i]);if(component<=1e-12)continue;const p=machine.axes?.[machineMotionAxes[i]];speed=Math.min(speed,(p?.maxFeed??machine.maxFeed)/60/component);acceleration=Math.min(acceleration,(p?.acceleration??machine.acceleration)/component);}
 return {length,speed,acceleration,start,end,exact:geometry?.exactStop===true,destinationOnly:geometry?.destinationOnly===true,command:geometry?.commandId,operation:segment.operationIndex??0,kind:segment.kind};
}
function machineMotionJunction(previous,current,machine){
 if(!previous||previous.kind==='dwell'||current.kind==='dwell'||previous.operation!==current.operation)return 0;
 const sameArc=previous.command!==undefined&&previous.command===current.command;
 // A hybrid linear block in G61 must finish at rest. The reverse pass
 // already accounts for braking into that endpoint. Do not add a second
 // stop at its start when the preceding G64 block could blend into it.
 if(!sameArc&&(previous.exact||current.exact&&!current.destinationOnly))return 0;
 if((previous.kind==='rapid')!==(current.kind==='rapid'))return 0;
 const cap=Math.min(previous.speed,current.speed);if(sameArc)return cap;
 const cosine=Math.max(-1,Math.min(1,machineMotionDot(previous.end,current.start)));
 if(cosine>1-1e-12)return cap;if(cosine< -1+1e-12||machine.junctionDeviation===0)return 0;
 const sin=Math.sqrt((1+cosine)/2),acceleration=Math.min(previous.acceleration,current.acceleration);
 return Math.min(cap,Math.sqrt(acceleration*machine.junctionDeviation*sin/Math.max(1e-15,1-sin)));
}
export function trapezoidalMotion(length,entrySpeed,exitSpeed,speedLimit,acceleration){
 if(!(length>0))return {length:0,entrySpeed:0,exitSpeed:0,peakSpeed:0,acceleration:0,duration:0,accelerationTime:0,cruiseTime:0,decelerationTime:0,accelerationDistance:0,cruiseDistance:0};
 const peakSpeed=Math.max(entrySpeed,exitSpeed,Math.min(speedLimit,Math.sqrt(Math.max(0,acceleration*length+(entrySpeed*entrySpeed+exitSpeed*exitSpeed)/2)))),accelerationDistance=Math.max(0,(peakSpeed*peakSpeed-entrySpeed*entrySpeed)/(2*acceleration)),decelerationDistance=Math.max(0,(peakSpeed*peakSpeed-exitSpeed*exitSpeed)/(2*acceleration)),cruiseDistance=Math.max(0,length-accelerationDistance-decelerationDistance),accelerationTime=Math.max(0,(peakSpeed-entrySpeed)/acceleration),decelerationTime=Math.max(0,(peakSpeed-exitSpeed)/acceleration),cruiseTime=cruiseDistance/peakSpeed;
 return {length,entrySpeed,exitSpeed,peakSpeed,acceleration,duration:accelerationTime+cruiseTime+decelerationTime,accelerationTime,cruiseTime,decelerationTime,accelerationDistance,cruiseDistance};
}
export function stoppedLinearMotionDuration(a,b,kind,feed,machine){
 const {length,speed,acceleration}=machineMotionLimits({a,b,kind,feed},machine);
 return trapezoidalMotion(length,0,0,speed,acceleration).duration;
}
export function segmentMotionFraction(segment,time){
 const duration=segment.end-segment.start,elapsed=Math.max(0,Math.min(duration,time-segment.start)),motion=segment.motion;
 if(!motion||!motion.length)return duration?elapsed/duration:1;
 let distance;
 if(elapsed<=motion.accelerationTime)distance=motion.entrySpeed*elapsed+.5*motion.acceleration*elapsed*elapsed;
 else if(elapsed<=motion.accelerationTime+motion.cruiseTime)distance=motion.accelerationDistance+motion.peakSpeed*(elapsed-motion.accelerationTime);
 else {const remaining=Math.max(0,duration-elapsed);distance=motion.length-motion.exitSpeed*remaining-.5*motion.acceleration*remaining*remaining;}
 return Math.max(0,Math.min(1,distance/motion.length));
}
export function createMachineMotionTiming(factory,input,planner){
 const machine=validateMachineProfile(input),native=planner===undefined?createTimingKernel(machine):planner;
 const table=native??new MachineMotionTable(),operationIndices=[],boundaries=[],operationDurations=[];
 let previous=null,start=null,end=null,sourceSummary=null,previousOperation=-1,index=0;const cursor=factory();let item=cursor.next();
 while(!item.done){
  const segment=item.value;if(!start)start=segment.a.slice();end=segment.b.slice();const operation=segment.operationIndex??0;
  const changed=operation!==previousOperation;
  if(changed){operationIndices.push([index,operation]);previousOperation=operation;}
  if(native)native.push(segment,changed);
  else if(segment.kind==='dwell'){
   const pause=segment.pauseSeconds??segment.end-segment.start;if(!Number.isFinite(pause)||pause<0)throw Error('Tempo de pausa inválido.');table.append([0,0,0,0,pause,0]);previous={kind:'dwell',operation};
  }else{const current=machineMotionLimits(segment,machine),junction=machineMotionJunction(previous,current,machine);table.append([current.length,current.speed,current.acceleration,junction,0,0]);previous=current;}
  index++;item=cursor.next();
 }
 sourceSummary=item.value??{};if(!start)start=sourceSummary.start?.slice()??[0,0,0];if(!end)end=start.slice();
 const duration=native?native.finish(operationIndices,operationDurations):planMotionReference(table,operationIndices,operationDurations);
 for(const [first,operation] of operationIndices){
  const time=first?table.get(first-1,5):0;
  boundaries.push({...sourceSummary.boundaries?.find(boundary=>boundary.operationIndex===operation),operationIndex:operation,time});
 }
 return {table,machine,key:machineProfileKey(machine),summary:{...sourceSummary,duration,start,end,rapidFeed:machine.rapidFeed,machine,segmentCount:table.length,boundaries,operationDurations,timingModel:'acceleration-lookahead'}};
}
function planMotionReference(table,operationIndices,operationDurations){
 let nextSpeed=0;
 for(let i=table.length-1;i>=0;i--){if(table.get(i,4)>0||table.get(i,0)===0){table.set(i,3,0);nextSpeed=0;continue;}const reachable=Math.sqrt(nextSpeed*nextSpeed+2*table.get(i,2)*table.get(i,0)),speed=Math.min(table.get(i,3),table.get(i,1),reachable);table.set(i,3,speed);nextSpeed=speed;}
 for(let i=0;i<table.length-1;i++){const speed=table.get(i,4)>0?0:Math.sqrt(table.get(i,3)**2+2*table.get(i,2)*table.get(i,0));table.set(i+1,3,Math.min(table.get(i+1,3),table.get(i,1),speed));}
 let duration=0,operationCursor=0,operation=operationIndices[0]?.[1]??0;
 for(let i=0;i<table.length;i++){
  if(operationIndices[operationCursor]?.[0]===i)operation=operationIndices[operationCursor++][1];
  const pause=table.get(i,4),motion=pause?null:trapezoidalMotion(table.get(i,0),table.get(i,3),i+1<table.length?table.get(i+1,3):0,table.get(i,1),table.get(i,2)),seconds=pause??0;
  const elapsed=pause>0?seconds:motion.duration;duration+=elapsed;table.set(i,5,duration);operationDurations[operation]=(operationDurations[operation]??0)+elapsed;
 }
 return duration;
}
export function* timedMachineMotionSegments(factory,timing){
 const {table}=timing,cursor=factory();let item=cursor.next(),index=0,start=0;
 while(!item.done){const segment=item.value;if(index>=table.length)throw Error('O percurso mudou durante a estimativa.');const end=table.get(index,5),pause=table.get(index,4),motion=pause>0?{length:0,duration:pause,pause:true}:table.profile?table.profile(index):trapezoidalMotion(table.get(index,0),table.get(index,3),index+1<table.length?table.get(index+1,3):0,table.get(index,1),table.get(index,2));yield {...segment,start,end,motion};start=end;index++;item=cursor.next();}
 if(index!==table.length)throw Error('O percurso mudou durante a estimativa.');return timing.summary;
}
