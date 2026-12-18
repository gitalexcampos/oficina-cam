// Usage: node tests/browser/photo-portable.cjs <portable/test output directory>
// retrato.jpg: Matplotlib v3.10.0 sample_data/grace_hopper.jpg (US Navy portrait).
// Requires playwright-core and Chromium (or CAM_BROWSER pointing to Edge/Chrome).
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({offline:true,viewport:{width:1490,height:960},locale:'pt-BR'}),out=path.resolve(process.argv[2]),fixtures=path.join(__dirname,'../fixtures'),errors=[];
 const $=id=>page.locator('#'+id),state=()=>page.evaluate(()=>[projectRevision,entries.length,model.size,activeProjectTabId,projectSource?.key]);
 page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.message)});
 page.on('dialog',d=>d.accept(d.type()==='prompt'?'Retrato em madeira':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});page.setDefaultTimeout(10000);
 async function openImage(name,button='ribbon-model'){const c=page.waitForEvent('filechooser');await $(button).click();await (await c).setFiles(path.join(fixtures,name));await $('relief-title').waitFor();}
 try{
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);await $('startup-language').selectOption('pt');await $('startup-continue').click();
  const ready=()=>page.waitForFunction(()=>document.getElementById('photo-visual')?.getAttribute('aria-busy')==='false');
  const before=await state();await openImage('retrato.jpg','ribbon-model');
  assert.equal(await $('relief-tab').getAttribute('aria-selected'),'true');await $('photo-tab').click();
  await $('photo-profile').selectOption('classic');await ready();
  assert.match(await $('relief-size').textContent(),/resolução reduzida/);
  await $('photo-depth').fill('11');await ready();assert.ok(await $('relief-accept').isDisabled());assert.match(await $('relief-size').textContent(),/corte útil/);
  await $('relief-cancel').click();
  assert.deepEqual(await state(),before);
  await page.evaluate(()=>{
   const storage=appStorage(),tools=readToolLibrary(storage);
   tools.push({id:'photo-test-v',name:'V de teste',tool:'vbit',toolNumber:31,diameter:6,flute:6,flutes:2,vAngle:60,tipDiameter:.2,reach:12,feed:600,plunge:120,rpm:12000,notes:''});
   storage.setItem('oficina-cam.tools.v1',serializeToolLibrary(tools));
  });
  await openImage('retrato.jpg');
  await page.locator('.relief-import details:has(#crop-x) > summary').click();await $('crop-x').fill('4');await $('crop-w').fill('450');await $('crop-h').fill('500');await $('relief-width').fill('36');
  await $('relief-range').fill('2.3');await $('relief-invert').check();await $('photo-tab').click();
  await $('photo-profile').selectOption('classic');
  const custom=await $('photo-tool').locator('option').filter({hasText:'V de teste'}).getAttribute('value');
  await $('photo-tool').selectOption(custom);await $('photo-contrast').fill('1.2');await $('photo-angle').fill('28');await $('photo-spacing').fill('0.7');await $('photo-depth').fill('1');
  assert.match(await $('photo-tool').textContent(),/T31.*V de teste/);await ready();assert.match(await $('photo-warning').textContent(),/sobrepor/);await $('relief-tab').click();
  assert.equal(await $('relief-range').inputValue(),'2.3');assert.ok(await $('relief-invert').isChecked());assert.equal(await $('image-height').inputValue(),'40');
  await $('photo-tab').click();assert.equal(await $('photo-angle').inputValue(),'28');assert.ok(!await $('photo-invert').isChecked());
  assert.deepEqual(await state(),before);
  await $('relief-accept').click();await page.waitForFunction(()=>entries.length===1&&!projectIOBusy);
  const orig=await page.evaluate(()=>entries[0].parameters.photo.original);
  assert.equal(orig,fs.readFileSync(path.join(fixtures,'retrato.jpg')).toString('base64'));
  assert.deepEqual(await page.evaluate(()=>[model.triangles.length,projectSource,entries[0].parameters.operation]),[12,null,'photo']);
  const s=await state();await openImage('relevo.png');await $('photo-tab').click();await $('relief-cancel').click();assert.deepEqual(await state(),s);
  const f=path.join(out,'Exemplo-Photo-VCarve.ofcam'),save=page.waitForEvent('download');await $('ribbon-project-save').click();await (await save).saveAs(f);
  const doc=JSON.parse(fs.readFileSync(f));assert.equal(doc.version,13);assert.equal(doc.operations[0].toolNumber,31);assert.equal(doc.operations[0].parameters.tipDiameter,.2);assert.equal(doc.operations[0].parameters.photo.original,orig);
  await page.reload();const choose=page.waitForEvent('filechooser');await $('startup-open').click();await (await choose).setFiles(f);
  await page.waitForFunction(()=>entries[0]?.parameters?.operation==='photo'&&!projectIOBusy);
  const edit=async()=>{await page.locator('.operation-node').first().click();await $('photo-preview').waitFor();};
  await edit();assert.equal(await $('photo-profile').inputValue(),'classic');assert.equal(await $('photo-tab').getAttribute('aria-selected'),'true');assert.equal(await $('crop-x').inputValue(),'4');assert.equal(await $('photo-contrast').inputValue(),'1.2');
  await $('photo-spacing').fill('1.4');await $('relief-cancel').click();assert.equal(await page.evaluate(()=>entries[0].parameters.photo.spacing),.7);
  await edit();await $('photo-angle').fill('27');await ready();await $('photo-preview').screenshot({path:path.join(out,'Previa-Photo.png')});await $('relief-accept').click();await page.waitForFunction(()=>entries[0].parameters.photo.angle===27&&!projectIOBusy);
  await page.evaluate(()=>calculateSavedOperations());await page.waitForFunction(()=>entries[0].result?.paths.length&&!recalculationRun,null,{timeout:90000});await $('recalc-dialog-close').click();
  await page.evaluate(()=>{camWorkspace.open('simulation',undefined,{force:true});showProgram();});await $('sim-inspect').click();await page.waitForFunction(()=>sim?.kind==='done',null,{timeout:100000});
  assert.ok(await page.evaluate(()=>sim.stock.removed>0));await $('sim-material').selectOption('walnut');assert.equal(await $('sim-material').inputValue(),'walnut');await page.screenshot({path:path.join(out,'Simulacao-Photo.png')});
  const nc=await page.evaluate(()=>Array.from(programGcodeLines(createProgram(entries))).join('\n'));assert.match(nc,/G1/);fs.writeFileSync(path.join(out,'Photo-Mach3.nc'),nc);
  const save2=page.waitForEvent('download');await $('ribbon-project-save').click();await (await save2).saveAs(f);
  await openImage('tons-transparentes.png');await $('photo-tab').click();await $('photo-invert').check();await $('relief-accept').click();
  await page.waitForFunction(()=>entries[0]?.parameters.photo?.name==='tons-transparentes.png'&&!projectIOBusy);
  assert.ok((await state())[3]!==s[3]);assert.ok(await page.evaluate(()=>projectTabs.length>=2));
  assert.deepEqual(errors,[]);console.log('PASS Edge: default, sharing/crop, independent settings, cancel, local JPEG, PNG alpha, edit/save/reopen, Mach3, worker, stock simulation, new tab.');
 }catch(e){console.error(await page.evaluate(()=>[document.querySelector('#relief-size')?.textContent,document.querySelector('#status')?.textContent,document.querySelector('#project-message')?.textContent,entries.length,[...document.querySelectorAll('dialog[open]')].map(i=>i.id)]));throw e;}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
