import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {createIndexedSimulation,indexedTimingSummary} from '../../../src/cam/rotary/rotary-simulation.js';

const model=demoFaces(),machine=defaultMachineProfile();
const engine={createProgram,requiresToolChange,gcodeLines,Simulation,simulationTimingSummary,stoppedLinearMotionDuration};
const box={...indexedDefaults(model),length:50,width:40,height:24,offsetY:1.5,offsetZ:-2,clearance:5,fixtureRadius:30};
function sequence(config,angles){
 const geo=createIndexedGeometry(model,[0,0,0],config,rotateModel);
 const ops=angles.map(([angle,x,t=1],i)=>{
  const pose=geo.pose(angle),{originX,originY}=pose.setup;
  const parameters=geo.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
   diameter:6,flute:45,plunge:155,rpm:3000,feed:200,resolution:.25,depth:1,safe:7,step:1,
   drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,limitBottomRef:'custom',limitBottomOffset:0,
   drillHoles:[{kind:'manual',xy:[originX+x,originY]}],allowance:0,direction:'x',pathControl:'continuous'});
  return {id:i+1,name:'Bore '+i,toolNumber:t,parameters,angle,result:generate(pose.model,parameters)};
 });
 return {rotaryNC:createRotaryProgram(ops,{...config,sweepRadius:sweptRadius(config),postProcessor:'mach3'},engine)};
}
const run=(src,config,quality='detail')=>createIndexedSimulation(src,config,{quality,machine},{createRotaryVolume},engine);
const hash=s=>createHash('sha256').update(s.stock.cells).digest('hex');
function seek(sim,t,budget=10000){
 let loops=0;
 while(!sim.advance(t,budget,1000))assert(++loops<5000,'timeline did not converge');
 assert(Math.abs(sim.time-t)<1e-6);
}
function cell(sim,x,y,z){
 const s=sim.stock,ix=Math.floor((x-s.x0)/s.dx),iy=Math.floor((y-s.y0)/s.dy),iz=Math.floor((z-s.z0)/s.dz);
 return s.cells[ix+s.nx*(iy+s.ny*iz)];
}
const src=sequence(box,[[0,-10],[0,10],[90,-10,2],[180,10,2],[0,-10]]);
const before=[...src.rotaryNC.lines()];
const sim=run(src,box);
for(const toolChangeSeconds of [0,42]){
 const profile={...machine,toolChangeSeconds};
 for(const sequence of [src, {rotaryNC:{...src.rotaryNC,groups:src.rotaryNC.groups.slice(0,2)}}]){
  const estimate=indexedTimingSummary(sequence.rotaryNC,profile,engine);
  const preview=createIndexedSimulation(sequence,box,{quality:'standard',machine:profile},{createRotaryVolume},engine);
  assert.equal(estimate.duration,preview.plan.duration);
  assert.deepEqual(estimate.perOperation.map(o=>o.id),sequence.rotaryNC.groups.flatMap(g=>g.program.operations.map(e=>e.id)));
  assert(Math.abs(estimate.perOperation.reduce((s,x)=>s+x.duration,0)-estimate.duration)<1e-7);
 }
}
assert.equal(sim.plan.operationCount,5);
assert.deepEqual(sim.plan.groups.map(g=>g.angle),[0,90,180,0]);
assert.equal(sim.plan.indexSeconds,60);
const [first,second,third,repeat]=sim.plan.groups;
assert.equal(second.turnStart-first.end,machine.toolChangeSeconds);
assert.equal(sim.stock.removed,0);
seek(sim,first.end);
assert.equal(cell(sim,-10,0,10),0);
assert.equal(cell(sim,10,0,10),0);
assert.equal(cell(sim,-10,15,0),1);
assert.equal(cell(sim,10,0,-10),1);
const one=hash(sim),oneVol=sim.stock.removed;
const pos=()=>sim.position.map((v,i)=>v-sim.result.origin.position[i]);
const prior=pos();
seek(sim,(second.turnStart+second.turnEnd)/2);
assert.equal(sim.kind,'index');assert.equal(sim.angle,45);
assert(Math.abs(sim.rotation-Math.PI/4)<1e-10);
assert(prior.every((v,i)=>Math.abs(v-pos()[i])<1e-6));
assert.equal(pos()[2],sim.plan.safeZ);
assert.equal(hash(sim),one);
seek(sim,second.travelEnd);
assert.equal(hash(sim),one);
seek(sim,second.end);
assert.equal(cell(sim,-10,0,10),0);
assert.equal(cell(sim,-10,15,0),0);
assert.equal(cell(sim,10,0,-10),1);
assert(sim.stock.removed>oneVol);
seek(sim,third.end);
assert.equal(cell(sim,10,0,-10),0);
const final=hash(sim),v=sim.stock.removed;
seek(sim,repeat.end);
assert.equal(hash(sim),final,'repeat pass cut new cells');
assert.equal(sim.stock.removed,v);
assert.equal(sim.kind,'done');
seek(sim,sim.groupTime(1),1);assert.equal(hash(sim),one);
seek(sim,sim.plan.duration,2);assert.equal(hash(sim),final);
assert.deepEqual([...src.rotaryNC.lines()],before);
sim.reset();assert.equal(sim.stock.removed,0);assert.equal(sim.time,0);
assert.equal(cell(sim,-10,0,10),1);
const fast=run(src,box,'standard');
let samples=0,removed=0;
while(fast.time<fast.plan.duration-1e-7){
 const t=fast.playTarget(2000);assert(t>fast.time);
 seek(fast,t);
 if(fast.kind==='index')samples++;
 assert(fast.stock.removed>=removed);removed=fast.stock.removed;
}
assert(samples>30,'fast playback skipped the actual rotation');
const rev={...box,shape:'cylinder',width:40,height:40,reverse:true};
const reverse=run(sequence(rev,[[90,0],[-33.75,10],[90,0]]),rev);
seek(reverse,reverse.groupTime(0)/2);
assert.equal(reverse.angle,45);assert(Math.abs(reverse.rotation+Math.PI/4)<1e-9);
assert.equal(reverse.stock.removed,0);
seek(reverse,reverse.plan.groups[0].end);
assert.equal(cell(reverse,0,-16,0),0);
assert.equal(cell(reverse,0,16,0),1);
seek(reverse,reverse.plan.duration);
const complete=hash(reverse);
reverse.reset();
for(let i=1;i<=83;i++)seek(reverse,reverse.plan.duration*i/83,4);
assert.equal(hash(reverse),complete,'partial playback diverged');
console.log('PASS: indexed clock, G54 transfer, stationary tip, spindle and tool-change time, overlapping bores, reversed cylinder, partial replay, rewind and high-speed animation.');
