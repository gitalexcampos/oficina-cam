// node tests/browser/rotary-toolpath-browser.cjs <portable folder> <screenshots> <one or more .ofcam files>
// Fixtures from rotary-trace-browser, rotary-rough-browser and rotary-surface-browser.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const [portable,out,...projects]=process.argv.slice(2);
assert(projects.length);
fs.mkdirSync(out,{recursive:true});
const url=pathToFileURL(path.resolve(portable,'Oficina-CAM.html')).href;
async function check(browser,file){
 const name=path.basename(file,'.ofcam'),count=JSON.parse(fs.readFileSync(file,'utf8')).operations.length;
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(12000);
 const click=selector=>page.locator(selector).click();
 const shot=stage=>page.screenshot({path:path.join(out,name+'-'+stage+'.png')});
 // Observe actual paths sent to the 3D canvas, including their clipped line
 // count. A valid NC program alone does not prove that it reached the screen.
 const strokes=()=>page.evaluate(()=>{
  const ctx=document.getElementById('view').getContext('2d'),{lineTo,stroke,beginPath}=ctx;
  const probe=document.createElement('canvas').getContext('2d');
  probe.strokeStyle=entries[0].result.p.rotaryFinish?'#3bb697b8':'#5ff6c5';
  let lines=0,visible=0;
  ctx.beginPath=function(){lines=0;beginPath.call(this);};
  ctx.lineTo=function(...args){lines++;lineTo.apply(this,args);};
  ctx.stroke=function(...args){if(this.strokeStyle===probe.strokeStyle)visible+=lines;stroke.apply(this,args);};
  try{draw();return visible;}finally{Object.assign(ctx,{lineTo,stroke,beginPath});}
 });
 try{
  await page.addInitScript(()=>{delete window.showOpenFilePicker;});
  await page.goto(url);await click('#startup-continue');
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),click('#ribbon-project-open')]);
  await picker.setFiles(path.resolve(file));
  await page.waitForFunction(n=>document.querySelectorAll('#program-list .operation-node').length===n,count);
  await click('[aria-controls=ribbon-actions-menu]');await click('#ribbon-actions-menu [data-cam-help=calculate]');
  await page.locator('#recalc-dialog-close').click({timeout:100000});
  assert(await page.evaluate(()=>programReady()),await page.evaluate(()=>recalculationProgress?.message));
  await shot('recalculated');
  const all=await strokes();
  console.log(name,'recalculated',all);
  assert(all>0,'No rotary cuts in 3D after opening and recalculating '+name);
  await click('#showpath');assert.equal(await strokes(),0);
  await click('#showpath');assert.equal(await strokes(),all);
  const checks=page.locator('#program-list .operation-select');
  for(let i=count-1;i>=0;i--){
   await checks.nth(i).uncheck();
   const remaining=await strokes();
   if(!i)assert.equal(remaining,0);
   else assert(remaining>0&&remaining<all);
  }
  for(let i=0;i<count;i++)await checks.nth(i).check();
  assert.equal(await strokes(),all);
  if(count>1){
   // A rest finish needs the roughing stock, but hiding the roughing
   // paths should leave only the finishing lines on that stock.
   for(let i=0;i<count-1;i++)await checks.nth(i).uncheck();
   const isolated=await strokes();
   assert(isolated>0&&isolated<all);
   assert.equal(await page.evaluate(()=>programReady()),false);
   await shot('isolated-finish');
   for(let i=0;i<count-1;i++)await checks.nth(i).check();
  }
  await page.locator('#program-list .operation-node').last().click();
  assert(await page.evaluate(()=>!!editingId));
  const edited=await strokes();
  assert(edited>0,'No rotary cuts while editing '+name);
  const trace=await page.evaluate(()=>!!result.p.cylinderTrace);
  await click('[data-page="strategy"]');
  if(!trace){
   assert(await page.locator('#finish-lines').isChecked());
   await click('#finish-lines');assert.equal(await strokes(),0);
   await click('#showpath');assert.equal(await strokes(),edited);
  }
  await shot('editing');
  await click('#generate');
  await page.waitForFunction(()=>!worker&&!!result?.paths.length,null,{timeout:100000});
  assert.equal(await strokes(),edited);
  await click('#save-operation');
  await page.waitForFunction(()=>editingId===null);
  assert.equal(await strokes(),all);
  await click('.ribbon [data-panel=simulation]');
  await page.waitForFunction(()=>simActive&&sim?.cylindrical);
  assert.equal(await strokes(),0);
  await click('#sim-show-paths');assert((await strokes())>0);
  await page.evaluate(()=>camWorkspace.close());
  assert.equal(await strokes(),all);
  assert.deepEqual(errors,[]);
  console.log(name,'editing',edited,'OK');
 }finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{for(const file of projects)await check(browser,file);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
