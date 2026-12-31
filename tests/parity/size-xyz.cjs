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
const root=resolve('artifacts/131'),out=join(root,'size-xyz'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';

 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,hasTouch,width,height,states:[],errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.setDefaultTimeout(7500);
  const hit=q=>hasTouch?page.locator(q).first().tap():page.locator(q).first().click();
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(hasTouch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  await page.evaluate(()=>{
   window.sizeEvents=[];
   for(const kind of ['pointerdown','click','focusin','keyup'])document.addEventListener(kind,e=>{
    window.sizeEvents.push([kind,e.target.id||e.target.className,e.isTrusted,e.pointerType,e.key]);
   },true);
  });
  async function observe(stage,visible){
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const state=await page.evaluate(()=>{
    const read=el=>{
     if(!el)return null;
     const {x,y,width,height}=el.getBoundingClientRect();
     const css=getComputedStyle(el),center=document.elementFromPoint(x+width/2,y+height/2);
     return {text:el.textContent,box:[x,y,width,height],hit:!!width&&el.contains(center),
       expanded:el.getAttribute('aria-expanded'),role:el.getAttribute('role'),label:el.getAttribute('aria-label'),
       index:el.tabIndex,focus:el.matches(':focus'),ring:el.matches(':focus-visible'),hover:el.matches(':hover'),
       font:css.font,color:css.color,bg:css.backgroundColor,border:css.border,radius:css.borderRadius,
       outline:css.outline,offset:css.outlineOffset,tracking:css.letterSpacing,display:css.display};
    };
    const group=document.querySelector('#viewport-dimensions'),view=document.querySelector('.viewport');
    const {x,y,width,height}=view.getBoundingClientRect();
    return {view:[x,y,width,height],size:model.size,group:read(group),button:read(view.querySelector('.touch-size')),
     items:Array.from(group.querySelectorAll('*'),read),visible:view.classList.contains('show-size'),
     events:window.sizeEvents,dpr:devicePixelRatio,pending:draftPending,projectRevision,projectDirty,
     sim:!!simActive,worker:!!worker,hasResult:!!result,entries:entries.length};
   });
   const file=mode+'-'+stage+'.png',img=await page.screenshot(probe?{}:{path:join(dir,file)});
   record.states.push({stage,...state,file,sha256:hash(img)});
   const {button,group}=state;
   console.log(mode,stage,group.box,group.focus,group.ring,button?.expanded,button?.focus,button?.hover);
   assert.equal(group.focus,stage==='group');
   if(hasTouch)assert.equal(button.focus,!['start','group'].includes(stage));
   if(visible)assert.equal(group.text,'X × Y × Z · mmSTL72.00 × 72.00 × 14.53Bloco72.00 × 72.00 × 14.53');
   assert.deepEqual([state.dpr,state.sim,state.worker,state.hasResult,state.entries,state.projectRevision,state.projectDirty,state.pending],
    [1,false,false,false,0,0,false,false]);
   assert.equal(group.hit,visible);
   assert.equal(group.box[2]>0,visible);
   assert.equal(state.visible,hasTouch&&visible);
   assert.equal(group.role,'group');
   assert.equal(group.index,0);
   assert.ok(state.events.every(e=>e[2]));
   if(hasTouch)assert.ok(button.hit);
   if(hasTouch&&stage!=='start')assert.equal(button.expanded,String(visible));
  }
  if(hasTouch){
   await observe('start',false);
   await hit('.viewport .touch-size');
  }
  await observe('open',true);
  await hit('#viewport-dimensions');
  await observe('group',true);
  if(hasTouch){
   await hit('.viewport .touch-size');
   await observe('closed',false);
   await page.keyboard.press('Space');
   await observe('space',true);
   await page.keyboard.press('Enter');
   await observe('enter',false);
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))await run(browser,mode);
 }finally{
  await browser.close();
  if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
