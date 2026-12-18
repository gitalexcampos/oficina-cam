import assert from 'node:assert/strict';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createMachineMotionTiming,timedMachineMotionSegments,segmentMotionFraction} from '../../../src/machines/machine-motion.js';
import {motionPlan,Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {machiningTimeSummary,operationTimeEstimate} from '../../../src/cam/time-estimate.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {resolveOrigin,gcode} from '../../../src/cam/engine.js';
import {fitMach3Arcs,validatedPathArcs} from '../../../src/cam/arc-motion.js';

const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const machine={...defaultMachineProfile(),maxFeed:600,rapidFeed:600,acceleration:5,junctionDeviation:.02};
const straightTime=(length,speed,acceleration)=>length>=speed*speed/acceleration?length/speed+speed/acceleration:2*Math.sqrt(length/acceleration);
const line=(a,b,feed=600,kind='cut',extra={})=>({a,b,feed,kind,...extra});
function measured(segments,profile=machine){const factory=function*(){yield* segments;return {start:segments[0]?.a??[0,0,0]};},timing=createMachineMotionTiming(factory,profile);return {...timing.summary,segments:[...timedMachineMotionSegments(factory,timing)]};}
for(const length of [.001,1,20,100])close(measured([line([0,0,0],[length,0,0])]).duration,straightTime(length,10,5));
for(const count of [1,2,101,20001]){
 const plan=measured(Array.from({length:count},(_,i)=>line([100*i/count,0,0],[100*(i+1)/count,0,0])));close(plan.duration,12,2e-9);
 for(let i=1;i<plan.segments.length;i++){close(plan.segments[i-1].end,plan.segments[i].start);close(plan.segments[i-1].motion.exitSpeed,plan.segments[i].motion.entrySpeed);}
}
const triangular=measured([line([0,0,0],[1,0,0])]).segments[0],trapezoid=measured([line([0,0,0],[100,0,0])]).segments[0];
close(segmentMotionFraction(triangular,triangular.start+triangular.motion.duration/4),.125);close(segmentMotionFraction(triangular,triangular.end-triangular.motion.duration/4),.875);
close(segmentMotionFraction(trapezoid,trapezoid.start+1),.025);close(segmentMotionFraction(trapezoid,trapezoid.start+6),.5);close(segmentMotionFraction(trapezoid,trapezoid.end-1),.975);
for(const segment of [triangular,trapezoid]){close(segmentMotionFraction(segment,-100),0);close(segmentMotionFraction(segment,1e9),1);}

// Independent junction constraints: full speed on straight continuations,
// exact stop on reversal/rapid transitions, and the registered corner bound.
const corner=measured([line([0,0,0],[20,0,0]),line([20,0,0],[20,20,0])]);
const expectedCorner=Math.sqrt(5*.02*Math.SQRT1_2/(1-Math.SQRT1_2));close(corner.segments[1].motion.entrySpeed,expectedCorner);
for(const second of [line([20,0,0],[0,0,0]),line([20,0,0],[20,20,0],600,'rapid')])close(measured([line([0,0,0],[20,0,0]),second]).segments[1].motion.entrySpeed,0);
const stop=measured([line([0,0,0],[20,0,0]),line([20,0,0],[20,20,0])],{...machine,junctionDeviation:0});close(stop.duration,2*straightTime(20,10,5));
const pause=measured([line([0,0,0],[20,0,0]),{a:[20,0,0],b:[20,0,0],kind:'dwell',pauseSeconds:7},line([20,0,0],[40,0,0])]);close(pause.duration,2*straightTime(20,10,5)+7);assert.equal(pause.segments[1].motion.pause,true);

// One real arc must retain the same dynamics whether the visualizer splits it
// into one chord or thousands. Exact-stop applies to the NC command boundary.
let arcReference;
for(const count of [1,2,31,1001]){
 const radius=10,sweep=Math.PI,segments=Array.from({length:count},(_,i)=>{
  const angle=Math.PI*i/count,next=Math.PI*(i+1)/count,tangent=t=>[-Math.sin(t),Math.cos(t),0];
  return line([radius*Math.cos(angle),radius*Math.sin(angle),0],[radius*Math.cos(next),radius*Math.sin(next),0],600,'cut',{motionGeometry:{length:radius*sweep/count,tangentStart:tangent(angle),tangentEnd:tangent(next),radius,arcAxes:[0,1],commandId:'same-real-arc',exactStop:true}});
 }),plan=measured(segments),acceleration=5/Math.SQRT2,cap=Math.min(10,Math.sqrt(acceleration*radius));
 close(plan.duration,straightTime(radius*sweep,cap,acceleration),3e-9);if(arcReference===undefined)arcReference=plan.duration;else close(plan.duration,arcReference,3e-9);
}

// G54 rotates the trajectory into machine axes before directional limits.
const base={operation:'parallel',tool:'flat',diameter:2,flutes:2,flute:12,reach:20,taperAngle:4.18,feed:6000,plunge:600,rpm:15000,safe:5,depth:1,allowance:0,step:.2,resolution:.3,top:0,marginX:0,marginY:0,direction:'x',originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0,pathControl:'continuous'},anisotropic={...defaultMachineProfile(),maxFeed:6000,rapidFeed:6000,acceleration:100,junctionDeviation:0,axes:{x:{maxFeed:600,acceleration:5},y:{maxFeed:3000,acceleration:100},z:{maxFeed:600,acceleration:20}}};
const axisTimes={};for(const axis of ['x+','x-','y+','y-']){
 const p={...base,originAxis:axis},result={p,origin:resolveOrigin([30,12,5],p),modelSize:[30,12,5],paths:[[[2,3,-1],[22,3,-1]]]},plan=motionPlan(result,anisotropic),cut=plan.segments.find(s=>s.kind==='cut');axisTimes[axis]=cut.end-cut.start;
 close(axisTimes[axis],axis.startsWith('x')?straightTime(20,10,5):straightTime(20,50,100));
 const before=gcode(result);motionPlan(result,{...anisotropic,acceleration:30});assert.equal(gcode(result),before,'machine timing never changes exported commands');
}

const shape=[12,12,5],make=(tool,rows,extra={})=>{const p={...base,feed:1800,plunge:300,tool,diameter:tool==='tapered-ball'?1:2,...extra},origin=resolveOrigin(shape,p);return {p,origin,modelSize:shape,paths:rows};};
const flat=make('flat',[[[1,1,-1],[10,1,-1],[10,3,-1],[1,3,-1]],[[1,5,-2],[10,5,-2]]]),ball=make('ball',[Array.from({length:121},(_,i)=>{const angle=Math.PI*i/120;return [6+3*Math.cos(angle),6+3*Math.sin(angle),-2.5];})],{safe:7}),cone=make('tapered-ball',[[[2,2,-2],[9,2,-2.5],[9,8,-2],[2,8,-2.5]]]);
ball.pathArcs=[fitMach3Arcs(ball.paths[0],ball.origin,.1,()=>true)];assert.ok(validatedPathArcs(ball,0,ball.origin).length>0,'parity fixture includes actual G2/G3, not only sampled polylines');
const entries=[{id:1,name:'Reta',toolNumber:1,result:flat},{id:2,name:'Esférica',toolNumber:2,result:ball},{id:3,name:'Cônica',toolNumber:3,result:cone}],program=createProgram(entries),profile={...defaultMachineProfile(),acceleration:75,toolChangeSeconds:11,axes:{z:{acceleration:30,maxFeed:1000}}},codeBefore=programGcode(program),legacy=motionPlan(program),planned=motionPlan(program,profile);
assert.deepEqual(planned.segments.filter(s=>s.kind!=='dwell').map(s=>[s.a,s.b,s.kind,s.feed,s.operationIndex]),legacy.segments.map(s=>[s.a,s.b,s.kind,s.feed,s.operationIndex]),'every cutting, entry, rapid and actual-arc sample remains identical');
assert.equal(planned.segments.filter(s=>s.pauseReason==='spindle').length,3);assert.equal(planned.segments.filter(s=>s.pauseReason==='tool-change').length,2);close(planned.operationDurations.reduce((sum,s)=>sum+s,0),planned.duration);
assert.equal(planned.boundaries.length,3);for(let i=0;i<3;i++){assert.equal(planned.boundaries[i].toolNumber,entries[i].toolNumber);assert.equal(planned.boundaries[i].toolChange,i>0);close(planned.boundaries[i].time,planned.operationDurations.slice(0,i).reduce((sum,s)=>sum+s,0));}
const summary=machiningTimeSummary(entries,{machine:profile});close(summary.duration,planned.duration);assert.equal(summary.computed,3);assert.deepEqual(summary.perOperation.map(item=>item.id),[1,2,3]);for(let i=0;i<3;i++)close(summary.perOperation[i].duration,planned.operationDurations[i]);
assert.deepEqual(machiningTimeSummary(entries,{machine:{...profile,name:'Renomeada',id:'different-id'}}).perOperation,summary.perOperation,'renaming a machine keeps identical physics');
const slowed=machiningTimeSummary(entries,{machine:{...profile,acceleration:20}});assert.ok(slowed.duration>summary.duration,'changed acceleration invalidates cached timing');
const pending=machiningTimeSummary([entries[0],{...entries[1],needsAreaReview:true},entries[2]],{machine:profile});assert.equal(pending.computed,2);assert.equal(pending.pending,1);assert.equal(pending.perOperation[1].duration,null);
close(operationTimeEstimate(ball,undefined,profile).duration,simulationTimingSummary(ball,profile).duration);assert.equal(programGcode(program),codeBefore);

const completed=new Simulation(program);while(!completed.advance(completed.plan.duration,100000,Infinity)){};
const machineWhole=new Simulation(program,{machine:profile});while(!machineWhole.advance(machineWhole.plan.duration,100000,Infinity)){};
const machineFrames=new Simulation(program,{machine:profile});for(let t=.037;t<machineFrames.plan.duration;t+=.037)while(!machineFrames.advance(t,2,Infinity)){};while(!machineFrames.advance(machineFrames.plan.duration,2,Infinity)){};
const compareStock=(actual,expected)=>{for(let i=0;i<expected.stock.heights.length;i++)close(actual.stock.heights[i],expected.stock.heights[i],2e-8);close(actual.stock.removed,expected.stock.removed,2e-8);};
compareStock(machineWhole,completed);compareStock(machineFrames,completed);assert.equal(machineFrames.operationIndex,2);assert.equal(machineFrames.kind,'done');
machineFrames.advance(machineFrames.plan.duration*.2,100000,Infinity);assert.ok(machineFrames.time<machineFrames.plan.duration);while(!machineFrames.advance(machineFrames.plan.duration,3,Infinity)){};compareStock(machineFrames,completed);
machineFrames.reset();assert.deepEqual(machineFrames.stock.heights,machineFrames.stock.initialHeights);assert.equal(machineFrames.stock.removed,0);machineFrames.advance(2,100000,Infinity);assert.equal(machineFrames.kind,'dwell');assert.equal(machineFrames.stock.removed,0,'spindle dwell cannot remove stock');
console.log('PASS: independent machine-motion audit — analytic trapezoids/triangles, 20k-line continuity, junctions/dwells, true-arc tessellation invariance, anisotropic G54 limits, program/per-operation totals, cache refresh and frame-independent unchanged stock.',{axisTimes,arcDuration:arcReference,legacySeconds:legacy.duration,machineSeconds:planned.duration,stockCells:completed.stock.heights.length});
