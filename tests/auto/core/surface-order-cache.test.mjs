import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {createSurfaceOrderCache,orderSurfaceIds} from '../../../src/cam/3d/parallel-kernel.js';
import {calculateReference,postReference,referenceCase} from '../../helpers/cam-reference.mjs';

test('sort owns both copies, compares all extents and budgets the key and both buffers',()=>{
 const extents=Float64Array.from({length:48},(_,i)=>48-i);
 const expected=new Uint32Array(12),memory=new WebAssembly.Memory({initial:1});
 orderSurfaceIds(extents,expected);
 const bytes=extents.byteLength+expected.byteLength+2,cache=createSurfaceOrderCache(bytes);
 const order=new Uint32Array(memory.buffer,0,12);
 cache.sort('a',extents,order);
 assert.deepEqual(order,expected);
 order.fill(0);memory.grow(1);
 const next=new Uint32Array(12);
 cache.sort('a',extents,next);
 assert.deepEqual(next,expected);
 assert.deepEqual(cache.stats(),{hits:1,misses:1,bytes,evictions:0});
 // Changing the final facet in place would fool an aliased copy.
 extents[47]=0;cache.sort('a',extents,next);
 extents[47]=-0;cache.sort('a',extents,next);
 cache.sort('b',extents,next);
 assert.deepEqual(cache.stats(),{hits:1,misses:4,bytes,evictions:3});
 cache.sort('bb',extents,next);
 assert.deepEqual(cache.stats(),{hits:1,misses:5,bytes:0,evictions:4});
 orderSurfaceIds(extents,expected);
 assert.deepEqual(next,expected);
 next.fill(0);extents.slice=()=>{throw Error('allocation');};
 cache.sort('b',extents,next);
 assert.equal(cache.stats().bytes,0);assert.deepEqual(next,expected);
});

function editor(input){
 const state={project:{},tab:'tab',setup:'active',document:1,revision:2,modelRevision:3,
  originalModel:input.model,rotation:[0,0,0],units:{display:'mm',output:'project'}};
 const batch=createCalculationJobs({batchMode:'1',geometryState:()=>state}).manualBatch();
 let message,generation=0;
 function request(job=input,owner=batch){
  const lease=owner.acquire(()=>({postMessage:data=>{message=data;}}),++generation);
  lease.send({...job,geometryKey:'untrusted'});
  return message;
 }
 return {state,request};
}

test('only an opted-in editor lease constructs a bounded geometry key',async()=>{
 const input=await referenceCase('3d'),{state,request}=editor(input);
 const key=()=>request().geometryKey;
 const first=key();
 assert.ok(first&&first!=='untrusted');
 for(const options of [{batchMode:'1'},{batchMode:'0',geometryState:()=>state}]){
  assert.equal(request(input,createCalculationJobs(options).manualBatch()).geometryKey,undefined);
 }
 for(const [object,changes] of [
  [state,{project:{},tab:'other',setup:'other',document:2,revision:3,modelRevision:4,
   originalModel:{},rotation:[0,0,90],units:{display:'in',output:'project'}}],
  [input,{model:structuredClone(input.model)}],
  [input.p,{originPoint:1,originAxis:'y+',top:2,areaMode:'silhouette',areaFaces:[2],
   resolution:.2,meshMode:'adaptive',meshTolerance:.03}]
 ]){
  for(const [name,value] of Object.entries(changes)){
   const saved=object[name];object[name]=value;
   assert.notEqual(key(),first,name);
   object[name]=saved;assert.equal(key(),first);
  }
 }
 input.p.areaMode='cavity';assert.equal(key(),null);
 input.p.areaMode='faces';input.p.areaFaces=Array(257).fill(0);assert.equal(key(),null);
 input.p.areaFaces=[0];input.p.cadParallelFaces=['face-a'];
 state.source={key:'part',format:'step',step:{encoding:'base64',data:'private-source',translationMM:[1,2,3],toleranceMM:.01}};
 assert.equal(key(),null);
 input.context.parallelCAD={contacts:[],planarFacets:[]};
 const cad=key();assert.ok(cad&&!cad.includes('private-source'));
 input.p.cadParallelFaces=['face-b'];assert.notEqual(key(),cad);
 input.p.cadParallelFaces=['face-a'];state.source.step=structuredClone(state.source.step);
 assert.notEqual(key(),cad);
 state.source.step.encoding='unknown';assert.equal(key(),null);
 state.source.step.encoding='base64';state.modelRevision=undefined;assert.equal(key(),null);
});

test('cold, reused, changed CAD and fallback workers reproduce the full calculation and NC',async t=>{
 for(const name of ['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS','OFICINA_PARALLEL_JS']){
  const previous=process.env[name];delete process.env[name];
  t.after(()=>{if(previous===undefined)delete process.env[name];else process.env[name]=previous;});
 }
 let reply;
 globalThis.self={postMessage:data=>{reply=structuredClone(data);}};
 await import('../../../src/workers/worker.js');
 const input=await referenceCase('3d'),{state,request}=editor(input);
 Object.assign(input.p,{meshMode:'adaptive',resolution:.6,step:2});
 function run(){
  const expected=calculateReference(input),message=request();
  self.onmessage({data:structuredClone(message)});
  assert.equal(reply.error,undefined);
  assert.deepEqual(reply.result,expected);
  assert.equal(postReference(reply.result),postReference(expected));
  return reply.timing.geometry;
 }
 const cold=run();
 assert.ok(cold.bytes>0&&cold.hits===0&&cold.misses===1);
 input.p.feed+=100;input.p.allowance+=.01;
 assert.equal(run().hits,1);
 state.source={format:'step',key:'part',step:{encoding:'base64',data:'source',translationMM:[0,0,0],toleranceMM:.01}};
 input.context.parallelCAD={contacts:[],planarFacets:[input.model.triangles[0].slice()]};
 assert.equal(run().misses,2);
 input.context.parallelCAD.planarFacets[0]=input.model.triangles.at(-1).slice();
 assert.equal(run().misses,3);
 state.units.display='in';assert.equal(run().misses,4);
 state.modelRevision=undefined;
 assert.equal(run().bytes,0);
 state.modelRevision=4;process.env.OFICINA_PARALLEL_JS='1';
 assert.equal(run().hits,1);
});
