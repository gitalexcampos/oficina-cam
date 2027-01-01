// @ts-check
// P30. Drive placement edits on the real STEP fixtures through BrowserOperation.
// Compare the whole layout, triangles, operation and active draft after EACH event.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {rotateInstance,validateAssembly} from '../../src/assembly/assembly.js';
import {requestFrom,updated} from './f5/assembly-actions.mjs';
import {cases as edges} from './f5/step-remap.mjs';
import {cases as profiles} from './f5/assembly-cad.mjs';
import {cases as holes} from './f5/assembly-drill.mjs';

// Match the existing JSON contract on both sides (JSON.stringify(-0) is "0").
const normalize=value=>JSON.parse(JSON.stringify(value,(_,v)=>{
 if(typeof v==='number')assert(Number.isFinite(v));
 return v;
}));
const evidence=JSON.parse(readFileSync('docs/migracao-rust/inventario/fe9df17/F5-PAINEIS-DADOS.json','utf8'));
const root=resolve('artifacts/131/f5-worker-03');
const url='http://127.0.0.1:18454';
const files=new Map([['/',['text/html','<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh}</style>']]]);
for(const [name,type] of [['operation_web.js','text/javascript'],['operation_web_bg.wasm','application/wasm']]){
 const bytes=readFileSync(resolve(root,name));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),evidence.artifacts[name]);
 files.set('/'+name,[type,bytes]);
}
const targets=[
 'step-remap-plate','step-remap-all','step-remap-repeat','step-remap-oriented-quarter','step-remap-oriented-free',
 'assembly-cad-circle','assembly-cad-wire','assembly-cad-rounded','assembly-cad-mixed','assembly-cad-mixed-bad-line',
 'assembly-cad-ambiguous','assembly-cad-partial','assembly-cad-rotation-change','assembly-cad-keep-review',
 'assembly-drill-i1-drill','assembly-drill-i2-tap','assembly-drill-i1-screwSeat','assembly-drill-i2-thread','assembly-drill-i1-bore'
];
const rows=[...await edges(),...await profiles(),...await holes()].filter(row=>targets.includes(row.id));
assert.equal(rows.length,targets.length);
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
const digest=createHash('sha256');
let events=0;
let reviews=0;
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1180,height:820}});
 await context.route('**/*',route=>{
  const u=new URL(route.request().url());
  const asset=u.origin===url&&files.get(u.pathname);
  if(!asset)return route.abort();
  return route.fulfill({contentType:asset[0],body:asset[1]});
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.evaluate(async()=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.View=mod.BrowserOperation;
 });
 const tick=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
 for(const {id,input} of rows){
  const initial=requestFrom(input);
  const {action}=input;
  await page.evaluate(async initial=>{
   const canvas=document.createElement('canvas');
   document.body.replaceChildren(canvas);
   globalThis.view=new globalThis.View(new TextEncoder().encode(JSON.stringify(initial)),'pt',undefined,3);
   await globalThis.view.start(canvas);
  },initial);
  let state=updated(initial,initial.layout);
  const verify=async key=>{
   const error=await page.evaluate(()=>globalThis.view.error());
   assert.equal(error,'',id+'.'+key);
   const raw=await page.evaluate(()=>new TextDecoder().decode(globalThis.view.output()));
   const expected=normalize(state);
   assert.deepEqual(normalize(JSON.parse(raw)),expected,id+'.'+key);
   digest.update(JSON.stringify({id,key,expected}));
  };
  const edit=async(key,layout,value=undefined)=>{
   const [x,y]=await page.evaluate(key=>Array.from(globalThis.view.action(key)),key);
   assert(x>=0&&x<1180&&y>=0&&y<820,id+'.'+key);
   await page.mouse.click(x,y);
   if(value!==undefined){
    await page.keyboard.press('Control+a');
    await page.keyboard.insertText(String(value));
    await tick();
    await page.keyboard.press('Tab');
   }
   await tick();
   await tick();
   // sameSource in assembly-cam.js compares the actual mesh object. Only
   // the edited instance changes on a drag, not the imported source.
   state=updated(state,layout);
   await verify(key);
   events++;
  };
  try{
   await page.waitForFunction(()=>globalThis.view.action('asm-name').length>0);
   await verify('initial');
   if(state.layout.selectedId!==action.id){
    await edit('asm-select-'+action.id,{...state.layout,selectedId:action.id});
   }
   if(action.kind==='rotate'){
    assert.deepEqual(action.rotation,[0,0,90]);
    await edit('asm-turn-2-90',rotateInstance(state.layout,action.id,action.rotation));
   }else{
    assert.equal(action.kind,'move');
    for(const [axis,target] of action.position.entries()){
     const layout={...state.layout,instances:structuredClone(state.layout.instances)};
     const item=layout.instances.find(v=>v.id===action.id);
     if(item.position[axis]===target)continue;
     item.position[axis]=target;
     await edit('asm-min-'+axis,validateAssembly(layout),target);
    }
   }
   if(state.draft.needsAreaReview)reviews++;
   assert.equal(state.operations[0].result,null,id);
  }finally{
   await page.evaluate(()=>{
    globalThis.view.stop();
    globalThis.view.free();
   });
  }
 }
 assert.deepEqual(errors,[]);
 assert.deepEqual([rows.length,events,reviews],[19,38,9]);
 const sha256=digest.digest('hex');
 assert.equal(sha256,'3a32ad435255c4698dee4e27871910565d6dba00679a7866d8d56fa4856d9078');
 console.log(JSON.stringify({cases:rows.length,events,reviews,sha256,edge:browser.version()}));
}finally{
 await browser.close();
}
