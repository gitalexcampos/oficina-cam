// F0. A fresh, pre-focus Tool tab at native pixel sizes. No editing, calculation or project I/O.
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
const {PNG}=require(join(require('node:path').dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const root=resolve('artifacts/131'),dir=join(root,'classic-dpi/reference');
const read=name=>fs.readFileSync(join(root,'ref-classic',name));
const oldImage=read('03-tool.png'),oldJson=read('03-tool.json'),old=JSON.parse(oldJson);
assert.equal(hash(oldImage),'e202ba8d44801279afae0d16c18bfdf77d756e570a64551b06e2401b47c1ffe7');
assert.equal(hash(oldJson),'0158fce72c143a3685cca31afa1ccb49318a8dc0e3035f01f34dfbde446c18ee');
assert.equal(old.sha,sha);
assert.equal(old.dpr,1);
const report={sha,bundle,script:hash(script),node:process.version,previous:{json:hash(oldJson),png:hash(oldImage),focus:old.focus},runs:[]};
const controls={view:'#view',diameter:'#diameter',flutes:'#flutes',generate:'#generate',add:'#save-operation',
 tab:'#tab-tool',inspector:'.app-inspector',footer:'.operation-footer',viewport:'.viewport',status:'#status'};
fs.mkdirSync(join(root,'classic-dpi'),{recursive:true});
fs.mkdirSync(dir);
function write(file,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 fs.writeFileSync(join(dir,file+'.json'),bytes);
 return hash(bytes);
}
function measure(controls){
 const rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const style=el=>{
  const s=getComputedStyle(el);
  return Object.fromEntries(('display visibility pointerEvents position boxSizing flex flexDirection alignItems justifyContent gap overflowX overflowY minWidth minHeight margin padding backgroundColor backgroundImage color opacity fontFamily fontSize fontWeight fontStyle lineHeight letterSpacing whiteSpace textAlign textTransform border borderRadius outline outlineOffset boxShadow textShadow filter cursor appearance transform transition fill stroke strokeWidth writingMode transformOrigin overflowWrap borderTop borderBottom borderLeft borderRight zIndex').split(' ').map(k=>[k,s[k]]));
 };
 const get=id=>document.getElementById(id);
 const focus=document.activeElement;
 const nodes={};
 for(const [key,selector] of Object.entries(controls)){
  const el=document.querySelector(selector),r=box(el),[x,y,w,h]=r;
  const input=el.localName==='input',canvas=el.localName==='canvas';
  const raw=input?Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el):el.value;
  const hit=(u,v)=>!!w&&!!h&&el.contains(document.elementFromPoint(x+w*u,y+h*v));
  nodes[key]={id:el.id,tag:el.localName,class:el.className,box:r,deviceBox:r.map(v=>v*devicePixelRatio),
   buffer:canvas?[el.width,el.height]:undefined,css:style(el),scroll:[el.scrollLeft,el.scrollTop],
   size:[el.clientWidth,el.clientHeight,el.scrollWidth,el.scrollHeight],visible:el.checkVisibility({visibilityProperty:true}),
   label:el.getAttribute('aria-label')||el.title||el.labels?.[0]?.innerText||el.innerText,
   text:el.localName==='button'||key==='status'?el.innerText:undefined,
   ariaSelected:el.getAttribute('aria-selected'),focus:el===focus,hover:el.matches(':hover'),focusVisible:el.matches(':focus-visible'),
   hitGrid:[.1,.5,.9].flatMap(v=>[.1,.5,.9].map(u=>hit(u,v))),disabled:el.disabled,hidden:el.hidden,
   type:el.type,raw,canonical:el.value,initial:el.defaultValue,invalid:el.validationMessage,min:el.min,max:el.max,step:el.step};
  if(key==='inspector'||key==='viewport'||key==='footer')delete nodes[key].label;
 }
 const v=camWorkspace.getViewState();
 return {size:[innerWidth,innerHeight],dpr:devicePixelRatio,visualScale:visualViewport.scale,
  lang:document.documentElement.lang,locale:navigator.language,offline:!navigator.onLine,layout:document.body.className,
  focus:focus.id,focusEvents:window.__toolFocus131,rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),
  stats:['passes','points'].map(id=>get(id).textContent),status:get('calculation-status').textContent,
  state:{operation,entries:entries.length,selectedOperationId,editingId,editingDirty,draftPending,revision:projectRevision,
   hasResult:!!result,worker:!!worker,simulation:!!simActive,autosave:projectAutosaveEnabled,handle:!!projectFileHandle,
   panel:v.panel,tab:v.tab,modelSize:model.size,showPath:get('showpath').checked,showLimits:get('showlimits').checked},
  camera:{yaw,pitch,roll,panX,panY,zoom},frame:cameraFrame,nodes};
}
async function fonts(session){
 const {root}=await session.send('DOM.getDocument');
 const result={};
 for(const key of ['diameter','flutes','generate','add','tab','status']){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:controls[key]});
  const {fonts}=await session.send('CSS.getPlatformFontsForNode',{nodeId});
  result[key]={direct:fonts};
  if(!['diameter','flutes'].includes(key))continue;
  // UA shadow text is not necessarily attributed to the input element itself.
  const {node}=await session.send('DOM.describeNode',{nodeId,depth:-1,pierce:true});
  const ids=[];
  function visit(n){
   if(n.nodeType===1&&n.children?.some(c=>c.nodeType===3))ids.push(n.backendNodeId);
   for(const child of n.children||[])visit(child);
  }
  for(const shadow of node.shadowRoots||[])visit(shadow);
  if(ids.length){
   const {nodeIds}=await session.send('DOM.pushNodesByBackendIdsToFrontend',{backendNodeIds:ids});
   result[key].shadow=[];
   for(const id of nodeIds)if(id)result[key].shadow.push(...(await session.send('CSS.getPlatformFontsForNode',{nodeId:id})).fonts);
  }
 }
 return result;
}
async function run(browser,name,dpr){
 const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:false,locale:'pt-BR',
  deviceScaleFactor:dpr,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const entry={name,dpr,errors:[],blocked:0};
 report.runs.push(entry);
 try{
  await context.route(/^https?:/i,r=>{entry.blocked++;return r.abort();});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>entry.errors.push(e.name));
  page.on('filechooser',()=>entry.errors.push('filechooser'));
  page.on('download',d=>{entry.errors.push('download');void d.cancel();});
  page.on('dialog',d=>{entry.errors.push('dialog');void d.dismiss();});
  await page.addInitScript(()=>{
   delete window.showSaveFilePicker;delete window.showOpenFilePicker;
   const events=[];
   Object.defineProperty(window,'__toolFocus131',{value:events});
   document.addEventListener('focusin',e=>events.push({id:e.target.id,tag:e.target.localName}),true);
  });
  await page.goto(pathToFileURL(app).href);
  await page.locator('#startup-continue').click();
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await page.locator('#workbench-operations [data-cam-help="face"]').first().click();
  await page.locator('#tab-tool').click();
  await page.locator('#diameter').waitFor();
  const session=await context.newCDPSession(page);
  await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await session.send('DOM.enable');await session.send('CSS.enable');
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
  const data=await page.evaluate(measure,controls);
  data.fonts=await fonts(session);
  const img=await page.screenshot({path:join(dir,name+'.png'),scale:'device',animations:'disabled'});
  const {width,height}=PNG.sync.read(img);
  const record={sha,bundle,browser:browser.version(),name,...data,png:hash(img),device:[width,height]};
  entry.json=write(name,record);
  entry.png=record.png;
  entry.focus=record.focus;
  entry.device=record.device;
  console.log(name,record.png,entry.device,record.focus,record.nodes.diameter.raw,record.nodes.view.box);
  assert.deepEqual([data.size,data.dpr,data.offline,data.locale,data.visualScale],[[1440,900],dpr,true,'pt-BR',1]);
  assert.deepEqual(record.device,[1440*dpr,900*dpr]);
  assert.ok(!data.focusEvents.some(e=>e.id==='diameter'));
  assert.deepEqual([data.state.operation,data.state.entries,data.state.hasResult,data.state.worker,
   data.state.simulation,data.state.autosave,data.state.handle],['face',0,false,false,false,false,false]);
  assert.deepEqual(entry.errors,[]);assert.equal(entry.blocked,0);
  entry.passed=true;
  return {record,img};
 }finally{await context.close();write('report',report);}
}
function differences(a,b){
 const different=[];
 for(const key of ['layout','lang','focus','size','rows','status','stats']){
  if(JSON.stringify(a[key])!==JSON.stringify(b[key]))different.push({key,reference:a[key],current:b[key]});
 }
 for(const key of ['view','diameter','flutes','generate','add','tab']){
  const v=b.nodes[key],u=a.fields?a.fields.find(x=>x.id===v.id):a.nodes[key];
  for(const field of ['type','raw','canonical','disabled','visible','hidden','initial','invalid','min','max','step','box']){
   if(JSON.stringify(u[field])!==JSON.stringify(v[field]))different.push({key:key+'.'+field,reference:u[field],current:v[field]});
  }
 }
 return different;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  assert.equal(report.browser,old.browser);
  const first=await run(browser,'tool-125',1.25);
  const repeat=await run(browser,'repeat-125',1.25);
  const control=await run(browser,'control-100',1);
  report.sameDpr=compare(first.img,repeat.img,first.record.nodes.diameter.deviceBox);
  report.sameDprState=differences(first.record,repeat.record);
  report.oldVsControl=compare(oldImage,control.img,control.record.nodes.view.box);
  report.oldVs125=differences(old,first.record);
  report.controlVs125=differences(control.record,first.record);
  for(const key of ['state','camera','frame']){
   report[key+'Matches']={repeat:JSON.stringify(first.record[key])===JSON.stringify(repeat.record[key]),
    control:JSON.stringify(first.record[key])===JSON.stringify(control.record[key])};
  }
  console.log('report',write('report',report),report.sameDpr,report.oldVs125,report.cameraMatches,report.frameMatches);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
