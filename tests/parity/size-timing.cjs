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
const root=resolve('artifacts/131'),out=join(root,'size-timing'),dir=join(out,'reference');

fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);
const {compare}=require('./add-check.cjs');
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
  const raw=fs.readFileSync(join(root,'size-xyz/reference/report.json'));
  assert.equal(hash(raw),'02da46383afc649e86719c8062d2a94e57c0ff04148e63bd7919de8502d8ad9e');
  const original=JSON.parse(raw).runs.find(s=>s.mode===mode);
  for(const stage of ['open','closed']){
   const ref=original.states.find(s=>s.stage===stage);
   const first=fs.readFileSync(join(root,'size-xyz/reference',ref.file));
   assert.equal(hash(first),ref.sha256);
   if(stage==='closed')await hit('#viewport-dimensions');
   await hit('.viewport .touch-size');
   const t0=performance.now();
   let previous;
   for(const ms of [0,350,1300]){
    const remaining=t0+ms-performance.now();
    if(remaining>0)await new Promise(r=>setTimeout(r,remaining));
    const info=await page.evaluate(()=>{
     const b=document.querySelector('.viewport .touch-size'),css=getComputedStyle(b);
     return {active:b.matches(':active'),focus:b.matches(':focus'),hover:b.matches(':hover'),
      expanded:b.getAttribute('aria-expanded'),ring:b.matches(':focus-visible'),
      background:css.backgroundColor,border:css.border,tap:css.webkitTapHighlightColor,animations:b.getAnimations().length,
      guard:[projectRevision,projectDirty,draftPending,!!worker,!!simActive,!!result,entries.length]};
    });
    const start=performance.now()-t0;
    const name=mode+'-'+stage+'-'+ms+'.png';
    const shot=await page.screenshot({path:join(dir,name)});
    const end=performance.now()-t0;
    assert.deepEqual(info.guard,[0,false,false,false,false,false,0]);
    assert.deepEqual([info.focus,info.hover,info.ring,info.expanded],[true,true,false,ref.button.expanded]);
    const early=compare(first,shot,ref.button.box).buttonChanged;
    const prior=previous?compare(previous,shot,ref.button.box).buttonChanged:null;
    const engines={};
    for(const engine of ['windows','auto','absent']){
     const local=fs.readFileSync(join(root,'size-egui',engine+'-'+mode+'-'+stage+'.png'));
     const diff=compare(shot,local,ref.button.box);
     engines[engine]={hash:hash(local),button:diff.buttonChanged,full:diff.changed};
    }
    record.states.push({stage,ms,name,hash:hash(shot),info,start,end,early,prior,engines});
    previous=shot;
    console.log(name,Math.round(start),Math.round(end),early,prior,engines.auto.button);
   }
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
  fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
