// node benchmarks/parallel-grid-benchmark.mjs
// Each mode starts in a fresh Node process. Time generation without observers.
// Collect block timings and terminate a real worker in separate runs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads';
import {generate,gcode} from '../src/cam/engine.js';
import {parallelGridReplay} from '../src/cam/3d/parallel-grid.js';
import {parallelGridFixture} from '../tests/helpers/parallel-grid-fixture.mjs';

const {model,p}=parallelGridFixture();
const run=(size,onBlock)=>generate(model,p,undefined,size?{[parallelGridReplay]:{size,onBlock}}:{});
const hash=value=>createHash('sha256').update(value).digest('hex');

async function cancelWorker(size){
 const worker=new Worker(new URL(import.meta.url),{workerData:size});
 const [state]=await once(worker,'message');
 const start=performance.now(),code=await worker.terminate();
 assert.equal(state,'sampling');
 assert.equal(code,1);
 return performance.now()-start;
}

async function measure(size){
 const timings=[];
 let result;
 for(let i=0;i<6;i++){
  const start=performance.now();
  result=run(size);
  timings.push(performance.now()-start);
 }
 const peakKiB=process.resourceUsage().maxRSS,coldMs=timings.shift();
 const signatures={
  paths:hash(JSON.stringify(result.paths)),
  links:hash(JSON.stringify([result.links,result.pathDirectLinks,result.pathEntryHeights,result.pathRetractHeights])),
  mach3:hash(gcode(result,{postProcessor:'mach3'}))
 };
 // Input timing includes XY generation and building the private row.
 const blocks=[];
 if(size){
  run(size,b=>blocks.push(b));
  assert.equal(blocks[0].count,size);
  assert.ok(blocks.at(-1).count<size);
 }
 const sum=key=>blocks.reduce((n,b)=>n+b[key],0);
 const detail=size?{samples:sum('count'),heightCalls:blocks.length,lastCount:blocks.at(-1).count,
  xyBytes:sum('count')*16,zBytes:sum('count')*8,prepareAndCopyInMs:sum('copyInMs'),
  computeMs:sum('computeMs'),copyOutMs:sum('copyOutMs'),peakGridWasmBytes:Math.max(...blocks.map(b=>b.wasmBytes))}:{};
 const cancelMs=[];
 for(let i=0;i<3;i++)cancelMs.push(await cancelWorker(size));
 return {size,coldMs,warmMs:timings,medianWarmMs:timings.toSorted((a,b)=>a-b)[2],peakKiB,
  terminateWorkerMs:cancelMs,...detail,signatures};
}

if(!isMainThread){
 // Synchronize cancellation with entry into the first grid query in both modes.
 const name=workerData?'parallel_grid_heights':'parallel_grid_height';
 WebAssembly.Instance=new Proxy(WebAssembly.Instance,{construct(target,args){
  const k=Reflect.construct(target,args).exports,api={...k};
  api[name]=(...params)=>{
   parentPort.postMessage('sampling');
   api[name]=k[name];
   return k[name](...params);
  };
  return {exports:api};
 }});
 run(workerData);
 parentPort.postMessage('finished');
}else if(process.argv[2]){
 console.log(JSON.stringify(await measure(Number(process.argv[2]))));
}else{
 const results=[0,256,1024,4096].map(size=>JSON.parse(execFileSync(process.execPath,[process.argv[1],String(size)],{encoding:'utf8'})));
 const [scalar,first]=results;
 for(const row of results.slice(1)){
  assert.deepEqual(row.signatures,scalar.signatures);
  assert.equal(row.samples,first.samples);
 }
 // One scalar height call per XY pair in the same pass order.
 scalar.samples=scalar.heightCalls=first.samples;
 console.log(JSON.stringify({node:process.version,modelSizeMm:model.size,stepMm:p.step,resolutionMm:p.resolution,results},null,2));
}
