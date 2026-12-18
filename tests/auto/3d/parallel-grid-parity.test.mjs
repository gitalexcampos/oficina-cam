import assert from 'node:assert/strict';
import {generate,gcode,heightGrid} from '../../../src/cam/engine.js';
import {createParallelGrid} from '../../../src/cam/3d/parallel-grid.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const base={operation:'parallel',tool:'ball',diameter:2,flute:12,reach:20,taperAngle:4.18,
 step:.5,resolution:.4,feed:1000,plunge:200,rpm:12000,safe:8,depth:2,allowance:.05,
 marginX:.5,marginY:.5,top:1,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.09,
 originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'model-top',limitTopOffset:0,
 limitBottomRef:'model-bottom',limitBottomOffset:0};
const envelope={assumesClearedAbove:true};
const floor=[0,0,-5,12,0,-5,0,10,-5],sliver=[0,0,-5,12,0,-5,0,10,-5+1e-12];
const shape={size:[12,10,5],triangles:[floor,sliver,[0,0,-4,12,0,0,12,10,-2],
 [0,0,-4,12,10,-2,0,10,-5],[6,0,-5,6,10,-5,6,10,-1]]};
const grid=(model,h,limits=envelope)=>createParallelGrid(model,base,h,limits);
// Conventional roughing shares the rasterizer. The controlled engagement
// planner owns its own geometry and must not acquire this grid.
for(const operation of ['rough','adaptive3d','contours2d']){
 const {grid:stock}=createParallelGrid(shape,{...base,operation},.5,envelope);
 assert.deepEqual(stock,heightGrid(shape,.5));
 assert.equal(stock.cells.buffer.byteLength,stock.cells.byteLength);
}
assert.equal(createParallelGrid(shape,{...base,operation:'adaptive3d',adaptiveEngagement:true},.5,envelope),null);
assert.equal(createParallelGrid(shape,{...base,operation:'face'},.5,envelope),null);

// Include degenerate, clipped and exterior facets, a partial last batch and
// vertices exactly on grid lines. Grid cells must be bit-for-bit identical.
let seed=12345;
const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const triangles=Array.from({length:1037},()=>{
 const x=r()*14-1,y=r()*12-1;
 return [x,y,-r()*5,x+r(),y+r(),-r()*5,x-r(),y+r(),-r()*5];
});
for(const model of [shape,{...shape,triangles:[floor,sliver]},{...shape,triangles}]){
 for(const h of [.17,.4,.5,1.3]){
  const fast=grid(model,h);
  assert.ok(fast);
  assert.deepEqual(fast.grid,heightGrid(model,h));
  assert.equal(fast.grid.cells.buffer.byteLength,fast.grid.cells.byteLength);
  assert.deepEqual(grid(model,h,{}).grid,{h});
 }
}

// Compare actual calls through the engine, including oblique rows,
// stock-envelope reporting and the three compatible cutter profiles.
for(const tool of ['ball','flat','tapered-ball'])for(const parallelAngle of [0,37,90]){
 const p={...base,tool,parallelAngle};
 const saved=process.env.OFICINA_PARALLEL_JS;
 let reference;
 try{
  process.env.OFICINA_PARALLEL_JS='1';
  assert.equal(createParallelGrid(shape,p,p.resolution,envelope,cutterProfile(p)),null);
  reference=generate(shape,p);
 }finally{
  if(saved===undefined)delete process.env.OFICINA_PARALLEL_JS;
  else process.env.OFICINA_PARALLEL_JS=saved;
 }
 const fast=generate(shape,p);
 assert.ok(fast.stockEnvelope?.cells.length);
 assert.deepEqual(fast,reference);
 assert.equal(gcode(fast,{postProcessor:'mach3'}),gcode(reference,{postProcessor:'mach3'}));
}
const big={size:[600,300,5],triangles:Array(101).fill([0,0,-5,600,0,-5,0,300,-5])};
assert.throws(()=>grid(big,.9),/Malha muito grande/);
for(const limits of [{},envelope])assert.throws(()=>grid(big,1,limits),/STL muito complexo/);
// 180,000 cells in each query, so 277 fit before the 50M guard trips.
const wide={...base,tool:'flat',diameter:1000};
const {height}=createParallelGrid({...big,triangles:[]},wide,1,{},cutterProfile(wide));
for(let n=0;n<277;n++)height(300,150);
assert.throws(()=>height(300,150),/Cálculo muito grande/);
console.log('PASS: parallel grid clipping, fixed-height queries, envelopes, budgets and Mach3 parity.');
