// @ts-check
// Intercept every local asset. Only real keyboard and pointer events can select
// the vertical entry. No plan or trusted choice is sent to the Rust editor.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {authorizedCases} from './profile.mjs';
import {cases as operations} from './editor.mjs';
import {generate} from '../../../src/cam/engine.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=process.env.OFICINA_REGION_FIELDS;
assert(root);
const panel=process.env.OFICINA_F5_PANEL??root;
const origin='http://127.0.0.1:18452';
const assets=new Map([
 ['/', ['text/html','<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>']],
 ['/operation_web.js',['text/javascript',readFileSync(join(panel,'operation_web.js'))]],
 ['/operation_worker.js',['text/javascript',readFileSync('native/ui/examples/operation_worker.js')]],
 ['/machining_web.js',['text/javascript',readFileSync(join(root,'machining_web.js'))]],
 ['/machining_web_bg.wasm',['application/wasm',readFileSync(join(root,'machining_web_bg.wasm'))]],
 ['/cjk',['application/octet-stream',readFileSync(join(process.env.WINDIR,'Fonts','msjh.ttc'))]],
 ['/operation_web_bg.wasm',['application/wasm',readFileSync(join(panel,'operation_web_bg.wasm'))]]
]);
const negatives=['clearance-low','crossed','reject-shoulder'].map(s=>'profile-vertical-'+s);
const rows=authorizedCases().filter(r=>r.expected||negatives.includes(r.id));
const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:860,height:570}});
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  const asset=url.origin===origin&&assets.get(url.pathname);
  if(!asset)return route.abort();
  return route.fulfill({contentType:asset[0],body:asset[1]});
 });
 const page=await context.newPage();
 page.on('pageerror',e=>console.error(String(e).slice(0,240)));
 await page.goto(origin);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.Open=mod.BrowserOperation;
 });
 const action=async key=>{
  await page.waitForFunction(k=>globalThis.app.action(k).length===2,key,{timeout:5000});
  const [x,y]=await page.evaluate(k=>Array.from(globalThis.app.action(k)),key);
  await page.mouse.click(x,y);
 };
 const input=async(key,text)=>{
  await action(key);
  await page.keyboard.press('Control+a');
  await page.keyboard.type(text);
  await page.keyboard.press('Tab');
  await page.waitForFunction(([k,t])=>globalThis.app.text(k)===t,[key,text],{timeout:5000});
 };
 const output=async()=>JSON.parse(await page.evaluate(()=>new TextDecoder().decode(globalThis.app.output())));
 const start=async(request,locale,id=undefined,number=3)=>{
  await page.evaluate(async({request,locale,id,number})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.app=new globalThis.Open(new TextEncoder().encode(JSON.stringify(request)),locale,id,number);
   const font=locale==='zh-TW'?new Uint8Array(await (await fetch('/cjk')).arrayBuffer()):undefined;
   await globalThis.app.start(canvas,font);
  },{request,locale,id,number});
 };
 const stop=()=>page.evaluate(()=>{globalThis.app.stop();globalThis.app.free()});
 let paths=0,points=0,errors=0,recovered=0;
 for(const [i,row] of rows.entries()){
  const request=structuredClone(row.input);
  request.p.profilePassMode='multiple';
  request.p.profileRampAngle=2;
  const narrow=row.id==='profile-vertical-svg-manual';
  const locale=row.error||narrow?'pt':locales[i%locales.length];
  try{
   await start(request,locale);
   if(!i){
    await action('profileRampAngle');
    await page.keyboard.press('Control+a');
    const sent=await page.evaluate(async()=>{
     const target=document.activeElement;
     const data=new DataTransfer();
     data.setData('text/plain','90');
     const e=new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data});
     target.dispatchEvent(e);
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
     return [e.isTrusted,globalThis.app.text('profileRampAngle'),globalThis.app.text('plunge')];
    });
    assert.deepEqual(sent,[false,'2','300']);
   }
   await input('profileRampAngle','90');
   assert.equal(await page.evaluate(()=>globalThis.app.text('plunge')),'');
   assert.equal(await page.evaluate(()=>globalThis.app.action('calculate').length),0);
   await input('plunge',String(row.input.p.plunge));
   await action('calculate');
   await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
   const error=await page.evaluate(()=>globalThis.app.error());
   assert.equal(error,row.error??'',row.id);
   if(error){
    errors++;
    assert.equal(await page.evaluate(()=>globalThis.app.output().length),0);
    continue;
   }
   const actual=await output();
   assert.equal(await page.evaluate(()=>globalThis.app.polls()),0);
   for(const [key,value] of Object.entries(row.expected))assert.deepEqual(actual[key],value,row.id+'.'+key);
   paths+=actual.paths.length;
   points+=actual.paths.reduce((n,p)=>n+p.length,0);
   await action('save');
   await action('edit');
   await input('marginX','0.125');
   assert.equal(await page.evaluate(()=>globalThis.app.output().length),0);
   assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0);
   await input('feed','954.125');
   assert.equal(await page.evaluate(()=>globalThis.app.output().length),0);
   assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0);
   await action('calculate');
   await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
   const p=updateSetupParameters({...row.input.p,feed:954.125,pathControl:'continuous',meshMode:'adaptive'},{marginX:.125});
   delete p.profileRampAngle;
   if(narrow){
    const reason=await page.evaluate(()=>globalThis.app.error());
    assert(reason);
    assert.throws(()=>generate(row.input.model,{...p},undefined,{...row.input.job,verticalProfileAuthorized:true}),
     err=>err instanceof Error&&err.message===reason);
    assert.equal(await page.evaluate(()=>globalThis.app.action('save').length),0);
    assert.equal(await page.evaluate(()=>globalThis.app.output().length),0);
    p.marginX=row.input.p.marginX+.125;
    await input('marginX',String(p.marginX));
    await action('calculate');
    await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
    recovered++;
   }
   assert.equal(await page.evaluate(()=>globalThis.app.error()),'');
   const updated=generate(row.input.model,p,undefined,{...row.input.job,verticalProfileAuthorized:true});
   const again=await output();
   for(const key of Object.keys(row.expected))assert.deepEqual(again[key],updated[key],row.id+'.edit.'+key);
   await action('save');
   await page.waitForFunction(()=>globalThis.app.action('edit').length,null,{timeout:5000});
  }catch(e){
   console.error(row.id,locale,await page.evaluate(()=>globalThis.app?.error()));
   throw e;
  }finally{
   await stop();
  }
 }
 assert.equal(rows.length,30);
 assert.equal(errors,3);
 assert.equal(recovered,1);
 const families=new Set();
 for(const {input:entry,expected} of await operations()){
  if(!expected||families.has(expected.operation))continue;
  families.add(expected.operation);
  await start(entry.request,locales[families.size%locales.length],entry.id,entry.number);
  try{
   await action('calculate');
   await page.waitForFunction(()=>globalThis.app.action('save').length||globalThis.app.error(),null,{timeout:5000});
   assert.equal(await page.evaluate(()=>globalThis.app.error()),'',expected.operation);
   const actual=await output();
   assert.ok(await page.evaluate(()=>globalThis.app.polls())>=2,expected.operation);
   for(const k of ['paths','origin','limits']){
    assert.deepEqual(JSON.parse(JSON.stringify([actual[k]])),JSON.parse(JSON.stringify([expected[k]])),expected.operation+'.'+k);
   }
   await action('save');
   await page.waitForFunction(()=>globalThis.app.action('edit').length,null,{timeout:5000});
  }finally{await stop()}
 }
 assert.equal(families.size,17);
 console.log(JSON.stringify({edge:browser.version(),cases:rows.length,errors,recovered,updates:rows.length-errors,
  paths,points,locales,families:Array.from(families)}));
}finally{
 await browser.close();
}
