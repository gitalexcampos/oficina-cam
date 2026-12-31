// Faceamento Ø6,5 only. The app supplies both initial v2 documents. Generate
// variants via its own codec, never by asking Rust to define its expectations.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app=resolve('portable-output/Oficina-CAM.html');
assert.equal(hash(fs.readFileSync(app)),'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const root=resolve('artifacts/131');
const dir=join(root,'view-copy');
const put=(name,data)=>fs.writeFileSync(join(dir,name),data,{flag:'wx'});
const report={sha,variants:[],refused:[],opened:[]};
const probe=process.argv.includes('--probe');
async function withPage(browser,mode,run){
 const [width,height]=({classic:[1440,900],landscape:[1024,768],portrait:[768,1024]})[mode];
 const hasTouch=mode!=='classic';
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,hasTouch,offline:true,
  serviceWorkers:'block',acceptDownloads:false});
 try{
  const page=await ctx.newPage(),errors=[];
  await ctx.route(/^https?:/i,r=>{errors.push('network');return r.abort()});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>{errors.push('dialog');void d.dismiss()});
  page.on('download',d=>{errors.push('download');void d.cancel()});
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  const click=q=>hasTouch?page.locator(q).first().tap():page.locator(q).first().click();
  page.setDefaultTimeout(10000);
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  const result=await run(page,click);
  assert.deepEqual(errors,[]);
  return result;
 }finally{await ctx.close()}
}
async function pending(browser){
 return withPage(browser,'classic',async(page,click)=>{
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');
  await click('#diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type('6,5');
  await page.keyboard.press('Tab');
  await click('#save-operation');
  await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='pending');
  return await page.evaluate(()=>serializeProject(captureProjectState()));
 });
}
async function open(browser,mode,variant){
 return withPage(browser,mode,async(page,click)=>{
  if(mode!=='classic'&&!await page.locator('.project-tree').isVisible())await click('.touch-project');
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('#ribbon-project-open')]);
  assert.equal(await chooser.element().getAttribute('id'),'project-file');
  await chooser.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:Buffer.from(variant.bytes)});
  await page.locator('.program-row').first().waitFor({state:'attached'});
  const actual=await page.evaluate(()=>({
   speed:Number(document.getElementById('sim-speed').value),limits:document.getElementById('showlimits').checked,
   operation:document.querySelector('.program-row').dataset.state,hasResult:!!result,active:!!simActive,
   view:captureProjectState().view
  }));
  console.log('Open',mode,variant.name,actual.speed,actual.limits,actual.operation,actual.hasResult,actual.active);
  assert.deepEqual([actual.speed,actual.limits,actual.operation,actual.hasResult,actual.active],
   [variant.speed,variant.limits,'pending',false,false]);
  assert.equal(actual.view.simulationSpeed,actual.speed);
  assert.equal(actual.view.showLimits,actual.limits);
  report.opened.push({mode,name:variant.name,operation:actual.operation,speed:actual.speed,limits:actual.limits});
 });
}
module.exports={open};
if(require.main===module)(async()=>{
 const {parseProject,serializeProject}=await import('../../src/projects/project.js');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  const ready=fs.readFileSync(join(root,'project-oracle/sample/classic-committed.ofcam'),'utf8');
  const added=await pending(browser);
  assert.equal(hash(ready),'6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d');
  assert.equal(hash(added),'9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3');
  const variants=[];
  for(const [kind,raw] of [['ready',ready],['pending',added]]){
   assert.equal(serializeProject(parseProject(raw)),raw);
   for(const speed of [1,10,50,200])for(const limits of [false,true]){
    const doc=parseProject(raw);
    doc.view.simulationSpeed=speed;
    doc.view.showLimits=limits;
    const bytes=serializeProject(doc);
    const check=JSON.parse(bytes);
    assert.equal(check.view.simulationSpeed,speed);
    assert.equal(check.view.showLimits,limits);
    check.view.simulationSpeed=50;
    check.view.showLimits=true;
    assert.equal(JSON.stringify(check),raw);
    assert.equal(serializeProject(parseProject(bytes)),bytes);
    const name=kind+'-'+speed+'-'+Number(limits)+'.ofcam';
    const metadata={name,speed,limits,hash:hash(bytes)};
    report.variants.push(metadata);
    variants.push({...metadata,bytes});
   }
   for(const [field,invalid] of [['simulationSpeed',[0,17,50.5,201,'50',true,null]],['showLimits',[1,0,'false',null]]]){
    for(const value of invalid){
     const doc=JSON.parse(raw);
     doc.view[field]=value;
     assert.throws(()=>parseProject(JSON.stringify(doc)));
     report.refused.push({kind,field,value});
    }
   }
  }
  for(const mode of probe?['classic']:['classic','landscape','portrait']){
   for(const v of variants.filter(x=>x.name==='ready-10-0.ofcam'||x.name==='pending-200-1.ofcam'))await open(browser,mode,v);
  }
  if(!probe){
   fs.mkdirSync(dir);
   for(const v of variants)put(v.name,v.bytes);
   const text=JSON.stringify(report,null,2)+'\n';
   put('reference.json',text);
   console.log('SHA256',hash(text));
  }
  console.log('Verified',report.variants.length,report.refused.length,report.opened.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
