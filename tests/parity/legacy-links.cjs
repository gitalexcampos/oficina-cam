// F0 UI-BE4E13817AB5. Channel STL generated in memory by the original fixture.
// Observe one editing transition without calculating, simulating, saving or emitting NC.
'use strict';
const fs=require('node:fs');
const {resolve,join}=require('node:path');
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
execFileSync('git',['diff','--quiet',sha,'--','src','tests/helpers/adaptive-2d-link-fixtures.mjs','scripts/build'],{windowsHide:true});
const probe=process.argv.includes('--probe');
const dest=resolve('artifacts/131/legacy-links/reference');
const report={sha,bundle,script:hash(fs.readFileSync(__filename)),runs:[]};
const modes={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};

async function makeProject(variant){
 const {studyCase}=await import('../helpers/adaptive-2d-link-fixtures.mjs');
 const {serializeProject,parseProject}=await import('../../src/projects/project.js');
 const {model,p}=studyCase('channel');
 assert.equal(p.operation,'adaptive2d');
 assert.ok(!Object.hasOwn(p,'adaptive2dStrategy')&&!Object.hasOwn(p,'optimizeAdaptiveLinks'));
 if(variant==='on')p.optimizeAdaptiveLinks=true;
 if(variant==='current')Object.assign(p,{adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid'});
 const item=()=>({id:1,name:'Adaptive',toolNumber:1,parameters:p});
 const raw=serializeProject({name:'Links',modelName:'Pocket',originalModel:model,rotation:[0,0,0],
  setup:{},draft:item(),operations:[item()],tools:[]});
 const saved=parseProject(raw).operations[0].parameters;
 for(const key of ['adaptive2dStrategy','adaptive2dMotion','optimizeAdaptiveLinks'])assert.equal(saved[key],p[key],key);
 return Buffer.from(raw);
}

function snapshot(){
 const item=id=>{
  const e=document.getElementById(id),r=e.getBoundingClientRect(),s=getComputedStyle(e);
  const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {box:[r.x,r.y,r.width,r.height],visible:!!(r.width&&r.height)&&s.visibility==='visible',
   hit:t===e||e.contains(t),value:e.value,type:e.type,checked:e.checked,disabled:e.disabled,
   min:e.min,max:e.max,step:e.step,required:e.required,label:e.labels?.[0]?.textContent.trim(),
   options:e.options?[...e.options].map(o=>[o.value,o.textContent.trim(),o.selected,o.disabled]):undefined};
 };
 const keys=['roughing2dStrategy','adaptive2dMotion','adaptive2d-legacy','optimizeAdaptiveLinks',
  'adaptive2dFinish','step','adaptive2dHelixDiameter'];
 const fields=Object.fromEntries(keys.map(k=>[k,item(k)]));
 const resolved={};
 readAdaptivePasses(id=>document.getElementById(id),resolved,roughing2dDraft);
 return {offline:!navigator.onLine,worker:!!worker,hasResult:!!result,operation,editingId,editingDirty,
  rows:entries.map(e=>[e.id,!!e.result]),focus:document.activeElement.id,fields,resolved,legacy:roughing2dDraft.legacy,
  active:document.querySelector('#tab-strategy').getAttribute('aria-selected'),dpr:devicePixelRatio};
}

async function run(browser,mode,variant){
 const [width,height]=modes[mode],touch=mode!=='classic';
 const input=await makeProject(variant);
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,hasTouch:touch,
  offline:true,acceptDownloads:false,serviceWorkers:'block'});
 const page=await ctx.newPage();
 const run={mode,variant,width,height,touch,input:hash(input),bytes:input.length,errors:[],network:0,states:[]};
 report.runs.push(run);
 await ctx.route(/^https?:/i,r=>{run.network++;return r.abort()});
 page.on('pageerror',e=>run.errors.push(String(e)));
 page.on('download',d=>{run.errors.push('download');void d.cancel()});
 page.on('dialog',d=>{run.errors.push('dialog');void d.dismiss()});
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
 page.setDefaultTimeout(6000);
 const click=q=>touch?page.locator(q).first().tap():page.locator(q).first().click();
 const tree=async()=>{if(touch&&!await page.locator('.project-tree').isVisible())await click('.touch-project')};
 async function record(stage,legacy,on){
   const focus=legacy?'optimizeAdaptiveLinks':'adaptive2dMotion';
   await page.locator('#'+focus).scrollIntoViewIfNeeded();
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   const s=await page.evaluate(snapshot),f=s.fields;
   if(probe)console.log(mode,variant,stage,s.operation,s.legacy,s.resolved,s.editingId,s.editingDirty,f[focus],f.step.min,f.step.max);
   assert.deepEqual([s.dpr,s.offline,s.worker,s.hasResult,s.operation,s.editingId,s.rows],[1,true,false,false,'adaptive2d',1,[[1,false]]]);
   assert.deepEqual([!!s.legacy,f.roughing2dStrategy.value,f.adaptive2dMotion.value],[legacy,'engagement',legacy?'exact':'hybrid']);
   assert.deepEqual([f['adaptive2d-legacy'].visible,f.optimizeAdaptiveLinks.visible,f.adaptive2dFinish.visible],[legacy,legacy,!legacy]);
   assert.equal(s.editingDirty,stage!=='opened');
   assert.equal(f[focus].hit,true);
   assert.equal(f[focus].disabled,false);
   assert.deepEqual([f.step.min,f.step.max],legacy?['0.01','']:['0.044','2']);
   assert.equal(s.resolved.adaptive2dStrategy,legacy?undefined:'engagement');
   assert.equal(s.resolved.optimizeAdaptiveLinks,on&&legacy?true:undefined);
   if(legacy)assert.equal(f.optimizeAdaptiveLinks.checked,on);
   const name=[mode,variant,stage].join('-')+'.png';
   const png=await page.screenshot(probe?{}:{path:join(dest,name)});
   run.states.push({stage,...s,name,png:hash(png)});
 }
 try{
   await page.goto(pathToFileURL(app).href);
   await click('#startup-continue');
   await page.locator('#cam-boot').waitFor({state:'detached'});
   await tree();
   const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('#ribbon-project-open')]);
   assert.equal(await chooser.element().getAttribute('id'),'project-file');
   await chooser.setFiles({name:'Links.ofcam',mimeType:'application/json',buffer:input});
   await page.locator('.program-row').first().waitFor({state:'attached'});
   await tree();
   await click('#program-list .operation-node');
   await click('#tab-strategy');
   const legacy=variant!=='current',on=variant==='on';
   await record('opened',legacy,on);
   if(legacy){
    await click('#optimizeAdaptiveLinks');
    await record('toggled',true,!on);
    await page.locator('#adaptive2dMotion').selectOption('hybrid');
    await record('hybrid',false,false);
   }
   assert.equal(run.network,0);
   assert.deepEqual(run.errors,[]);
   run.passed=true;
   console.log(mode,variant,run.states.length);
 } finally {await ctx.close();}
}
(async()=>{
 if(!probe) {
   fs.mkdirSync(resolve(dest,'..'),{recursive:true});
   fs.mkdirSync(dest);
 }
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  for(const mode of probe?[process.argv[3]||'classic']:Object.keys(modes)){
   for(const v of probe?[process.argv[4]||'off']:['off','on','current'])await run(browser,mode,v);
  }
 }finally{
   await browser.close();
   if(!probe)fs.writeFileSync(join(dest,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
