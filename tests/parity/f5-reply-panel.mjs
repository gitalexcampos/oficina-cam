// @ts-check
// Exercise the actual Calculate button in the archived egui panel. The second
// group uses an in-memory test worker to reproduce delivery of a fixed reply.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const root='artifacts/131/';
const dir=root+'f5-recheck-74df0df9/reply-1be555f5/panel/';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const archive=readFileSync(root+'p31-reference-9c409485/reference.json');
assert.equal(sha(archive),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const requests=JSON.parse(archive.toString('utf8')).map(row=>row.input.request);
assert.equal(requests.length,12);
const normal=readFileSync('native/ui/examples/operation_worker.js');
assert.equal(sha(normal),'fab09b2c8c3ef101fbc44cf93f2184dafb3f124a382d71ab08185a41e8b79c4c');
const fixture=`
 self.onmessage=async event=>{
  self.onmessage=null;
  const received=JSON.parse(event.data);
  if(received.p.operation!=='rough'||received.p.meshMode!=='adaptive')throw Error('Unexpected input');
  const mod=await import('./machining_web.js');
  await mod.default();
  const control=structuredClone(received);
  control.p.meshMode='fixed';
  const answer=mod.calculate(JSON.stringify(control),0);
  if(!JSON.parse(answer).paths.length)throw Error('Missing fixed result');
  self.postMessage('='+answer);
 };
`;
const assets=new Map();
assets.set('/',{contentType:'text/html',body:'<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh}</style>'});
const hashes={};
for(const name of ['operation_web','machining_web']){
 for(const suffix of ['.js','_bg.wasm']){
  const file=name+suffix;
  const body=readFileSync(dir+file);
  hashes[file]=sha(body);
  assets.set('/'+file,{contentType:suffix==='.js'?'text/javascript':'application/wasm',body});
 }
}
const origin='http://127.0.0.1:18458';
const viewport={width:1180,height:820};
const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const {chromium}=createRequire(import.meta.url)('playwright-core');
assert(process.env.CAM_BROWSER);
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
async function run(worker,diagnostic){
 const context=await browser.newContext({serviceWorkers:'block',viewport});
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
 const errors=[];
 page.on('pageerror',err=>errors.push(String(err)));
 await page.goto(origin);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.Open=mod.BrowserOperation;
 });
 for(const [i,request] of requests.entries()){
  const lang=languages[i%languages.length];
  await page.evaluate(async({request,lang})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),lang,6,3);
   await globalThis.app.start(canvas);
  },{request,lang});
  try{
   const wait=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
   await page.waitForFunction(()=>globalThis.app.action('calculate').length===2);
   await wait();
   const [x,y]=await page.evaluate(()=>Array.from(globalThis.app.action('calculate')));
   assert(x>=0&&y>=0&&x<viewport.width&&y<viewport.height);
   await page.mouse.click(x,y);
   await page.waitForFunction(()=>globalThis.app.error()||globalThis.app.action('save').length,null,{timeout:12000});
   await wait();
   const seen=await page.evaluate(()=>({
    data:globalThis.app.output().length,save:globalThis.app.action('save').length,error:globalThis.app.error()
   }));
   assert.deepEqual(seen,{data:0,save:0,error:diagnostic},lang+' #'+i);
  }finally{
   await page.evaluate(()=>{
    globalThis.app.stop();
    globalThis.app.free();
   });
  }
 }
 assert.deepEqual(errors,[]);
 assert.equal(launches,requests.length);
 await context.close();
 return launches;
}
try{
 const actual=await run(normal,'UNSUPPORTED_OPERATION');
 const swapped=await run(fixture,'INVALID_PATH');
 console.log(JSON.stringify({edge:browser.version(),actual,swapped,languages,save:0,preview:0,hashes}));
}finally{
 await browser.close();
}
