// @ts-check
// Offline comparison of the SpaceMouse session, preference and settings panel.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {scenarios} from './oracle.mjs';
import {panels} from './panel.mjs';
import {resume} from './resume.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const digest=data=>createHash('sha256').update(data).digest('hex');
const root='artifacts/131/device-03';
const exe='native/ui/target/debug/examples/device_probe.exe';
const js=join(root,'device_web.js');
const wasm=join(root,'device_web_bg.wasm');
const origin='http://127.0.0.1:18457';
const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>';
const assets=new Map([
 ['/', ['text/html',html]],
 ['/cjk',['application/octet-stream',readFileSync(join(process.env.WINDIR,'Fonts','msjh.ttc'))]],
 ['/device_web.js',['text/javascript',readFileSync(js)]],
 ['/device_web_bg.wasm',['application/wasm',readFileSync(wasm)]]
]);

function checkResults(rows,outputs){
 let events=0;
 let snapshots=0;
 assert.equal(outputs.length,rows.length);
 for(const [i,{id,input,expected}] of rows.entries()){
  const results=outputs[i];
  assert.equal(results.length,expected.length,id);
  assert.equal(expected.length,input.events.length+1);
  for(const [j,ref] of expected.entries()){
   assert.equal(Object.keys(ref).length,13);
   assert.deepEqual(results[j],ref,id+'.'+j);
   snapshots++;
  }
  events+=input.events.length;
 }
 assert.deepEqual([rows.length,events,snapshots],[39,272,311]);
 return {events,snapshots,fields:13};
}

function checkTarget(rows,turns,outputs){
 const session=checkResults(rows,outputs.slice(0,rows.length));
 const motion=outputs.slice(rows.length);
 let max=0;
 let closure=0;
 let frames=0;
 let ignored=0;
 let readings=0;
 assert.equal(motion.length,turns.length);
 for(const [i,{id,input,expected}] of turns.entries()){
  const results=motion[i];
  assert.equal(results.length,expected.length);
  for(const [j,ref] of expected.entries()){
   const got=results[j];
   const at=id+'.'+j;
   const {op}=input.events[j];
   assert.equal(got.draws,ref.draws,at);
   assert.equal(got.changes,ref.changes,at);
   if(j&&ref.changes===expected[j-1].changes){
    assert.deepEqual(got,results[j-1],at);
    if(op==='matrix'||op==='stale')ignored++;
   }else if(j)frames++;
   readings++;
   for(const key of ['matrix','view','extents','pivot','pixel']){
    assert.equal(got[key].length,ref[key].length,at);
    for(const [k,v] of got[key].entries()){
     assert(Number.isFinite(v),at);
     max=Math.max(max,Math.abs(v-ref[key][k]));
     if(j===expected.length-1)closure=Math.max(closure,Math.abs(v-results[0][key][k]));
    }
   }
  }
 }
 assert.deepEqual([turns.length,readings,frames,ignored],[4,148,96,24]);
 assert(max<=1e-7&&closure<=1e-7);
 return {...session,turns:turns.length,readings,frames,ignored,max,closure};
}

async function canvas(page,rows){
 let clicks=0;
 let events=0;
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const screen=()=>page.evaluate(()=>JSON.parse(globalThis.view.screen()));
 const width=860;
 const height=600;
 await page.setViewportSize({width,height});
 let messages=0;
 for(const {input,code,labels,steps,announcements} of rows){
  await page.evaluate(async({input,code})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   const font=code==='zh-TW'?new Uint8Array(await (await fetch('/cjk')).arrayBuffer()):undefined;
   globalThis.view=new globalThis.api.DeviceView(globalThis.encode(input),code);
   await globalThis.view.start(canvas,font);
  },{input,code});
  await page.waitForFunction(()=>JSON.parse(globalThis.view.screen()).targets.auto!==null,undefined,{timeout:5000});
  let credits=false;
  let licenses=0;
  for(const [i,{key,expected,text}] of steps.entries()){
   const at=code+'.'+i+'.'+key;
   if(['start','opened','created','move'].includes(key)){
    await page.evaluate(e=>globalThis.view.event(globalThis.encode(e)),key);
    events++;
   }else if(key!=='initial'){
    const {targets}=await screen();
    assert(targets[key],at);
    const [x,y]=targets[key];
    assert(x>0&&x<width&&y>0&&y<height,at+' off screen');
    await page.mouse.click(x,y);
    if(key==='credits')credits=!credits;
    if(key==='license')licenses++;
    clicks++;
   }
   await settle();
   const view=await screen();
   assert.deepEqual(view.snapshot,expected,at);
   assert.deepEqual(view.labels,labels,at);
   assert.equal(view.text,text,at);
   assert.equal(view.notice,expected.manual?labels[3]:null,at);
   assert.equal(view.credits,credits,at);
   assert.equal(view.licenses,licenses,at);
   const busy=['connected','connecting'].includes(expected.state);
   const actions={auto:true,connect:!busy,disconnect:busy,credits:true,license:credits};
   for(const [button,active] of Object.entries(actions))assert.equal(!!view.targets[button],active,at+' '+button);
  }
  for(const {request,text,notice} of announcements){
   await page.evaluate(e=>globalThis.view.event(globalThis.encode(e)),request);
   await page.waitForFunction(()=>JSON.parse(globalThis.view.screen()).text!=='',undefined,{timeout:3000});
   const drawn=await screen();
   assert.equal(drawn.text,text,code);
   assert.equal(drawn.notice,notice,code);
   messages++;
  }
  await page.evaluate(()=>{
   globalThis.view.stop();
   globalThis.view.free();
  });
 }
 assert.deepEqual([rows.length,clicks,events],[10,70,40]);
 assert.equal(messages,120);
 return {languages:rows.map(r=>r.code),clicks,events,messages};
}

export async function compareDevice(){
 const rows=await scenarios();
 const settings=await panels(rows);
 const turns=resume();
 const requests=[...rows,...turns].map(r=>r.input);
 const input=requests.map(r=>JSON.stringify(r)).join('\n')+'\n';
 const result=execFileSync(exe,{input,encoding:'utf8'});
 const windows=checkTarget(rows,turns,result.trim().split('\n').map(r=>JSON.parse(r)));
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   const asset=assets.get(url.pathname);
   if(url.origin!==origin||!asset)return route.abort();
   return route.fulfill({contentType:asset[0],body:asset[1]});
  });
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin);
  await page.evaluate(async()=>{
   globalThis.api=await import('/device_web.js');
   await globalThis.api.default();
   globalThis.encode=data=>new TextEncoder().encode(JSON.stringify(data));
  });
  const results=await page.evaluate(inputs=>inputs.map(r=>JSON.parse(globalThis.api.replay(globalThis.encode(r)))),requests);
  const web=checkTarget(rows,turns,results);
  const panel=await canvas(page,settings);
  assert.deepEqual(errors,[]);
  const artifacts={};
  for(const f of [exe,js,wasm])artifacts[f]=digest(readFileSync(f));
  return {edge:browser.version(),cases:rows.length,windows,web,panel,
   oracle:digest(JSON.stringify(rows)),settings:digest(JSON.stringify(settings)),motion:digest(JSON.stringify(turns)),artifacts};
 }finally{
  await browser.close();
 }
}
