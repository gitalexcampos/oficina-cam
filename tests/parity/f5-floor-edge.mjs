// @ts-check
// Drive the same Rust panels through a real canvas. Only input snapshots
// and pointer/keyboard events enter the application. The oracle stays here.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const notes=process.argv.includes('--profile-note');
// The 22 requests of F5-LIBERADOS.md. Needs the folder of their build.
const released=process.argv.includes('--released');
const panel=released?'./f5/released-panel.mjs':notes?'./f5-profile-note-panel.mjs':'./f5-floor-panel.mjs';
const {scenarios}=await import(panel);

const {chromium}=createRequire(import.meta.url)('playwright-core');
const build=process.argv.find(v=>v.startsWith('--build='))?.slice(8);
const polls=notes||released?2:80;
const root=build??(notes||process.argv.includes('--profile-regression')
 ?'artifacts/131/p24-diagnostic-01':'artifacts/131/floor-editor-01');
assert(build||!released,'--released needs --build=<folder>');
const origin='http://127.0.0.1:18453';
const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>';
const assets=new Map([
 ['/', ['text/html',html]],
 ['/cjk',['application/octet-stream',readFileSync(join(process.env.WINDIR,'Fonts','msjh.ttc'))]]
]);
const viewport={width:1180,height:820};
for(const id of ['operation_web','machining_web']){
 const folder=root;
 assets.set('/'+id+'.js',['text/javascript',readFileSync(join(folder,id+'.js'))]);
 assets.set('/'+id+'_bg.wasm',['application/wasm',readFileSync(join(folder,id+'_bg.wasm'))]);
}
const worker=readFileSync('native/ui/examples/operation_worker.js','utf8');
// A deterministic observation point inside cancellation polling. The real
// worker remains blocked here until the panel terminates it or timeout fails.
const barrier=`
const emit=postMessage.bind(self);
self.postMessage=value=>{
 emit(value);
 if(value===${polls}){
  const flag=new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(flag,0,0,15000);
  emit('!TIMEOUT');
 }
};
`;
let blocks=0;
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  const headers={'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'};
  if(url.pathname==='/operation_worker.js'){
   const body=blocks>0?barrier+worker:worker;
   if(blocks>0)blocks--;
   return route.fulfill({body,headers,contentType:'text/javascript'});
  }
  const asset=assets.get(url.pathname);
  if(!asset)return route.abort();
  return route.fulfill({contentType:asset[0],body:asset[1],headers});
 });
 const page=await context.newPage();
 const pageErrors=[];
 page.on('pageerror',e=>pageErrors.push(String(e).slice(0,300)));
 await page.goto(origin);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.Open=mod.BrowserOperation;
 });
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const start=async(request,locale,saved=undefined)=>{
  await page.evaluate(async({request,locale,saved})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),locale,saved,3);
   const font=locale==='zh-TW'?new Uint8Array(await (await fetch('/cjk')).arrayBuffer()):undefined;
   await globalThis.app.start(canvas,font);
  },{request,locale,saved});
  await settle();
  await settle();
 };
 const stop=()=>page.evaluate(()=>{
  globalThis.app.stop();
  globalThis.app.free();
 });
 const action=async key=>{
  await page.waitForFunction(k=>globalThis.app.action(k).length===2,key,{timeout:3000});
  const [x,y]=await page.evaluate(k=>Array.from(globalThis.app.action(k)),key);
  assert(x>=0&&x<viewport.width&&y>=0&&y<viewport.height,key+' offscreen');
  await page.mouse.click(x,y);
  await settle();
 };
 const input=async(key,text,enter=false,leaveVia=undefined)=>{
  await action(key);
  await page.keyboard.press('Control+a');
  if(text)await page.keyboard.insertText(text);
  else await page.keyboard.press('Backspace');
  await settle();
  if(leaveVia)await action(leaveVia);
  else await page.keyboard.press(enter?'Enter':'Tab');
  await settle();
 };
 const output=async()=>JSON.parse(await page.evaluate(()=>new TextDecoder().decode(globalThis.app.output())));
 const deep=(a,b,at)=>{
  if(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'){
   assert.equal(Array.isArray(a),Array.isArray(b),at);
   assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort(),at);
   for(const k of Object.keys(b))deep(a[k],b[k],at+'.'+k);
  }else assert.equal(a,b,at);
 };
 const rows=JSON.parse(JSON.stringify(await scenarios()));
 const stats={cases:rows.length,clicks:0,edits:0,refusals:0,results:0,full:0,interruptions:0};
 const languages=new Set();
 let labels=0;
 for(const {id,request,locale,steps,saved,blocked} of rows){
  if(notes?steps.some(s=>s.visible):!blocked)languages.add(locale);
  await start(request,locale,saved);
  let at=id;
  try{
   for(const [i,s] of steps.entries()){
    at=id+'.'+i;
    if(s.restart){
     await stop();
     await start(request,locale,saved);
    }else if(s.click){
     if(s.interrupt){
      blocks=1;
      await action('calculate');
      await page.waitForFunction(n=>globalThis.app.polls()===n,polls,{timeout:5000});
      await action('cancel');
      await page.waitForFunction(()=>globalThis.app.cancelled()===1,null,{timeout:3000});
      assert.equal(blocks,0);
      assert.equal(await page.evaluate(()=>globalThis.app.output().length),0,at);
      assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0,at);
      if(notes)assert.equal(await page.evaluate(()=>globalThis.app.text('profile-refusal-note')),'',at);
      stats.interruptions++;
      stats.clicks+=2;
     }
     await action(s.click);
     stats.clicks++;
     if(s.click==='calculate'){
      await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
     }
    }else if(s.field){
     assert.equal(await page.evaluate(k=>globalThis.app.text(k),s.field),s.text??'',at);
    }else if(s.visible){
     // The worker can finish one frame before egui lays out the label.
     await page.waitForFunction(k=>globalThis.app.action(k).length===2,s.visible,{timeout:3000});
     const [x,y]=await page.evaluate(k=>Array.from(globalThis.app.action(k)),s.visible);
     assert(x>=0&&x<viewport.width&&y>=0&&y<viewport.height,at+' '+[x,y]);
     labels++;
    }else if(s.key){
     await input(s.key,s.type);
     stats.edits++;
    }else if('error' in s){
     assert.equal(await page.evaluate(()=>globalThis.app.error()),s.error,at);
     stats.refusals++;
    }else if(s.disabled){
     assert.equal(await page.evaluate(k=>globalThis.app.action(k).length,s.disabled),0,at);
    }else if(s.invalidated){
     assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0,at);
     assert.equal(await page.evaluate(()=>globalThis.app.output().length),0,at);
    }else{
     assert(s.result,at);
     assert.equal(await page.evaluate(()=>globalThis.app.error()),'',at);
     const value=await output();
     if(s.result.adaptive3d){
      deep(value,s.result,at);
      stats.full++;
     }else{
      for(const [k,want] of Object.entries(s.result))deep(value[k],want,at+'.'+k);
     }
     stats.results++;
    }
   }
   if(!blocked)assert.equal(await page.evaluate(()=>globalThis.app.action('edit').length),2,at);
  }catch(e){
   console.error(at,await page.evaluate(()=>globalThis.app.error()),pageErrors);
   throw e;
  }finally{await stop()}
 }
 assert.equal(languages.size,10);
 if(notes){
  assert.equal(stats.interruptions,90);
  assert.equal(stats.edits,90);
  assert.equal(stats.refusals,270);
  assert.equal(labels,270);
  assert.equal(stats.results,0);
 }else if(released){
  assert.equal(stats.cases,22);
  assert.equal(stats.interruptions,22);
  assert.equal(stats.edits,44);
  assert.equal(stats.results,88);
  assert.equal(stats.refusals,0);
 }else{
  assert.equal(stats.interruptions,2);
  assert.equal(stats.full,42);
  assert.equal(stats.refusals,17);
 }
 assert.deepEqual(pageErrors,[]);
 const sha256=createHash('sha256').update(JSON.stringify(rows)).digest('hex');
 console.log(JSON.stringify({...stats,labels,edge:browser.version(),languages:[...languages],sha256}));
}finally{await browser.close()}
