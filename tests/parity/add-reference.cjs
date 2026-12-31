// F0, Faceamento #save-operation. Real offline page, isolated example, no project writes or export.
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
const trace=process.argv.includes('--frames');
const label=process.argv[2]||'measured';
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const gen=resolve('artifacts/131/generate-control/measured');
const out=resolve('artifacts/131/add-reference');
const dir=join(out,label);
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
const write=(name,contents)=>{
 const bytes=Buffer.from(JSON.stringify(contents,null,2)+'\n');
 fs.writeFileSync(join(dir,name+'.json'),bytes);
 return hash(bytes);
};
const baseline=fs.readFileSync(join(gen,'report.json'));
const prior=JSON.parse(baseline);
const face=fs.readFileSync('artifacts/131/face-command/reference/report.json');
const command=JSON.parse(face);
assert.equal(hash(baseline),'3ff18c737c367c15a7e223038bbac6cc323fb7f9783fa6bcbc54e0632e2879a8');
assert.equal(hash(face),'7bf91abad927dfb781974f51c9483502e71063c3cc22f3a34e02ead5f5948859');
assert.equal(prior.sha,sha);
assert.equal(prior.bundle,bundle);
const report={sha,bundle,script:hash(script),generateReport:hash(baseline),faceReport:hash(face),node:process.version,runs:[]};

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
  'export-program','clear-program','status','calculation-status','limits-result','demo','setup-locked','showpath']){
  controls[id]=control(get(id));
 }
 const active=document.activeElement,view=camWorkspace?.getViewState?.();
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
  diameter:{...node(get('diameter')),value:get('diameter').value},events:[...window.addEvents131],
  rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),entries:entries.length,
  status:get('calculation-status').dataset.kind,message:get('status').textContent,
  stats:['passes','points'].map(id=>get(id).textContent),codeDisabled:get('code').disabled,
  exportDisabled:get('export').disabled,controls,result:summary(result),
  active:{tag:active.localName,id:active.id,class:active.className,box:box(active)},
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
async function run(browser,variant){
 const [width,height]=stages[variant];
 const touch=variant!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,width,height,touch,errors:[],blocked:0,records:[]};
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
  assert.equal(record.entries,stage==='added'||stage.startsWith('frame-')?1:0);
  assert.equal(record.state.projectHandle,false);
  for(const part of [record.result,record.entry?.result]){
   if(!part)continue;
   part.pathHash=hash(JSON.stringify(part.paths));
   part.rows=part.paths.length;
   part.points=part.paths.reduce((n,row)=>n+row.length,0);
   delete part.paths;
  }
  record.fonts=await platformFonts(session);
  const base=variant+'-'+stage;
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
  const digest=write(base,{sha,bundle,variant,stage,...record});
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
  await page.keyboard.type('6,5');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>navigator.onLine),false,'expected offline before font inspection');
  session=await context.newCDPSession(page);
  await session.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  await page.evaluate(observe);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'flutes');
  assert.equal(await page.locator('#diameter').inputValue(),'6.5');
  const before=await capture('before');
  assert.equal(before.focus,'flutes');
  assert.equal(before.result,null);
  assert.ok(before.state.draftPending);
  assert.equal(before.button.disabled,false);
  assert.equal(before.events.filter(e=>e.target==='save-operation'&&e.type==='click').length,0);
  assert.equal(before.state.projectAutosaveEnabled,false);
  const generate=page.locator('#generate');
  await generate.scrollIntoViewIfNeeded();
  const gb=await generate.boundingBox();
  const gx=gb.x+gb.width/2,gy=gb.y+gb.height/2;
  const down=async(x,y)=>{
   if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   else{await page.mouse.move(x,y);await page.mouse.down();}
  };
  const up=async()=>{
   if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.mouse.up();
  };
  await down(gx,gy);await up();
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  const after=await capture('after');
  assert.equal(after.status,'success');
  assert.deepEqual(after.stats,['73','146']);
  assert.equal(after.result.operation,'face');
  assert.equal(after.result.diameter,6.5);
  assert.equal(after.state.projectAutosaveEnabled,false);
  const expected=prior.runs.find(r=>r.variant===variant&&!r.keyboard);
  const saved=command.runs.find(r=>r.variant===variant).stages.find(s=>s.stage==='saved');
  run.paths=after.result.pathHash;
  assert.equal(run.paths,expected.paths);
  run.matches={};
  for(const [stage,current] of [['before',before],['after',after]]){
   const base=expected.records.find(r=>r.stage===stage);
   const file=join(gen,variant+'-'+stage);
   const source=fs.readFileSync(file+'.json');
   const original=JSON.parse(source);
   assert.equal(hash(source),base.digest);
   assert.equal(hash(fs.readFileSync(file+'.png')),base.png);
   assert.deepEqual(current.button.box,original.sibling.box);
   assert.deepEqual(current.button.css,original.sibling.css);
   assert.deepEqual(current.footer.box,original.footer.box);
   assert.equal(current.focus,original.focus);
   run.matches[stage]={reference:base.png,screen:current.png===base.png};
  }
  assert.ok(!after.button.disabled&&after.button.hitCenter);
  assert.equal(after.events.filter(e=>e.target==='save-operation'&&e.type==='click').length,0);
  const [x,y]=after.button.center;
  if(!touch){
   await page.mouse.move(x,y);
   assert.ok((await capture('hover')).button.hover);
  }
  await down(x,y);
  const pressed=await capture('pressed');
  assert.ok(pressed.events.some(e=>e.target==='save-operation'&&e.type==='pointerdown'&&e.trusted));
  assert.equal(pressed.entries,0);
  await up();
  await page.locator('.program-row[data-state=ready]').first().waitFor({state:'attached'});
  const added=await capture('added');
  if(trace){
   const t=Date.now();
   for(const delay of [300,1200,3000]){
    const remaining=delay-(Date.now()-t);
    if(remaining>0)await new Promise(done=>setTimeout(done,remaining));
    const frame=await capture('frame-'+delay);
    assert.deepEqual(frame.state,added.state);
    assert.equal(frame.entry.result.pathHash,added.entry.result.pathHash);
    assert.equal(frame.message,added.message);
    const line=run.records.at(-1);
    line.elapsed=Date.now()-t;
   }
  }
  const clicks=added.events.filter(e=>e.type==='click');
  assert.deepEqual(clicks.map(e=>e.target),['generate','save-operation']);
  assert.ok(clicks.every(e=>e.trusted));
  assert.equal(added.state.projectAutosaveEnabled,false);
  assert.equal(added.entries,1);
  assert.deepEqual(added.rows,['ready']);
  assert.equal(added.entry.id,1);assert.equal(added.entry.selected,true);
  assert.equal(added.entry.diameter,6.5);assert.equal(added.entry.operation,'face');
  assert.equal(added.entry.result.pathHash,run.paths);
  assert.equal(added.state.selectedOperationId,1);
  assert.equal(added.state.draftPending,false);
  assert.equal(added.state.editingDirty,false);
  assert.equal(added.state.editingId,null);
  assert.equal(added.result,null);
  assert.equal(added.button.disabled,true);
  assert.equal(added.message,'Operação salva. Use Simular selecionadas para conferir.');
  run.matches.added={reference:saved.png,screen:added.png===saved.png};
  console.log(variant,run.matches);
  assert.ok(run.matches.after.screen,'changed screen after calculation');
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,220);
  console.error(variant,e.stack?.slice(0,570));
  await page.screenshot({path:join(dir,variant+'-failure.png')}).catch(()=>{});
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
  for(const variant of Object.keys(stages))await run(browser,variant);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
