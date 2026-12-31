// UI-7D2980227142 · typography, line breaks, first complete motion of tooltip fixture.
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
const root=resolve('artifacts/131'),out=join(root,'region-style'),dir=join(out,'reference');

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
  const controls=async()=>page.evaluate(()=>{
    const by=id=>document.getElementById('sim-'+id);
    const computed=id=>{
     const e=by(id),s=getComputedStyle(e);
     return [id,s.font,s.color,s.backgroundColor,s.border,s.padding,s.outline,s.outlineOffset,s.borderRadius];
    };
    const e=by('region-hint'),n=e.firstChild,lines={};
    if(n&&!e.hidden)for(let i=0;i<n.length;i++){
     const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);
     const y=r.getBoundingClientRect().y;
     lines[y]=(lines[y]||'')+n.data[i];
    }
    const seg=simulationMotionSegments(sim.result,sim.timingProfile)[Symbol.iterator]().next().value;
    return {styles:['region-title','region','region-hint','quality-field','quality'].map(computed),
     lines:Object.values(lines),dwell:[seg.kind,seg.start,seg.end,seg.a,seg.b],kind:sim.kind,
     progress:by('progress').value,selected:by('region').value};
  });
  await by('#sim-progress').press('ArrowRight');
  await by('#sim-region').scrollIntoViewIfNeeded();
  await by('#sim-region').press('ArrowDown');
  await page.waitForFunction(()=>sim.stock.region?.id==='i1'&&sim.time===simTarget&&sim.time>0);
  const data=await controls();console.log(mode,op,JSON.stringify(data));
  assert.equal(data.kind,'dwell');
  assert.equal(data.dwell[0],'dwell');
  record.states.push(data);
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
