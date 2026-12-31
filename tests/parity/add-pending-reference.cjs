// F0, pending Faceamento #save-operation. Real offline page, isolated example, no project writes or export.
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
const label=process.argv[2]||'measured';
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const out=resolve('artifacts/131/add-pending-reference');
const dir=join(out,label);
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
const write=(name,contents)=>{
 const bytes=Buffer.from(JSON.stringify(contents,null,2)+'\n');
 fs.writeFileSync(join(dir,name+'.json'),bytes);
 return hash(bytes);
};
const valid=fs.readFileSync('artifacts/131/validity/measured/report.json');
const prior=JSON.parse(valid);
assert.equal(hash(valid),'4dfbc4ffc5c6f9171bcf0d015c70972a46ad8f71a3eb17f8cea860f9081d40b7');
const ready=fs.readFileSync('artifacts/131/add-reference/measured/report.json');
assert.equal(hash(ready),'e26d16d179f22c9349ed0d82a40d803e2a4ec11cccbc3c67031a36be6db43b89');
assert.equal(prior.sha,sha);
assert.equal(prior.bundle,bundle);
const report={sha,bundle,script:hash(script),validityReport:hash(valid),readyReport:hash(ready),node:process.version,runs:[]};

// All project data stay inside this disposable page. Only structural fields, counts and hashes leave.
async function inspectDocument(){
 const shape=d=>({
  draft:{pending:d.draft?.pending,editingId:d.draft?.editingId,editingDirty:d.draft?.editingDirty,
   diameter:d.draft?.parameters?.diameter,operation:d.draft?.parameters?.operation},
  operations:d.operations?.map(op=>({id:op.id,selected:op.selected,toolNumber:op.toolNumber,
   diameter:op.parameters?.diameter,operation:op.parameters?.operation,hasResult:Object.hasOwn(op,'result'),
   hasPaths:Object.hasOwn(op,'paths')})),
  tools:d.tools?.map(t=>({toolNumber:t.toolNumber,diameter:t.diameter})),showPath:d.view?.showPath
 });
 const output={};
 try{
  const state=captureProjectState();
  output.capture=shape(state);
  const raw=serializeProject(state),bytes=new TextEncoder().encode(raw);
  const doc=JSON.parse(raw);
  output.format=doc.format;output.version=doc.version;output.bytes=bytes.length;
  output.serialized=shape(doc);
  output.parsed=shape(parseProject(raw));
  output.hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
 }catch(error){output.error=error.message;}
 return output;
}
function observe(){

 const events=[];
 Object.defineProperty(window,'addEvents131',{value:events});
 for(const b of ['generate','save-operation'].map(id=>document.getElementById(id)))for(const type of ['pointerover','pointerdown','pointerup','pointercancel','focus','blur','click']){
  b.addEventListener(type,e=>events.push({target:b.id,type,trusted:e.isTrusted,pointer:e.pointerType,
   entries:entries.length,draftPending,hasResult:!!result,point:'clientX' in e?[e.clientX,e.clientY]:null,disabled:b.disabled,focus:document.activeElement.id,
   hover:b.matches(':hover'),active:b.matches(':active'),focusVisible:b.matches(':focus-visible')}),true);
 }
}
function measure(){
 const get=id=>document.getElementById(id);
 const b=get('save-operation');
 const rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const test=(x,y)=>document.elementFromPoint(x,y)?.closest('#save-operation')===b;
 const style=el=>{
  const s=getComputedStyle(el);
  const keys='display visibility pointerEvents position boxSizing flex alignItems justifyContent gridTemplateColumns gap overflowX overflowY minWidth minHeight maxHeight margin padding backgroundColor backgroundImage color opacity fontFamily fontSize fontWeight fontStyle lineHeight letterSpacing whiteSpace textAlign textTransform border borderRadius outline outlineOffset boxShadow textShadow filter cursor appearance transform transition'.split(' ');
  return Object.fromEntries(keys.map(k=>[k,s[k]]));
 };
 function node(el){
  if(!el)return null;
  const [x,y,w,h]=box(el);
  return {tag:el.localName,id:el.id,class:el.className,box:[x,y,w,h],css:style(el),
   scroll:[el.scrollLeft,el.scrollTop],scrollSize:[el.scrollWidth,el.scrollHeight],client:[el.clientWidth,el.clientHeight]};
 }
 const [x,y,w,h]=box(b),cx=x+w/2,cy=y+h/2;
 const labels=[];
 const walk=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);
 for(let text=walk.nextNode();text;text=walk.nextNode()){
  const bounds=(i,j)=>{
   const range=document.createRange();
   range.setStart(text,i);range.setEnd(text,j);
   return rect(range.getBoundingClientRect());
  };
  const value=text.nodeValue;
  labels.push({parent:text.parentElement.localName,text:value,full:bounds(0,value.length),
   trimmedRange:bounds(value.length-value.trimStart().length,value.trimEnd().length),
   css:style(text.parentElement)});
 }
 const ancestors=[];
 for(let a=b.parentElement;a&&a!==document.body;a=a.parentElement)ancestors.push(node(a));
 const inside=[0.1,0.5,0.9].flatMap(u=>[0.1,0.5,0.9].map(v=>test(x+w*u,y+h*v)));
 const summary=r=>r?{operation:r.p.operation,diameter:r.p.diameter,paths:r.paths}:null;
 const item=entries[0];
 const control=el=>el?{tag:el.localName,id:el.id,class:el.className,box:box(el),hidden:el.hidden,
  visible:el.checkVisibility({visibilityProperty:true}),disabled:el.disabled,checked:el.checked,
  text:el.innerText,label:el.getAttribute('aria-label'),pressed:el.getAttribute('aria-pressed'),
  value:el.localName==='input'||el.localName==='select'?el.value:undefined}:null;
 const controls={};
 for(const id of ['draft-title','operation-name','tool-number','operation-coolant','generate','save-operation',
  'discard-edit','program-empty','program-list','draft-list','draft-excluded','program-summary','simulate-program',
  'export-program','clear-program','status','calculation-status','limits-result','program-recalculate','demo','setup-locked','showpath']){
  controls[id]=control(get(id));
 }
 const active=document.activeElement,view=camWorkspace?.getViewState?.();
 const d=get('diameter');
 const validity=Object.fromEntries(['valid','badInput','rangeUnderflow','rangeOverflow','stepMismatch','valueMissing','customError'].map(k=>[k,d.validity[k]]));
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,
  layout:document.body.className,dock:document.body.dataset.dock,offline:!navigator.onLine,
  focus:document.activeElement.id,windowScroll:[scrollX,scrollY],
  button:{...node(b),innerText:b.innerText,markup:b.innerHTML,title:b.title,type:b.type,disabled:b.disabled,
   labels,aria:b.getAttribute('aria-label'),description:b.getAttribute('aria-describedby'),
   svg:b.querySelector('svg')?.outerHTML||null,generated:['::before','::after'].map(p=>getComputedStyle(b,p).content),
   center:[cx,cy],hitCenter:test(cx,cy),hitGrid:inside,
   hover:b.matches(':hover'),pressed:b.matches(':active'),focusVisible:b.matches(':focus-visible')},
  ancestors,grid:node(b.closest('.program-controls')),footer:node(b.closest('.operation-footer')),
  inspector:node(b.closest('.app-inspector')),sibling:node(get('generate')),
  diameter:{...node(get('diameter')),type:d.type,raw:Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(d),
   value:d.value,validity,validationMessage:d.validationMessage},events:[...window.addEvents131],
  rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),entries:entries.length,
  status:get('calculation-status').dataset.kind,message:get('status').textContent,
  stats:['passes','points'].map(id=>get(id).textContent),codeDisabled:get('code').disabled,
  exportDisabled:get('export').disabled,controls,result:summary(result),
  active:{tag:active.localName,id:active.id,class:active.className,box:box(active),operation:active.dataset.camHelp,
   label:active.getAttribute('aria-label'),text:active.localName==='button'?active.innerText:null},
  footChildren:[...b.closest('.operation-footer').children].map(control),
  tree:[...document.querySelectorAll('.program-row')].map(el=>({row:control(el),children:[...el.querySelectorAll('button,input')].map(control)})),
  state:{operation,draftPending,editingId,editingDirty,selectedOperationId,nextOperationId,
   worker:!!worker,cavityWorker:!!cavityWorker,rotationPending:!!rotationPending,recalculating:!!recalculationRun,
   projectAutosaveEnabled:!!projectAutosaveEnabled,projectHandle:!!projectFileHandle,
   panel:view?.panel,tab:view?.tab,simActive:!!simActive,simulationPanelOpen:!!simulationPanelOpen,view:box(get('view'))},
  entry:item?{id:item.id,selected:item.selected,name:item.name,toolNumber:item.toolNumber,coolant:item.coolant,
   diameter:item.parameters.diameter,operation:item.parameters.operation,result:summary(item.result)}:null};
}
async function platformFonts(session){
 const {root}=await session.send('DOM.getDocument');
 const fonts={};
 for(const selector of ['#save-operation','#generate','#discard-edit']){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector});
  if(nodeId)fonts[selector]=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
 }
 return fonts;
}
async function run(browser,variant,scenario){
 const input=scenario==='valid'?'6,5':'1/0';
 const [width,height]=stages[variant];
 const touch=variant!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,scenario,input,width,height,touch,errors:[],blocked:0,records:[]};
 report.runs.push(run);
 const page=await context.newPage();
 page.setDefaultTimeout(12000);
 await context.route(/^https?:/i,r=>{run.blocked++;return r.abort();});
 page.on('pageerror',e=>run.errors.push(e.name));
 page.on('dialog',d=>{run.errors.push('dialog');void d.dismiss();});
 page.on('download',d=>{run.errors.push('download');void d.cancel();});
 let session;
 const click=async selector=>{
  const el=page.locator(selector).first();
  if(touch)await el.tap();else await el.click();
 };
 const button=page.locator('#save-operation');
 async function capture(stage){
  await page.evaluate(async()=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  const record=await page.evaluate(measure);
  assert.deepEqual(record.viewport,[width,height]);
  assert.equal(record.dpr,1);
  assert.equal(record.lang,'pt');
  assert.ok(record.offline,'expected offline during capture');
  record.document=await page.evaluate(inspectDocument);
  assert.equal(record.state.projectHandle,false);
  for(const part of [record.result,record.entry?.result]){
   if(!part)continue;
   part.pathHash=hash(JSON.stringify(part.paths));
   part.rows=part.paths.length;
   part.points=part.paths.reduce((n,row)=>n+row.length,0);
   delete part.paths;
  }
  record.fonts=await platformFonts(session);
  const base=variant+'-'+scenario+'-'+stage;
  const png=await page.screenshot({path:join(dir,base+'.png')});
  record.png=hash(png);
  const [x,y,w,h]=record.button.box;
  const left=Math.max(0,Math.floor(x-5)),top=Math.max(0,Math.floor(y-5));
  const sw=Math.min(width,Math.ceil(x+w+5))-left,sh=Math.min(height,Math.ceil(y+h+5))-top;
  if(w>0&&h>0&&sw>0&&sh>0){
   record.clip={x:left,y:top,width:sw,height:sh};
   record.crop=hash(await page.screenshot({path:join(dir,base+'-button.png'),clip:record.clip}));
  }
  record.ariaSnapshot=await button.ariaSnapshot();
  const digest=write(base,{sha,bundle,variant,scenario,input,stage,...record});
  run.records.push({stage,digest,png:record.png,crop:record.crop,box:record.button.box,
   disabled:record.button.disabled,entries:record.entries,focus:record.focus,hit:record.button.hitCenter,pressed:record.button.pressed,
   hover:record.button.hover,focusVisible:record.button.focusVisible,stats:record.stats});
  console.log(base,record.button.box,record.button.hitCenter,record.focus,record.stats);
  return record;
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await click('.touch-ops .touch-trigger');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');
  await click('#diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type(input);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>navigator.onLine),false,'expected offline before font inspection');
  session=await context.newCDPSession(page);
  await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  await page.evaluate(observe);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'flutes');
  const before=await capture('before');
  assert.equal(before.focus,'flutes');
  assert.equal(before.result,null);
  assert.ok(before.state.draftPending);
  assert.equal(before.button.disabled,false);
  assert.equal(before.entries,0);
  assert.equal(before.state.projectAutosaveEnabled,false);
  assert.ok(before.button.hitCenter);
  const expected=scenario==='valid'?'artifacts/131/add-reference/measured/'+variant+'-before.png':
   'artifacts/131/validity/measured/'+variant+'-division-tab.png';
  run.reference=hash(fs.readFileSync(expected));
  run.matchBefore=run.reference===before.png;
  if(scenario==='valid')assert.equal(before.diameter.value,'6.5');
  else{
   assert.equal(before.diameter.raw,'1/0');
   assert.equal(before.diameter.value,'NaN');
   assert.equal(before.diameter.validity.customError,true);
  }
  await click('#save-operation');
  const after=await capture('after');
  const clicks=after.events.filter(e=>e.type==='click');
  assert.deepEqual(clicks.map(e=>e.target),['save-operation']);
  assert.ok(clicks.every(e=>e.trusted));
  assert.equal(after.result,null);
  assert.equal(after.state.projectAutosaveEnabled,false);
  assert.equal(after.state.worker,false);
  assert.ok(after.codeDisabled&&after.exportDisabled);
  run.transition={rows:after.rows,status:after.status,message:after.message,entry:after.entry,focus:after.active,
   draft:after.state.draftPending,document:after.document};
  console.log(variant,scenario,JSON.stringify(run.transition));
  if(scenario==='valid'){
   assert.equal(after.entries,1);assert.equal(after.entry.id,1);assert.equal(after.entry.selected,true);
   assert.equal(after.entry.diameter,6.5);assert.equal(after.entry.operation,'face');
   assert.equal(after.entry.result,null);
   assert.equal(after.state.selectedOperationId,1);assert.equal(after.state.draftPending,false);
   assert.equal(after.status,'success');
   assert.equal(after.document.parsed.operations.length,1);
   assert.equal(after.document.parsed.operations[0].diameter,6.5);
  }else{
   assert.equal(after.entries,0);assert.equal(after.entry,null);
   assert.equal(after.state.draftPending,true);assert.equal(after.status,'error');
  }
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,220);
  console.error(variant,e.stack?.slice(0,570));
  await page.screenshot({path:join(dir,variant+'-'+scenario+'-failure.png')}).catch(()=>{});
  process.exitCode=1;
 }finally{
  await context.close();
  write('report',report);
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  assert.equal(report.browser,prior.browser);
  for(const scenario of ['valid','division'])for(const variant of Object.keys(stages))await run(browser,variant,scenario);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
