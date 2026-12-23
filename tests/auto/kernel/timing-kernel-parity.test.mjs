import assert from 'node:assert/strict';
import {createMachineMotionTiming,timedMachineMotionSegments} from '../../../src/machines/machine-motion.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createTimingKernel} from '../../../src/cam/timing-kernel.js';
import {validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {fromWork,toWork} from '../../../src/cam/engine.js';

const machine=validateMachineProfile({maxFeed:6500,rapidFeed:4200,acceleration:71,junctionDeviation:.025,toolChangeSeconds:7,
 axes:{x:{maxFeed:2300},y:{acceleration:57},z:{maxFeed:600,acceleration:19}}});
const prior=process.env.OFICINA_TIMING_JS,disable=process.env.OFICINA_CAM_CORE_JS;
const Native=WebAssembly.Instance;
const calls={timing_init:0,timing_push:0,timing_plan:0,timing_run:0,timing_profile:0,timing_round:0};
WebAssembly.Instance=new Proxy(Native,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.timing_init)return instance;
 const api={...instance.exports};
 for(const name in calls)api[name]=(...values)=>{
  if(++calls[name]===5)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});
function compare(label,run){
 process.env.OFICINA_TIMING_JS='1';
 const before={...calls},expected=run();
 assert.deepEqual(calls,before);
 delete process.env.OFICINA_TIMING_JS;
 assert.deepEqual(run(),expected,label);
}
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 function* source(){
  let a=[0,0,0];
  for(let i=0;i<32775;i++){
   const operationIndex=i<16383?0:i<30000?1:0;
   if(i===16384||i===100)yield {a,b:a,kind:'dwell',pauseSeconds:i===100?0:7,operationIndex};
   const b=i%89===0?a:[Math.cos(i*.001)*11,Math.sin(i*.001)*10,(i%11)*.003];
   const s={a,b,operationIndex,kind:i%47===0?'rapid':'cut',feed:(i%19+1)*360};
   if(i%197<7){
    const tangent=t=>[Math.cos(t),0,Math.sin(t)];
    s.motionGeometry={radius:3,arcAxes:[0,2],commandId:'arc-'+Math.floor(i/197),length:.003,
     tangentStart:tangent(i*.001),tangentEnd:tangent((i+1)*.001),exactStop:true};
   }else if(i%37===0)s.motionGeometry={exactStop:true,destinationOnly:!!(i%2)};
   yield s;a=b;
  }
  return {boundaries:[{operationIndex:1,toolNumber:3}]};
 }
 compare('lookahead across pages, repeated operations, command identities and pauses',()=>{
  const t=createMachineMotionTiming(source,machine),sample=[];
  let i=0;
  for(const s of timedMachineMotionSegments(source,t)){
   if(i%31===0||Math.abs(i-16384)<8)sample.push([s.motion,s.start,s.end]);
   i++;
  }
  return {summary:t.summary,sample,columns:t.table.pages.map((page,j)=>page.map(field=>field.slice(0,Math.min(16384,i-16384*j))))};
 });
 for(const pathControl of ['exact','continuous']){
  compare('rotated work coordinates with half-millith ties',()=>motionPlan({
   origin:{position:[.0005,1.0055,-.02],axes:[[0,1,0],[-1,0,0],[0,0,1]]},paths:[[[0,0,0],[1.0055,-1.2345,0],[.0002,1.7,-.0505],[.5,1.7,-.8]]],
   p:{operation:'parallel',pathControl,feed:800,plunge:200,safe:5}},machine));
 }
 compare('empty input',()=>createMachineMotionTiming(function*(){},machine).summary);
 for(const segment of [{kind:'dwell',pauseSeconds:-1},{kind:'cut',feed:NaN},{kind:'cut',feed:0}])compare('invalid segment',()=>{
  try{createMachineMotionTiming(function*(){yield {...segment,a:[0,0,0],b:[1,0,0]};},machine);}
  catch(error){return error.message;}
  assert.fail('invalid segment was accepted');
 });
 const origin={position:[0,0,0]},reference=p=>fromWork(toWork(p,origin).map(x=>Number(x.toFixed(3))),origin);
 const round=createTimingKernel(machine).rounder(origin,reference);
 for(let i=-3700;i<=3700;i++){
  const p=[(i+.5)/1000,(i+.5)/1000+Number.EPSILON,-(i+.5)/1000];
  assert.deepEqual(round(p),reference(p));
 }
 assert.deepEqual(round([1e17,-1e17,1e20]),reference([1e17,-1e17,1e20]));
 for(const name in calls)assert(calls[name]>0,name);
 console.log('PASS: Rust timing, per-axis limits, pauses, G54 rounding, exact stops and arc continuity.',calls);
}finally{
 WebAssembly.Instance=Native;
 for(const [name,value] of [['OFICINA_TIMING_JS',prior],['OFICINA_CAM_CORE_JS',disable]]){
  if(value===undefined)delete process.env[name];else process.env[name]=value;
 }
}
