// Run with CAM_BROWSER and playwright-core, as in controller-browser.cjs.
// node tests/browser/russian-browser.cjs <portable-dir> <output-dir> [rotary project.ofcam]
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const folder=path.resolve(process.argv[3]);
const html=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 const errors=[];
 page.setDefaultTimeout(18000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const save=name=>page.screenshot({path:path.join(folder,name+'.png')});
 const startup=page.locator('#startup-language');
 const verify=async()=>{
  await page.waitForFunction(()=>document.documentElement.lang==='ru'&&document.querySelector('#startup-continue').textContent.includes('Начать'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('oficina-cam.language.v1')),'ru');
  for(const id of ['app-language','settings-language','startup-language']){
   const input=page.locator('#'+id);
   assert.equal(await input.inputValue(),'ru');
   assert.equal(await input.locator('option[value="ru"]').textContent(),'Русский');
  }
  assert.match(await page.locator('#documentation').getAttribute('href'),/manual-en\.html$/);
 };
 try{
  await page.goto(html);
  await startup.waitFor();
  assert.equal(await startup.inputValue(),'en');
  await startup.selectOption('ru');
  await verify();
  await page.reload();
  await startup.waitFor();
  await verify();
  assert(await page.locator('#startup-name').evaluate(node=>node.clientWidth>=150));
  await save('Inicio-RU');
  await page.locator('#startup-continue').click();
  assert.equal(await page.locator('#post-processor').inputValue(),'mach3');
  await page.locator('#viewport-stock-dimensions').waitFor();
  assert(await page.locator('.dimensions-item>span').evaluateAll(labels=>labels.length>0&&labels.every(node=>node.scrollWidth<=node.clientWidth+1)));
  await save('Oficina-RU');
  if(process.argv[4]){
   const raw=fs.readFileSync(process.argv[4],'utf8');
   await page.evaluate(async text=>{
    const loaded=await openProjectFile(new File([text],'Рукоятка.ofcam'));
    if(!loaded.ok)throw Error(loaded.message);
    await recalculateProgram();
    for(const e of entries)if(!e.result)throw Error(e.staleReason||e.name);
   },raw);
   await page.locator('#recalc-dialog-close').click();
   await page.evaluate(()=>camWorkspace.open('output','output',{force:true}));
   await page.locator('#post-processor').selectOption('mach3');
   await page.waitForFunction(()=>/[А-Яа-я]/.test(document.getElementById('post-manual-pause-note').textContent));
   await save('Mach3-RU');
   const nc=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
   const ru=await nc();
   assert.match(ru,/G93/);
   await page.evaluate(()=>setLanguage('en'));
   const en=await nc();
   assert(ru===en,'Switching the UI language changed the rotary G-code');
   await page.evaluate(()=>setLanguage('ru'));
   assert.equal(await page.locator('#settings-language').inputValue(),'ru');
   console.log('Identical RU/EN Mach3 export,',ru.length,'characters');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: English on first use, all three language pickers, saved Russian offline, manual link and Mach3 default.');
 }catch(e){
  await save('Falha-RU');
  console.error(errors.slice(0,3));throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
