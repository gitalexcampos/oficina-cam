// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';
import {reference} from '../../../benchmarks/rotary/parts.mjs';
import {readMotion,inspectNC} from '../../../benchmarks/rotary/measure.mjs';
import {gcodeLines,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryVolume,hasAxialBridge} from '../../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

import {createCylindricalProgram,acceptSurfaceBands} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {createCylindricalSimulation,surfaceBridge} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';

const kit={...guards,...collisions,sweptRadius,surfaceBridge,createRotaryVolume,hasAxialBridge};
const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,resolveMachiningLimits,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery,simulationMotionSegments};
function params(model,tool='ball',roughing=false,strategy='longitudinal'){
 return {operation:'parallel',tool,diameter:6,flute:58,reach:64,shankDiameter:6,feed:800,plunge:160,rpm:12000,safe:7,top:0,
  ...(tool==='tapered-ball'?{taperAngle:2}:{}),
  rotaryFinish:{length:90,diameter:64,angle:0,mode:'model',offsetZ:model.offsetZ,offsetX:0,offsetY:0,
   clearance:5,reverse:false,strategy,step:roughing?3:1.5,scallop:.08,tolerance:.05,depth:1,prepared:!roughing,
   roughing,stepDown:5,allowance:roughing ? .5 : 0,useRest:false}};
}

function setup({offset=14,orientation='A',reverse=false,hardware={},model=reference({offset,curved:true}),
 tool='ball',rough=false,options={},settings={}}={}){
 const rotaryA={orientation,side:'x-',maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,continuous:true,
  chuck:{length:20,diameter:72},jaws:{count:4,phase:0,depth:5,width:5,height:7,gripDiameter:64},
  tailstock:{diameter:26,length:22,tipLength:12,tipDiameter:12}};
 const machine={...defaultMachineProfile(),holderDiameter:18,holderLength:25,rotaryA,...hardware};

 const p={...params(model,tool,rough),...options};
 Object.assign(p.rotaryFinish,{reverse,...settings});
 const data=rotarySurfacePaths(model,p,()=>{},'en',null,true);
 const result={p,modelSize:model.size,paths:data.paths,surfaceStats:data.stats,rotaryId:'p1',rotarySources:[]};
 const entry={name:'Profile',result,parameters:structuredClone(p),toolNumber:1};
 acceptSurfaceBands(result,model);
 const nc=(post='mach3')=>createCylindricalProgram([entry],machine,kit,engine,'en',post);
 return {nc,entry,machine,model};
}

test('Radial retry belongs to the desktop/web calculation, never to saved parameters',()=>{
 for(const offset of [0,5,9]){
  const m=reference({offset,curved:true}),p=params(m);
  const before=rotarySurfacePaths(m,p);
  assert.deepEqual(rotarySurfacePaths(m,p,()=>{},'en',null,true),before);
 }
 const m=reference({offset:14,curved:true}),p=params(m);
 p.rotaryFinish.allowBands=true;
 assert.throws(()=>rotarySurfacePaths(m,p));
 assert.throws(()=>setup({settings:{useRest:true}}).nc());
 assert.throws(()=>setup({settings:{regions:[{x0:-24,x1:24,a0:40,span:120}]}}).nc());
});

test('Signed bands · independent ball sweep, no rapid or rotation under load, no removal through a gap',()=>{
 for(const offset of [12,14,20]){
  const {nc,entry,machine,model}=setup({offset});
  const plan=nc(),moves=readMotion([...plan.lines()]);
  const stats=entry.result.surfaceStats;
  assert.equal(stats.bands,true);
  if(offset>12)assert.ok(stats.interruptions>0);
  for(const path of entry.result.paths)assert.ok(path.every(p=>p[1]===path[0][1]));
  const actual=inspectNC(moves,{offset,curved:true,stockRadius:32,signedMinimum:-32,flute:58,reach:64});
  assert.ok(actual.clearance>=0);
  assert.equal(actual.rapidHits+actual.gouged+actual.collisions,0);
  assert.equal(actual.minZ,plan.bandMinimum);
  assert.ok(actual.residual<=(offset===20?15000:150));
  const crown=moves.filter(m=>Math.abs(m.to[0])<.5&&Math.abs(Math.abs(m.to[3])-180)<2);
  assert.ok(Math.abs(Math.min(...crown.map(m=>m.to[2]))-10+offset)<.18);
  const sim=createCylindricalSimulation({rotaryNC:plan},plan.config,{machine,quality:'standard'},kit,engine);
  assert.equal(sim.view.model,model);
  const cutting=plan.moves.filter(m=>m.kind!=='dwell');
  assert.equal(cutting.length,moves.length);
  for(const [i,m] of cutting.entries()){
   assert.deepEqual(m.b.map(v=>v||0),moves[i].to);
   if(m.kind==='index')assert.equal(m.a[2],plan.safeZ);
  }
  sim.advance(plan.duration,Infinity,Infinity);
  assert.equal(sim.time,plan.duration);
  assert.equal(sim.position[2],plan.safeZ);
  assert.ok(sim.stock.removed>0);
 }
});

