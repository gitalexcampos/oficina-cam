import assert from 'node:assert/strict';
import {createMachineMotionTiming,timedMachineMotionSegments,trapezoidalMotion,segmentMotionFraction} from '../../../src/machines/machine-motion.js';
import {motionPlan,Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {operationTimeEstimate,machiningTimeSummary} from '../../../src/cam/time-estimate.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {resolveOrigin,gcode} from '../../../src/cam/engine.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<=e,`${a} ≈ ${b}`),machine={...defaultMachineProfile(),maxFeed:1200,rapidFeed:1200,acceleration:100};
const factory=segments=>function*(){yield* segments;return {start:segments[0]?.a??[0,0,0]};};
const line=(a,b,extra={})=>({a,b,kind:'cut',feed:6000,...extra});
function timed(segments,m=machine){const source=factory(segments),timing=createMachineMotionTiming(source,m),cursor=timedMachineMotionSegments(source,timing),out=[];let item=cursor.next();while(!item.done){out.push(item.value);item=cursor.next();}return {...item.value,segments:out,timing};}

// Independently derived triangular and trapezoidal travel times, in seconds.
near(timed([line([0,0,0],[1,0,0])]).duration,2*Math.sqrt(1/100));
near(timed([line([0,0,0],[100,0,0])]).duration,100/20+20/100);
near(trapezoidalMotion(100,0,0,20,100).duration,5.2);
const straight=Array.from({length:100},(_,i)=>line([i,0,0],[i+1,0,0])),split=timed(straight);near(split.duration,5.2);assert(split.segments.slice(2,-2).some(s=>s.motion.entrySpeed===20));
const reverse=timed([line([0,0,0],[10,0,0]),line([10,0,0],[0,0,0])]);near(reverse.segments[0].motion.exitSpeed,0);near(reverse.duration,2*(10/20+20/100));
const corner=timed([line([0,0,0],[10,0,0]),line([10,0,0],[10,10,0])]);near(corner.segments[1].motion.entrySpeed,Math.sqrt(100*.02*Math.SQRT1_2/(1-Math.SQRT1_2)));
const exact=timed(straight.map((s,i)=>({...s,motionGeometry:{commandId:i,exactStop:true}})));near(exact.duration,100*2*Math.sqrt(1/100));
near(timed(straight,{...machine,junctionDeviation:0}).duration,5.2);
near(timed([line([0,0,0],[10,0,0]),line([10,0,0],[10,10,0])],{...machine,junctionDeviation:0}).duration,1.4);

// Axis constraints are expressed in G54, even when model X/Y are exchanged.
const axis=timed([line([0,0,0],[0,100,0],{motionGeometry:{tangentStart:[1,0,0],tangentEnd:[1,0,0]}})],{...machine,axes:{x:{maxFeed:600,acceleration:20}}});near(axis.duration,100/10+10/20);

// A single NC arc is one continuous motion in G61 too. Its constant curvature
// uses equal radial/tangential acceleration budgets, never tessellation stops.
function arcParts(count){const R=10,sweep=Math.PI/2;return Array.from({length:count},(_,i)=>{const at=k=>[R*Math.cos(sweep*k/count),R*Math.sin(sweep*k/count),0],tangent=k=>[-Math.sin(sweep*k/count),Math.cos(sweep*k/count),0];return line(at(i),at(i+1),{arc:true,motionGeometry:{length:R*sweep/count,radius:R,arcAxes:[0,1],tangentStart:tangent(i),tangentEnd:tangent(i+1),commandId:'arc',exactStop:true}});});}
const arcMachine={...machine,maxFeed:6000},A=100/Math.SQRT2,V=Math.sqrt(A*10),expectedArc=10*Math.PI/2/V+V/A;
for(const count of [2,7,200]){const arc=timed(arcParts(count),arcMachine);near(arc.duration,expectedArc);assert(arc.segments.slice(1).every(s=>s.motion.entrySpeed>0));}
const paused=timed([line([0,0,0],[10,0,0]),{a:[10,0,0],b:[10,0,0],kind:'dwell',pauseSeconds:3},line([10,0,0],[20,0,0])]);near(paused.duration,4.4);

