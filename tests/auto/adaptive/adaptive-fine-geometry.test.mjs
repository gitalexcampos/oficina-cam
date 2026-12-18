import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';

// An analytic horizontal floor has no 3D steps exposed by upward passes.
// Main levels must still remove its full volume and preserve the floor.
const model={size:[16,16,8],triangles:[[0,0,-8,16,0,-8,16,16,-8],[0,0,-8,16,16,-8,0,16,-8]]};
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.4,feed:1000,plunge:333,rpm:12000,safe:10,depth:4,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:3,adaptiveRampAngle:2};
const fine=generate(model,p),main=generate(model,{...p,adaptiveFineStep:0});
assert.equal(fine.adaptive3d.mainLayers,2);assert.equal(fine.adaptive3d.levels.length,8);
assert.equal(fine.adaptive3d.fineLayers,0);
for(const level of fine.adaptive3d.levels.filter(level=>level.kind==='fine')){assert.equal(level.pathStart,level.pathEnd);assert.equal(level.pathCount,0);assert.equal(level.removedVolume,0);}
assert.deepEqual(fine.paths,main.paths,'empty upward levels must not change or replace any main-layer work');
assert.deepEqual(fine.pathFeeds,main.pathFeeds);
const sim=new Simulation(fine);while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert.ok(sim.stock.removed>16*16*7.798*.99);assert.ok(sim.stock.heights.every(z=>z>=-7.799));
console.log('PASS: unchanged fine geometry schedules no redundant cuts, preserves all main-layer paths and independently removes the full flat-floor stock.');
