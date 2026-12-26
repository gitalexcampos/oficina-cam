// node --expose-gc benchmarks/calculation-workers.mjs p01 30
// Exercise the actual worker entry point. Wait for module load separately so
// it cannot overlap input cloning. RSS samples cover the whole Node process.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Worker,isMainThread,parentPort} from 'node:worker_threads';

if(!isMainThread){
 globalThis.self={postMessage:value=>parentPort.postMessage(value)};
 await import('../src/workers/worker.js');
 parentPort.on('message',data=>self.onmessage({data}));
 parentPort.postMessage('ready');
}else{
 const {referenceCase,fingerprint,postReference}=await import('../tests/helpers/cam-reference.mjs');
 const {createProgram}=await import('../src/postprocessors/program.js');
 const {toolpathDisplay}=await import('../src/ui/path-display.js');
 const {default:expected}=await import('../tests/fixtures/cam-reference.json',{with:{type:'json'}});
 const id=process.argv[2]??'p01',pairs=Number(process.argv[3]??30);
 assert(Number.isInteger(pairs)&&pairs>0&&global.gc,'Supply --expose-gc and a positive pair count');
 const input=await referenceCase(id),requests=input.operations?.map(({parameters:p})=>({model:input.model,p}))??[input,input];
 const clock=()=>performance.timeOrigin+performance.now(),rss=()=>process.memoryUsage.rss()/1048576;
 console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,id,pairs}));
 async function batch(reuse){
  global.gc();
  const results=[],phases=[],beforeMiB=rss();
  let worker;
  try{
   for(const [index,request] of requests.entries()){
    const start=clock();
    if(!worker){
     worker=new Worker(new URL(import.meta.url));
     assert.equal((await once(worker,'message'))[0],'ready');
    }
    const workerGeneration=index+1,ready=clock();
    worker.postMessage({...request,workerGeneration});
    let reply;
    do{
     [reply]=await once(worker,'message');
     assert.equal(reply.workerGeneration,workerGeneration);
    }while(reply.progress);
    const end=clock(),{received,finished}=reply.timing;
    assert.equal(reply.error,undefined);
    phases.push({startMs:ready-start,inputMs:received-ready,calculateMs:finished-received,outputMs:end-finished,replyMiB:rss()});
    results.push(reply.result);
    if(!reuse){await worker.terminate();worker=null;}
   }
  }finally{await worker?.terminate();}
  const result=input.operations?createProgram(input.operations.map((op,i)=>({...op,result:results[i]}))):results[1];
  if(!input.operations)assert.deepEqual(results[0],results[1]);
  const start=clock(),nc=postReference(result),postMs=clock()-start;
  assert.deepEqual(fingerprint(input,result,nc,toolpathDisplay(result)),expected[id]);
  const workerMs=phases.reduce((n,p)=>n+p.startMs+p.inputMs+p.calculateMs+p.outputMs,0);
  return {workerMs,postMs,beforeMiB,afterMiB:rss(),phases};
 }
 const rows=[];
 for(let i=0;i<pairs;i++){
  const row={};
  for(const mode of i%2?['reuse','fresh']:['fresh','reuse'])row[mode]=await batch(mode==='reuse');
  rows.push(row);console.log(JSON.stringify(row));
 }
 const quantile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*p)-1];
 const stats=values=>({median:quantile(values,.5),p95:quantile(values,.95)});
 const delta=rows.map(r=>r.reuse.workerMs-r.fresh.workerMs);
 let seed=25;
 const sample=()=>delta[Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)*pairs)];
 const bootstrap=Array.from({length:5000},()=>quantile(delta.map(sample),.5));
 const summary={};
 for(const mode of ['fresh','reuse']){
  summary[mode]=Object.fromEntries(['workerMs','postMs','beforeMiB','afterMiB'].map(key=>[key,stats(rows.map(r=>r[mode][key]))]));
 }
 console.log(JSON.stringify({summary,pairedMedianDeltaMs:quantile(delta,.5),bootstrap95Ms:[quantile(bootstrap,.025),quantile(bootstrap,.975)]}));
}
