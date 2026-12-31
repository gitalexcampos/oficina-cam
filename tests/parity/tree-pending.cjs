// F0, tree after adding a pending face operation. Real offline page, isolated example, no project writes or export.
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
const out=resolve('artifacts/131/tree-pending');
const dir=join(out,label);
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
const write=(name,contents)=>{
 const bytes=Buffer.from(JSON.stringify(contents,null,2)+'\n');
 fs.writeFileSync(join(dir,name+'.json'),bytes);
 return hash(bytes);
};
const previous=resolve('artifacts/131/add-pending-reference/measured');
const manifest=fs.readFileSync(join(previous,'report.json'));
assert.equal(hash(manifest),'2f6b2c8f2caf7eac438dd792d10aa87e13f4c58570d16f673c40ddfc9a108ecb');
const prior=JSON.parse(manifest);
assert.equal(prior.sha,sha);assert.equal(prior.bundle,bundle);
const report={sha,bundle,script:hash(script),prior:hash(manifest),node:process.version,runs:[]};
const selectors={
 statusbar:'footer.app-status',status:'#status',total:'#machining-estimate',progress:'#calculation-progress',
 tree:'.project-tree',scroll:'.project-tree .tree-scroll',open:'.touch-project',footer:'.tree-footer',
 folder:'#operations-folder',summary:'#operations-folder>summary',count:'#tree-count',
 program:'#program-list',row:'.program-row',checkbox:'.operation-select',primary:'.operation-node',
 title:'.operation-node strong',detail:'.operation-node small:first-of-type',
 badge:'.operation-node .operation-state',timing:'.operation-node .operation-time',
 menu:'.operation-node+.touch-context',actions:'.program-actions',up:'.program-actions button:nth-child(1)',
 down:'.program-actions button:nth-child(2)',secondary:'.program-actions button[data-cam-help="operation-edit"]',
 remove:'.program-actions button:nth-child(4)',recalculate:'#program-recalculate',drafts:'#draft-list',
 draft:'.draft-open',draftOptions:'.draft-row button[aria-expanded]',draftExcluded:'#draft-excluded',
 inspector:'.app-inspector',heading:'#inspector-title',tabs:'.inspector-tabs',passes:'#tab-strategy',tool:'#tab-tool',
 form:'.operation-footer',save:'#save-operation',discard:'#discard-edit',notice:'#calculation-status',view:'#view'
};

function observe(){
 const events=[];
 Object.defineProperty(window,'__tree131',{value:events});
 for(const type of ['click','input','change','focusin','focusout','pointerdown','pointerup','pointercancel','scroll']){
  document.addEventListener(type,e=>{
   const el=e.target.closest?.('button,input,.tree-scroll,summary');
   if(!el)return;
   events.push({type,id:el.id,tag:el.localName,cls:el.className,help:el.dataset.camHelp,
    label:el.getAttribute('aria-label'),checked:el.checked,disabled:el.disabled,trusted:e.isTrusted,
    operation:el.dataset.op,loadingStrategy:el.loadingStrategy,
    pointer:e.pointerType,point:'clientX'in e?[e.clientX,e.clientY]:null,scrollTop:type==='scroll'?el.scrollTop:undefined});
  },{capture:true,passive:true});
 }
}

