// Usage: node tests/browser/manual-rotary-screenshots.cjs <portable directory> <output directory> [en pt es de it fr tr]
// As in manual-screenshots.cjs, set CAM_BROWSER and make playwright-core available.
// The built-in handle and T3 provide a reproducible example without sample files or network access.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {version}=require('../../package.json');
const languages=['en','pt','es','de','it','fr','tr','pl'];

async function capture(browser,url,out,lang,mode){
 const page=await browser.newPage({offline:true,serviceWorkers:'block',locale:lang,reducedMotion:'reduce',viewport:{width:1560,height:1000}});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 const camera=(azimuth,elevation,magnification,offset=0)=>page.evaluate(([a,e,m,y])=>{
  yaw=a;pitch=e;roll=0;zoom=m;panY=y;draw();
 },[azimuth,elevation,magnification,offset]);
 async function shot(id){
  await page.mouse.move(2,2);
  await page.evaluate(()=>{document.activeElement?.blur();return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))});
  assert((await page.locator('html').getAttribute('lang')).startsWith(lang));
  const file=path.join(out,'rotary-'+id+'-'+lang+'.jpg');
  await page.screenshot({path:file,type:'jpeg',quality:86,animations:'disabled',caret:'hide'});
  console.log(lang,id,fs.statSync(file).size);
 }
 try{
  await page.goto(url);
  await $('cam-boot').waitFor({state:'detached'});
  await $('startup-language').selectOption(lang);await click('startup-continue');
  await $('cam-startup').waitFor({state:'hidden'});
  assert.equal(await $('web-version').innerText(),'v'+version);
  await click('ribbon-four-axis');await click('workbench-'+mode);
  await page.waitForFunction(()=>!!rotaryExample&&originalModel===rotaryExample);
  if(mode==='indexed'){
   await $('rotary-settings').waitFor();
   await camera(-.36,.74,.99);
   await shot('setup');
   await click('rotary-apply');
   await page.locator('.ribbon [data-cam-help="adaptive3d"]').first().click();
   await page.locator('[data-page="area"]:visible').first().click();
   await $('rotary-multiple').check();
   for(const angle of [90,180,270])await page.locator('#rotary-position [data-a="'+angle+'"]').click();
   assert.equal(await $('rotary-order').locator('button').count(),3);
   await click('generate');await page.waitForFunction(()=>!worker&&!document.getElementById('generate').disabled,null,{timeout:150000});
   assert(await page.evaluate(()=>!!result?.paths.length),await $('status').textContent());
   assert.match(await $('save-operation').innerText(),/4/);
   await camera(-.49,.89,.995,-23);
   await shot('index');
  }else{
   await $('finish-stock-diameter').waitFor();
   await click('ribbon-active-model');await click('finish-current');
   await $('finish-strategy').selectOption('spiral');
   await $('operation-library-select').selectOption('default-tapered-ball-1-20');
   await click('operation-library-use');
   await $('finish-prepared').check();
   await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:150000});
   assert(await page.evaluate(()=>result?.p.rotaryFinish&&result.p.tool==='tapered-ball'),await $('status').textContent());
   await click('save-operation');await page.waitForFunction(()=>entries.length===1);
   await page.locator('.ribbon [data-panel="simulation"]').first().click();
   await page.waitForFunction(()=>sim?.rotaryFinish);
   await $('sim-material').selectOption('oak');
   await $('showlimits').uncheck();
   await camera(-.36,.78,1,-80);
   await page.evaluate(()=>{
    const cuts=sim.source.rotaryNC.moves.filter(m=>m.kind==='cut');
    const move=cuts[Math.floor(cuts.length*.68)];
    simTarget=(move.start+move.end)/2;scheduleSimulation();
   });
   await page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6&&!simPlaying,null,{timeout:120000});
   assert(await page.evaluate(()=>sim.kind==='cut'&&!sim.safety.paused&&sim.currentParameters.tool==='tapered-ball'&&sim.stock.removed>0));
   await shot('cut');
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}
(async()=>{
 const [portable,output,...selection]=process.argv.slice(2);
 assert(portable&&output,'Specify portable and output directories');
 const url=pathToFileURL(path.resolve(portable,'Oficina-CAM.html')).href;
 const langs=selection.length?selection:languages;
 assert(langs.every(lang=>languages.includes(lang)),'Unknown language');
 fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,
  args:['--disable-background-networking','--disable-component-update','--disable-sync','--enable-unsafe-swiftshader','--no-first-run']});
 try{
  for(const lang of langs)for(const mode of ['indexed','continuous'])await capture(browser,url,output,lang,mode);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
