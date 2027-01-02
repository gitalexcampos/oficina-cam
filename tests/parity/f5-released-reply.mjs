// @ts-check
// Replies of a worker to the released roughings, in Edge. The first part has
// no screen and measures the editor itself. The second one presses Calculate
// in the real panel. Every wrong reply ends without a preview or a save.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {generate} from '../../src/cam/engine.js';
import {cases} from './f5/surface.mjs';
import {roughs} from './f5/released.mjs';

const root=process.argv.find(v=>v.startsWith('--build='))?.slice(8)??'';
assert(root,'--build=<folder>');
const {chromium}=createRequire(import.meta.url)('playwright-core');
const origin='http://127.0.0.1:18459';
const viewport={width:1180,height:820};
const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const requests=cases().filter(row=>roughs.includes(row.id)).map(row=>row.input);
assert.equal(requests.length,12);
const adaptive=({model,p})=>({model,p:{...p,meshMode:'adaptive',pathControl:'continuous'}});
/** The same blank and side with the next cutter. */
const neighbor=i=>requests[i-i%3+(i+1)%3];
requests.forEach((request,i)=>{
 assert.deepEqual(neighbor(i).model,request.model);
 assert.notEqual(neighbor(i).p.tool,request.p.tool);
 assert.equal(neighbor(i).p.originAxis,request.p.originAxis);
});

/** Every result of a roughing, compared value by value with Object.is. */
const fields=['paths','pathEntryHeights','pathRetractHeights','motionOptimization','limits','origin','modelSize'];
/** @param {any} a @param {any} b @returns {boolean} */
const same=(a,b)=>{
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return Object.is(a,b);
 const names=Object.keys(b);
 if(Array.isArray(a)!==Array.isArray(b)||Object.keys(a).length!==names.length)return false;
 return names.every(name=>name in a&&same(a[name],b[name]));
};
const hashes={};
const assets=new Map();
const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>';
assets.set('/',{contentType:'text/html',body:html});
for(const name of ['f5_released_web','operation_web','machining_web']){
 for(const suffix of ['.js','_bg.wasm']){
  const body=readFileSync(join(root,name+suffix));
  hashes[name+suffix]=createHash('sha256').update(body).digest('hex');
  assets.set('/'+name+suffix,{contentType:suffix==='.js'?'text/javascript':'application/wasm',body});
 }
}
/** A worker which calculates with the given change of the request or answer. */
const faulty=change=>`
 self.onmessage=async event=>{
  self.onmessage=null;
  const request=JSON.parse(event.data);
  if(request.p.operation!=='rough'||request.p.meshMode!=='adaptive')throw Error('Unexpected input');
  const mod=await import('./machining_web.js');
  await mod.default();
  const calculate=request=>JSON.parse(mod.calculate(JSON.stringify(request),0));
  self.postMessage('='+JSON.stringify((${change})(request,calculate)));
 };
`;
const workers={
 grid:faulty(`(request,calculate)=>{
  request.p.meshMode='fixed';
  return calculate(request);
 }`),
 short:faulty(`(request,calculate)=>{
  const data=calculate(request);
  for(const key of ['paths','pathEntryHeights','pathRetractHeights'])data[key].pop();
  return data;
 }`),
 normal:readFileSync('native/ui/examples/operation_worker.js','utf8'),
};

assert(process.env.CAM_BROWSER);
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
async function open(worker){
 const context=await browser.newContext({serviceWorkers:'block',viewport});
 const errors=[];
 let launches=0;
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/operation_worker.js'){
   launches++;
   return route.fulfill({contentType:'text/javascript',body:worker});
  }
  const asset=assets.get(url.pathname);
  return asset?route.fulfill(asset):route.abort();
 });
 const page=await context.newPage();
 page.on('pageerror',err=>errors.push(String(err)));
 await page.goto(origin);
 const close=async()=>{
  assert.deepEqual(errors,[]);
  await context.close();
  return launches;
 };
 return {page,close};
}

async function observe(){
 const {page,close}=await open('');
 const refused=new Set();
 for(const [i,request] of requests.entries()){
  // Every altered reply of one request, and the ones of other requests in all.
  const every=roughs[i]==='surface-rough-y+flat';
  const reply=await page.evaluate(async({rows,every})=>{
   const mod=await import('/f5_released_web.js');
   await mod.default();
   return JSON.parse(mod.check_released(...rows.map(row=>JSON.stringify(row)),every));
  },{rows:[request,neighbor(i)],every});
  const {model,p}=structuredClone(adaptive(request));
  const all=generate(model,p);
  for(const key of fields)assert(same(reply.result[key],all[key]),roughs[i]+'.'+key);
  assert.deepEqual(Object.keys(reply.result).sort(),fields.toSorted());
  assert.equal(reply.refused.length,every?22:3);
  for(const name of reply.refused)refused.add(name);
 }
 await close();
 return [...refused];
}

async function panel(worker,accepted){
 const {page,close}=await open(worker);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.Open=mod.BrowserOperation;
 });
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 let longest=0;
 for(const [i,request] of requests.entries()){
  const lang=languages[i%languages.length];
  await page.evaluate(async({request,lang})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),lang,6,3);
   await globalThis.app.start(canvas);
  },{request,lang});
  await page.waitForFunction(()=>globalThis.app.action('calculate').length===2);
  await settle();
  const [x,y]=await page.evaluate(()=>Array.from(globalThis.app.action('calculate')));
  assert(x>=0&&y>=0&&x<viewport.width&&y<viewport.height);
  // The longest pause between two frames while the reply is confirmed.
  await page.evaluate(()=>{
   globalThis.pause=0;
   let last=performance.now();
   const frame=now=>{
    globalThis.pause=Math.max(globalThis.pause,now-last);
    last=now;
    requestAnimationFrame(frame);
   };
   requestAnimationFrame(frame);
  });
  await page.mouse.click(x,y);
  const ended=()=>globalThis.app.error()||globalThis.app.action('save').length;
  await page.waitForFunction(ended,null,{timeout:20000});
  await settle();
  const seen=await page.evaluate(()=>({
   data:globalThis.app.output().length>0,
   save:globalThis.app.action('save').length,
   error:globalThis.app.error(),
   pause:globalThis.pause,
  }));
  longest=Math.max(longest,seen.pause);
  const {data,save,error}=seen;
  const expected=accepted?{data:true,save:2,error:''}:{data:false,save:0,error:'INVALID_PATH'};
  assert.deepEqual({data,save,error},expected,lang+' '+roughs[i]);
  await page.evaluate(()=>{
   globalThis.app.stop();
   globalThis.app.free();
  });
 }
 assert.equal(await close(),requests.length);
 return Math.round(longest);
}

try{
 const refused=await observe();
 const pauses={};
 for(const [name,worker] of Object.entries(workers))pauses[name]=await panel(worker,name==='normal');
 console.log(JSON.stringify({edge:browser.version(),accepted:12,refused,panels:36,languages,pauses,hashes}));
}finally{
 await browser.close();
}
