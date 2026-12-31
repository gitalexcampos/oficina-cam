// F0. Built-in XYZ only. Click Calculate and Add without changing or focusing any field.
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
const root=resolve('artifacts/131'),out=join(root,'default-face'),dir=join(out,'reference');
const prior=join(root,'face-command/reference');
const priorReport=fs.readFileSync(join(prior,'report.json'));
assert.equal(hash(priorReport),'7bf91abad927dfb781974f51c9483502e71063c3cc22f3a34e02ead5f5948859');
const baseline=JSON.parse(priorReport);
assert.equal(baseline.sha,sha);assert.equal(baseline.bundle,bundle);
const report={sha,bundle,script:hash(script),prior:hash(priorReport),node:process.version,runs:[]};
const digest=v=>hash(JSON.stringify(v));
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
function write(base,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 fs.writeFileSync(join(dir,base+'.json'),bytes);
 return hash(bytes);
}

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

function observe(){
 const trace={actions:[],edits:[],focus:[]};
 Object.defineProperty(window,'__untouched131',{value:trace});
 document.addEventListener('click',event=>{
  const target=event.target.closest('button');
  if(!target)return;
  trace.actions.push({id:target.id,help:target.dataset.camHelp,trusted:event.isTrusted,
   pointer:event.pointerType,point:[event.clientX,event.clientY]});
 },true);
 for(const type of ['input','change','focusin'])document.addEventListener(type,event=>{
  const el=event.target;
  if(!el.matches('input,select,textarea'))return;
  (type==='focusin'?trace.focus:trace.edits).push({type,id:el.id,trusted:event.isTrusted});
 },true);
}
function snapshot(stage){
 const get=id=>document.getElementById(id),c=window.__faceCommand131;
 const box=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
 const controls={};
 for(const id of ['tab-tool','diameter','flutes','feed','feedPerTooth','rpm','generate','save-operation',
  'calculation-status','status','machining-estimate','program-summary','view']){
  const el=get(id);
  if(!el)continue;
  const [x,y,w,h]=box(el);
  controls[id]={box:[x,y,w,h],visible:el.checkVisibility({visibilityProperty:true}),disabled:el.disabled,
   hit:!!w&&!!h&&el.contains(document.elementFromPoint(x+w/2,y+h/2)),type:el.type,raw:el.localName==='input'
    ?Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el):undefined,
   value:el.value,text:el.innerText,title:el.title,hidden:el.hidden,aria:el.getAttribute('aria-label')};
 }
 const v=camWorkspace.getViewState(),e=entries[0],trace=window.__untouched131;
 const ui={focus:document.activeElement.id,focusClass:document.activeElement.className,stats:['passes','points'].map(id=>get(id).textContent),
  status:get('calculation-status').dataset.kind,message:get('status').textContent,editingId,editingDirty,
  codeDisabled:get('code').disabled,exportDisabled:get('export').disabled,
  rows:[...document.querySelectorAll('.program-row')].map(el=>el.dataset.state)};
 const state={viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,offline:!navigator.onLine,lang:document.documentElement.lang,
  locale:navigator.language,layout:document.body.className,dock:document.body.dataset.dock,panel:v.panel,tab:v.tab,
  operation,draftPending,selectedOperationId,nextOperationId,worker:!!worker,hasResult:!!result,
  revision:projectRevision,dirty:projectDirty,file:!!projectFileHandle,auto:projectAutosaveEnabled,sim:!!simActive,
  entries:entries.length,showPath:get('showpath').checked,camera:{yaw,pitch,roll,panX,panY,zoom},frame:cameraFrame};
 const data={ui,state,controls,trace,observed:{clicks:c.events.length,calls:c.calls.length,errors:c.errors}};
 if(stage!=='face'){
  const raw=serializeProject(captureProjectState());
  data.document={raw};
 }
 if(stage==='draft')Object.assign(data,window.__packFace131({click:c.events[0],worker:c.calls[0]??null,appResult:result,errors:c.errors}));
 if(stage==='saved')Object.assign(data,window.__packFace131({editingId,editingDirty,id:e.id,count:entries.length,
  parameters:e.parameters,result:e.result,selected:e.selected}));
 return data;
}
function differences(a,b){
 return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
}
async function run(browser,variant){
 const [width,height]=stages[variant],touch=variant!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,width,height,touch,errors:[],blocked:0,stages:[]};
 report.runs.push(run);
 try{
  await context.route(/^https?:/i,r=>{run.blocked++;return r.abort();});
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>run.errors.push(e.name));
  page.on('filechooser',()=>run.errors.push('filechooser'));
  page.on('download',d=>{run.errors.push('download');void d.cancel();});
  page.on('dialog',d=>{run.errors.push('dialog');void d.dismiss();});
  await page.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
  const hit=async selector=>{
   const b=page.locator(selector).first();
   if(touch)await b.tap();else await b.click();
  };
  async function capture(stage){
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
   const base=variant+'-'+stage;
   const data=await page.evaluate(snapshot,stage);
   const png=hash(await page.screenshot({path:join(dir,base+'.png'),animations:'disabled'}));
   const row={stage,png,focus:data.ui.focus,status:data.ui.status,stats:data.ui.stats,rows:data.ui.rows,
    message:data.ui.message,total:data.controls['machining-estimate'].text};
   if(data.document){
    const text=data.document.raw,doc=JSON.parse(text);
    row.document={bytes:Buffer.byteLength(text),hash:hash(text),version:doc.version,title:doc.name,
     operations:doc.operations.map(op=>({id:op.id,selected:op.selected,diameter:op.parameters.diameter,
      hasPaths:Object.hasOwn(op,'paths'),hasResult:Object.hasOwn(op,'result')}))};
    Object.assign(data.document,row.document);
   }
   row.json=write(base,{sha,bundle,variant,stage,png,...data});
   run.stages.push(row);
   console.log(base,row.focus,row.stats,row.total,row.document?.hash,data.observed);
   assert.deepEqual([data.state.offline,data.state.dpr,data.state.viewport,data.state.locale],[true,1,[width,height],'pt-BR']);
   assert.deepEqual([data.state.sim,data.state.file,data.state.auto],[false,false,false]);
   assert.deepEqual(data.observed.errors,[]);
   assert.deepEqual(data.trace.edits.filter(e=>e.trusted),[]);
   assert.ok(!data.trace.focus.some(e=>e.id==='diameter'));
   return data;
  }
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await page.evaluate('window.__packFace131 = ('+pack.toString()+'); void 0');
  await page.evaluate(monitor);
  await page.evaluate(observe);
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  const face=await capture('face');
  assert.equal(face.state.operation,'face');
  await hit('#tab-tool');
  const tool=await capture('tool');
  assert.deepEqual([tool.controls.diameter.raw,tool.controls.diameter.value,tool.state.entries,tool.state.hasResult],
   ['4','4',0,false]);
  assert.equal(tool.document.hash,'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08');
  assert.equal(tool.controls.generate.disabled,false);
  if(!touch){
   const control=fs.readFileSync(join(root,'classic-dpi/reference/control-100.png'));
   assert.equal(hash(control),'ffd3ae970f6f635d3844bea8578e3c40809c3e1c970396b24d42f84fc4c7d890');
   run.matchesControl=hash(control)===run.stages.at(-1).png;
  }
  await hit('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  const draft=await capture('draft');
  assert.equal(draft.ui.status,'success');
  assert.equal(draft.click.trusted,true);
  assert.deepEqual([draft.observed.clicks,draft.observed.calls],[1,1]);
  const {request,reply}=draft.worker;
  assert.equal(request.p.diameter,4);
  assert.deepEqual(reply.result,draft.appResult);
  assert.equal(draft.controls['save-operation'].disabled,false);
  const op=reply.result,row=run.stages.at(-1);
  Object.assign(row,{resolved:digest(request.p),request:digest(request),result:digest(op),paths:digest(op.paths),
   tool:op.p.diameter,first:op.paths[0][0],last:op.paths.at(-1).at(-1),rowsOfPaths:op.paths.length,
   points:op.paths.reduce((n,p)=>n+p.length,0),preview:reply.preview?{hash:digest(reply.preview),count:reply.preview.count,
    motionCount:reply.preview.motionCount,simplified:reply.preview.simplified}:null,
   estimate:reply.estimate?{hash:digest(reply.estimate),duration:reply.estimate.duration,post:reply.estimate.post}:null});
  const priorDraft=JSON.parse(fs.readFileSync(join(prior,variant+'-draft.json')));
  const priorEntry=baseline.runs.find(r=>r.variant===variant).stages.find(s=>s.stage==='draft');
  assert.equal(digest(priorDraft.worker.request.p),priorEntry.resolved);
  assert.equal(digest(priorDraft.worker.reply.result),priorEntry.result);
  run.changedFrom65={request:differences(priorDraft.worker.request,request),parameters:differences(priorDraft.worker.request.p,request.p),
   result:differences(priorDraft.worker.reply.result,op),preview:differences(priorDraft.worker.reply.preview||{},reply.preview||{}),
   estimate:differences(priorDraft.worker.reply.estimate||{},reply.estimate||{})};
  await hit('#save-operation');
  await page.locator('.program-row[data-state=ready]').first().waitFor({state:'attached'});
  const saved=await capture('saved');
  assert.deepEqual([saved.id,saved.count,saved.selected,saved.state.selectedOperationId,saved.parameters.diameter],[1,1,true,1,4]);
  assert.deepEqual(saved.result,op);
  assert.deepEqual(saved.ui.rows,['ready']);
  assert.deepEqual(saved.trace.actions.filter(e=>e.trusted).slice(-3).map(e=>e.id),['tab-tool','generate','save-operation']);
  assert.deepEqual([saved.observed.clicks,saved.observed.calls],[1,1]);
  assert.equal(saved.document.operations.length,1);
  assert.deepEqual([saved.document.operations[0].hasPaths,saved.document.operations[0].hasResult],[false,false]);
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
  await page.evaluate(()=>window.__faceCommand131.stop());
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,220);
  console.error(variant,e.stack?.slice(0,460));
  process.exitCode=1;
 }finally{await context.close();write('report',report);}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  assert.equal(report.browser,baseline.browser);
  for(const variant of Object.keys(stages))await run(browser,variant);
  console.log('report',write('report',report));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
