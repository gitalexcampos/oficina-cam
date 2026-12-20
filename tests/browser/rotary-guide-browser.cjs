// node tests/browser/rotary-guide-browser.cjs <portable folder> <surface samples> <evidence> [custom STL]
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),samples=path.resolve(process.argv[3]),dir=path.resolve(process.argv[4]);
const stl=process.argv[5]||path.join(samples,'Cabo-canelado.stl');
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
  const choose=async mode=>{await click('ribbon-four-axis');await click('workbench-'+mode);};
  const mode=async key=>page.waitForFunction(k=>document.querySelector('.ribbon').dataset.workbench===k,key);
  const actions=()=>page.locator('.ribbon [data-rotary-action]:visible').evaluateAll(ns=>ns.map(n=>n.dataset.rotaryAction));
  const normal=()=>page.locator('.ribbon [data-cam-help="parallel"]').isVisible();
  const solid=['face','contours2d','profile2d','adaptive3d','parallel','zContour','scallop','drill'];
  const labels=['3 eixos','4 eixos indexado','4 eixos rotativo'];
  const checkMenu=async(label,expected)=>{
   assert.equal(await page.locator('#ribbon-four-axis strong').textContent(),label);
   const commands=await page.locator('#workbench-operations .ribbon-command:visible').evaluateAll(ns=>ns.map(n=>n.dataset.rotaryAction||n.dataset.camHelp));
   assert.deepEqual(commands,expected);
   const picker=await page.locator('.operation-picker [data-op]:not([hidden])').evaluateAll(ns=>ns.map(n=>n.dataset.op).sort());
   assert.deepEqual(picker,label===labels[2]?[]:[...expected].sort());
  };
  const checkActions=async hasReach=>{
   const arrow=page.locator('[aria-controls="ribbon-actions-menu"]');
   await arrow.press('ArrowDown');
   const commands=page.locator('#ribbon-actions-menu .ribbon-command:visible');
   assert.deepEqual(await commands.evaluateAll(list=>list.map(b=>b.dataset.camHelp)),hasReach?['analyze-reach','calculate']:['calculate']);
   assert(await commands.first().evaluate(b=>b===document.activeElement));
   await page.keyboard.press('Escape');
  };
  const ribbonStyle=()=>page.evaluate(()=>{
   const style=el=>{
    const css=getComputedStyle(el);
    return [css.backgroundColor,css.borderColor,css.color,css.fontSize,css.borderRadius];
   };
   const commands=[...document.querySelectorAll('#workbench-operations .ribbon-command')].filter(b=>b.offsetWidth);
   const common=style(document.querySelector('#ribbon-model'));
   return {selector:style(document.querySelector('#ribbon-four-axis')),matches:commands.every(b=>JSON.stringify(style(b))===JSON.stringify(common))};
  });
  const tabs=()=>page.evaluate(()=>projectTabs.length);
  const imported=()=>page.waitForFunction(()=>!!projectSource&&!projectIOBusy);
  const orientation=async indexed=>{
   await visible('apply-rotation');
   assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
   assert(await $('apply-rotation').isEnabled());assert(await $('panel-stock').isHidden());
   const before=await state(),size=await page.evaluate(()=>model.size);
   assert.equal(before.indexed,indexed);
   await $('rotate-y').fill('90');assert(await $('rotary-orientation-stock').isDisabled());
   await click('apply-rotation');assert.deepEqual((await state()).rotation,[0,90,0]);
   assert.equal((await state()).draft,false);
   const swapped=await page.evaluate(()=>model.size);
   assert(Math.abs(swapped[0]-size[2])<.00001&&Math.abs(swapped[2]-size[0])<.00001);
   if(indexed){
    assert(await page.evaluate(()=>rotary.view.angle===0&&rotary.config.length>=model.size[0]-1e-6&&rotary.config.height>=model.size[2]-1e-6));
   }
   await click('reset-rotation');assert.deepEqual((await state()).rotation,[0,0,0]);
   assert.equal((await state()).source,before.source);assert.equal((await state()).entries,0);
   await shot(indexed?'Orientacao-indexada':'Orientacao-rotativa');
   await click('rotary-orientation-stock');await visible('panel-stock');
  };
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  assert.equal((await state()).machine.rotaryA.continuous,true);
  await mode('xyz');assert(await normal());
  await click('ribbon-four-axis');
  assert.equal(await $('rotary-settings').count(),0);
  await page.keyboard.press('ArrowDown');assert(await $('workbench-indexed').evaluate(el=>el===document.activeElement));
  await page.keyboard.press('Escape');await hidden('workbench-options');
  for(const lang of ['en','it','fr','es','ru','de','pt']){
   await page.evaluate(lang=>setLanguage(lang,{persist:false}),lang);
   await click('ribbon-four-axis');
   assert.equal(await page.locator('#workbench-options strong:visible').count(),3);
   assert(await page.locator('.workspace-label').evaluate(el=>el.offsetLeft<20&&el.clientWidth>80));
   assert(await page.locator('#workbench-options').evaluate(el=>el.clientHeight>=el.scrollHeight-1));
   await page.keyboard.press('Escape');
  }
  assert.deepEqual(await page.locator('#workbench-options strong').allTextContents(),labels);
  await checkMenu(labels[0],solid);await checkActions(true);
  await page.mouse.move(10,10);
  const normalStyle=await ribbonStyle();assert(normalStyle.matches);
  await choose('xyz');await visible('panel-stock');
  const initial=await state();
  await choose('indexed');await visible('rotary-apply');
  await checkMenu(labels[1],solid);await visible('panel-stock');
  assert.equal(await $('rotary-title').textContent(),labels[1]);
  await checkActions(true);await page.mouse.move(10,10);assert.deepEqual(await ribbonStyle(),normalStyle);
  await click('rotary-cancel');
  await mode('indexed');assert((await state()).indexed);
  assert(!await page.locator('dialog[open]').count());
  page.once('dialog',d=>d.accept());await choose('xyz');await mode('xyz');
  await page.evaluate(async()=>await newProjectTab());
  await choose('continuous');await mode('continuous');
  await page.waitForFunction(()=>originalModel===rotaryExample&&!!rotaryExample);
  await checkMenu(labels[2],['rough','model','relief','trace']);await visible('panel-stock');
  assert.equal(await $('finish-stock-title').textContent(),labels[2]+' · X / A');
  await checkActions(false);await page.mouse.move(10,10);assert.deepEqual(await ribbonStyle(),normalStyle);
  assert.equal(await page.locator('#panel-stock > :visible:not(#rotary-stock)').count(),0);
  assert(!await $('asm-add').isVisible());
  assert.deepEqual(await page.evaluate(()=>originalModel.size),[80,36,36]);
  assert.deepEqual(await actions(),['rough','model','relief','trace']);assert(!await normal());
  assert(!(await state()).dirty);
  await shot('Cabo-exemplo');await click('ribbon-four-axis');await shot('Trocar-ambiente');await page.keyboard.press('Escape');
  for(const key of ['rough','model','relief','trace']){
   const before=await state();
   await click('ribbon-active-'+key);const trace=key==='trace';
   await visible(trace?'wrap-dialog':'finish-dialog');
   if(!trace)assert.equal(await $('finish-current').isVisible(),key!=='relief');
   await click(trace?'wrap-cancel':'finish-cancel');
   assert.deepEqual(await state(),before);
  }
  await choose('xyz');await mode('xyz');
  await checkMenu(labels[0],solid);await visible('panel-stock');
  assert.deepEqual((await state()).triangles,initial.triangles);
  await choose('indexed');await click('rotary-apply');await visible('rotary-dock');
  assert.deepEqual(await actions(),[]);assert(await normal());
  await page.locator('#rotary-dock [data-a="90"]').click();
  assert.equal((await state()).angle,90);
  await shot('Indexado-A90');
  page.once('dialog',d=>d.accept());await choose('xyz');await mode('xyz');
  assert.deepEqual((await state()).setup,initial.setup);
  await page.evaluate(async()=>await newProjectTab());
  await $('file').setInputFiles(stl);await imported();
  await visible('apply-rotation');assert(await $('rotary-orientation-stock').isHidden());
  assert(await normal());await click('ribbon-four-axis');
  for(const key of ['continuous','indexed'])assert(await $('workbench-'+key).isDisabled());
  await visible('workbench-lock');await page.keyboard.press('Escape');
  const xyz=await state();
  const xyzDocument=await page.evaluate(()=>serializeProject(captureProjectState()));
  await page.evaluate(async()=>await newProjectTab());
  await choose('continuous');await mode('continuous');
  const count=await tabs();
  await $('file').setInputFiles(stl);await imported();await orientation(false);await visible('finish-stock-diameter');
  assert.equal(await tabs(),count);
  await checkMenu(labels[2],['rough','model']);assert(!await normal());
  assert(await page.evaluate(()=>originalModel!==rotaryExample&&originalModel.triangles.length>0&&!entries.length&&!draftPending));
  await shot('Bloco-rotativo');
  const d=Number(await $('finish-stock-diameter').inputValue())+.5;
  await $('finish-stock-diameter').fill(String(d));await $('finish-stock-diameter').blur();
  const saved=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(saved).rotaryStock.diameter,d);
  await click('ribbon-four-axis');assert(await $('workbench-xyz').isDisabled());
  await visible('workbench-lock');await shot('Bloqueio-4-eixos');await page.keyboard.press('Escape');
  const active=await state();
  await page.evaluate(async id=>await activateProjectTab(id),xyz.tab);await mode('xyz');
  await page.evaluate(async id=>await activateProjectTab(id),active.tab);await mode('continuous');
  await click('ribbon-active-rough');await click('finish-current');
  await visible('finish-strategy');
  assert.equal(Number(await $('finish-diameter').inputValue()),d);
  assert(await page.evaluate(()=>cylTrace.surface.read().roughing));
  await click('ribbon-active-model');await click('finish-current');await visible('operation-confirm');
  await click('operation-confirm-cancel');
  assert(await page.evaluate(()=>cylTrace.surface.read().roughing));
  await click('ribbon-active-model');await click('finish-current');await click('operation-confirm-discard');
  await page.waitForFunction(()=>cylTrace.surface.operation()==='model');
  await page.evaluate(async()=>await newProjectTab());
  const reopened=await page.evaluate(async text=>await openProjectFile(new File([text],'Stock.ofcam')),saved);
  assert(reopened.ok,reopened.message);await mode('continuous');
  assert.equal(await page.evaluate(()=>rotaryStock.diameter),d);
  assert.deepEqual(await actions(),['rough','model']);assert(!await normal());
  await page.evaluate(async()=>await newProjectTab());
  await choose('continuous');await mode('continuous');
  const beforeFile=await tabs();
  await click('ribbon-active-rough');await $('finish-file').setInputFiles(stl);
  await imported();await orientation(false);await visible('finish-continue');await visible('finish-stock-diameter');assert.equal(await tabs(),beforeFile);
  assert.deepEqual(await actions(),['rough','model']);assert(!await normal());
  assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'stock');
  await shot('Desbaste-rotativo');await click('finish-continue');await visible('finish-strategy');
  assert.equal(await page.evaluate(()=>cylTrace.surface.operation()),'rough');
  await click('generate');await page.waitForFunction(()=>!worker&&!recalculationRun,null,{timeout:90000});
  const readCalculation=()=>page.evaluate(()=>[document.getElementById('status').textContent,result?.paths.length,selectedMachine.name,originalModel.triangles.length]);
  let calculation=await readCalculation();
  if(process.argv[5]&&!calculation[1]){
   console.log('Initial tool:',calculation[0]);
   assert.match(calculation[0],/Desbaste rotativo 3D.*corte útil/);
   // Test fixture only. The production defaults must not bypass the flute check.
   await page.evaluate(()=>{
    for(const [key,v] of Object.entries({tool:'flat',diameter:12,flute:62,reach:75,shankDiameter:12,libraryToolId:''}))document.getElementById(key).value=v;
    invalidate();
   });
   await click('generate');await page.waitForFunction(()=>!worker&&!recalculationRun,null,{timeout:90000});
   calculation=await readCalculation();
  }
  console.log('Default machine, roughing:',calculation);
  if(process.argv[5]&&!calculation[1]){
   // An upright cross has sections away from the axis. Test the guard, then
   // explicitly reorient the part along X through the normal setup panel.
   assert.match(calculation[0],/Desbaste rotativo 3D.*superfície radial/);
   await page.evaluate(async()=>await newProjectTab());
   await choose('continuous');await mode('continuous');
   await $('file').setInputFiles(stl);await imported();await click('tab-stock');await visible('finish-stock-diameter');
   await click('finish-align');assert.deepEqual((await state()).rotation,[0,90,0]);
   await shot('Cruz-alinhada');
   await click('ribbon-active-rough');await click('finish-current');await visible('finish-strategy');
   await page.evaluate(()=>{
    for(const [key,v] of Object.entries({tool:'flat',diameter:10,flute:40,reach:55,shankDiameter:10,libraryToolId:''}))document.getElementById(key).value=v;
    invalidate();
   });
   await click('generate');await page.waitForFunction(()=>!worker&&!recalculationRun,null,{timeout:90000});
   calculation=await readCalculation();
   console.log('Aligned X:',calculation);
  }
  assert(calculation[1]>0,calculation[0]);
  await shot('Percurso-rotativo');
  await click('save-operation');
  assert.equal((await state()).entries,1);
  await click('ribbon-four-axis');assert(await $('workbench-xyz').isDisabled());await page.keyboard.press('Escape');
  const xyzOpen=await page.evaluate(async text=>await openProjectFile(new File([text],'Planar.ofcam')),xyzDocument);
  assert(xyzOpen.ok,xyzOpen.message);await mode('xyz');assert(await normal());assert.deepEqual(await actions(),[]);
  await page.evaluate(async()=>await newProjectTab());
  await choose('indexed');await click('rotary-apply');
  const indexedTabs=await tabs();
  await $('file').setInputFiles(stl);await imported();await orientation(true);await visible('rotary-settings');
  assert.equal(await tabs(),indexedTabs);assert(await page.locator('#panel-stock #rotary-settings').isVisible());
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.evaluate(()=>originalModel===rotaryExample),false);
  await shot('Bloco-indexado');await click('rotary-apply');await mode('indexed');
  await click('ribbon-four-axis');assert(await $('workbench-xyz').isDisabled());await page.keyboard.press('Escape');
  await page.evaluate(async()=>await newProjectTab());await mode('xyz');
  await $('file').setInputFiles(path.join(__dirname,'../fixtures','rotary-trace','Arcos-e-Diagonais.dxf'));
  await click('dxf-accept');await page.waitForFunction(()=>!!originalModel.dxf&&!projectIOBusy);
  await visible('panel-stock');
  // The open DXF has straight segments eligible for 2D Contour's line mode.
  await checkMenu(labels[0],['trace','profile2d']);await checkActions(false);
  assert(!await page.locator('[aria-controls="ribbon-engraving-menu"]').isVisible());
  const openDrawing=await page.evaluate(()=>activeProjectTabId);
  await page.evaluate(async()=>await newProjectTab());
  await $('file').setInputFiles(path.join(__dirname,'../fixtures','vcarve','Letra-O.dxf'));
  await click('dxf-accept');await page.waitForFunction(()=>!!originalModel.dxf&&!projectIOBusy);
  await visible('panel-stock');
  await page.locator('[aria-controls="ribbon-engraving-menu"]').hover();
  await visible('ribbon-engraving-menu');
  await checkMenu(labels[0],['contours2d','vcarve','trace','profile2d']);
  await page.mouse.move(10,10);
  await page.evaluate(async id=>await activateProjectTab(id),openDrawing);
  await checkMenu(labels[0],['trace','profile2d']);
  await page.locator('#workbench-operations > [data-cam-help="trace"]').click();
  assert.equal((await state()).operation,'trace');
  assert.deepEqual(errors,[]);
  console.log('PASS: workbench menus, default A, example, import locks, stock, drafts, tab isolation, save/reopen, indexed and rotary STL, XYZ DXF.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
