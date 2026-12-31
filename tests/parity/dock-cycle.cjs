// F0. Touch dock cycle after Add, synthetic Faceamento only. No project save.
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
const stages={landscape:[1024,768],portrait:[768,1024]};
const out=resolve('artifacts/131/dock-cycle'),reference=join(out,'reference');
const dir=process.argv.includes('--repeat')?join(reference,'repeat'):reference;
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
function write(base,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 fs.writeFileSync(join(dir,base+'.json'),bytes);
 return hash(bytes);
}
const prior=resolve('artifacts/131/save-copy/reference');
const baseline=fs.readFileSync(join(prior,'report.json'));
assert.equal(hash(baseline),'34cdea15873218f8af756c6177910855d7349ebfea93773d0264750e5354ae3b');
const archive=JSON.parse(baseline);
assert.equal(archive.sha,sha);assert.equal(archive.bundle,bundle);
const report={sha,bundle,script:hash(script),prior:hash(baseline),node:process.version,runs:[]};
const controls={project:'.touch-project',collapse:'.touch-collapse',heading:'.touch-tree-title strong',
 title:'.touch-tree-title',files:'.touch-files',tree:'.project-tree',scroll:'.project-tree .tree-scroll',
 footer:'.tree-footer',autosave:'#project-autosave-status',viewport:'.viewport',view:'#view',
 bar:'footer.app-status',status:'#status',total:'#machining-estimate',row:'.program-row',check:'.operation-select'};
