// @ts-check
// Public frozen portable entry. The test opens a self-contained synthetic
// project offline. Only the app's projected coordinates are read for clicks.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {photoBlock} from '../../src/images/photo-vcarve.js';
import {serializeProject} from '../../src/projects/project.js';
import {createAssembly,patternInstances} from '../../src/assembly/assembly.js';

import {projected} from './f5/step-canvas-panel.mjs';

// Check the rendered surface, not just the selected IDs. A fixed projection
// must repaint the target mask when the same piece is toggled twice.
async function panel(context,request,sequence){
 const dir=process.env.OFICINA_F5_PANEL;
 assert(dir);
 const origin='http://127.0.0.1:18453';
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(String(error)));
 await page.route('**/*',route=>{
  const {origin:site,pathname}=new URL(route.request().url());
  if(site!==origin)return route.abort();
  if(pathname==='/')return route.fulfill({contentType:'text/html',body:
   '<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>'});
  if(!['/operation_web.js','/operation_web_bg.wasm'].includes(pathname))return route.abort();
  return route.fulfill({body:readFileSync(resolve(dir,pathname.slice(1))),
   contentType:pathname.endsWith('.js')?'text/javascript':'application/wasm'});
 });
 await page.goto(origin);
 await page.evaluate(async request=>{
  const mod=await import('/operation_web.js');
  await mod.default();
  globalThis.app=new mod.BrowserOperation(new TextEncoder().encode(JSON.stringify(request)),'pt',undefined,3);
  await globalThis.app.start(document.querySelector('canvas'));
 },request);
 const settle=()=>page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(()=>end(true)))));
 const action=id=>page.evaluate(key=>Array.from(globalThis.app.action(key)),id);
 for(const id of ['asm-target-title','asm-pick-parts','topview']){
  await page.waitForFunction(key=>globalThis.app.action(key).length===2,id,{timeout:5000});
  const [x,y]=await action(id);
  await page.mouse.click(x,y);
  await settle();
 }
 const point=async x=>{
  const [l,t]=await action('step-canvas-min');
  const [r,b]=await action('step-canvas-max');
  const [u,v,w,d]=projected(request.layout,request.draft.parameters,[x,30,-15]);
  const scale=Math.min((r-l-80)/w,(b-t-65)/d);
  return [(l+r)/2+u*scale,(t+b)/2+v*scale];
 };
 const sample=async x=>{
  const [u,v]=await point(x);
  const clip={x:Math.floor(u)-2,y:Math.floor(v)-2,width:5,height:5};
  const bytes=await page.screenshot({clip});
  return page.evaluate(async data=>{
   const image=await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/png'}));
   const ctx=new OffscreenCanvas(5,5).getContext('2d');
   ctx.drawImage(image,0,0);
   const pixels=ctx.getImageData(0,0,5,5).data;
   let marked=0;
   for(let i=0;i<pixels.length;i+=4){
    if(pixels[i]>pixels[i+1]+5&&pixels[i+2]>pixels[i+1]+5)marked++;
   }
   return marked;
  },Array.from(bytes));
 };
 const mask=async()=>[await sample(20),await sample(90)];
 const first=await mask();
 assert(first[0]>first[1],JSON.stringify(first));
 for(const {x,ids} of sequence){
  const [u,v]=await point(x);
  await page.mouse.click(u,v);
  await settle();
  const output=await page.evaluate(()=>JSON.parse(new TextDecoder().decode(globalThis.app.output())));
  assert.deepEqual(output.draft.parameters.assemblyIds,ids);
  assert.equal(output.layout.selectedId,'i1');
  const marks=await mask();
  assert.deepEqual(marks.map(n=>n>12),['i1','i2'].map(id=>ids.includes(id)),JSON.stringify(marks));
 }
 await page.keyboard.press('Escape');
 await settle();
 assert.deepEqual(await action('step-canvas-min'),[]);
 assert.deepEqual(await action('calculate'),[]);
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>{globalThis.app.stop();globalThis.app.free()});
 return first;
}

const {chromium}=createRequire(import.meta.url)('playwright-core');
const app=resolve('portable-output/Oficina-CAM.html');
const hash=createHash('sha256').update(readFileSync(app)).digest('hex');
assert.equal(hash,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
const model=photoBlock(50,40,8);
const source={key:'stl-1',name:'A.stl',size:684,lastModified:42};
const base=createAssembly({model,name:'A',source,size:[160,85,25],position:[10,20,2]});
const layout=patternInstances(base,'i1',{columns:2,rows:1,gapX:20});
const raw=serializeProject({name:'F5',modelName:source.name,originalModel:model,source,assembly:layout,
 setup:{marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock'},tools:[],operations:[],
 draft:{name:'F5',toolNumber:2,parameters:{operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0,1]}}});
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try{
 const context=await browser.newContext({viewport:{width:1180,height:820},locale:'pt-BR',deviceScaleFactor:1,
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.setDefaultTimeout(7000);
 await page.addInitScript(()=>{delete window.showOpenFilePicker;});
 await page.goto(pathToFileURL(app).href);
 const [file]=await Promise.all([page.waitForEvent('filechooser'),page.click('#startup-open')]);
 await file.setFiles({name:'F5.ofcam',mimeType:'application/json',buffer:Buffer.from(raw)});
 await page.waitForFunction(()=>document.body.classList.contains('has-assembly'));
 await page.click('#workbench-operations [data-cam-help="drill"]');
 await page.click('#tab-area');
 const snapshot=await page.evaluate(()=>({layout:assembly,draft:{parameters:readParameters()}}));
 const sequence=[];
 const button=page.locator('#asm-pick-parts');
 const read=()=>page.locator('#asm-target-list input:checked').evaluateAll(nodes=>nodes.map(n=>n.dataset.targetId));
 assert.deepEqual(await read(),['i1']);
 await button.click();
 await page.click('#topview');
 const check=async(x,ids)=>{
  const [u,v]=await page.evaluate(x=>{
   const [a,b]=faceProjection([x,30,-15]);
   const r=document.getElementById('view').getBoundingClientRect();
   return [r.left+a,r.top+b];
  },x);
  await page.mouse.click(u,v);
  assert.deepEqual(await read(),ids);
  sequence.push({x,ids});
  assert.equal(await button.getAttribute('aria-pressed'),'true');
 };
 await check(90,['i1','i2']);
 await check(70,['i1','i2']);
 await check(20,['i2']);
 await check(90,[]);
 await page.keyboard.press('Escape');
 assert.equal(await button.getAttribute('aria-pressed'),'false');
 assert.deepEqual(await read(),[]);
 assert.deepEqual(errors,[]);
 const active=await page.evaluate(()=>assembly.selectedId);
 assert.equal(active,'i1');
 const mask=await panel(context,{probe:'instances',...snapshot,operations:[]},sequence);
 console.log(JSON.stringify({hash,active,clicks:sequence.length,escape:true,mask}));
}finally{await browser.close()}
