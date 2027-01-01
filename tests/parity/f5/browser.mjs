// @ts-check
// Run one actual generation and a late reply per admitted family in an Edge worker.
// Assets are supplied from the local build. No request reaches the network.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {replay} from './delivery.mjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=process.env.OFICINA_REGION_FIELDS;
assert(root);
const origin='http://127.0.0.1:18451';
const worker=`
import init,{calculate,calculate_interruptible} from './machining_web.js';
const ready=init();
self.onmessage=async({data})=>{
 await ready;
 let polls=0;
 const signal={cancelled(){
  polls++;
  if(polls===data.stop){
   postMessage({active:polls});
   Atomics.wait(data.flag,0,0,10000);
  }
  return Atomics.load(data.flag,0)===1;
 }};
 try{
  const result=data.stop?calculate_interruptible(data.raw,signal):calculate(data.raw,0);
  postMessage({result});
 }
 catch(e){postMessage({error:String(e)})}
};`;
const assets=new Map([
 ['/', ['text/html','<!doctype html><meta charset="utf-8"><title>F5</title>']],
 ['/worker.js',['text/javascript',worker]],
 ['/machining_web.js',['text/javascript',readFileSync(join(root,'machining_web.js'))]],
 ['/machining_web_bg.wasm',['application/wasm',readFileSync(join(root,'machining_web_bg.wasm'))]]
]);
const rows=[];
for(const name of process.argv.slice(2)){
 rows.push(...await (await import('./'+name+'.mjs')).cases());
}
const cases=replay(rows);
assert(cases.length>0);
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try{
 const context=await browser.newContext({serviceWorkers:'block'});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  const asset=url.origin===origin&&assets.get(url.pathname);
  if(!asset)return route.abort();
  const headers={'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'};
  return route.fulfill({contentType:asset[0],body:asset[1],headers});
 });
 const page=await context.newPage();
 await page.goto(origin);
 await page.evaluate(()=>{
  globalThis.worker=new Worker('/worker.js',{type:'module'});
 });
 for(const {id,input,expected} of cases){
  for(const stop of id==='delivery-face'?[80,0]:[2,0]){
   const request=structuredClone(stop?input.request:input);
   if(stop===80)request.p.step=.001;
   const raw=JSON.stringify(request);
   const out=await page.evaluate(({raw,stop})=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('F5 worker timeout')),20000);
    const flag=new Int32Array(new SharedArrayBuffer(4));
    let visited=0;
    globalThis.worker.onmessage=({data})=>{
     if(data.active){
      visited=data.active;
      Atomics.store(flag,0,1);
      Atomics.notify(flag,0);
      return;
     }
     clearTimeout(timeout);
     resolve({...data,visited});
    };
    globalThis.worker.onerror=e=>reject(Error(e.message));
    globalThis.worker.postMessage({raw,stop,flag});
   }),{raw,stop});
   if(stop)assert.deepEqual(out,{error:'cancelled',visited:stop},id);
   else{
    assert.ok(out.result,id+' '+out.error);
    assert.deepEqual(JSON.parse(JSON.stringify(JSON.parse(out.result))),JSON.parse(JSON.stringify(expected)),id);
   }
  }
 }
 console.log({edge:browser.version(),generations:cases.length,families:cases.map(c=>c.id)});
}finally{
 await browser.close();
}
