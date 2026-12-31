// F0. Read structure, text runs and labels without drawing facsimiles of controls.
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
const root=resolve('artifacts/131'),out=join(root,'frame-reference'),dir=join(out,'reference');
const prior=join(root,'default-face/reference');
const priorReport=fs.readFileSync(join(prior,'report.json'));
assert.equal(hash(priorReport),'9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca');
const baseline=JSON.parse(priorReport);
assert.equal(baseline.sha,sha);assert.equal(baseline.bundle,bundle);
const report={sha,bundle,script:hash(script),prior:hash(priorReport),node:process.version,runs:[]};
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
function write(base,data){
 const bytes=Buffer.from(JSON.stringify(data,null,2)+'\n');
 fs.writeFileSync(join(dir,base+'.json'),bytes);
 return hash(bytes);
}
const selectors={
 body:'body',header:'header',headerMeta:'.header-meta',documentTitle:'.document-title',projectTabs:'#project-tabs',
 tabList:'.project-tabs-list',ribbon:'.ribbon',main:'main',tree:'.project-tree',treeHeading:'.tree-heading',
 treeTitle:'.tree-heading strong',treeUnits:'#tree-units',treeScroll:'.project-tree .tree-scroll',treeFooter:'.tree-footer',
 autosave:'#project-autosave-status',treeProgram:'#program-list',empty:'#program-empty',summary:'#program-summary',
 article:'main article',scene:'.workspace-top',sceneDot:'.workspace-top .dot',sceneTitle:'#viewtitle',
 sceneCaption:'.workspace-top .muted',machine:'.workspace-top .machine',post:'#view-post-processor',units:'#view-units',
 viewport:'.viewport',view:'#view',dimensions:'#viewport-dimensions',modelKind:'#viewport-model-kind',
 stlDimensions:'#viewport-stl-dimensions',stockDimensions:'#viewport-stock-dimensions',legend:'.legend',axis:'.axis',
 inspector:'.app-inspector',inspectorHeading:'.inspector-heading',inspectorTitle:'#inspector-title',tabs:'.inspector-tabs',
 content:'.inspector-content',toolPage:'.inspector-page:not([hidden])',toolTitle:'.inspector-page:not([hidden]) h2',
 editorFooter:'.operation-footer',draft:'.draft-fields',draftTitle:'#draft-title',programControls:'.operation-footer .program-controls',
 calculation:'#calculation-status',limits:'#limits-result',resultbar:'.resultbar',triangles:'#triangles',
 passes:'#passes',points:'#points',origin:'#origin-badge',statusBar:'footer.app-status',status:'#status',estimate:'#machining-estimate'
};
function snapshot(selectors){
 const get=id=>document.getElementById(id),rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const styles=new Map(),css=el=>{
  if(!styles.has(el))styles.set(el,getComputedStyle(el));
  return styles.get(el);
 };
 const rgba=value=>{
  const m=value.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/);
  return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;
 };
 const simple=(el,s=css(el))=>{
  const keys=('display visibility position zIndex opacity boxSizing flex flexDirection alignItems justifyContent gap '+
   'gridTemplateColumns overflowX overflowY textOverflow color backgroundColor backgroundImage padding margin borderRadius '+
   'boxShadow textShadow fontFamily fontSize fontWeight fontStyle fontVariantNumeric lineHeight letterSpacing textAlign '+
   'whiteSpace textTransform writingMode transform cursor pointerEvents').split(' ');
  const style=Object.fromEntries(keys.map(k=>[k,s[k]]));
  const borders=['Top','Right','Bottom','Left'].map(side=>{
   const k='border'+side;
   return {width:parseFloat(s[k+'Width']),style:s[k+'Style'],rgba:rgba(s[k+'Color'])};
  });
  return {css:style,background:rgba(s.backgroundColor),color:rgba(s.color),borders};
 };
 const selector=el=>{
  if(el.id)return '#'+CSS.escape(el.id);
  if(el===document.body)return 'body';
  const parent=el.parentElement;
  if(!parent)return el.localName;
  return selector(parent)+'>'+el.localName+':nth-child('+([...parent.children].indexOf(el)+1)+')';
 };
 const blocked='button,input,select,textarea,a[href],summary,[role=button],[role=tab],[role=menuitem],[role=switch],[role=checkbox],[contenteditable=true],video,audio';
 function kind(el){
  if(el.closest(blocked))return 'control';
  if(el.closest('label'))return 'label';
  if(el.closest('[tabindex]:not([tabindex="-1"]),[onclick],[draggable=true]'))return 'focusable';
  if(css(el).cursor==='pointer'||el.onclick)return 'action';
  return 'static';
 }
 function crop(el,b){
  let [x,y,w,h]=b,right=Math.min(innerWidth,x+w),bottom=Math.min(innerHeight,y+h);
  x=Math.max(0,x);y=Math.max(0,y);
  for(let p=el;p&&p!==document.body;p=p.parentElement){
   const s=css(p),r=p.getBoundingClientRect();
   if(s.overflowX!=='visible'){
    x=Math.max(x,r.x+parseFloat(s.borderLeftWidth));right=Math.min(right,r.right-parseFloat(s.borderRightWidth));
   }
   if(s.overflowY!=='visible'){
    y=Math.max(y,r.y+parseFloat(s.borderTopWidth));bottom=Math.min(bottom,r.bottom-parseFloat(s.borderBottomWidth));
   }
  }
  return [x,y,Math.max(0,right-x),Math.max(0,bottom-y)];
 }
 function runs(el){
  const result=[];
  for(const t of el.childNodes){
   if(t.nodeType!==Node.TEXT_NODE||!t.nodeValue.trim())continue;
   const r=document.createRange();
   r.selectNodeContents(t);
   const lines=Array.from(r.getClientRects(),rr=>({box:rect(rr),clip:crop(el,rect(rr)),text:'',start:null,end:null}));
   if(!lines.length)continue;
   const axis=css(el).writingMode.startsWith('vertical')?0:1;
   for(let i=0;i<t.length;i++){
    r.setStart(t,i);r.setEnd(t,i+1);
    const b=rect(r.getBoundingClientRect());
    const line=lines.find(l=>Math.abs(l.box[axis]-b[axis])<.05);
    if(!line||!b[2]||!b[3])continue;
    line.start??=i;line.end=i+1;
   }
   for(const line of lines)if(line.start!==null)line.text=t.nodeValue.slice(line.start,line.end);
   result.push({raw:t.nodeValue,lines});
  }
  return result;
 }
 function detail(el){
  if(!el)return null;
  const r=box(el),clip=crop(el.parentElement,r);
  const visible=!!(r[2]&&r[3]&&el.checkVisibility({visibilityProperty:true,opacityProperty:true}));
  const generated=[];
  if(visible)for(const pseudo of ['::before','::after']){
   const p=getComputedStyle(el,pseudo);
   if(!['normal','none'].includes(p.content))generated.push({pseudo,content:p.content,...simple(el,p)});
  }
  return {id:el.id,tag:el.localName,cls:el.className,selector:selector(el),kind:kind(el),box:r,clip,visible,
   inClip:!!(visible&&clip[2]&&clip[3]),hidden:el.hidden,scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
   client:[el.clientWidth,el.clientHeight],generated,runs:visible?runs(el):[],...simple(el)};
 }
 const nodes={},seen=new Set();
 const add=(key,el)=>{
  nodes[key]=detail(el);
  if(el)seen.add(el);
 };
 for(const [key,sel] of Object.entries(selectors))add(key,document.querySelector(sel));
 for(const [group,sel] of Object.entries({group:'.ribbon-group',caption:'.ribbon-caption',
  heading:'.inspector-content h2,.inspector-content h3,.inspector-content h4',
  result:'.resultbar>div,.resultbar small'})){
  let i=0;
  for(const el of document.querySelectorAll(sel))if(!seen.has(el)&&el.checkVisibility({visibilityProperty:true}))add(group+(++i),el);
 }
 const more=[];
 for(const el of document.body.querySelectorAll('*')){
  if(seen.has(el)||!(el instanceof HTMLElement)||el.closest(blocked)||!el.checkVisibility({visibilityProperty:true}))continue;
  const r=box(el);
  if(!r[2]||!r[3])continue;
  const s=css(el);
  if(!Array.from(el.childNodes).some(t=>t.nodeType===3&&t.nodeValue.trim())&&s.backgroundColor==='rgba(0, 0, 0, 0)'&&
     s.backgroundImage==='none'&&!['Top','Right','Bottom','Left'].some(k=>parseFloat(s['border'+k+'Width'])>0))continue;
  more.push(detail(el));
 }
 const state={diameter:get('diameter').value,operation,selectedOperationId,editingId,draftPending,entries:entries.length,
  worker:!!worker,hasResult:!!result,simulation:!!simActive,autosave:projectAutosaveEnabled,file:!!projectFileHandle,
  rows:[...document.querySelectorAll('.program-row')].map(el=>el.dataset.state),stats:['passes','points'].map(id=>get(id).textContent)};
 const texts=Object.entries(nodes).concat(more.map((n,i)=>['more.'+i,n])).filter(([,n])=>n?.inClip&&n.runs.length);
 const textIds=Object.fromEntries(['static','label','focusable','action','control'].map(k=>[k,texts.filter(([,n])=>n.kind===k).map(([id])=>id)]));
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,offline:!navigator.onLine,locale:navigator.language,
  lang:document.documentElement.lang,layout:document.body.className,dock:document.body.dataset.dock,
  focus:document.activeElement.id,trace:window.__frameActions131,state,nodes,more,textIds};
}
async function fonts(session,record){
 const {root}=await session.send('DOM.getDocument');
 const items=Object.values(record.nodes).concat(record.more).filter(v=>v?.inClip&&v.runs.length);
 for(const item of items){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:item.selector});
  if(nodeId)item.fonts=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
 }
}
async function run(browser,variant){
 const [width,height]=stages[variant],touch=variant!=='classic';
 const source=baseline.runs.find(r=>r.variant===variant);
 assert.ok(source.passed);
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
  await page.addInitScript(()=>{
   delete window.showSaveFilePicker;delete window.showOpenFilePicker;
   const trace=[];
   Object.defineProperty(window,'__frameActions131',{value:trace});
   for(const type of ['input','change','focusin','click'])document.addEventListener(type,e=>{
    if(!e.isTrusted)return;
    if(e.target.id==='diameter'||e.type==='click')trace.push({type,id:e.target.closest('button')?.id||e.target.id});
   },true);
  });
  const hit=async selector=>{
   const b=page.locator(selector).first();
   if(touch)await b.tap();else await b.click();
  };
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  const session=await context.newCDPSession(page);
  await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await session.send('DOM.enable');await session.send('CSS.enable');
  async function capture(stage){
   await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
   const base=variant+'-'+stage;
   const data=await page.evaluate(snapshot,selectors);
   const image=await page.screenshot({path:join(dir,base+'.png'),animations:'disabled'});
   const meta=source.stages.find(r=>r.stage===stage);
   const previous=fs.readFileSync(join(prior,base+'.png'));
   assert.equal(hash(previous),meta.png);
   const before=fs.readFileSync(join(prior,base+'.json'));
   assert.equal(hash(before),meta.json);
   const ref=JSON.parse(before);
   await fonts(session,data);
   const diff=require('./add-check.cjs').compare(previous,image,data.nodes.view.box);
   const row={stage,png:hash(image),reference:meta.png,diff};
   row.json=write(base,{sha,bundle,variant,...row,...data});
   run.stages.push(row);
   console.log(base,diff.changed,data.nodes.view.box,data.textIds.static.length);
   assert.deepEqual([data.state.diameter,data.state.operation,data.state.simulation,data.state.autosave,data.state.file],
    ['4','face',false,false,false]);
   assert.ok(!data.trace.some(e=>e.id==='diameter'));
   assert.deepEqual([data.offline,data.dpr,data.viewport,data.locale],[true,1,[width,height],'pt-BR']);
   assert.deepEqual(data.nodes.view.box,ref.controls.view.box);
   assert.deepEqual(data.state.rows,ref.ui.rows);
   assert.deepEqual(data.state.stats,ref.ui.stats);
   assert.equal(data.focus,ref.ui.focus);
   return data;
  }
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  await capture('tool');
  await hit('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  await capture('draft');
  await hit('#save-operation');
  await page.locator('.program-row[data-state=ready]').waitFor({state:'attached'});
  const final=await capture('saved');
  assert.deepEqual(final.trace.slice(-3).map(e=>e.id),['tab-tool','generate','save-operation']);
  assert.deepEqual(run.errors,[]);assert.equal(run.blocked,0);
  run.match=run.stages.every(s=>!s.diff.changed);
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,200);
  console.error(variant,e.stack?.slice(0,520));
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
