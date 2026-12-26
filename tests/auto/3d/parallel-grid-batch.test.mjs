import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {createParallelGrid,parallelGridReplay} from '../../../src/cam/3d/parallel-grid.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {parallelGridFixture} from '../../helpers/parallel-grid-fixture.mjs';

const {model,p}=parallelGridFixture(824,1.2);
const replay=options=>({[parallelGridReplay]:options});
assert.deepEqual(structuredClone(replay({size:256})),{});
const Instance=WebAssembly.Instance,saved=process.env.OFICINA_PARALLEL_JS;
const scalar=[],blocks=[];
let failure=false;
// Inspect the actual f64 exchange before path clipping, compaction and links.
// Detach the previous memory view at both the triangle and height boundaries.
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const k=Reflect.construct(target,args).exports,api={...k};
 let ptr;
 api.parallel_grid_init=(...args)=>ptr=k.parallel_grid_init(...args);
 api.parallel_grid_append=n=>{
  const status=k.parallel_grid_append(n);
  k.memory.grow(1);
  return status;
 };
 api.parallel_grid_height=(x,y)=>{
  const z=k.parallel_grid_height(x,y);
  scalar.push([x,y,z]);
  return z;
 };
 api.parallel_grid_heights=(start,count)=>{
  blocks.push([start,count]);
  if(failure&&start)return -(start+1);
  const xy=new Float64Array(k.memory.buffer,ptr,2*count);
  for(let i=0;i<count;i++){
   assert.equal(xy[2*i],scalar[start+i][0]);
   assert.equal(xy[2*i+1],scalar[start+i][1]);
  }
  const status=k.parallel_grid_heights(start,count);
  if(!start)k.memory.grow(1);
  const z=new Float64Array(k.memory.buffer,ptr,count);
  for(let i=0;i<count;i++)assert.equal(z[i],scalar[start+i][2]);
  return status;
 };
 return {exports:api};
}});
try{
 const reference=generate(model,p),samples=scalar.length;
 assert.ok(samples>4096&&reference.links.directLinks>0);
 assert.equal(blocks.length,0);
 for(const size of [256,1024,4096]){
  blocks.length=0;
  const result=generate(model,p,undefined,replay({size}));
  let next=0;
  for(const [start,count] of blocks){
   assert.equal(start,next);
   assert.ok(count>0&&count<=size);
   next+=count;
  }
  assert.equal(blocks[0][1],size);
  assert.ok(blocks.at(-1)[1]<size);
  assert.equal(next,samples);
  assert.equal(scalar.length,samples);
  assert.deepEqual(result,reference);
  assert.equal(gcode(result,{postProcessor:'mach3'}),gcode(reference,{postProcessor:'mach3'}));
 }
 blocks.length=0;
 const controller=new AbortController();
 const cancelled=replay({size:256,signal:controller.signal,onBlock:()=>controller.abort()});
 assert.throws(()=>generate(model,p,undefined,cancelled),{name:'AbortError'});
 assert.deepEqual(blocks,[[0,256]]);
 blocks.length=0;
 failure=true;
 assert.throws(()=>generate(model,p,undefined,replay({size:256})),/índice 256/);
 assert.deepEqual(blocks,[[0,256],[256,256]]);
 assert.equal(scalar.length,samples);
 // A preselected JS fallback must never enter either Wasm height path.
 process.env.OFICINA_PARALLEL_JS='1';
 assert.deepEqual(generate(model,p,undefined,replay({size:256})),reference);
 assert.equal(blocks.length,2);
 assert.equal(scalar.length,samples);
}finally{
 WebAssembly.Instance=Instance;
 if(saved===undefined)delete process.env.OFICINA_PARALLEL_JS;else process.env.OFICINA_PARALLEL_JS=saved;
}

// Full-width probes: 277 × 180000 cells fit, query 278 exceeds the cap.
// Splitting a pass after 256 points cannot reset the cumulative budget.
const wide={...p,tool:'flat',diameter:1000},big={size:[600,300,5],triangles:[]};
const completed=[];
const grid=createParallelGrid(big,wide,1,{},cutterProfile(wide),{size:256,onBlock:b=>completed.push(b.count)});
assert.throws(()=>grid.heightLine(300,()=>[300,150]),/índice 277/);
assert.deepEqual(completed,[256]);
assert.throws(()=>grid.heightLine(1,()=>[300,150]),/Lote de alturas inválido/);
console.log('PASS: parallel grid f64 block order, growth, cancellation, limits, links and Mach3 parity.');
