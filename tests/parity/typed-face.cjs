// F0. Record trusted diameter input independently of the untouched initial command.
// No persistence, simulation or NC. All pages belong to disposable offline contexts.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const bundle=hash(fs.readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const script=fs.readFileSync(__filename,'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n');
assert.equal(script,script.trimEnd()+'\n');
const stages={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const root=resolve('artifacts/131'),out=join(root,'typed-face'),dir=join(out,'reference');
const {references}=require('./default-check.cjs');
const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};
// Same passive Worker boundary and scalar representation as face-command.mjs.
function monitor(){
 const api=Worker.prototype;
 const post=api.postMessage;
 const capture={calls:[],events:[],errors:[]};
 Object.defineProperty(window,'__faceCommand131',{value:capture});
 const onClick=e=>{
  if(!e.target.closest('#generate'))return;
  try{
   capture.events.push({trusted:e.isTrusted,editor:structuredClone(readParameters()),editingId,
    selectedMachine:structuredClone(selectedMachine),post:selectedPostProcessor,
    auth:{projectIOBusy,rotationPending,draftNeedsAreaReview},
    prior:entries.map(entry=>({id:entry.id,parameters:structuredClone(entry.parameters)}))});
  }catch(err){capture.errors.push(String(err));}
 };
 document.addEventListener('click',onClick,true);
 api.postMessage=function(...args){
  const sent=args[0];
  if(sent?.p?.operation==='face'&&!sent.task){
   try{
    const item={request:structuredClone(sent)};
    capture.calls.push(item);
    this.addEventListener('message',e=>{
     if(e.data?.progress||!e.data?.result&&!e.data?.error)return;
     try{item.reply=structuredClone(e.data);}catch(err){capture.errors.push(String(err));}
    },{capture:true});
   }catch(err){capture.errors.push(String(err));}
  }
  return Reflect.apply(post,this,args);
 };
 capture.stop=()=>{
  api.postMessage=post;
  document.removeEventListener('click',onClick,true);
 };
}

// Preserve values that would be dropped or silently coerced by normal JSON.
function pack(value){
 if(value===undefined)return {$scalar:'undefined'};
 if(typeof value==='number'&&!Number.isFinite(value))return {$scalar:String(value)};
 if(Object.is(value,-0))return {$scalar:'-0'};
 if(ArrayBuffer.isView(value))return {$array:value.constructor.name,values:Array.from(value,pack)};
 if(Array.isArray(value))return value.map(pack);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,pack(value[k])]));
 return value;
}

function snapshot(){
 const $=key=>document.getElementById(key);
 const controls={};
 for(const key of ['diameter','flutes','feed','feedPerTooth','rpm','generate','save-operation']){
  const el=$(key),r=el.getBoundingClientRect();
  const center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  controls[key]={box:[r.x,r.y,r.width,r.height],hit:center===el||el.contains(center),
   disabled:el.disabled,type:el.type,value:el.value};
 }
 return {controls,offline:!navigator.onLine,viewport:[innerWidth,innerHeight,devicePixelRatio],
  focus:document.activeElement.id,operation,editingId,editingDirty,draftPending,projectDirty,
  revision:projectRevision,worker:!!worker,hasResult:!!result,selectedOperationId,nextOperationId,
  message:$('status').textContent,total:$('machining-estimate').textContent,sim:!!simActive,
  linked:!!projectFileHandle,auto:projectAutosaveEnabled,edits:window.__field131,
  rows:entries.map(e=>[e.id,e.selected,!!e.result]),raw:serializeProject(captureProjectState())};
}

