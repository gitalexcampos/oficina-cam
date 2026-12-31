// UI-7D2980227142 · Native select keyboard handling with the simulation paused.
// Capture the sampling metadata from the portable app before implementing the grid.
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
const root=resolve('artifacts/131'),out=join(root,'region-keys'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,width,height,hasTouch,states:[],errors:[]};
 report.runs.push(record);
 try{
  const page=await ctx.newPage();
  await ctx.route(/^https?:/i,r=>{record.errors.push('network');return r.abort()});
  page.on('pageerror',e=>record.errors.push(String(e)));
  page.on('dialog',d=>{record.errors.push('dialog');void d.dismiss()});
  page.on('download',d=>{record.errors.push('download');void d.cancel()});
  page.setDefaultTimeout(10000);
  const by=q=>page.locator(q).first();
  const hit=q=>hasTouch?by(q).tap():by(q).click();
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  if(hasTouch&&!await by('#tree-setup').isVisible())await hit('.touch-project');
  await hit('#tree-setup');
  await hit('#tab-stock');
  await by('#assembly-mode').selectOption('fixed');
  await by('#asm-name').waitFor({state:'attached'});
  if(hasTouch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  assert.equal(await by('#faceMultiPass').isChecked(),false);
  await hit('#generate');
  await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#calculation-status').dataset.kind));
  assert.equal(await by('#calculation-status').getAttribute('data-kind'),'success');
  const button='.ribbon [data-panel="simulation"]';
  if(hasTouch&&!await by(button).isVisible())await hit('.touch-sim>.touch-trigger');
  if(!await by(button).isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit(button);
  await by('#sim-speed').waitFor();
  await page.evaluate(()=>{
   window.keys131=[];
   for(const id of ['sim-progress','sim-region'])for(const type of ['keydown','input','change']){
    document.getElementById(id).addEventListener(type,e=>keys131.push([id,type,e.key??'',e.target.value,e.isTrusted]));
   }
  });
  const region=by('#sim-region'),progress=by('#sim-progress');
  async function observe(stage){
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
   const data=await page.evaluate(()=>{
    const s=sim.stock;
    const g=['quality','nx','ny','x0','y0','dx','dy','sampleCount','maxAxisSamples','requestedSpacing','effectiveSpacing','samplingLimited'];
    const grid=Object.fromEntries(g.map(k=>[k,s[k]]));
    const {operation,tool,diameter,step,marginX,marginY}=result.p;
    return {region:s.region??null,grid,tool:{operation,tool,diameter,step,marginX,marginY},size:result.modelSize,
     selected:document.getElementById('sim-region').value,progress:document.getElementById('sim-progress').value,
     focus:document.activeElement.id,events:keys131,target:simTarget,clock:sim.time,duration:sim.plan.duration,
     paused:sim.safety.paused,playing:simPlaying,position:sim.position,quality:document.getElementById('sim-quality').value,
     dpr:devicePixelRatio};
   });
   console.log(mode,stage,JSON.stringify([data.focus,data.selected,data.progress,data.clock,data.target,data.grid,data.events.slice(-3),data.paused]));
   assert.deepEqual(record.errors,[]);
   assert.equal(data.playing,false);
   assert.ok(!data.paused);
   assert.equal(data.dpr,1);
   const file=mode+'-'+stage+'.png';
   const bytes=await page.screenshot(probe?{}:{path:join(dir,file)});
   record.states.push({stage,file,hash:hash(bytes),...data});
   return data;
  }
  await progress.press('ArrowRight');
  await page.waitForFunction(()=>sim.safety.paused||simTarget>0&&Math.abs(sim.time-simTarget)<1e-7);
  await region.scrollIntoViewIfNeeded();
  const start=await observe('advanced');
  assert.equal(start.progress,'1');
  assert.equal(start.focus,'sim-progress');
  assert.deepEqual(start.events,[['sim-progress','keydown','ArrowRight','0',true],['sim-progress','input','','1',true],['sim-progress','change','','1',true]]);
  assert.deepEqual([start.grid.quality,start.grid.nx,start.grid.ny],['detail',216,216]);
  assert.equal(start.target,start.duration/1000);
  for(const [key,id] of [['ArrowDown','i1'],['ArrowUp','']]){
   await region.press(key);
   await page.waitForFunction(()=>sim.safety.paused||Math.abs(sim.time-simTarget)<1e-7);
   const state=await observe(id||'whole');
   assert.equal(state.selected,id);
   assert.equal(state.region?.id??'',id);
   assert.equal(state.focus,'sim-region');
   assert.equal(state.target,start.target);
   assert.equal(state.clock,start.clock);
   assert.equal(state.duration,start.duration);
   assert.equal(state.progress,start.progress);
   assert.deepEqual(state.position,start.position);
   assert.equal(state.quality,start.quality);
   if(id)assert.deepEqual([state.grid.quality,state.grid.nx,state.grid.ny],['finish',450,450]);
   else assert.deepEqual(state.grid,start.grid);
   assert.deepEqual(state.events.slice(-3),[['sim-region','keydown',key,id?'':'i1',true],['sim-region','input','',id,true],['sim-region','change','',id,true]]);
  }
  record.passed=true;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||mode===process.argv[3])await run(browser,mode);
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