// Feed caps change time and playback only; all NC coordinates and stock remain
// those of the original operation. The G4 P3 startup pause is included exactly.
const p={operation:'parallel',tool:'flat',diameter:2,flute:12,reach:40,resolution:.5,feed:3000,plunge:300,rpm:15000,safe:5,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,pathControl:'continuous'},r={p,modelSize:[20,10,4],paths:[[[1,1,-1],[15,1,-1],[15,2,-1],[1,2,-1]]],pathEntryHeights:[-.5]};r.origin=resolveOrigin(r.modelSize,p);
const code=gcode(r),profile={...defaultMachineProfile(),acceleration:80},plan=motionPlan(r,profile),legacy=motionPlan(r);assert.equal(plan.segments[0].kind,'dwell');near(plan.segments[0].end,3);assert.equal(gcode(r),code);
assert.deepEqual(plan.segments.filter(s=>s.kind!=='dwell').map(s=>[s.a,s.b,s.kind,s.feed,s.arc]),legacy.segments.map(s=>[s.a,s.b,s.kind,s.feed,s.arc]));
near(operationTimeEstimate(r,undefined,profile).duration,plan.duration);
const sim=new Simulation(r,{machine:profile}),old=new Simulation(r);sim.advance(1,10000,Infinity);assert.equal(sim.kind,'dwell');assert.equal(sim.stock.removed,0);
const cut=plan.segments.find(s=>s.kind==='cut'),time=cut.start+(cut.end-cut.start)*.1,fraction=segmentMotionFraction(cut,time);assert(Math.abs(fraction-.1)>.01);while(!sim.advance(time,10000,Infinity));for(let k=0;k<3;k++)near(sim.position[k],cut.a[k]+fraction*(cut.b[k]-cut.a[k]));
while(!sim.advance(sim.plan.duration,10000,Infinity));while(!old.advance(old.plan.duration,10000,Infinity));for(let i=0;i<sim.stock.heights.length;i++)near(sim.stock.heights[i],old.stock.heights[i]);
const mutableMachine={...profile,axes:{x:{acceleration:80}}},snapshotSim=new Simulation(r,{machine:mutableMachine}),snapshotDuration=snapshotSim.plan.duration;mutableMachine.acceleration=1;mutableMachine.axes.x.acceleration=1;snapshotSim.reset();while(!snapshotSim.advance(snapshotSim.plan.duration,10000,Infinity));near(snapshotSim.plan.duration,snapshotDuration);assert.deepEqual(snapshotSim.position,sim.position);assert.equal(snapshotSim.options.machine.acceleration,80);assert.equal(snapshotSim.options.machine.axes.x.acceleration,80);
for(const originAxis of ['x+','x-','y+','y-']){const parameters={...p,originAxis,pathControl:'exact'},rotated={...r,p:parameters,modelSize:[120,10,4],origin:resolveOrigin([120,10,4],parameters),paths:[[[1,1,-1],[101,1,-1]]]},axisPlan=motionPlan(rotated,{...profile,axes:{x:{maxFeed:600},y:{maxFeed:1800}}}),cut=axisPlan.segments.find(s=>s.kind==='cut');near(cut.motion.peakSpeed,originAxis.startsWith('x')?10:30);}

// Program timings include each spindle wait and only actual manual changes.
const second={...r,paths:[[[4,4,-1],[17,4,-1]]]},entries=[{id:'a',name:'A',toolNumber:1,result:r},{id:'b',name:'B',toolNumber:1,result:second},{id:'c',name:'C',toolNumber:2,result:r}],program=createProgram(entries),programCode=programGcode(program),withChanges={...profile,toolChangeSeconds:37},programPlan=motionPlan(program,withChanges),summary=machiningTimeSummary(entries,{machine:withChanges});
near(summary.duration,programPlan.duration);near(summary.perOperation.reduce((total,item)=>total+item.duration,0),summary.duration);assert.equal(summary.perOperation.length,3);assert.equal(programPlan.segments.filter(s=>s.pauseReason==='spindle').length,3);assert.equal(programPlan.segments.filter(s=>s.pauseReason==='tool-change').length,1);near(programPlan.duration-motionPlan(program,profile).duration,37);assert.equal(programPlan.boundaries[2].toolChange,true);assert.equal(programPlan.boundaries[1].toolNumber,1);assert.equal(programGcode(program),programCode);
const programSim=new Simulation(program,{machine:withChanges});while(!programSim.advance(programSim.plan.duration,10000,Infinity));near(programSim.time,summary.duration);

// Profile keys are kinetic: renaming a machine hits the same result cache;
// changing acceleration recomputes the estimate without changing the result.
let reads=0;const counted={...r,paths:[new Proxy(r.paths[0],{get(row,key){if(/^\d+$/.test(String(key)))reads++;return Reflect.get(row,key);}})]};const first=simulationTimingSummary(counted,profile),readCount=reads;assert.strictEqual(simulationTimingSummary(counted,{...profile,name:'Renamed'}),first);assert.equal(reads,readCount);const slower=simulationTimingSummary(counted,{...profile,acceleration:20});assert(reads>readCount);assert(slower.duration>first.duration);

// More than the old 350k point limit: paged typed numeric tables, not retained
// segment objects. Collinear subdivision preserves the analytical duration.
const count=360001,largeFactory=function*(){for(let i=0;i<count;i++)yield line([i*.01,0,0],[(i+1)*.01,0,0]);return {start:[0,0,0]};},large=createMachineMotionTiming(largeFactory,profile);near(large.summary.duration,count*.01/50+50/80,1e-6);assert(large.table.pages.length<24);assert(large.table.pages.every(page=>page.every(field=>field instanceof Float64Array)));
console.log(JSON.stringify({shortSeconds:.2,longSeconds:5.2,arcSeconds:expectedArc,legacySeconds:legacy.duration,machineSeconds:plan.duration,programSeconds:summary.duration,largeSegments:large.summary.segmentCount,largeSeconds:large.summary.duration},null,2));
console.log('Machine motion: analytic acceleration, lookahead, exact-stop/arcs, G54 caps, pauses, timing/tree/playback parity and paged capacity passed.');
