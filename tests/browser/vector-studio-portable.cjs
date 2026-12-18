// node tests/browser/vector-studio-portable.cjs <portable folder> [photo.jpg]
const {chromium}=require('playwright-core');
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve(process.argv[2]),fixtures=path.join(__dirname,'../fixtures');
 const photo=process.argv[3]?path.resolve(process.argv[3]):path.join(fixtures,'retrato.jpg');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({offline:true,viewport:{width:1536,height:920}}),errors=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept(d.type()==='prompt'?'Tonal hatching':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 const by=id=>page.locator('#'+id),click=id=>by(id).click();
 const ready=()=>page.waitForFunction(()=>document.querySelector('#relief-accept')?.disabled===false&&
  document.querySelector('#vector-visual')?.getAttribute('aria-busy')!=='true');
 const settled=()=>page.locator('#vector-visual[aria-busy="false"]').waitFor();
 const choose=async(id,value)=>{await by('vector-'+id).selectOption(value);await settled();};
 async function file(button,filename){
  const picker=page.waitForEvent('filechooser');await click(button);await(await picker).setFiles(filename);
 }
 async function open(filename){
  await file('ribbon-model',filename);await click('vector-tab');await settled();
 }
 const idle=()=>page.waitForFunction(()=>!document.querySelector('dialog.relief-import')&&(typeof projectIOBusy==='undefined'||!projectIOBusy));
 const snapshot=()=>page.evaluate(()=>typeof projectRevision==='undefined'?document.querySelectorAll('.operation-node').length:[projectRevision,projectTabs.length,entries.length,projectSource?.name]);
 try{
  if(process.env.CAM_TEST_MODULES){
   // Emulate static hosting without a server or any outside requests.
   const origin='http://127.0.0.1:47191/';
   const {runtimeNames,runtimeBytes}=await import('../../scripts/build/sources.mjs');
   await page.context().route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith(origin))return route.abort();
    const file=url.slice(origin.length).split('?')[0]||'index.html';
    if(!runtimeNames.includes(file))return route.abort();
    const type={'.js':'text/javascript','.html':'text/html','.css':'text/css'}[path.extname(file)];
    return route.fulfill({body:runtimeBytes(file),contentType:type});
   });
   await page.goto(origin);
  }else await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  assert.equal(await by('startup-language').inputValue(),'en');await click('startup-continue');
  const initial=await snapshot();
  await open(path.join(fixtures,'preparacao','Logo.png'));await ready();
  assert.equal(await by('vector-invert').isChecked(),false,'Logo starts with dark tones');
  for(const quality of ['faithful','compact','original']){await choose('quality',quality);await ready();}
  await choose('preparation','auto');await ready();
  await choose('output','center');await choose('center','adjusted');await choose('view','both');await ready();
  await click('vector-plus');await page.waitForFunction(()=>document.getElementById('vector-zoom').textContent!=='100%');
  await click('vector-fit');await page.waitForFunction(()=>document.getElementById('vector-zoom').textContent==='100%');
  await click('photo-tab');await click('relief-tab');await click('vector-tab');await ready();
  assert.equal(await by('vector-view').inputValue(),'both');assert.equal(await by('vector-center').inputValue(),'adjusted');
  // Close while a new request is still pending. The old result must not commit.
  await page.evaluate(()=>{
   const grid=document.getElementById('vector-grid');grid.value=grid.value==='256'?'512':'256';
   grid.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('relief-cancel').click();
  });
  await idle();assert.deepEqual(await snapshot(),initial);
  await open(photo);await choose('mode','photo');
  const invert=by('vector-invert');
  assert.equal(await by('vector-method').inputValue(),'mixed');
  assert.equal(await invert.isChecked(),true,'Mixed starts with light tones');
  await invert.uncheck();await settled();
  await choose('method','fine');
  assert.equal(await invert.isChecked(),false,'Fine bands starts with dark tones');
  await invert.check();await settled();
  await choose('method','mixed');
  assert.equal(await invert.isChecked(),false,'Returning to Mixed preserves the dark-tone selection');
  for(const [lang,label] of [['en','Tonal hatching'],['es','Rayado tonal']]){
   await page.evaluate(async ([code,modules])=>{if(modules)(await import('./i18n.js')).setLanguage(code);else setLanguage(code);},[lang,!!process.env.CAM_TEST_MODULES]);
   await page.waitForFunction(value=>document.querySelector('#vector-method option[value=hatch]').textContent===value,label);
   assert.doesNotMatch(await page.locator('.relief-import').innerText(),/Definir foco|Hachuras tonais|Restaurar Misto|Vetorizar desenho|Limpeza ·|Espessura do bloco/);
  }
  await click('vector-focus');
  const box=await by('vector-original').boundingBox();
  await page.mouse.move(box.x+box.width*.35,box.y+box.height*.32);await page.mouse.down();
  await page.mouse.move(box.x+box.width*.66,box.y+box.height*.65,{steps:6});await page.mouse.up();
  await by('vector-unfocus').waitFor();await settled();await click('vector-reset');await settled();
  assert.ok(await by('vector-unfocus').isHidden());
  assert.equal(await invert.isChecked(),true,'Reset Mixed restores light tones');
  await choose('method','fine');
  assert.equal(await invert.isChecked(),true,'Reset Mixed leaves the Fine bands selection intact');
  for(const method of ['tones','light','balanced','detail','layers'])await choose('method',method);
  assert.ok(await by('relief-accept').isDisabled(),'Four-tone comparison is preview-only');
  await choose('method','hatch');await ready();
  assert.equal(await invert.isChecked(),false,'Hatching starts with dark tones');
  await by('vector-spacing').fill('0');assert.ok(await by('relief-accept').isDisabled());
  await by('vector-spacing').fill('.65');await by('vector-angle').fill('0');await ready();
  await page.screenshot({path:path.join(out,process.env.CAM_TEST_MODULES?'Vector-module-hatch.png':'Vector-studio-hatch.png')});
  await click('relief-accept');await idle();
  if(process.env.CAM_TEST_MODULES){
   await page.waitForFunction(filename=>document.body.innerText.includes(filename),path.basename(photo));
   assert.deepEqual(errors,[]);console.log('PASS offline ES modules, image import and worker, profile switching and vector commit.');return;
  }
  const drawing=()=>page.evaluate(()=>model.dxf),saved=await drawing();
  assert.equal(saved.sourceFormat,'bitmap');assert.ok(saved.vectorPaths.length>1);
  assert.ok(saved.vectorPaths.every(p=>p.rule==='none'&&!p.closed&&p.count===1));
  assert.ok(saved.segments.every(s=>Math.abs(s.a[1]-s.b[1])<1e-7),'Only the latest 0° hatching may reach the project');
  const count=await page.evaluate(()=>{
   const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'trace',dxfProfileIds:dxfPaths(model.dxf).map(q=>q.id),areaMode:'dxf-profile',depth:.4,safe:5,marginX:0,marginY:0,top:0};
   return generate(model,p).paths.length;
  });
  assert.equal(count,saved.vectorPaths.length);
  const project=path.join(out,'Vector-studio.ofcam'),save=page.waitForEvent('download');
  await click('ribbon-project-save');await(await save).saveAs(project);
  await page.reload();await file('startup-open',project);
  await page.waitForFunction(()=>model.dxf?.sourceFormat==='bitmap'&&!projectIOBusy);
  assert.deepEqual(await drawing(),saved);assert.deepEqual(errors,[]);
  console.log('PASS: offline vector studio, logo, preview modes, cancelled work, EN/ES, focus reset, layers, hatching, Trace and project round trip.');
 }catch(error){
  console.error(await page.evaluate(()=>['vector-warning','vector-hint','relief-size','status'].map(id=>document.getElementById(id)?.textContent)),errors);
  await page.screenshot({path:path.join(out,'Vector-studio-error.png')});throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
