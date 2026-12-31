// UI-7D2980227142 · whole -> i1 -> whole and three quality selections.
// The portable app runs offline with the built-in example only.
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
const root=resolve('artifacts/131'),out=join(root,'region-switch'),dir=join(out,'reference');

const probe=process.argv.includes('--probe');
if(!probe){fs.mkdirSync(out,{recursive:true});fs.mkdirSync(dir);}
const report={sha,bundle,script:hash(script),runs:[]};

async function run(browser,mode,op){
 const [width,height]=stages[mode],hasTouch=mode!=='classic';
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch,offline:true,serviceWorkers:'block',acceptDownloads:false});
 const record={mode,op,width,height,hasTouch,states:[],errors:[]};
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
  await hit('#workbench-operations [data-cam-help="'+op+'"]');
  if(op==='face')assert.equal(await by('#faceMultiPass').isChecked(),false);
  await hit('#generate');
  await page.waitForFunction(()=>['success','error'].includes(document.querySelector('#calculation-status').dataset.kind));
  assert.equal(await by('#calculation-status').getAttribute('data-kind'),'success');
  const button='.ribbon [data-panel="simulation"]';
  if(hasTouch&&!await by(button).isVisible())await hit('.touch-sim>.touch-trigger');
  if(!await by(button).isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit(button);
  await by('#sim-speed').waitFor();
  const region=by('#sim-region'),progress=by('#sim-progress'),quality=by('#sim-quality');
  async function capture(state){
   await page.waitForFunction(()=>sim.time>0&&!simPlaying&&Math.abs(sim.time-simTarget)<1e-7);
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const get=id=>document.getElementById(id);
    const rect=e=>{const b=e.getBoundingClientRect();return b.width&&b.height?[b.x,b.y,b.width,b.height]:null};
    const box=id=>rect(get('sim-'+id));
    const stock=s=>Object.fromEntries(['quality','nx','ny','x0','y0','dx','dy','sampleCount',
      'maxAxisSamples','requestedSpacing','effectiveSpacing','samplingLimited','removed','revision'].map(k=>[k,s[k]]));
    const {tool,diameter,step,marginX,marginY,resolution}=result.p;
    const bytes=await crypto.subtle.digest('SHA-256',sim.stock.heights);
    const fields=['region-field','region-title','region','region-hint','quality-field','quality'];
    const region=get('sim-region'),quality=get('sim-quality');
    return {size:result.modelSize,tool:{tool,diameter,step,marginX,marginY,resolution},
     material:stock(sim.stock),display:sim.displayStock?stock(sim.displayStock):null,
     heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join(''),
     region:sim.stock.region??null,view:rect(get('view')),selected:region.value,quality:quality.value,
     controls:fields.map(box),labels:fields.map(id=>get('sim-'+id).textContent),
     options:[...region.options].map(o=>[o.value,o.text]),focus:document.activeElement.id,
     progress:get('sim-progress').value,playing:simPlaying,paused:sim.safety.paused,
     target:simTarget,clock:sim.time,duration:sim.plan.duration,position:sim.position.slice()};
   });
   assert.equal(row.clock,row.target);
   assert.equal(row.target,row.duration/1000);
   assert.equal(row.progress,'1');
   assert.ok(!row.paused&&!row.playing&&!row.display);
   assert.equal(row.material.removed,0);
   assert.equal(row.selected,row.region?.id??'');
   assert.ok(row.controls[2]);
   assert.equal(!!row.controls[5],!row.region);
   if(!probe){
    const file=mode+'-'+op+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,op,state,row.focus,row.material.quality,row.material.nx,row.material.ny,row.target);
   record.states.push({state,...row});
   return row;
  }
  await progress.press('ArrowRight');
  await region.scrollIntoViewIfNeeded();
  const first=await capture('advanced');
  assert.equal(first.focus,'sim-progress');
  for(const [key,id] of [['ArrowDown','i1'],['ArrowUp','']]){
   await region.press(key);
   await page.waitForFunction(id=>(sim.stock.region?.id??'')===id,id);
   const row=await capture(id||'whole');
   assert.equal(row.focus,'sim-region');
   assert.equal(row.quality,first.quality);
   assert.deepEqual(row.position,first.position);
   if(!id)assert.deepEqual(row.material,first.material);
  }
  await quality.scrollIntoViewIfNeeded();
  for(const [key,value] of [['Home','standard'],['End','finish'],['ArrowUp','detail']]){
   await quality.press(key);
   await page.waitForFunction(q=>sim.stock.quality===q,value);
   const row=await capture(value);
   assert.equal(row.quality,value);
   assert.equal(row.focus,'sim-quality');
   assert.deepEqual(row.position,first.position);
  }
  assert.deepEqual(record.errors,[]);
  record.passed=true;
 }finally{await ctx.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  report.browser=browser.version();
  for(const mode of Object.keys(stages))if(!probe||!process.argv[3]||mode===process.argv[3])
   for(const op of ['parallel','face'])await run(browser,mode,op);
 }finally{await browser.close()}
 if(!probe)fs.writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
})().catch(e=>{console.error(e);process.exitCode=1});