test('Signed bands · asymmetric leg in a 60 mm blank at negative G54 Z',()=>{
 for(const offset of [12,14,20]){
  const spec={offset,curved:true,asymmetric:true};
  const {machine,nc}=setup({model:reference(spec),settings:{diameter:60}});
  machine.rotaryA.jaws.gripDiameter=60;
  const actual=inspectNC(readMotion([...nc().lines()]),{...spec,signedMinimum:-30,flute:58,reach:64});
  assert.ok(actual.minZ<0&&actual.clearance>=0);
  assert.equal(actual.rapidHits+actual.gouged+actual.collisions,0);
  assert.ok(actual.residual<=(offset===20?13000:220));
 }
});

test('Signed bands · posts, both mounts, reversed A, travel and full-turn regions',()=>{
 for(const [orientation,reverse] of [['A',false],['B',false],['A',true]]){
  const {nc,machine}=setup({orientation,reverse,settings:{strategy:'circular',regions:[{x0:-24,x1:24,a0:0,span:360}]}});
  for(const post of ['mach3','linuxcnc','mach4','fluidnc','ddcs31','masso']){
   if(orientation==='B'&&post==='ddcs31'){
    assert.throws(()=>[...nc(post).lines()]);
    continue;
   }
   const plan=nc(post),lines=[...plan.lines()],read=readMotion(lines,{orientation});
   assert.ok(lines.some(s=>s.includes('LONGITUDINAL BANDS')),post);
   assert.deepEqual(read.map(m=>m.to),plan.moves.filter(m=>m.kind!=='dwell').map(m=>m.b.map(v=>v||0)),post);
   if(post==='masso')assert.ok([...plan.lines({outputUnit:'in'})].some(l=>l.includes(' Z-')));
  }
  Object.assign(machine.rotaryA,{continuous:false,minAngle:-20,maxAngle:20});
  assert.throws(()=>nc());
 }
});

test('Signed bands · tool envelopes, no unqualified or altered paths',()=>{
 for(const [tool,rough] of [['ball',true],['flat',true],['tapered-ball',false]]){
  const {nc}=setup({tool,rough});
  assert.ok(nc().bandMinimum<0);
 }
 const {entry,nc,machine}=setup();
 const plan=nc();
 assert.equal(plan.verifiedBand(plan.moves.slice(),plan.safeZ),false);
 assert.throws(()=>nc('grbl'));
 const {p,paths}=entry.result;
 const saved=entry.parameters.rotaryFinish;
 assert.throws(()=>{paths[0][0][2]=-22;});
 entry.parameters.rotaryFinish={...saved,offsetZ:-3};
 assert.throws(()=>nc());
 entry.parameters.rotaryFinish=saved;
 entry.toolNumber=7;
 assert.throws(()=>nc());
 entry.toolNumber=1;
 entry.result.paths=structuredClone(paths);
 assert.throws(()=>nc());
 entry.result.paths=paths;
 assert.throws(()=>createCylindricalProgram([entry],machine,{...kit,surfaceBridge:()=>false},engine,'en'));
 assert.throws(()=>setup({options:{flute:36}}).nc());
 assert.throws(()=>setup({options:{shankDiameter:undefined}}).nc());
 assert.throws(()=>setup({hardware:{holderDiameter:undefined}}).nc());
 assert.throws(()=>setup({hardware:{holderLength:0}}).nc());
 assert.throws(()=>setup({settings:{length:55}}).nc());
 p.rotaryFinish.diameter=32;
 assert.throws(()=>nc());
});
