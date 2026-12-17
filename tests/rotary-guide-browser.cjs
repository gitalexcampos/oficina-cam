// node tests/rotary-guide-browser.cjs <portable folder> <surface samples> <evidence>
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),samples=path.resolve(process.argv[3]),dir=path.resolve(process.argv[4]);
const name='Cabo-canelado.stl',stl=fs.readFileSync(path.join(samples,name)).toString('base64');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1366,height:768},reducedMotion:'reduce'});
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>{console.error(e.stack?.slice(0,450));errors.push(e.message);});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const $=id=>page.locator('#'+id),click=id=>$(id).click();
  const shot=key=>page.screenshot({path:path.join(dir,key+'.png'),animations:'disabled'});
  const visible=id=>$(id).waitFor({state:'visible'}),hidden=id=>$(id).waitFor({state:'hidden'});
  const state=()=>page.evaluate(()=>({
   tab:activeProjectTabId,revision:projectRevision,dirty:projectDirty,source:projectSource?.key,
   name:projectSource?.name,triangles:originalModel.triangles.length,setup:captureSharedSetup(),
   machine:selectedMachine,post:selectedPostProcessor,rotation:appliedRotation,indexed:!!rotary,
   angle:rotary?.view.angle,wrapped:cylTrace?.surface.current()??null,assembly:!!assembly,
   operation,draft:draftPending,editing:editingId,entries:entries.length,result:!!result
  }));
  const guide=async(id='ribbon-four-axis')=>{
   await click(id);await visible('rotary-dialog');
   await visible('rotary-mode-indexed');await visible('rotary-mode-continuous');
  };
  const continuous=async()=>{
   await guide();await click('rotary-mode-continuous');
   for(const k of ['rough','model','relief','trace'])await visible('rotary-choice-'+k);
  };
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  await page.evaluate(async({name,stl})=>{
   setLanguage('pt',{persist:false});
   const bytes=Uint8Array.from(atob(stl),ch=>ch.charCodeAt(0));
   await loadSTLFile(new File([bytes],name,{type:'model/stl'}),null,false);
  },{name,stl});
  assert.match(await page.locator('html').getAttribute('lang'),/^pt\b/);
  const initial=await state();
  assert.equal(initial.name,name);assert(initial.triangles>0&&initial.source);
  assert(!initial.indexed&&!initial.entries&&!initial.draft&&!initial.assembly);
  assert.equal(await $('rotary-dialog').count(),0,'Importing an STL must not load the rotary editor');
  assert.equal(await page.locator('.ribbon [data-rotary-action]:visible').count(),0);
  await guide();await visible('rotary-apply');
  await shot('Indexado-configurar');
  assert(await $('rotary-choice-rough').isHidden(),'Indexed mode must open by default');
  await click('rotary-mode-continuous');await visible('rotary-choice-rough');
  await shot('Guia-4-eixos');
  await click('rotary-cancel');await hidden('rotary-dialog');
  assert.deepEqual(await state(),initial,'Opening and cancelling the guide changed the STL project');

  await page.evaluate(()=>camWorkspace.open('setup','stock'));
  await guide('rotary-open');await click('rotary-mode-indexed');await click('rotary-apply');
  await hidden('rotary-dialog');await visible('rotary-dock');
  assert.equal((await state()).angle,0);
  for(const k of ['rough','model','relief'])assert(await $('ribbon-rotary-'+k).isDisabled());
  assert(await $('ribbon-cylinder-trace').isDisabled());
  assert(await page.locator('.ribbon [data-cam-help="parallel"]').isEnabled());
  await guide();await click('rotary-mode-continuous');await click('rotary-cancel');
  assert.equal((await state()).angle,0);
  await page.locator('#rotary-dock [data-a="90"]').click();
  await page.waitForFunction(()=>rotary?.view.angle===90);
  assert.match(await $('rotary-dock-angle').innerText(),/A\s*90\s*°/);
  assert.equal(await $('rotary-angle').inputValue(),'90');
  await shot('Indexado-A90');
  await guide();await click('rotary-exit');await hidden('rotary-dialog');await hidden('rotary-dock');
  const xyz=await state();
  assert(!xyz.indexed&&!xyz.entries&&!xyz.draft&&!xyz.wrapped);
  assert.equal(xyz.source,initial.source);assert.deepEqual(xyz.setup,initial.setup);
  for(const mode of ['rough','model','relief','trace']){
   await continuous();await click('rotary-choice-'+mode);
   const trace=mode==='trace',dialog=trace?'wrap-dialog':'finish-dialog';
   await visible(dialog);
   if(trace)assert(await $('wrap-current').isHidden());
   else{
    assert.equal(await $('finish-current').isVisible(),mode!=='relief');
    assert.match(await page.locator('#finish-dialog h2').innerText(),{rough:/desbaste/i,model:/acabamento/i,relief:/relevo/i}[mode]);
   }
   await click(trace?'wrap-cancel':'finish-cancel');await hidden(dialog);
   if(await $('rotary-dialog').isVisible())await click('rotary-cancel');
   assert.deepEqual(await state(),xyz,'Cancelling '+mode+' changed the project');
  }
  await continuous();await click('rotary-choice-rough');await visible('finish-dialog');
  await click('finish-current');await visible('finish-strategy');
  assert(await $('rotary-dock').isHidden());
  const rough=await state();
  assert.equal(rough.source,initial.source);assert.equal(rough.tab,initial.tab);
  assert.equal(rough.wrapped,'model');assert(!rough.indexed&&!rough.entries);
  assert(await page.evaluate(()=>cylTrace.surface.read().roughing===true));
  await shot('Desbaste-rotativo');
  assert.equal(await page.locator('.ribbon [data-cam-help="parallel"]:enabled').count(),0);
  assert.equal(await page.locator('.ribbon [data-cam-help="face"]:enabled').count(),0);
  assert.deepEqual(await page.locator('.ribbon [data-rotary-action]:visible:enabled').evaluateAll(ns=>ns.map(n=>n.dataset.rotaryAction)),['rough','model']);
  assert(await $('ribbon-cylinder-trace').isDisabled());
  assert(await $('ribbon-rotary-relief').isDisabled());
  await guide();
  assert(await $('rotary-choice-relief').isDisabled());
  assert(await $('rotary-choice-trace').isDisabled());
  await click('rotary-cancel');
  await click('ribbon-active-model');await click('finish-current');await visible('operation-confirm');
  await click('operation-confirm-cancel');
  assert(await page.evaluate(()=>cylTrace.surface.read().roughing));
  await click('ribbon-active-model');await click('finish-current');await click('operation-confirm-discard');
  await page.waitForFunction(()=>cylTrace.surface.operation()==='model');
  assert(!await page.evaluate(()=>cylTrace.surface.read().roughing));
  assert.deepEqual(errors,[]);
  console.log('PASS: offline 4-axis guide at 1366×768, indexed A90, cancel all four choices and rough the current STL.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
