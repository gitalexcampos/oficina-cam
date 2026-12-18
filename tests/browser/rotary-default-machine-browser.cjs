// Offline smoke test of the sample setup. Pass the portable folder and evidence folder.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const dir=path.resolve(process.argv[3]),file=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),errors=[];
 const shot=id=>page.screenshot({path:path.join(dir,id+'.png')});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 try{
  await page.goto(file);await click('startup-continue');
  await page.evaluate(()=>{setLanguage('pt',{persist:false});camWorkspace.open('setup','machine');});
  await $('machine-rotary').scrollIntoViewIfNeeded();
  await $('machine-a-example').waitFor({state:'visible'});
  const measured=$('machine-a-measured');
  for(const [id,value] of Object.entries({holderDiameter:28,holderLength:35,'a-chuck-diameter':50,'a-chuck-length':40,
   'a-jaws-count':4,'a-jaws-depth':14,'a-jaws-width':8,'a-jaws-height':10,'a-tailstock-diameter':40,
   'a-tailstock-length':60,'a-tailstock-tipDiameter':21,'a-tailstock-tipLength':18.2})){
   assert.equal(Number(await $('machine-'+id).inputValue()),value,id);
  }
  assert(!(await measured.isChecked()));
  assert(await $('machine-a-jaws-gripDiameter').isHidden());
  await $('machine-a-jaws-count').scrollIntoViewIfNeeded();await shot('castanhas');
  await $('machine-a-tailstock-tipLength').scrollIntoViewIfNeeded();await shot('contraponto');
  await measured.check();await $('machine-a-jaws-gripDiameter').fill('42');
  await click('machine-apply');
  await page.waitForFunction(()=>!selectedMachine.rotaryA.exampleHardware);
  assert.equal(await page.evaluate(()=>selectedMachine.rotaryA.jaws.gripDiameter),42);
  assert.equal(await page.evaluate(()=>readMachineLibrary().find(m=>m.id==='default-machine-xyza').rotaryA.exampleHardware),true);
  await page.goto('about:blank');await page.goto(file);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  await click('ribbon-four-axis');await click('workbench-continuous');await click('ribbon-active-trace');
  await $('wrap-string').fill('CAM');await $('wrap-height').fill('10');await click('wrap-create');
  await $('finish-stock-diameter').waitFor({state:'visible'});
  await $('finish-stock-diameter').fill('38');await $('finish-stock-diameter').blur();await click('finish-continue');
  await click('generate');await page.waitForFunction(()=>!worker);
  assert(await page.evaluate(()=>result?.paths.length>0),await $('calculation-status').textContent());
  await click('save-operation');assert.equal(await page.evaluate(()=>entries.length),1);
  const readNC=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())));
  const pt=await readNC();
  assert(pt.some(line=>line.includes('DIMENSOES DE EXEMPLO')));
  await page.locator('.ribbon [data-panel=output]').first().click();
  await $('post-english').check();
  const en=await readNC();
  assert(en.some(line=>line.includes('EXAMPLE DIMENSIONS')));
  const commands=lines=>lines.filter(line=>!line.startsWith('('));
  assert.deepEqual(commands(en),commands(pt));
  await $('post-english').uncheck();
  assert.deepEqual(await readNC(),pt);
  await page.evaluate(()=>camWorkspace.close());
  await shot('trace');
  await page.locator('.ribbon [data-panel=simulation]').first().click();await click('sim-end');
  await page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6);
  assert(await page.evaluate(()=>!sim.safety.paused&&sim.stock.removed>0),await $('sim-alert-hit').textContent());
  await shot('simulacao');
  assert.deepEqual(errors,[]);console.log('PASS: sample hardware, explicit measured opening, untouched library, Trace on Ø38 stock, simulation and NC warning.');
 }catch(e){await shot('erro');console.log(errors);throw e;}finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack||e).slice(0,560));process.exitCode=1});
