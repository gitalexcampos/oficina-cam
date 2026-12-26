import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {manualFacing,postReference,referenceCase} from '../../helpers/cam-reference.mjs';

test('a batch discards a parked worker after 2 s, unexpected traffic, failure or eight uses',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 assert.equal(createCalculationJobs().manualBatch(),null);
 const batch=createCalculationJobs({batchMode:'1'}).manualBatch();
 const create=()=>({postMessage(){},terminate(){this.terminated=true;}});
 let generation=0;
 function run(failed=false){
  const lease=batch.acquire(create,++generation);
  lease.send({});
  lease.finish(failed?null:{received:1,finished:2,progressCalls:0,progressSent:0});
  return lease.worker;
 }
 const first=run();t.mock.timers.tick(2000);assert.ok(first.terminated);
 const second=run();second.onmessage({data:{}});assert.ok(second.terminated);
 const third=run();assert.equal(run(true),third);assert.ok(third.terminated);
 const malformed=batch.acquire(create,++generation);
 malformed.send({});malformed.finish({received:1n,finished:2});
 assert.ok(malformed.worker.terminated);
 const fourth=run();
 for(let i=1;i<8;i++)assert.equal(run(),fourth);
 assert.ok(fourth.terminated);
 const last=run();batch.clear();assert.ok(last.terminated);
});

test('worker coalesces bursts, keeps heartbeats and flushes before success or error',()=>{
 const source=readFileSync('src/workers/worker.js','utf8').replace(/^import[^\n]*\n/gm,'');
 const log=[];
 let now=0;
 const self={postMessage:data=>log.push(structuredClone(data))};
 vm.runInNewContext(source,{self,performance:{now:()=>now,timeOrigin:100},validateFixtures:()=>[],
  generate(model,p,report){
   for(let n=0;n<130;n++){now=n;report({fraction:n/200});}
   if(p.fail)throw Error('test');
   report({fraction:1});return {paths:[]};
  }});
 for(const fail of [false,true]){
  log.length=0;now=0;
  self.onmessage({data:{p:{fail},workerGeneration:7}});
  assert.ok(log.every(row=>row.workerGeneration===7));
  assert.deepEqual(log.slice(0,-1).map(r=>r.progress.fraction),[0,.25,.5,fail?129/200:1]);
  assert.equal(log.at(-1).timing.progressSent,4);
  assert.equal(log.at(-1).timing.progressCalls,fail?130:131);
  assert.equal(log.at(-1).error,fail?'test':undefined);
 }
});

test('real calculations share compiled code only, with private memories and identical replay',async t=>{
 for(const key of ['OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS']){
  const saved=process.env[key];
  delete process.env[key];
  t.after(()=>{if(saved===undefined)delete process.env[key];else process.env[key]=saved;});
 }
 const memories=new Set(),modules=new Set();
 const Instance=WebAssembly.Instance;
 t.mock.method(WebAssembly,'Instance',function(module,...args){
  modules.add(module);
  const instance=new Instance(module,...args);
  assert.ok(!memories.has(instance.exports.memory));
  memories.add(instance.exports.memory);
  return instance;
 });
 const log=[];
 globalThis.self={postMessage:data=>log.push(structuredClone(data))};
 await import('../../../src/workers/worker.js');
 function run(input,workerGeneration){
  log.length=0;
  self.onmessage({data:structuredClone({...input,workerGeneration,measureKernel:true})});
  assert.ok(log.every(row=>row.workerGeneration===workerGeneration));
  const {result,error,kernel}=log.at(-1);
  assert.equal(error,undefined);
  assert.equal(kernel.calls,kernel.completed);
  return {result,kernel};
 }
 const face=manualFacing(),other=await referenceCase('3d');
 Object.assign(other.p,{resolution:.6,step:2});
 const first=run(face,1),count=memories.size;
 assert.ok(first.kernel.calls>0);
 const nc=postReference(first.result);
 run(other,2);
 process.env.OFICINA_CAM_CORE_JS='1';
 const fallback=run(face,3);
 assert.equal(fallback.kernel.fallback,'disabled');
 assert.equal(fallback.kernel.calls,0);
 assert.deepEqual(fallback.result,first.result);
 assert.equal(postReference(fallback.result),nc);
 delete process.env.OFICINA_CAM_CORE_JS;
 const again=run(face,4);
 assert.ok(count>0&&memories.size>2*count);assert.equal(modules.size,1);
 assert.deepEqual(again,first);
 assert.equal(postReference(again.result),nc);
});