function measure(selectors){
 const get=id=>document.getElementById(id),q=s=>document.querySelector(s);
 const rect=r=>[r.left,r.top,r.width,r.height];
 const style=(el,pseudo)=>{
  const s=getComputedStyle(el,pseudo);
  const keys='display visibility position pointerEvents color backgroundColor accentColor border borderRadius outline outlineOffset boxShadow opacity cursor minWidth minHeight width height margin padding gap flex alignItems justifyContent gridTemplateColumns overflowX overflowY textOverflow fontFamily fontSize fontStyle fontWeight fontVariantNumeric lineHeight letterSpacing whiteSpace textAlign textTransform textDecoration transform'.split(' ');
  return Object.fromEntries(keys.map(k=>[k,s[k]]));
 };
 const focus=document.activeElement;
 const simple=el=>({id:el.id,tag:el.localName,cls:el.className,box:rect(el.getBoundingClientRect()),
  help:el.dataset.camHelp,aria:el.getAttribute('aria-label'),pressed:el.getAttribute('aria-pressed'),
  checked:el.checked,disabled:el.disabled,selected:el.getAttribute('aria-selected')});
 const describe=(el,key)=>{
  if(!el)return null;
  const node=simple(el),[x,y,w,h]=node.box;
  const hit=(u,v)=>w>0&&h>0&&el.contains(document.elementFromPoint(x+w*u,y+h*v));
  const texts=[];
  for(const child of el.childNodes){
   if(child.nodeType!==Node.TEXT_NODE||!child.nodeValue.trim())continue;
   const range=document.createRange();range.selectNodeContents(child);
   texts.push({text:child.nodeValue,box:rect(range.getBoundingClientRect()),lines:[...range.getClientRects()].map(rect)});
  }
  const generated=[];
  for(const pseudo of ['::before','::after']){
   const s=getComputedStyle(el,pseudo);
   if(!['none','normal'].includes(s.content))generated.push({pseudo,content:s.content,color:s.color,
    font:s.font,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight});
  }
  const text=['tree','scroll','folder','inspector','form','view'].includes(key)?undefined:el.innerText;
  return {...node,hidden:el.hidden,visible:el.checkVisibility({visibilityProperty:true}),
   title:el.title,expanded:el.getAttribute('aria-expanded'),state:el.dataset.state,icon:el.dataset.icon,
   text,texts,generated,css:style(el),scroll:[el.scrollLeft,el.scrollTop,el.clientWidth,el.clientHeight,el.scrollWidth,el.scrollHeight],
   focus:el===focus,focusVisible:el.matches(':focus-visible'),hover:el.matches(':hover'),hitCenter:hit(.5,.5),
   hitGrid:[.1,.5,.9].flatMap(v=>[.1,.5,.9].map(u=>hit(u,v)))};
 };
 const nodes=Object.fromEntries(Object.entries(selectors).map(([key,s])=>[key,describe(q(s),key)]));
 const d=get('diameter'),view=camWorkspace.getViewState();
 const state={operation,draftPending,editingId,editingDirty,selectedOperationId,nextOperationId,
  panel:view?.panel,tab:view?.tab,showPath:get('showpath').checked,
  simActive:!!simActive,simulationPanelOpen:!!simulationPanelOpen,worker:!!worker,hasResult:!!result,
  autosave:!!projectAutosaveEnabled,handle:!!projectFileHandle,
  entries:entries.map(e=>({id:e.id,name:e.name,toolNumber:e.toolNumber,diameter:e.parameters.diameter,
   selected:e.selected,hasResult:!!e.result})),codeDisabled:get('code').disabled,exportDisabled:get('export').disabled,
  simulateDisabled:get('simulate-program').disabled,exportProgramDisabled:get('export-program').disabled,
  programSummary:get('program-summary').textContent,message:get('status').textContent,status:get('calculation-status').dataset.kind,
  diameter:{type:d.type,raw:Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(d),
   canonical:d.value,customError:d.validity.customError,message:d.validationMessage},
  stats:['passes','points'].map(id=>get(id).textContent)};
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,
  layout:document.body.className,dock:document.body.dataset.dock,offline:!navigator.onLine,active:simple(focus),
  tabOrder:[...document.querySelectorAll('.inspector-tabs button')].map(el=>({...simple(el),text:el.innerText,tabIndex:el.tabIndex})),
  state,nodes,events:[...window.__tree131]};
}

async function platformFonts(session){
 const {root}=await session.send('DOM.getDocument');
 const data={};
 for(const key of ['status','total','title','detail','badge','timing','secondary','recalculate','draft','notice']){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:selectors[key]});
  if(nodeId)data[key]=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
 }
 return data;
}

async function settle(page){
 await page.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
}

