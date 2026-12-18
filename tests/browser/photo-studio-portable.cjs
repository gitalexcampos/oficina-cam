// node tests/browser/photo-studio-portable.cjs <portable folder> [photo.jpg]
// With CAM_TEST_MODULES=1 the browser receives modular source files via intercepted requests.
const {chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve(process.argv[2]),source=process.argv[3]?path.resolve(process.argv[3]):path.join(__dirname,'../fixtures','retrato.jpg');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1536,height:920},locale:'pt-BR'}),errors=[];
 page.setDefaultTimeout(18000);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?'Photo V-Carve':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 const by=id=>page.locator('#'+id),click=id=>by(id).click(),txt=id=>by(id).textContent();
 const settled=()=>page.locator('#photo-visual[aria-busy="false"]').waitFor();
 const ready=async()=>{await settled();await page.locator('#relief-accept:enabled').waitFor();};
 async function open(button,file){
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),click(button)]);
  await picker.setFiles(file);
 }
 const idle=()=>page.waitForFunction(()=>!document.querySelector('dialog.relief-import')&&(typeof projectIOBusy==='undefined'||!projectIOBusy));
 const painted=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 const modules=!!process.env.CAM_TEST_MODULES;
 try{
  if(modules){
   const origin='http://127.0.0.1:47191/';
   const {runtimeNames,runtimeBytes}=await import('../../scripts/build/sources.mjs');
   await page.context().route('**/*',route=>{
    const url=route.request().url();if(!url.startsWith(origin))return route.abort();
    const file=url.slice(origin.length).split('?')[0]||'index.html';
    if(!runtimeNames.includes(file))return route.abort();
    const type={'.js':'text/javascript','.html':'text/html','.css':'text/css'}[path.extname(file)];
    return route.fulfill({body:runtimeBytes(file),contentType:type});
   });
   await page.goto(origin);
  }else await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  assert.equal(await by('startup-language').inputValue(),'en');
  await by('startup-language').selectOption('pt');await click('startup-continue');
  await open('ribbon-model',source);await click('photo-tab');await ready();
  assert.equal(await by('photo-profile').inputValue(),'p1');
  await by('relief-width').fill('160');await by('photo-stock').fill('15');await ready();await painted();
  assert.equal(await txt('photo-pitch'),'0.9 mm');
  const options=await by('photo-tool').locator('option').allTextContents();
  assert.deepEqual(options.map(label=>label.split(' · ').slice(0,2).join(' ')),['T8 V 60°','T9 V 30°','T10 V 90°']);
  assert.equal(await txt('photo-width'),'0.729 mm');assert.equal(await txt('photo-worst'),'0.103 mm');
  await by('photo-tool').selectOption('1');await ready();assert.match(await txt('photo-guide'),/finos/);
  assert.equal(await txt('photo-width'),'0.392 mm');
  await by('photo-tool').selectOption('2');await ready();assert.match(await txt('photo-guide'),/largos/);
  assert.equal(await txt('photo-limit'),'0.299 mm');assert.equal(await txt('photo-worst'),'0.1 mm');
  await by('photo-tool').selectOption('0');await ready();await painted();
  assert.equal(await txt('photo-width'),'0.729 mm');assert.equal(await txt('photo-limit'),'0.545 mm');
  console.log('P1',await txt('photo-duration'),await txt('relief-size'));
  if(!modules)await page.screenshot({path:path.join(out,'Photo-P1.png')});
  await click('photo-plus');assert.equal(await txt('photo-zoom'),'140%');
  await by('photo-original').press('ArrowRight');await by('photo-preview').press('Home');assert.equal(await txt('photo-zoom'),'100%');
  await by('photo-frames').locator('[data-source="grid"]').click();await by('photo-frames').locator('[data-render="coverage"]').click();await painted();
  if(!modules)await page.screenshot({path:path.join(out,'Photo-Cobertura.png')});
  await by('photo-layout').locator('button[data-layout="right"]').click();assert.ok(await by('photo-original').isHidden());
  await by('photo-layout').locator('button[data-layout="both"]').click();await by('photo-frames').locator('[data-source="image"]').click();await by('photo-frames').locator('[data-render="wood"]').click();
  await by('photo-spacing').fill('.05');await settled();assert.ok(await by('relief-accept').isDisabled());
  assert.match(await txt('relief-size'),/passo/);
  await by('photo-lock').selectOption('depth');await ready();assert.match(await txt('photo-warning'),/Passo ampliado/);
  await by('photo-depth').fill('8');await settled();assert.ok(await by('relief-accept').isDisabled());
  await by('photo-depth').fill('0.545');await by('photo-spacing').fill('0.9');await by('photo-lock').selectOption('spacing');
  await by('photo-profile').selectOption('p2');await ready();await painted();
  assert.equal(await txt('photo-pitch'),'0.8 mm');assert.equal(await txt('photo-limit'),'0.455 mm');
  console.log('P2',await txt('photo-duration'),await txt('relief-size'));
  if(!modules)await page.screenshot({path:path.join(out,'Photo-P2.png')});
  await by('photo-angle').fill('39');await by('photo-angle').fill('47');await by('photo-angle').fill('22');
  await by('relief-width').fill('40');await by('photo-filter').uncheck();await ready();
  const preview=await txt('photo-duration'),metrics=await txt('relief-size');
  await click('relief-accept');await idle();await page.locator('.operation-node').first().waitFor();
  if(!modules){
   const op=await page.evaluate(()=>{
    const {result:r,parameters:p}=entries[0];
    return {angle:p.photo.angle,filter:p.photo.finish.filter,tool:p.tipDiameter,size:model.size,points:r.photoInfo.points,
     duration:formatMachiningHours(operationTimeEstimate(r,r.p.safe,selectedMachine).duration)};
   });
   assert.equal(op.angle,22);assert.equal(op.filter,false);assert.equal(op.tool,.1);assert.equal(op.size[2],15);
   assert.ok(metrics.includes(op.points+' pontos'));assert.equal(op.duration,preview);
   const file=path.join(out,'Test-P2.ofcam'),download=page.waitForEvent('download');
   await click('ribbon-project-save');await(await download).saveAs(file);
   const doc=JSON.parse(fs.readFileSync(file));assert.equal(doc.version,23);const photo=doc.operations[0].parameters.photo;
   assert.equal(doc.operations[0].toolNumber,8);assert.equal(doc.operations[0].parameters.libraryToolId,'default-vbit-60-01-3175');
   assert.equal(photo.original,fs.readFileSync(source).toString('base64'));assert.equal(photo.finish.mode,'p2');
   await page.reload();await open('startup-open',file);await page.waitForFunction(()=>entries[0]?.parameters?.operation==='photo'&&!projectIOBusy);
  }
  await page.locator('.operation-node').first().click();await ready();
  assert.equal(await by('photo-profile').inputValue(),'p2');assert.ok(!await by('photo-filter').isChecked());assert.equal(await txt('photo-duration'),preview);
  assert.equal(await by('photo-stock').inputValue(),'15');assert.ok(await by('photo-stock').getAttribute('readonly')!==null);
  await by('photo-profile').selectOption('p1');await click('relief-cancel');await idle();
  await page.locator('.operation-node').first().click();await ready();assert.equal(await by('photo-profile').inputValue(),'p2');
  await by('photo-profile').selectOption('p1');await ready();await click('relief-accept');await idle();
  if(!modules){
   assert.equal(await page.evaluate(()=>entries[0].parameters.photo.finish.mode),'p1');
   await page.evaluate(()=>{camWorkspace.open('simulation',undefined,{force:true});showProgram();});
   await click('sim-inspect');await page.waitForFunction(()=>sim?.kind==='done',null,{timeout:90000});
   assert.ok(await page.evaluate(()=>sim.stock.removed>0));
   assert.ok(await page.evaluate(()=>Array.from(programGcodeLines(createProgram(entries))).some(line=>line.includes('G1'))));
  }
  assert.deepEqual(errors,[]);console.log('PASS Photo studio: '+(modules?'modules':'portable, .ofcam, timing, stock, Mach3')+', profiles, preview, zoom, error recovery, latest input, cancel and edit.');
 }catch(error){console.error(errors,await page.evaluate(()=>[document.querySelector('#relief-size')?.textContent,document.querySelector('#status')?.textContent]));throw error;}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
