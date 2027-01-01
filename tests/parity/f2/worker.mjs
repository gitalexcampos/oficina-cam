// @ts-check
import {isMainThread,Worker,parentPort} from 'node:worker_threads';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {verify} from './inputs.mjs';

if(!isMainThread){
 globalThis.self={postMessage:data=>parentPort.postMessage(data)};
 await import('../../../src/workers/worker.js');
 parentPort.on('message',data=>self.onmessage({data}));
}

// Both hosts send the same request. Cold includes Worker startup in elapsed, not in calculate.
export async function workerRun(test,page){
 const {input,proof}=test;
 let worker;
 const one=async i=>{
  if(page)return page.evaluate(async({i,input})=>{
   const start=performance.now();
   if(!i)window.f2Worker=new Worker(workerURL);
   const w=window.f2Worker;
   return new Promise((resolve,reject)=>{
    w.onerror=e=>reject(Error(e.message));
    w.onmessage=({data})=>{
     if(!data.progress)resolve({data,elapsed:performance.now()-start});
    };
    w.postMessage({...input,workerGeneration:i+1});
   });
  },{i,input});
  const start=performance.now();
  worker??=new Worker(new URL(import.meta.url));
  worker.postMessage({...input,workerGeneration:i+1});
  let data;
  do{
   [data]=await once(worker,'message');
  }while(data.progress);
  return {data,elapsed:performance.now()-start};
 };
 const samples=[];
 try{
  for(let i=0;i<7;i++){
   const {data,elapsed}=await one(i);
   assert.equal(data.error,undefined);
   assert.equal(data.workerGeneration,i+1);
   assert.deepEqual(verify(input,data.result),proof);
   const calculate=data.timing.finished-data.timing.received;
   assert.ok(calculate>0 && elapsed>0);
   samples.push({calculate,elapsed});
  }
 }finally{
  if(page)await page.evaluate(()=>window.f2Worker?.terminate());
  else await worker?.terminate();
 }
 return {samples};
}
