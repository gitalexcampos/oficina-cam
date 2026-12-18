import assert from 'node:assert/strict';
import {createHybridLinks} from '../../../src/cam/adaptive/adaptive-hybrid-links.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {stoppedLinearMotionDuration,trapezoidalMotion} from '../../../src/machines/machine-motion.js';

const z=-2,radius=1.5,origin={position:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,1]]};
const p={safe:20,feed:800,plunge:120},machine=defaultMachineProfile();
const linkTiming={
 machine,
 cut:(a,b)=>stoppedLinearMotionDuration([...a,z],[...b,z],'cut',p.feed,machine),
 lowerBound:length=>trapezoidalMotion(length,0,0,p.feed/60,machine.acceleration).duration
};
const pt=(x,y)=>[x,y,z];
function trial({safeModel=()=>true,retractHeight=()=>p.safe}={}){
 const stats={avoidedRetracts:0,linkSecondsSaved:0},linkSegments=new WeakSet();
 const connect=createHybridLinks({
  bounds:{min:[-10,-10],max:[25,25]},radius,z,p,origin,snap:value=>Math.round(value*1000)/1000,
  safeModel,linkTiming,retractHeight,linkSegments,stats
 });
 return {stats,linkSegments,emit:(row,rampEnd=0)=>connect(row,z+.5,rampEnd)};
}

{
 const {emit,linkSegments,stats}=trial();
 const previous=[pt(0,0),pt(5,0)];
 assert.equal(emit(previous),previous);
 const row=[pt(1,0),pt(1,4)],unchanged=structuredClone(row);
 const out=emit(row);
 assert.deepEqual(out,[pt(5,0),pt(1,0),pt(1,4)]);
 assert.deepEqual(row,unchanged);
 assert.deepEqual(out.map(point=>linkSegments.has(point)),[false,true,false]);
 assert.equal(stats.avoidedRetracts,1);
 assert.ok(stats.linkSecondsSaved>0);
}

// The direct diagonal touches material. Returning via the corner is free.
{
 const {emit,linkSegments}=trial();
 emit([pt(0,0),pt(5,0),pt(5,5)]);
 const out=emit([pt(0,0),pt(-1,0)]);
 assert.deepEqual(out,[pt(5,5),pt(5,0),pt(0,0),pt(-1,0)]);
 assert.deepEqual(out.map(point=>linkSegments.has(point)),[false,true,true,false]);
}

// A following cut cannot be its own proof of clearance. Even the short
// lateral displacement from an existing disk touches fresh material.
{
 const {emit,stats}=trial();
 emit([pt(0,0),pt(5,0)]);
 const row=[pt(5,.001),pt(5,0)];
 assert.equal(emit(row),row);
 assert.equal(stats.avoidedRetracts,0);
}

// The descending part of a helix is not a completed floor-level pass.
{
 const {emit}=trial();
 emit([[0,0,0],[1,0,-1],pt(2,0),pt(3,0)],3);
 const row=[pt(1,0),pt(1,1)];
 assert.equal(emit(row),row);
}

// Smaller probe intervals can certify a narrow margin. Probing must neither
// add G1 stops nor skip even a tiny forbidden interval along the segment.
for(const obstacle of [false,true]){
 const {emit,stats}=trial({safeModel:([a,b])=>
  Math.hypot(a[0]-b[0],a[1]-b[1])<=.4&&
  (!obstacle||Math.max(a[0],b[0])<2.131||Math.min(a[0],b[0])>2.132)
 });
 emit([pt(0,0),pt(5,0)]);
 const row=[pt(0,0),pt(0,4)];
 const out=emit(row);
 assert.deepEqual(out,obstacle?row:[pt(5,0),...row]);
 assert.equal(stats.avoidedRetracts,obstacle?0:1);
}

// A ramp start remains a separate approach even over a known-clear line.
{
 const {emit}=trial();
 emit([pt(0,0),pt(6,0)]);
 const ramp=[pt(1,0),pt(1,2)];
 assert.equal(emit(ramp,1),ramp);
}

for(const options of [
 {safeModel:()=>false},
 {retractHeight:()=>z+.5}
]){
 const {emit,stats}=trial(options);
 emit([pt(0,0),pt(12,0)]);
 const row=[pt(0,0),pt(0,1)];
 assert.equal(emit(row),row,'blocked or uneconomic route keeps the original transfer');
 assert.equal(stats.avoidedRetracts,0);
}
console.log('PASS: hybrid same-Z feed links, previous-only swept stock, obstacle veto, timing and destination identity.');
