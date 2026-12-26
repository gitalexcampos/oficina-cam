import assert from 'node:assert/strict';
import test from 'node:test';
import {generate} from '../../../src/cam/engine.js';
import {planAdaptive2D,planarCoverageGrid,tryAdaptive2DOpenPlan} from '../../../src/cam/adaptive/adaptive-2d.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {fixture,sweptIndex} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';

const outer=[[0,0],[40,0],[40,60],[0,60]];
const options={tool:'flat',diameter:4,radialEngagement:1,stepdown:.5,stockToLeave:.2,
 topZ:0,bottomZ:-.8,safeZ:4,tolerance:.05,lattice:[0,0,0],strategy:'flow',
 entry:{mode:'helix',center:[20,30],radius:3.9,rampAngle:4}};

test('legacy flow covers a 40 × 60 mm pocket on the requested lattice, including the last partial layer',()=>{
 const model={size:[40,60,1],triangles:[[0,0,0,.04,0,0,0,.04,0],
  [0,0,-1,40,0,-1,40,60,-1],[0,0,-1,40,60,-1,0,60,-1]]};
 const p={...fixture(false).p,depth:.5,meshTolerance:.05,
  areaCavities:[{loops:[outer],planeZ:0,seed:[20,30],bounds:{min:[0,0],max:[40,60]}}]};
 let cells=0;
 const result=generate(model,p,event=>{if(event.gridCells)cells=event.gridCells;});
 assert.equal(cells,1912578);
 assert.equal(result.p.meshTolerance,.05);
 assert.equal(result.p.adaptive2dStrategy,undefined);
 assert.ok(result.adaptive2d.flowCuts>0);
 assert.deepEqual(result.adaptive2d.layers,[-.5,-.8]);
 const stock=sweptIndex();
 for(const {a,b,kind} of motionPlan(result).segments){
  for(const [x,y,z] of [a,b]){
   assert.ok(z>=-.8-1e-9);
   if(z<0)assert.ok(Math.min(x,40-x,y,60-y)>=2.203-1e-9);
  }
  if(Math.abs(a[2]+.8)<1e-9&&Math.abs(b[2]+.8)<1e-9){
   assert.notEqual(kind,'rapid');
   stock.add(a,b);
  }
 }
 // Replay the final-plane cutter disks on an independent grid, including
 // the rounded corners where the initial wave stalls.
 const inset=(v,size)=>Math.max(2.203,Math.min(v,size-2.203));
 for(let j=0;j<1200;j++)for(let i=0;i<800;i++){
  const x=i*.05+.025,y=j*.05+.025;
  if(Math.hypot(x-inset(x,40),y-inset(y,60))<=2-1e-9&&!stock.has(x,y,.05))
   assert.fail('missing stock coverage at '+x+', '+y);
 }
});

test('an unreachable chamber still blocks the next depth after a failed flow wave',()=>{
 const neck=[[0,0],[9,0],[9,5.2],[15,5.2],[15,0],[24,0],[24,12],[15,12],[15,7],[9,7],[9,12],[0,12]];
 const plan=planAdaptive2D({outer:neck},{...options,tolerance:.24,entry:{...options.entry,center:[4.5,6],radius:3.7}});
 assert.equal(plan.complete,false);
 assert.equal(plan.layers.length,1);
 assert.ok(plan.layers[0].remainingBeyondTolerance>10);
 assert.equal(plan.moves.at(-1).kind,'retract');
 assert.ok(plan.moves.every(move=>move.kind!=='cut'||move.to[0]<10));
});

test('memory and interval work stay bounded, with the open-stock fallback intact',()=>{
 const fine={...options,tolerance:.02};
 assert.throws(()=>planAdaptive2D({outer},fine),/grade do Adaptativo 2D excede o limite/);
 assert.equal(tryAdaptive2DOpenPlan({outer,islands:[]},{min:[0,0],max:[40,60]},fine),null);
 // A synthetic comb fits in memory but generates many distinct runs per row.
 const room=x=>1.003+(Math.round(x/.009)%2 ? .0001 : -.0001);
 assert.throws(()=>planarCoverageGrid({min:[0,0],max:[10,10]},room,{},1,1.003,.012,[0,0]),
  /grade do Adaptativo 2D excede o limite/);
});