function observe(){
 const events=[];
 Object.defineProperty(window,'dockTrace131',{value:events});
 const focus=()=>document.activeElement.id||document.activeElement.className||document.activeElement.localName;
 for(const b of document.querySelectorAll('.touch-project,.touch-collapse')){
  for(const type of ['pointerover','pointerdown','pointerup','pointercancel','click','blur','focus']){
   b.addEventListener(type,e=>events.push({target:b.className,type,trusted:e.isTrusted,pointer:e.pointerType,
    point:'clientX' in e?[e.clientX,e.clientY]:null,focus:focus(),dock:document.body.dataset.dock,
    disabled:b.disabled,hover:b.matches(':hover'),pressed:b.matches(':active'),focusVisible:b.matches(':focus-visible')}),true);
  }
 }
}
async function snapshot(controls){
 const rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const style=el=>{
  const s=getComputedStyle(el);
  return Object.fromEntries(('display visibility pointerEvents position boxSizing flex flexDirection alignItems justifyContent gap overflowX overflowY minWidth minHeight margin padding backgroundColor backgroundImage color opacity fontFamily fontSize fontWeight fontStyle lineHeight letterSpacing whiteSpace textAlign textTransform border borderRadius outline outlineOffset boxShadow textShadow filter cursor appearance transform transition fill stroke strokeWidth writingMode transformOrigin overflowWrap borderTop borderBottom borderLeft borderRight zIndex').split(' ').map(k=>[k,s[k]]));
 };
 const node=el=>el?{tag:el.localName,id:el.id,class:el.getAttribute('class'),box:box(el),css:style(el),
  visible:el.checkVisibility({visibilityProperty:true}),disabled:el.disabled,hidden:el.hidden,text:el.innerText,
  label:el.getAttribute('aria-label'),expanded:el.getAttribute('aria-expanded'),popup:el.getAttribute('aria-haspopup'),
  title:el.title,kind:el.dataset.kind,role:el.getAttribute('role'),live:el.getAttribute('aria-live')}:null;
 const nodes={};
 // All three labels are simple text. Use DOM Ranges for line bounds and original UTF-16 offsets.
 function textLines(el){
  const n=el.firstChild;
  if(n?.nodeType!==Node.TEXT_NODE||!n.length)return [];
  const range=document.createRange();
  range.selectNodeContents(n);
  const axis=getComputedStyle(el).writingMode.startsWith('vertical')?0:1;
  const lines=Array.from(range.getClientRects(),r=>({box:rect(r),start:null,end:null,text:''}));
  for(let i=0;i<n.length;i++){
   range.setStart(n,i);range.setEnd(n,i+1);
   const b=range.getBoundingClientRect();
   const line=lines.find(l=>Math.abs(l.box[axis]-(axis?b.y:b.x))<.05);
   if(!line||!b.width)continue;
   if(line.start===null)line.start=i;
   line.end=i+1;line.text=n.nodeValue.slice(line.start,line.end);
  }
  return lines;
 }
 for(const [key,selector] of Object.entries(controls)){
  const el=document.querySelector(selector);
  nodes[key]=node(el);
  if(!el)continue;
  const current=nodes[key];
  if(!['project','collapse','heading','autosave','status','total','row'].includes(key))delete current.text;
  Object.assign(current,{client:[el.clientWidth,el.clientHeight],scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight]});
  if(key==='view')current.buffer=[el.width,el.height];
  if(['project','collapse','heading','autosave','status'].includes(key))current.lines=textLines(el);
  if(key==='check')current.checked=el.checked;
  if(key!=='collapse'&&key!=='project')continue;
  const [x,y,w,h]=current.box;
  const hit=(u,v)=>!!w&&!!h&&el.contains(document.elementFromPoint(x+w*u,y+h*v));
  Object.assign(current,{markup:el.innerHTML,svg:el.querySelector('svg')?.outerHTML||null,
   generated:['::before','::after'].map(p=>getComputedStyle(el,p).content),
   pressed:el.matches(':active'),hover:el.matches(':hover'),focusVisible:el.matches(':focus-visible'),
   focus:el===document.activeElement,tabIndex:el.tabIndex,
   hitGrid:[.1,.5,.9].flatMap(v=>[.1,.5,.9].map(u=>hit(u,v)))});
 }
 const e=entries[0],op=e.result;
 const paths=new TextEncoder().encode(JSON.stringify(op.paths));
 const pathHash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',paths))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const state={entries:entries.length,selectedOperationId,nextOperationId,draftPending,editingDirty,editingId,
  pathHash,showPath:document.getElementById('showpath').checked,selected:e.selected,id:e.id,operation:e.parameters.operation,
  diameter:e.parameters.diameter,rows:op.paths.length,points:op.paths.reduce((n,p)=>n+p.length,0),
  row:document.querySelector('.program-row').dataset.state,checkbox:nodes.check.checked,revision:projectRevision,dirty:projectDirty,
  fileHandle:!!projectFileHandle,autosave:projectAutosaveEnabled,busy:projectIOBusy,sim:!!simActive};
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,
  offline:!navigator.onLine,locale:navigator.language,layout:document.body.className,dock:document.body.dataset.dock,
  focus:{id:document.activeElement.id,cls:document.activeElement.className,tag:document.activeElement.localName},
  state,nodes,events:window.dockTrace131.splice(0)};
}
async function run(browser,variant){
 const [width,height]=stages[variant],touch=true;
 const archived=archive.runs.find(r=>r.variant===variant);
 assert.equal(archive.browser,browser.version());
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,width,height,touch,errors:[],blocked:0,dialogs:[],downloads:0,records:[]};
 report.runs.push(run);
 try{
  await context.route(/^https?:/i,r=>{run.blocked++;return r.abort();});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>run.errors.push(e.name));
  page.on('filechooser',()=>run.errors.push('filechooser'));
  page.on('download',d=>{run.errors.push('download');run.downloads++;void d.cancel();});
  page.on('dialog',d=>{run.errors.push('dialog');run.dialogs.push(d.type());void d.dismiss();});
  await page.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
  const hit=async selector=>{
   const button=page.locator(selector).first();
   await button.tap();
  };
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await hit('.touch-ops .touch-trigger');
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
   record.stage=stage;
   const {root}=await session.send('DOM.getDocument');
   record.fonts={};
   for(const key of ['project','collapse','heading','autosave','status']){
    const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:controls[key]});
    if(nodeId)record.fonts[key]=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
   }
   const base=variant+'-'+stage;
   record.png=hash(await page.screenshot({path:join(dir,base+'.png')}));
   const crops={};
   for(const name of ['project','collapse','autosave']){
    const b=record.nodes[name];
    if(name!=='autosave')b.aria=await page.locator(controls[name]).ariaSnapshot();
    if(!b?.visible||!b.box[2]||!b.box[3])continue;
    const [x,y,w,h]=b.box,left=Math.max(0,Math.floor(x-6)),top=Math.max(0,Math.floor(y-6));
    const clip={x:left,y:top,width:Math.min(width,Math.ceil(x+w+6))-left,height:Math.min(height,Math.ceil(y+h+6))-top};
    if(clip.width>0&&clip.height>0)crops[name]={clip,hash:hash(await page.screenshot({path:join(dir,base+'-'+name+'.png'),clip}))};
   }
   const digest=write(base,{sha,bundle,variant,stage,...record,crops});
   const {nodes,state}=record;
   run.records.push({stage,digest,png:record.png,crops,dock:record.dock,focus:record.focus,
    view:nodes.view.box,tree:nodes.tree.box,footer:nodes.footer.box,collapse:nodes.collapse.box,
    project:nodes.project.box,hash:state.pathHash});
   console.log(base,record.dock,record.focus.tag,nodes.view.box,nodes.tree.box,nodes.collapse.box,nodes.project.box);
   assert.ok(record.offline);
   assert.deepEqual([record.viewport,record.dpr,record.lang,record.locale],[[width,height],1,'pt','pt-BR']);
   assert.equal(state.pathHash,'7748f386baa101259c97630705668802098f01db2aefb6e4ac22281605cb4cff');
   assert.deepEqual([state.entries,state.selectedOperationId,state.selected,state.id,state.checkbox,state.diameter,
    state.operation,state.row,state.rows,state.points,state.autosave,state.busy,state.fileHandle,state.sim],
    [1,1,true,1,true,6.5,'face','ready',1,146,false,false,false,false]);
   const target=record.dock==='tree'?'collapse':'project';
   assert.ok(nodes[target].hitGrid[4]);
   assert.ok(!nodes[target==='project'?'collapse':'project'].hitGrid[4]);
   return record;
  }
  const added=await capture('added');
  assert.equal(added.nodes.project.lines[0].text,'Projeto');
  const tap=async(input,button,pressed,stage)=>{
   const [x,y,w,h]=input.nodes[button].box;
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+w/2,y:y+h/2,id:1}]});
   const during=await capture(pressed);
   assert.ok(during.events.some(e=>e.type==='pointerdown'&&e.pointer==='touch'&&e.trusted));
   assert.equal(during.dock,input.dock);
   assert.deepEqual(during.state,added.state);
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.waitForFunction(value=>document.body.dataset.dock===value,button==='project'?'tree':'');
   const after=await capture(stage);
   assert.ok(after.events.some(e=>e.type==='click'&&e.pointer==='touch'&&e.trusted));
   assert.deepEqual(after.state,added.state);
   return after;
  };
  const opened=await tap(added,'project','project-pressed','opened');
  const collapsed=await tap(opened,'collapse','collapse-pressed','collapsed');
  // Check whether pixels over the now hidden collapse button persist after the touch.
  const start=Date.now();
  await new Promise(done=>setTimeout(done,400));
  const settled=await capture('settled');
  run.settledCaptureMs=Date.now()-start;
  assert.equal(settled.dock,'');
  assert.deepEqual(settled.state,added.state);
  const reopened=await tap(settled,'project','reopen-pressed','reopened');
  const {compare}=require('./add-check.cjs');
  const image=stage=>fs.readFileSync(join(dir,variant+'-'+stage+'.png'));
  run.state=added.state;
  run.diff={
   closed:compare(image('added'),image('collapsed'),added.nodes.project.box),
   transient:compare(image('collapsed'),image('settled'),collapsed.nodes.collapse.box),
   closedSettled:compare(image('added'),image('settled'),added.nodes.project.box),
   open:compare(image('opened'),image('reopened'),opened.nodes.collapse.box)
  };
  for(const [name,frame,key] of [['added',added,'project'],['before',opened,'collapse']]){
   const meta=archived.records.find(item=>item.stage===name);
   const bytes=fs.readFileSync(join(prior,variant+'-'+name+'.png'));
   assert.equal(hash(bytes),meta.png);
   run.diff['prior-'+name]=compare(bytes,image(frame.stage),frame.nodes[key].box);
  }
  assert.deepEqual(reopened.nodes.autosave.lines,opened.nodes.autosave.lines);
  assert.deepEqual(collapsed.nodes.view.box,added.nodes.view.box);
  assert.deepEqual(reopened.nodes.view.box,opened.nodes.view.box);
  assert.deepEqual(reopened.nodes.tree.box,opened.nodes.tree.box);
  assert.equal(run.downloads,0);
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
