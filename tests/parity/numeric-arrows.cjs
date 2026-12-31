// Numeric spin controls after keyboard Tab and direct mouse/touch.
// No app hooks that alter state. The stock example stays uncalculated.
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
const root=resolve('artifacts/131'),out=join(root,'numeric-arrows'),dir=join(out,'reference');
const {references}=require('./default-check.cjs');
const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';
 const ref=references(mode);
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
  const click=(x,y)=>hasTouch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  async function snapshot(stage){
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const data=await page.evaluate(()=>{
    const element=key=>{
     const el=document.getElementById(key),r=el.getBoundingClientRect();
     return {box:[r.x,r.y,r.width,r.height],hover:el.matches(':hover'),type:el.type,value:el.value,
      min:el.min,max:el.max,step:el.step};
    };
    return {dpr:devicePixelRatio,focus:document.activeElement.id,diameter:element('diameter'),flutes:element('flutes'),
     draftPending,projectRevision,projectDirty,sim:!!simActive,worker:!!worker,hasResult:!!result,entries:entries.length,
     disabled:document.getElementById('save-operation').disabled,events:window.__spin131};
   });
   assert.deepEqual([data.dpr,data.sim,data.worker,data.hasResult,data.entries],[1,false,false,false,0]);
   assert.deepEqual(data.diameter.box,ref.tool.data.controls.diameter.box);
   const file=mode+'-'+stage+'.png';
   const img=await page.screenshot(probe?{}:{path:join(dir,file)});
   record.states.push({stage,...data,file,sha256:hash(img)});
   console.log(mode,stage,data.focus,data.diameter.value,data.diameter.hover,data.flutes.hover,data.projectRevision,data.disabled);
   return data;
  }
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(hasTouch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-tool');
  await page.evaluate(()=>{
   window.__spin131=[];
   for(const kind of ['pointerdown','input','change','click'])document.addEventListener(kind,e=>{
    window.__spin131.push([e.target.id,kind,e.isTrusted,e.pointerType,e.clientX,e.clientY,e.target.value]);
   },true);
  });
  const t=await snapshot('tool');
  const [x,y,w,h]=t.diameter.box;
  await hit('#diameter');
  await page.keyboard.press('Tab');
  await snapshot('tab');
  for(const [name,sign] of [['up',-1],['down',1]]){
    const px=Math.round(x+w)-17,py=Math.round(y+h/2)+sign*(hasTouch?5:4);
    await click(px,py);
    const event=await snapshot(name);
    record.states.at(-1).point=[px,py];
    if(probe)console.log(event.events.slice(-4));
  }
  await hit('#flutes');
  await snapshot('flutes');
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
