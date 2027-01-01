// @ts-check
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {generate} from '../../../src/cam/engine.js';
import {preparePathPreview} from '../../../src/ui/path-preview.js';
import {portable} from './editor.mjs';
import fixtures from '../preview-fixture.cjs';

// Same frozen request and independent Worker oracle as preview-fixture.cjs.
// In Edge the two functions come from the running portable page.
function reference({model,p,context,fixtures,preview}){
 const samples=[];
 let first;
 for(let i=0;i<=200;i++){
  const start=performance.now();
  const result=generate(model,p,undefined,{...context,fixtures});
  const output=preparePathPreview(result,preview);
  samples.push(performance.now()-start);
  if(!output||output.simplified||output.count!==293||output.motionCount!==147)throw Error('Incomplete face');
  if(!first)first=output;
  for(const k of ['coordinates','motions','categories']){
   if(output[k].length!==first[k].length||!output[k].every((v,j)=>Object.is(v,first[k][j])))throw Error('Preview drift');
  }
 }
 const data={count:first.count,motionCount:first.motionCount,simplified:first.simplified};
 for(const key of ['coordinates','motions','categories'])data[key]={values:Array.from(first[key])};
 return {samples,data};
}
if(!isMainThread)parentPort.postMessage(reference(workerData));

export async function control(browser,scope,meter,oracle){
 const {request}=JSON.parse(readFileSync('artifacts/131/face-command/reference/classic-draft.json','utf8')).worker;
 const tab=browser?await portable(browser):null;
 try{
  return await meter.batch(scope,async()=>{
   let row;
   if(tab)row=await tab.page.evaluate(reference,request);
   else{
    const worker=new Worker(new URL(import.meta.url),{workerData:request});
    try{[row]=await once(worker,'message');}
    finally{await worker.terminate();}
   }
   if(tab)assert.deepEqual(tab.errors,[]);
   assert.deepEqual(fixtures.expected(row.data),oracle);
   return {samples:row.samples};
  });
 }finally{await tab?.page.close();}
}
