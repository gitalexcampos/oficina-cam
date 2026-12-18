import assert from 'node:assert/strict';
import {Simulation,motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {createProgram} from '../../../src/postprocessors/program.js';

const p={operation:'parallel',tool:'flat',diameter:2,flute:12,feed:780,plunge:140,rpm:12000,safe:5,resolution:.25,marginX:0,marginY:0,top:0,depth:1,allowance:0,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const first={p,modelSize:[8,6,4],paths:[[[.11111,.22222,-1],[.11112,.22223,-1],[3.44444,.22222,-1],[3.44444,2.22222,-1]],[[6,4,-2],[1,4,-2]]],pathFeeds:[460,620]};
const second={...first,p:{...p,tool:'ball',diameter:1.5,safe:7,feed:950},paths:[[[2,2,-3],[5,2,-2],[5,4,-1]]],pathFeeds:[700]};
const program=createProgram([{toolNumber:1,result:first},{toolNumber:2,result:second}]);

for(const result of [first,program]){
 const eager=motionPlan(result),sim=new Simulation(result);
 assert.equal(sim.plan.segmentCount,eager.segments.length);
 assert.equal(sim.plan.duration,eager.duration);
 assert.deepEqual(sim.plan.start,eager.start);
 assert.deepEqual(sim.plan.boundaries,eager.boundaries);
 assert.equal(typeof Object.getOwnPropertyDescriptor(sim.plan,'segments').get,'function','construction must leave the eager compatibility array unallocated');
 const expectedStock=createStock(result);
 for(const s of eager.segments){
  assert.deepEqual(sim.currentSegment,s,'cursor exposes every exact rounded segment in export order');
  const midpoint=(s.start+s.end)/2;
  assert.equal(sim.advance(midpoint,1,Infinity),true);
  s.a.forEach((v,i)=>assert(Math.abs(sim.position[i]-(v+s.b[i])/2)<1e-9));
  assert.equal(sim.pathIndex,s.pathIndex);
  assert.equal(sim.operationIndex,s.operationIndex??0);
  assert.equal(sim.currentParameters,result.operations?.[s.operationIndex].result.p??result.p);
  assert.equal(sim.advance(s.end,1,Infinity),true);
  s.b.forEach((v,i)=>assert(Math.abs(v-sim.position[i])<1e-9));
  if(s.kind!=='rapid')removeSweep(expectedStock,s.a,s.b,result.operations?.[s.operationIndex].result.p??result.p);
 }
 assert.equal(sim.kind,'done');assert.equal(sim.index,eager.segments.length);
 assert.deepEqual(sim.currentSegment,eager.segments.at(-1));
 expectedStock.heights.forEach((v,i)=>assert(Math.abs(v-sim.stock.heights[i])<1e-9));
 const final=sim.stock.heights.slice();
 sim.advance(eager.duration*.2,100000,Infinity);
 while(!sim.advance(eager.duration,2,Infinity)){}
 final.forEach((v,i)=>assert(Math.abs(v-sim.stock.heights[i])<1e-9,'rewind recreates the cursor and cumulative stock'));
 sim.reset();assert.equal(sim.index,0);assert.equal(sim.stock.removed,0);assert.deepEqual(sim.currentSegment,eager.segments[0]);
 assert.equal(typeof Object.getOwnPropertyDescriptor(sim.plan,'segments').get,'function','playback and resets must never materialize eager segments');
 assert.deepEqual(sim.plan.segments,eager.segments,'legacy inspection is still available on demand');
}

// A path larger than the old adaptive limit must prepare and start playback
// without retaining another object and two coordinate arrays for every move.
const large={...first,paths:[Array.from({length:400001},(_,i)=>[i%601/100,2,-1])],pathFeeds:[800]},largeSim=new Simulation(large);
assert.equal(largeSim.plan.segmentCount,400002);
assert.ok(Number.isFinite(largeSim.plan.duration)&&largeSim.plan.duration>0);
assert.equal(typeof Object.getOwnPropertyDescriptor(largeSim.plan,'segments').get,'function');
largeSim.advance(largeSim.plan.duration,25,Infinity);
assert.equal(largeSim.index,25);assert.ok(largeSim.time>0);assert.ok(largeSim.position.every(Number.isFinite));
largeSim.reset();assert.equal(largeSim.time,0);assert.equal(largeSim.index,0);
assert.equal(typeof Object.getOwnPropertyDescriptor(largeSim.plan,'segments').get,'function');
console.log('PASS: streamed rounded motion, partial segments, path feeds, cumulative multi-tool stock, rewind/reset, legacy inspection and 400k-point playback without an eager segment array.');
