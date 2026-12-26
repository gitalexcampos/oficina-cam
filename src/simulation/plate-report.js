import {createProgram} from '../postprocessors/program.js';
import {simulationMotionSegments,removeSweep} from './simulation.js';
import {createPlateStock,measurePlateStock} from './plate-stock.js';
import {plateGrid} from '../application/plate-target.js';
import {plateChecks} from './plate-checks.js';

const airStepMm=.5,removalThresholdMm3=1e-9;
const maxSegments=50000,maxSteps=100000;
function requireMotion(ok,code='SIMULATION_FAILED'){
 if(!ok)throw Object.assign(Error(code),{code});
}
function motionTotals(){
 return {segments:0,timeSeconds:0,cutSeconds:0,rapidSeconds:0,retractSeconds:0,approachSeconds:0,toolChangeSeconds:0,
  waitSeconds:0,rapidMm:0,retractMm:0,approachMm:0,linkMm:0,links:0,transferMm:0,feedMm:0,airCutMm:0,removingMm:0,removedMm3:0,
  airApproachMm:0,airLinkMm:0,otherAirFeedMm:0,breakthroughFeedMm:0};
}

function measureMotion(s,row,p,stock){
 const {a,b,kind,start,end,motion}=s,seconds=end-start,length=motion.length;
 row.segments++;row.timeSeconds+=seconds;
 if(kind==='dwell'){
  if(s.pauseReason==='tool-change')row.toolChangeSeconds+=seconds;
  else row.waitSeconds+=seconds;
  return;
 }
 if(s.motionGeometry.commandId==='connector')row.transferMm+=length;
 if(s.link||s.microLift||s.motionGeometry.commandId==='connector'){row.linkMm+=length;row.links++;}
 if(kind==='rapid'){
  row.rapidMm+=length;
  if(b[2]>a[2]){row.retractMm+=length;row.retractSeconds+=seconds;}
  else if(b[2]<a[2]){row.approachMm+=length;row.approachSeconds+=seconds;}
  else row.rapidSeconds+=seconds;
  return;
 }
 if(kind==='plunge'){row.approachMm+=length;row.approachSeconds+=seconds;}
 else row.cutSeconds+=seconds;
 row.feedMm+=length;
 // A single command can enter or leave material part way through. Preserve
 // native arc length and timing while sampling removal on each chord.
 const n=Math.max(1,Math.ceil(length/airStepMm));
 let from=a;
 for(let i=1;i<=n;i++){
  const to=i===n?b:a.map((v,j)=>v+(b[j]-v)*i/n),prior=stock.removed;
  removeSweep(stock,from,to,p);
  const volume=stock.removed-prior;
  requireMotion(Number.isFinite(volume)&&volume>=0);
  row.removedMm3+=volume;
  if(volume>removalThresholdMm3)row.removingMm+=length/n;
  // No change in *blank* volume during breakthrough does not imply air:
  // the drill can be cutting sacrificial support. Separate positioning
  // from the remaining candidate air cuts without claiming avoidability.
  else if(p.operation==='drill'&&to[2]<stock.bottom)row.breakthroughFeedMm+=length/n;
  else{
   row.airCutMm+=length/n;
   if(s.link||s.microLift)row.airLinkMm+=length/n;
   else if(kind==='plunge'||to[2]<from[2]&&to[2]>=stock.top)row.airApproachMm+=length/n;
   else row.otherAirFeedMm+=length/n;
  }
  from=to;
 }
}

// Only the internally qualified P01 program reaches this service. Reject
// other physical domains instead of extrapolating a height-field result.
export function checkedPlateProgram(entries){
 requireMotion(entries?.length===2);
 let points=0;
 for(const [i,{id,result:r}] of entries.entries()){
  const p=r?.p;
  requireMotion(id===i+1&&p?.operation===(i?'drill':'contours2d')&&p.tool===(i?'drill':'flat')&&
   p.diameter===(i?5:6)&&p.allowance===0&&p.top===0&&p.marginX===0&&p.marginY===0&&p.bottomMargin===0&&
   r.modelSize?.length===3&&r.modelSize.every((v,j)=>Math.abs(v-[80,50,10][j])<1e-5)&&
   !r.restStock&&!r.stockEnvelope&&!r.operations&&r.paths?.length>0,'UNSUPPORTED_GEOMETRY');
  for(const path of r.paths){
   requireMotion(Array.isArray(path)&&path.length>0);
   points+=path.length;
   requireMotion(points<=maxSegments,'SIMULATION_LIMIT');
   for(const point of path)requireMotion(point.length===3&&point.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5));
  }
 }
 const program=createProgram(entries);
 requireMotion(program.toolChanges===1&&program.origin.position.every(x=>Math.abs(x)<1e-5)&&program.origin.axisX==='x+');
 program.motionPost='mach3';
 // Bound the native lookahead allocation before asking for a timing table.
 let segments=0;
 for(const s of simulationMotionSegments(program))requireMotion(++segments<=maxSegments,'SIMULATION_LIMIT');
 return program;
}

export function simulatePlate(input){
 const program=checkedPlateProgram(input.entries);
 return measurePlateMotion(program,input,simulationMotionSegments(program,input.machine));
}

// Both the original plan and the independently replayed controller stream
// get a fresh grid and probes. The caller must supply the complete cursor,
// including its terminal timing/count record.
export function measurePlateMotion(program,input,cursor){
 const grid=createPlateStock(),audit=plateChecks(program,input,grid);
 const operations=[],totals=motionTotals();
 let index=0,steps=0,previous=null,elapsed=0,current=0,incoming,row=motionTotals();
 function finish(){
  requireMotion(row.feedMm>0);
  const operationId=current+1;
  const {total}=measurePlateStock(grid,audit.unreachable,operationId,incoming);
  operations.push({operationId,...row,...total});
  for(const key of Object.keys(totals))totals[key]+=row[key];
 }
 let next=cursor.next();
 while(!next.done){
  const s=next.value;
  requireMotion(index<maxSegments&&((steps+=Math.max(1,Math.ceil(s.motion.length/airStepMm)))<=maxSteps),'SIMULATION_LIMIT');
  requireMotion(['cut','plunge','rapid','dwell'].includes(s.kind)&&Number.isFinite(s.end)&&s.end>=s.start&&s.start===elapsed&&
   s.a.every((v,i)=>Number.isFinite(v)&&(!previous||Math.abs(v-previous[i])<1e-7))&&s.b.every(Number.isFinite));
  if(s.operationIndex!==current){
   requireMotion(current===0&&s.operationIndex===1);
   finish();
   current=1;incoming=grid.stock.heights.slice();row=motionTotals();
  }
  audit.inspect(s,index);
  measureMotion(s,row,program.operations[current].result.p,grid.stock);
  elapsed=s.end;previous=s.b;index++;
  next=cursor.next();
 }
 requireMotion(current===1&&index===next.value.segmentCount&&elapsed===next.value.duration);
 finish();
 const {total,regions}=measurePlateStock(grid,audit.unreachable);
 const summary={...totals,...total,grid:plateGrid,airStepMm,removalThresholdMm3,contactCount:audit.count(),
  timingModel:'acceleration-lookahead',examinedSegments:index,unexaminedSegments:0};
 return {summary:[summary],operations,regions,checks:audit.checks,contacts:audit.contacts,pending:[...audit.pending],complete:false};
}
