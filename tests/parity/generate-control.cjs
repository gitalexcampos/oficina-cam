// F0, Faceamento #generate. Real offline page, isolated example, no project writes or export.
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
const label=process.argv[2]||'control';
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const out=resolve('artifacts/131/generate-control');
const dir=join(out,label);
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(dir);
const write=(name,contents)=>{
 const bytes=Buffer.from(JSON.stringify(contents,null,2)+'\n');
 fs.writeFileSync(join(dir,name+'.json'),bytes);
 return hash(bytes);
};
const prior=JSON.parse(fs.readFileSync('artifacts/131/face-command/reference/report.json','utf8'));
assert.equal(prior.sha,sha);
assert.equal(prior.bundle,bundle);
const report={sha,bundle,script:hash(script),node:process.version,runs:[]};

function observe(){
 const b=document.getElementById('generate');
 const events=[];
 Object.defineProperty(window,'generateEvents131',{value:events});
 for(const type of ['pointerover','pointerdown','pointerup','pointercancel','focus','blur','click']){
  b.addEventListener(type,e=>events.push({type,trusted:e.isTrusted,pointer:e.pointerType,
   point:'clientX' in e?[e.clientX,e.clientY]:null,disabled:b.disabled,focus:document.activeElement.id,
   hover:b.matches(':hover'),active:b.matches(':active'),focusVisible:b.matches(':focus-visible')}),true);
 }
}
function measure(){
 const get=id=>document.getElementById(id);
 const b=get('generate');
 const rect=r=>[r.x,r.y,r.width,r.height];
 const box=el=>rect(el.getBoundingClientRect());
 const test=(x,y)=>document.elementFromPoint(x,y)?.closest('#generate')===b;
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
 const after=result?{operation:result.p.operation,diameter:result.p.diameter,paths:result.paths}:null;
 return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,
  layout:document.body.className,dock:document.body.dataset.dock,offline:!navigator.onLine,
  focus:document.activeElement.id,windowScroll:[scrollX,scrollY],
  button:{...node(b),innerText:b.innerText,markup:b.innerHTML,title:b.title,type:b.type,disabled:b.disabled,
   labels,aria:b.getAttribute('aria-label'),description:b.getAttribute('aria-describedby'),
   svg:b.querySelector('svg')?.outerHTML||null,generated:['::before','::after'].map(p=>getComputedStyle(b,p).content),
   center:[cx,cy],hitCenter:test(cx,cy),hitGrid:inside,
   hover:b.matches(':hover'),pressed:b.matches(':active'),focusVisible:b.matches(':focus-visible')},
  ancestors,grid:node(b.closest('.program-controls')),footer:node(b.closest('.operation-footer')),
  inspector:node(b.closest('.app-inspector')),sibling:node(get('save-operation')),
  diameter:{...node(get('diameter')),value:get('diameter').value},events:[...window.generateEvents131],
  rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),entries:entries.length,
  status:get('calculation-status').dataset.kind,message:get('status').textContent,
  stats:['passes','points'].map(id=>get(id).textContent),codeDisabled:get('code').disabled,
  exportDisabled:get('export').disabled,after};
}
async function platformFonts(session){
 const {root}=await session.send('DOM.getDocument');
 const fonts={};
 for(const selector of ['#generate','#generate span']){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector});
  if(nodeId)fonts[selector]=(await session.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
 }
 return fonts;
}
async function run(browser,variant,keyboard){
 const [width,height]=stages[variant];
 const touch=variant!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',
  deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,width,height,touch,keyboard,errors:[],blocked:0,records:[]};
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
 const button=page.locator('#generate');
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
  assert.equal(record.entries,0);
  record.fonts=await platformFonts(session);
  const base=variant+'-'+stage;
  const png=await page.screenshot({path:join(dir,base+'.png')});
  record.png=hash(png);
  const [x,y,w,h]=record.button.box;
  const left=Math.max(0,Math.floor(x-5)),top=Math.max(0,Math.floor(y-5));
  const sw=Math.min(width,Math.ceil(x+w+5))-left,sh=Math.min(height,Math.ceil(y+h+5))-top;
  if(sw>0&&sh>0){
   record.clip={x:left,y:top,width:sw,height:sh};
   record.crop=hash(await page.screenshot({path:join(dir,base+'-button.png'),clip:record.clip}));
  }
  record.ariaSnapshot=await button.ariaSnapshot();
  const digest=write(base,{sha,bundle,variant,stage,...record});
  run.records.push({stage,digest,png:record.png,crop:record.crop,box:record.button.box,
   focus:record.focus,hit:record.button.hitCenter,pressed:record.button.pressed,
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
  if(keyboard){
   run.tabOrder=['flutes'];
   for(let n=0;n<40;n++){
    await page.keyboard.press('Tab');
    const id=await page.evaluate(()=>document.activeElement.id||document.activeElement.localName);
    run.tabOrder.push(id);
    if(id==='generate')break;
   }
   const focused=await capture('keyboard');
   assert.equal(focused.focus,'generate');
   assert.ok(focused.button.focusVisible);
   assert.equal(focused.after,null);
  }else{
   const before=await capture('before');
   assert.equal(before.focus,'flutes');
   assert.equal(before.after,null);
   assert.ok(!before.button.disabled);
   await button.scrollIntoViewIfNeeded();
   const normal=await capture('reachable');
   assert.ok(normal.button.hitCenter&&!normal.button.disabled);
   const [x,y]=normal.button.center;
   if(!touch){
    await page.mouse.move(x,y);
    const hover=await capture('hover');
    assert.ok(hover.button.hover);
    await page.mouse.down();
   }else{
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   }
   const press=await capture('pressed');
   assert.ok(press.events.some(e=>e.type==='pointerdown'&&e.trusted));
   assert.equal(press.after,null);
   if(touch)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   else await page.mouse.up();
   await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
   const after=await capture('after');
   const actions=after.events.filter(e=>e.type==='click');
   assert.equal(actions.length,1);
   assert.ok(actions[0].trusted);
   assert.equal(after.status,'success');
   assert.deepEqual(after.stats,['73','146']);
   assert.equal(after.after.operation,'face');
   assert.equal(after.after.diameter,6.5);
   run.paths=hash(JSON.stringify(after.after.paths));
   const draft=prior.runs.find(r=>r.variant===variant).stages.find(s=>s.stage==='draft');
   assert.equal(run.paths,draft.paths);
   run.matchesDraftPng=after.png===draft.png;
   run.matchesTabPng=before.png===hash(fs.readFileSync(resolve('artifacts/131/ref-'+variant+'/05-tab-3.png')));
  }
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
  run.passed=true;
 }catch(e){
  run.failure=String(e).split('\n')[0].slice(0,220);
  console.error(variant,e.stack?.slice(0,570));
  await page.screenshot({path:join(dir,variant+(keyboard?'-key':'')+'-failure.png')}).catch(()=>{});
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
  for(const keyboard of [false,true]){
   for(const variant of Object.keys(stages))await run(browser,variant,keyboard);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
