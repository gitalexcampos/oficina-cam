// @ts-check
// Offline comparison of device-independent camera input and the four egui buttons.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {scenarios} from './camera-oracle.mjs';
import {screens} from './screen-oracle.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const digest=data=>createHash('sha256').update(data).digest('hex');
const root='artifacts/131/view-01';
const exe='native/ui/target/debug/examples/camera_probe.exe';
const js=join(root,'camera_web.js');
const wasm=join(root,'camera_web_bg.wasm');
const origin='http://127.0.0.1:18456';
const html='<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{width:100vw;height:100vh}</style>';
const assets=new Map([
 ['/', ['text/html',html]],
 ['/cjk',['application/octet-stream',readFileSync(join(process.env.WINDIR,'Fonts','msjh.ttc'))]],
 ['/camera_web.js',['text/javascript',readFileSync(js)]],
 ['/camera_web_bg.wasm',['application/wasm',readFileSync(wasm)]]
]);

function compare(actual,ref,at){
 let max=0;
 for(const k of ['changes','draws'])assert.equal(actual[k],ref[k],at+' '+k);
 for(const k of ['view','matrix','extents','pivot','pixel']){
  assert.equal(actual[k].length,ref[k].length,at+' '+k);
  for(const [j,x] of ref[k].entries()){
   const y=actual[k][j];
   const distance=Math.abs(y-x);
   assert(Number.isFinite(y)&&distance<=1e-7,at+' '+k+'['+j+'] '+y+' != '+x);
   max=Math.max(max,distance);
  }
 }
 return max;
}

function checkResults(rows,outputs){
 let events=0;
 let refusals=0;
 let max=0;
 assert.equal(outputs.length,rows.length);
 for(const [i,{id,expected}] of rows.entries()){
  const results=outputs[i];
  assert.equal(results.length,expected.length,id);
  for(const [j,ref] of expected.entries()){
   const r=results[j];
   assert.equal(r.accepted,ref.accepted,id);
   if(!ref.accepted)refusals++;
   events++;
   max=Math.max(max,compare(r,ref,id+'.'+j));
  }
 }
 assert.deepEqual([rows.length,events,refusals],[232,341,21]);
 return {events,refusals,max};
}

async function canvas(page,panels){
 let clicks=0;
 let events=0;
 let max=0;
 let refusals=0;
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const screen=()=>page.evaluate(()=>JSON.parse(globalThis.view.screen()));
 for(const {input,locale,tablet,labels,steps} of panels){
  const [width,height]=input.viewport;
  await page.setViewportSize({width,height});
  await page.evaluate(async({input,locale,tablet})=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   const font=locale==='zh-TW'?new Uint8Array(await (await fetch('/cjk')).arrayBuffer()):undefined;
   globalThis.view=new globalThis.api.CameraView(globalThis.encode(input),locale,tablet);
   await globalThis.view.start(canvas,font);
  },{input,locale,tablet});
  await page.waitForFunction(()=>JSON.parse(globalThis.view.screen()).painted,undefined,{timeout:5000});
  assert.deepEqual((await screen()).labels,labels,locale);
  for(const [i,step] of steps.entries()){
   const at=locale+'.'+i;
   if('button' in step){
    const {targets}=await screen();
    const [x,y,x1,y1]=targets[step.button];
    assert(x>=0&&x1<=width&&y>=0&&y1<=height,at+' off screen');
    if(tablet)assert(x1-x>=43.999&&y1-y>=44,at+' hit area');
    if(step.button>0)assert(x>targets[step.button-1][2],at+' overlap');
    await page.mouse.click((x+x1)/2,(y+y1)/2);
    clicks++;
   }else{
    const reply=await page.evaluate(e=>JSON.parse(globalThis.view.event(globalThis.encode(e))),step.event);
    assert.equal(reply.accepted,step.accepted,at);
    if(!reply.accepted)refusals++;
    events++;
   }
   await settle();
   await page.waitForFunction(n=>{
    const s=JSON.parse(globalThis.view.screen());
    return s.painted&&s.state.changes===n;
   },step.changes,{timeout:3000});
   max=Math.max(max,compare((await screen()).state,step,at));
  }
  await page.evaluate(()=>{
   globalThis.view.stop();
   globalThis.view.free();
  });
 }
 assert.deepEqual([panels.length,clicks,events,refusals],[10,40,70,10]);
 return {languages:panels.map(r=>r.locale),clicks,events,refusals,max};
}

export async function compareCamera(){
 const rows=scenarios();
 const panels=screens();
 const requests=rows.map(r=>r.input);
 const input=requests.map(r=>JSON.stringify(r)).join('\n')+'\n';
 const result=execFileSync(exe,{input,encoding:'utf8'});
 const windows=checkResults(rows,result.trim().split('\n').map(r=>JSON.parse(r)));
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
   globalThis.api=await import('/camera_web.js');
   await globalThis.api.default();
   globalThis.encode=data=>new TextEncoder().encode(JSON.stringify(data));
  });
  const results=await page.evaluate(inputs=>inputs.map(r=>JSON.parse(globalThis.api.replay(globalThis.encode(r)))),requests);
  const web=checkResults(rows,results);
  const panel=await canvas(page,panels);
  assert.deepEqual(errors,[]);
  const artifacts={};
  for(const f of [exe,js,wasm])artifacts[f]=digest(readFileSync(f));
  return {edge:browser.version(),cases:rows.length,windows,web,panel,
   oracle:digest(JSON.stringify(rows)),toolbar:digest(JSON.stringify(panels)),artifacts};
 }finally{
  await browser.close();
 }
}