async function run(browser,mode,kind){
 const ref=references(mode),[width,height]=stages[mode],touch=mode!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={mode,kind,width,height,touch,errors:[],blocked:0,stages:[]};
 report.runs.push(run);
 try{
  await context.route(/^https?:/i,r=>{run.blocked++;return r.abort()});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>run.errors.push(e.name));
  page.on('filechooser',()=>run.errors.push('filechooser'));
  page.on('download',d=>{run.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{run.errors.push('dialog');void d.dismiss()});
  await page.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker});
  const hit=q=>touch?page.locator(q).first().tap():page.locator(q).first().click();
  async function capture(stage){
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))});
   const data=await page.evaluate(snapshot);
   assert.deepEqual(data.viewport,[width,height,1]);
   assert.deepEqual([data.offline,data.linked,data.auto,data.sim,data.worker],[true,false,false,false,false]);
   const {raw,...info}=data;
   const name=[mode,kind,stage].join('-'),doc=JSON.parse(raw);
   const png=await page.screenshot(probe?{}:{path:join(dir,name+'.png'),animations:'disabled'});
   const row={stage,...info,name,png:hash(png),bytes:Buffer.byteLength(raw),document:hash(raw),tool:doc.tools[0]?.name};
   if(!probe)fs.writeFileSync(join(dir,name+'.ofcam'),raw,{flag:'wx'});
   run.stages.push(row);
   if(probe)console.log(stage,row.focus,row.draftPending,row.editingDirty,row.revision,row.controls['save-operation'].disabled,
    row.controls.generate.box,row.message,row.tool,row.document.slice(0,12),row.edits);
   return row;
  }
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await page.evaluate('window.__packFace131 = ('+pack.toString()+'); void 0');
  await page.evaluate(monitor);
  await page.evaluate(()=>{
   window.__field131=[];
   for(const type of ['input','change'])document.addEventListener(type,e=>{
    if(e.target.id==='diameter')window.__field131.push([type,e.isTrusted,e.target.type,e.target.value]);
   },true);
  });
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  const tool=await capture('tool');
  assert.equal(tool.document,ref.tool.meta.document.hash);
  async function typeDiameter(text,stage){
   await hit('#diameter');
   await page.keyboard.press('Control+a');
   await page.keyboard.type(text,{delay:42});
   await page.keyboard.press('Tab');
   return capture(stage);
  }
  if(kind==='return'){
   const mid=await typeDiameter('6,5','intermediate');
   assert.deepEqual([mid.focus,mid.draftPending,mid.controls['save-operation'].disabled,mid.controls.diameter.value],
    ['flutes',true,false,'6.5']);
   assert.notEqual(mid.document,tool.document);
  }
  const edited=await typeDiameter('4','edited');
  assert.ok(edited.edits.some(([type,trusted,,value])=>type==='input'&&trusted&&value==='4'));
  assert.equal(edited.focus,'flutes');
  assert.equal(edited.controls.diameter.value,'4');
  assert.deepEqual([edited.draftPending,edited.controls['save-operation'].disabled,edited.document,edited.controls.generate.box],
   [false,true,tool.document,ref.generate]);
  assert.deepEqual([edited.revision,edited.editingDirty],[kind==='same'?0:4,false]);
  await hit('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  const draft=await capture('draft');
  const trace=await page.evaluate(()=>{
   const c=window.__faceCommand131;
   return window.__packFace131({clicks:c.events.map(e=>e.trusted),calls:c.calls,errors:c.errors,app:result});
  });
  assert.deepEqual(trace.clicks,[true]);assert.deepEqual(trace.errors,[]);assert.equal(trace.calls.length,1);
  const {request,reply}=trace.calls[0];
  assert.deepEqual(request.p,ref.draft.data.worker.request.p);
  assert.deepEqual(reply.result,ref.draft.data.worker.reply.result);
  assert.deepEqual(trace.app,reply.result);
  assert.deepEqual(reply.estimate,ref.draft.data.worker.reply.estimate);
  assert.deepEqual(reply.preview.ticket,request.preview);
  const geometry=({ticket,...data})=>data;
  assert.deepEqual(geometry(reply.preview),geometry(ref.draft.data.worker.reply.preview));
  run.worker=hash(JSON.stringify(trace));
  if(!probe)fs.writeFileSync(join(dir,mode+'-'+kind+'-worker.json'),JSON.stringify(trace),{flag:'wx'});
  await hit('#save-operation');
  await page.locator('.program-row[data-state=ready]').first().waitFor({state:'attached'});
  const saved=await capture('saved');
  assert.deepEqual(saved.rows,[[1,true,true]]);
  assert.deepEqual([saved.selectedOperationId,saved.nextOperationId],[1,2]);
  assert.equal(draft.document,ref.draft.meta.document.hash);
  assert.equal(saved.document,ref.saved.meta.document.hash);
  for(const [sample,original] of [[draft,ref.draft],[saved,ref.saved]]) {
   assert.deepEqual([sample.message,sample.total],[original.meta.message,original.meta.total]);
  }
  assert.deepEqual(draft.controls['save-operation'].box,ref.add);
  assert.deepEqual(run.errors,[]);assert.equal(run.blocked,0);
  await page.evaluate(()=>window.__faceCommand131.stop());
  run.passed=true;
  console.log(mode,kind,run.stages.length);
 }finally{await context.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of probe?['classic']:Object.keys(stages))for(const kind of ['same','return'])await run(browser,mode,kind);
 }finally{
  await browser.close();
  if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1});