// Real wheel or CDP touch drag in the scroll pane's empty left margin, never scrollTop assignment.
async function reveal(page,session,touch){
 const read=()=>page.locator(selectors.scroll).evaluate(el=>{
  const r=el.getBoundingClientRect();
  return {x:r.left+5,y:r.bottom-18,h:r.height,top:el.scrollTop,left:el.scrollHeight-el.clientHeight-el.scrollTop};
 });
 for(let i=0;i<3;i++){
  const {x,y,h,left}=await read();
  if(left<=1)break;
  if(touch){
   const distance=Math.min(h-42,left+64);
   const points=at=>[{x,y:at,id:1}];
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(y)});
   for(let n=1;n<=12;n++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(y-distance*n/12)});
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await page.mouse.move(x,y);await page.mouse.wheel(0,left+100);
  }
  await settle(page);
 }
 await page.waitForFunction(s=>{
  const el=document.querySelector(s);
  return el.scrollHeight-el.clientHeight-el.scrollTop<=1;
 },selectors.scroll,{timeout:3500});
 await settle(page);
}
async function run(browser,variant,scenario){
 const input=scenario==='invalid'?'1/0':'6,5';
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
 async function activate(record,key){
  const node=record.nodes[key];
  assert.ok(node.visible&&node.hitCenter&&!node.disabled,key+' not actionable');
  const [x,y,w,h]=node.box;
  if(touch)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
 }
 async function capture(stage){
  await settle(page);
  const record=await page.evaluate(measure,selectors);
  assert.deepEqual(record.viewport,[width,height]);assert.equal(record.dpr,1);
  assert.equal(record.lang,'pt');assert.ok(record.offline);
  const {state,nodes}=record;
  assert.ok(!state.hasResult&&!state.worker&&!state.simActive&&!state.simulationPanelOpen);
  assert.ok(!state.autosave&&!state.handle);
  assert.ok(state.codeDisabled&&state.exportDisabled&&state.simulateDisabled&&state.exportProgramDisabled);
  assert.ok(state.entries.every(e=>!e.hasResult));
  assert.deepEqual(state.stats,['—','—']);
  const clicks=record.events.filter(e=>e.type==='click');
  // The main restores the operation through a programmatic strategyButton.click() in app.js:1386–1388.
  for(const e of clicks){
   if(!e.trusted)assert.ok(stage==='editing'&&e.operation==='face'&&e.loadingStrategy,JSON.stringify(e));
   else assert.ok(e.id==='save-operation'||['touch-project','operation-select','operation-node'].includes(e.cls)||
    e.help==='operation-edit',JSON.stringify(e));
  }
  record.fonts=await platformFonts(session);
  const base=variant+'-'+scenario+'-'+stage;
  record.png=hash(await page.screenshot({path:join(dir,base+'.png')}));
  record.aria={
   row:await page.locator(scenario==='invalid'?'#draft-list':'#program-list').ariaSnapshot(),
   status:await page.locator('footer.app-status').ariaSnapshot()
  };
  const digest=write(base,{sha,bundle,variant,scenario,stage,...record});
  run.records.push({stage,digest,png:record.png,focus:record.active.id||record.active.cls||record.active.tag,
   dock:record.dock,scrollTop:nodes.scroll.scroll[1],row:nodes.row?.box,checked:nodes.checkbox?.checked,
   pressed:nodes.primary?.pressed,tab:state.tab,status:state.status,total:nodes.total.text});
  console.log(base,nodes.scroll.scroll[1],nodes.row?.box,record.active.cls,record.active.id,state.tab);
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
  assert.ok(await page.evaluate(()=>!projectAutosaveEnabled&&!projectFileHandle&&!result&&draftPending));
  const before=await capture('before');
  await click('#save-operation');
  const added=await capture('added');
  const refScenario=scenario==='invalid'?'division':'valid';
  const ref=prior.runs.find(r=>r.variant===variant&&r.scenario===refScenario);
  const shot=ref.records.find(r=>r.stage==='after');
  assert.ok(ref.passed);
  const refFile=join(previous,variant+'-'+refScenario+'-after.png');
  assert.equal(hash(fs.readFileSync(refFile)),shot.png);
  run.previous=shot.png;
  run.beforeMatch=before.png===ref.records.find(r=>r.stage==='before').png;
  run.afterMatch=added.png===shot.png;
  assert.equal(added.state.message,ref.transition.message);
  if(scenario==='invalid'){
   assert.equal(added.state.entries.length,0);assert.equal(added.nodes.row,null);
   assert.equal(added.state.status,'error');assert.equal(added.active.id,'save-operation');
   assert.equal(added.state.diameter.raw,'1/0');assert.ok(added.state.diameter.customError);
  }else{
   assert.equal(added.state.entries.length,1);assert.equal(added.state.entries[0].diameter,6.5);
   assert.equal(added.nodes.row.state,'pending');assert.equal(added.state.selectedOperationId,1);
   assert.equal(added.nodes.checkbox.checked,true);assert.equal(added.nodes.primary.pressed,'true');
   assert.equal(added.nodes.tree.visible,!touch);
   if(touch){
    await activate(added,'open');
    const open=await capture('opened');
    assert.equal(open.dock,'tree');assert.ok(open.nodes.tree.visible);
   }
   await reveal(page,session,touch);
   let record=await capture('scrolled');
   assert.ok(record.nodes.tree.visible&&record.nodes.checkbox.hitCenter&&record.nodes.primary.hitCenter);
   assert.ok(record.nodes.secondary.hitCenter&&record.nodes.recalculate.hitCenter);
   if(scenario==='primary'){
    for(const [stage,checked] of [['unchecked',false],['rechecked',true]]){
     await activate(record,'checkbox');
     record=await capture(stage);
     assert.equal(record.nodes.checkbox.checked,checked);
     assert.equal(record.state.entries[0].selected,checked);
     assert.equal(record.nodes.primary.pressed,'true');
     assert.equal(record.state.selectedOperationId,1);
     assert.equal(record.nodes.row.state,'pending');
     assert.equal(record.state.editingId,null);
    }
   }
   await activate(record,scenario);
   const reopened=await capture('editing');
   assert.equal(reopened.state.editingId,1);assert.equal(reopened.state.editingDirty,false);
   assert.equal(reopened.state.panel,'operation');assert.equal(reopened.state.tab,'strategy');
   assert.equal(reopened.state.diameter.canonical,'6.5');
   assert.equal(reopened.nodes.row.state,'pending');
   assert.ok(reopened.nodes.row.cls.split(' ').includes('editing'));
   assert.equal(reopened.nodes.primary.pressed,'true');
   assert.equal(reopened.nodes.checkbox.checked,true);
   if(touch)assert.equal(reopened.dock,'edit');
   const controls=reopened.events.filter(e=>e.type==='click'&&e.help==='operation-edit');
   assert.equal(controls.length,1);assert.equal(controls[0].cls,record.nodes[scenario].cls);
  }
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
  run.interactionPassed=true;
  assert.ok(run.beforeMatch&&run.afterMatch,'compare complete frames with previous baseline');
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
  for(const scenario of ['primary','secondary','invalid'])for(const variant of Object.keys(stages))await run(browser,variant,scenario);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
