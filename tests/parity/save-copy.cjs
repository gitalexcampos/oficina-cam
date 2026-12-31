// F0. First portable save of the synthetic XYZ example, after a cancellation.
// Fresh offline Edge contexts, no native file picker, no profile, no export.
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
const label=process.argv[2]||'reference';
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const out=resolve('artifacts/131/save-copy'),dir=join(out,label);
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
function write(base,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 fs.writeFileSync(join(dir,base+'.json'),bytes);
 return hash(bytes);
}
const committed='6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d';
const saved='09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
const report={sha,bundle,script:hash(script),committed,saved,node:process.version,runs:[]};
const controls={
 project:'.touch-project',save:'#ribbon-project-save',open:'#ribbon-project-open',source:'#project-save',
 saveAs:'#project-save-as',files:'.touch-files',bar:'#ribbon-project-save',tree:'.project-tree',
 heading:'.touch-tree-title strong',name:'#project-name',treeName:'#tree-project-name',
 summary:'#project-summary',status:'#status',autosave:'#project-autosave-status',recovery:'#project-recovery-status',
 recover:'#project-recover',tabs:'.project-tabs',row:'.program-row'
};
function observe(){
 const events=[];
 Object.defineProperty(window,'saveTrace131',{value:events});
 const focus=()=>document.activeElement.id||document.activeElement.className||document.activeElement.localName;
 for(const b of document.querySelectorAll('.touch-project,#ribbon-project-save,#project-save')){
  for(const type of ['pointerover','pointerdown','pointerup','pointercancel','click','blur','focus']){
   b.addEventListener(type,e=>events.push({target:b.id||'touch-project',type,trusted:e.isTrusted,pointer:e.pointerType,
    point:'clientX' in e?[e.clientX,e.clientY]:null,focus:focus(),dock:document.body.dataset.dock,
    disabled:b.disabled,hover:b.matches(':hover'),pressed:b.matches(':active'),focusVisible:b.matches(':focus-visible')}),true);
  }
 }
 const observer=new MutationObserver(records=>{
  for(const r of records){
   const node=r.target;
   events.push({target:node.id,type:r.type,attribute:r.attributeName,old:r.oldValue,
    text:r.type==='childList'?Array.from(r.addedNodes,n=>n.textContent).join(''):undefined,
    focus:focus(),busy:projectIOBusy,dirty:projectDirty,auto:projectAutosaveEnabled});
  }
 });
 for(const node of document.querySelectorAll('#ribbon-project-save,#project-save,#project-name,#project-autosave-status,#project-summary,#project-recovery-status,#status')){
  observer.observe(node,{childList:true,attributeOldValue:true,attributeFilter:['data-kind','data-file-name','disabled']});
 }
}
async function snapshot(controls){
 const rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const style=el=>{
  const s=getComputedStyle(el);
  return Object.fromEntries(('display visibility pointerEvents position boxSizing flex flexDirection alignItems justifyContent gap overflowX overflowY minWidth minHeight margin padding backgroundColor backgroundImage color opacity fontFamily fontSize fontWeight fontStyle lineHeight letterSpacing whiteSpace textAlign textTransform border borderRadius outline outlineOffset boxShadow textShadow filter cursor appearance transform transition fill stroke strokeWidth').split(' ').map(k=>[k,s[k]]));
 };
 const node=el=>el?{tag:el.localName,id:el.id,class:el.getAttribute('class'),box:box(el),css:style(el),
  visible:el.checkVisibility({visibilityProperty:true}),disabled:el.disabled,hidden:el.hidden,text:el.innerText,
  label:el.getAttribute('aria-label'),expanded:el.getAttribute('aria-expanded'),popup:el.getAttribute('aria-haspopup'),
  title:el.title,kind:el.dataset.kind,role:el.getAttribute('role'),live:el.getAttribute('aria-live')}:null;
 const nodes={};
 for(const [k,sel] of Object.entries(controls)){
  let el=document.querySelector(sel);
  if(k==='bar')el=el.parentElement;
  nodes[k]=node(el);
  if(!el||!['save','project'].includes(k))continue;
  const [x,y,w,h]=box(el),walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),labels=[];
  for(let n=walk.nextNode();n;n=walk.nextNode()){
   if(!n.nodeValue.trim())continue;
   const r=document.createRange();r.selectNodeContents(n);
   labels.push({text:n.nodeValue,box:rect(r.getBoundingClientRect()),css:style(n.parentElement)});
  }
  const hit=(u,v)=>!!w&&!!h&&el.contains(document.elementFromPoint(x+w*u,y+h*v));
  Object.assign(nodes[k],{labels,markup:el.innerHTML,svg:node(el.querySelector('svg')),
   generated:['::before','::after'].map(p=>getComputedStyle(el,p).content),
   children:[...el.children].map(node),hover:el.matches(':hover'),pressed:el.matches(':active'),
   focusVisible:el.matches(':focus-visible'),hitGrid:[.1,.5,.9].flatMap(v=>[.1,.5,.9].map(u=>hit(u,v)))});
 }
 const name=document.querySelector('#project-name');
 const output=async raw=>{
  const bytes=new TextEncoder().encode(raw);
  const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
  return {name:JSON.parse(raw).name,bytes:bytes.length,hash:sha256};
 };
 const recovery=async record=>record?{filename:record.name,projectHandle:!!record.projectHandle,
  sourceHandle:!!record.sourceHandle,slotMatches:record.slotId===activeProjectTab()?.recoverySlot,
  document:await output(record.raw)}:null;
 const latest=await readProjectRecovery();
 const item=entries[0];
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,
  offline:!navigator.onLine,locale:navigator.language,layout:document.body.className,dock:document.body.dataset.dock,
  focus:document.activeElement.id||document.activeElement.className||document.activeElement.localName,nodes,
  operation:{count:entries.length,id:item.id,selected:item.selected,diameter:item.parameters.diameter,
   operation:item.parameters.operation,state:document.querySelector('.program-row').dataset.state,
   paths:item.result?.paths.length,points:item.result?.paths.reduce((n,row)=>n+row.length,0)},
  project:{title:name.value,filename:name.dataset.fileName??null,busy:projectIOBusy,dirty:projectDirty,
   revision:projectRevision,handle:!!projectFileHandle,enabled:projectAutosaveEnabled,automatic:projectAutosave.getState(),
   saveMessage:projectSaveMessage,document:await output(serializeProject(captureProjectState())),
   inSession:await recovery(projectRecovery),stored:await recovery(latest)},
  events:window.saveTrace131.splice(0)};
}
async function run(browser,variant){
 const [width,height]=stages[variant],touch=variant!=='classic';
 const ref=resolve('artifacts/131/ref-'+variant);
 const expected=JSON.parse(fs.readFileSync(join(ref,'07-committed.json'))).fields.find(f=>f.id==='ribbon-project-save');
 assert.equal(hash(fs.readFileSync(join(ref,'demo.ofcam'))),saved);
 const prior=JSON.parse(fs.readFileSync(join(ref,'report.json')));
 assert.equal(prior.app,bundle);
 assert.equal(prior.browser,browser.version());
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:true});
 const run={variant,width,height,touch,errors:[],blocked:0,dialogs:[],downloads:0,records:[]};
 report.runs.push(run);
 let action='';
 try{
  await context.route(/^https?:/i,r=>{run.blocked++;return r.abort();});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>run.errors.push(e.name));
  page.on('filechooser',()=>run.errors.push('filechooser'));
  page.on('download',d=>{run.downloads++;if(action!=='save'||run.downloads!==1){run.errors.push('download');void d.cancel();}});
  page.on('dialog',async d=>{
   const details={action,type:d.type(),message:d.message(),defaultValue:d.defaultValue()};
   run.dialogs.push(details);
   const valid=d.type()==='prompt'&&d.message()==='Nome do projeto'&&d.defaultValue()==='Projeto CAM';
   if(valid&&action==='save'&&run.dialogs.length===2)await d.accept('Controle131');
   else{
    if(!valid||action!=='cancel'||run.dialogs.length!==1)run.errors.push('dialog');
    await d.dismiss();
   }
  });
  await page.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
  const hit=async selector=>{
   const button=page.locator(selector).first();
   if(touch)await button.tap();else await button.click();
  };
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  await hit('#diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('6,5');
  await page.keyboard.press('Tab');
  assert.deepEqual(await page.evaluate(()=>[document.getElementById('diameter').value,document.activeElement.id,
   navigator.onLine,typeof window.showSaveFilePicker,typeof window.showOpenFilePicker]),['6.5','flutes',false,'undefined','undefined']);
  await hit('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  assert.deepEqual(await page.evaluate(()=>[result?.p.operation,result?.p.diameter,document.getElementById('passes').textContent,
   document.getElementById('points').textContent]),['face',6.5,'73','146']);
  await hit('#save-operation');
  await page.locator('.program-row[data-state=ready]').waitFor({state:'attached'});
  const session=await context.newCDPSession(page);
  await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  await page.evaluate(observe);
  async function capture(stage){
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
   const record=await page.evaluate(snapshot,controls);
   const {root}=await session.send('DOM.getDocument');
   record.fonts={};
   for(const selector of ['.touch-project','#ribbon-project-save','#ribbon-project-save span','#status','#tree-project-name','.touch-tree-title strong']){
    const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector});
    if(nodeId)record.fonts[selector]=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
   }
   const base=variant+'-'+stage;
   record.png=hash(await page.screenshot({path:join(dir,base+'.png')}));
   const crops={};
   for(const name of ['project','save']){
    const b=record.nodes[name];
    if(!b?.visible||!b.box[2]||!b.box[3])continue;
    b.aria=await page.locator(controls[name]).ariaSnapshot();
    const [x,y,w,h]=b.box,left=Math.max(0,Math.floor(x-6)),top=Math.max(0,Math.floor(y-6));
    const clip={x:left,y:top,width:Math.min(width,Math.ceil(x+w+6))-left,height:Math.min(height,Math.ceil(y+h+6))-top};
    if(clip.width>0&&clip.height>0)crops[name]={clip,hash:hash(await page.screenshot({path:join(dir,base+'-'+name+'.png'),clip}))};
   }
   const digest=write(base,{sha,bundle,variant,stage,...record,crops});
   run.records.push({stage,digest,png:record.png,crops,focus:record.focus,dock:record.dock,
    save:record.nodes.save.box,project:record.nodes.project?.box,document:record.project.document.hash});
   console.log(base,record.focus,record.nodes.save.box,record.project.document.hash.slice(0,12),record.project.stored?.document.hash.slice(0,12));
   assert.ok(record.offline);
   assert.deepEqual([record.viewport,record.dpr,record.lang,record.locale],[[width,height],1,'pt','pt-BR']);
   assert.deepEqual([record.project.busy,record.project.handle,record.project.automatic.pending,record.project.automatic.busy],[false,false,false,false]);
   assert.deepEqual(record.operation,{count:1,id:1,selected:true,diameter:6.5,operation:'face',state:'ready',paths:1,points:146});
   assert.equal(record.project.document.hash,stage==='saved'?saved:committed);
   return record;
  }
  const down=async b=>{
   assert.ok(!b.disabled&&b.hitGrid[4]);
   const [left,top,w,h]=b.box,x=left+w/2,y=top+h/2;
   if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   else{await page.mouse.move(x,y);await page.mouse.down();}
  };
  const up=async()=>{
   if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.mouse.up();
  };
  if(touch){
   const added=await capture('added');
   assert.ok(!added.nodes.save.hitGrid[4]);
   await down(added.nodes.project);
   await capture('project-pressed');
   await up();
   await page.locator('.touch-files #ribbon-project-save').waitFor();
  }
  const before=await capture('before');
  assert.deepEqual(before.nodes.save.box,expected.box);
  assert.equal(before.nodes.save.label,expected.label);
  const refPng=hash(fs.readFileSync(join(ref,'07-committed.png')));
  run.prior={refPng,identical:refPng===before.png};
  assert.equal(before.project.stored,null);
  assert.equal(before.project.filename,null);
  assert.equal(before.project.enabled,false);
  if(!touch){
   await page.locator(controls.save).hover();
   await capture('hover');
  }
  action='cancel';
  await down(before.nodes.save);
  const pressed=await capture('pressed');
  assert.ok(pressed.events.some(e=>e.type==='pointerdown'&&e.trusted&&e.target==='ribbon-project-save'));
  await up();
  await page.waitForFunction(()=>!projectIOBusy);
  const cancelled=await capture('cancelled');
  assert.deepEqual(run.errors,[]);
  assert.equal(run.dialogs.length,1);
  assert.equal(run.downloads,0);
  assert.deepEqual(cancelled.project,before.project);
  assert.ok(cancelled.events.some(e=>e.target==='ribbon-project-save'&&e.type==='click'&&e.trusted));
  assert.ok(cancelled.events.some(e=>e.target==='project-save'&&e.type==='click'&&!e.trusted));
  action='';
  if(cancelled.focus==='ribbon-project-save'){
   await page.keyboard.press('Shift+Tab');
   run.previousFocus=await page.evaluate(()=>document.activeElement.id);
   await page.keyboard.press('Tab');
   await capture('keyboard');
  }
  action='save';
  const [download]=await Promise.all([page.waitForEvent('download'),hit(controls.save)]);
  const stream=await download.createReadStream(),chunks=[];
  for await(const bytes of stream)chunks.push(bytes);
  const bytes=Buffer.concat(chunks);
  run.download={suggested:download.suggestedFilename(),bytes:bytes.length,hash:hash(bytes),
   title:JSON.parse(bytes).name,format:JSON.parse(bytes).format,version:JSON.parse(bytes).version};
  await page.waitForFunction(()=>!projectIOBusy);
  const complete=await capture('saved');
  assert.deepEqual(run.download,{suggested:'Controle131.ofcam',bytes:114182,hash:saved,
   title:'Controle131',format:'oficina-cam-project',version:2});
  assert.deepEqual([complete.project.filename,complete.project.title,complete.project.enabled,complete.project.dirty],
   ['Controle131.ofcam','Controle131',true,false]);
  assert.equal(complete.project.stored.document.hash,saved);
  assert.equal(complete.project.stored.filename,run.download.suggested);
  assert.deepEqual(complete.project.stored,complete.project.inSession);
  assert.equal(complete.project.stored.slotMatches,true);
  assert.equal(complete.project.stored.projectHandle,false);
  assert.equal(complete.project.stored.sourceHandle,false);
  assert.equal(run.dialogs.length,2);
  assert.equal(run.downloads,1);
  assert.equal(run.blocked,0);
  assert.deepEqual(run.errors,[]);
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,200);
  console.error(variant,e.stack?.slice(0,500));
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
  for(const variant of Object.keys(stages))await run(browser,variant);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
