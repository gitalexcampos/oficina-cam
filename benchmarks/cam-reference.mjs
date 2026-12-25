// One fresh Node process per case. The worker returns NC only to the local
// measurement harness so that response cloning costs include the entire payload.
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {cpus,totalmem,release} from 'node:os';
import {isMainThread,parentPort,Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {camBase64} from '../src/cam/cam-bytes.js';
import {camCoreDisabled,camKernel} from '../src/cam/cam-kernel.js';
import {toolpathDisplay} from '../src/ui/path-display.js';
import {referenceIds,referenceCase,calculateReference,postReference,fingerprint} from '../tests/helpers/cam-reference.mjs';
import expected from '../tests/fixtures/cam-reference.json' with {type:'json'};

const now=()=>performance.now();
const rss=()=>process.memoryUsage.rss()/1048576;
const peak=()=>process.resourceUsage().maxRSS/1024;
const round=n=>Math.round(n*100)/100;

async function measure(id){
 const input=await referenceCase(id),start=now();
 const worker=new Worker(new URL(import.meta.url));
 try{
  await once(worker,'message');
  const workerMs=now()-start;
  const rows=[];
  for(const state of ['cold','warm']){
   global.gc();
   const before=rss(),pending=once(worker,'message'),sent=now();
   worker.postMessage(input);
   const [{result,nc,received,calculated,posted}]=await pending;
   const returned=now(),replyPeak=peak();
   const display=toolpathDisplay(result),ready=now(),after=rss(),viewPeak=peak();
   const capture=fingerprint(input,result,nc,display);
   assert.deepEqual(capture,expected[id],id+' '+state);
   rows.push({id,state,ms:{worker:state==='cold'?round(workerMs):0,
    input:round(received-sent),calculate:round(calculated-received),post:round(posted-calculated),
    output:round(returned-posted),display:round(ready-returned),ready:round(ready-sent)},
    processMiB:{before:round(before),replyPeak:round(replyPeak),afterDisplay:round(after),displayPeak:round(viewPeak)}});
  }
  // Probe this worker only after both runs, without priming its cold path.
  const check=once(worker,'message');
  worker.postMessage('kernel');
  assert.equal((await check)[0],1,'Embedded CAM Core unavailable in '+id);
  for(const row of rows)console.log(JSON.stringify(row));
 }finally{await worker.terminate();}
}

if(!isMainThread){
 parentPort.on('message',input=>{
  if(input==='kernel')return parentPort.postMessage(camKernel()?.kernel_version());
  const received=now(),result=calculateReference(input),calculated=now(),nc=postReference(result),posted=now();
  parentPort.postMessage({result,nc,received,calculated,posted});
 });
 parentPort.postMessage('ready');
}else if(process.argv[2]==='--child'){
 await measure(process.argv[3]);
}else{
 assert.ok(!camCoreDisabled(),'Remove the JS kernel override for this benchmark');
 console.log(JSON.stringify({node:process.version,v8:process.versions.v8,platform:process.platform,arch:process.arch,
  release:release(),cpu:cpus()[0].model,logical:cpus().length,memoryBytes:totalmem(),
  wasmSha256:createHash('sha256').update(Buffer.from(camBase64,'base64')).digest('hex')}));
 for(const id of referenceIds)execFileSync(process.execPath,['--expose-gc',import.meta.filename,'--child',id],{stdio:'inherit'});
}
