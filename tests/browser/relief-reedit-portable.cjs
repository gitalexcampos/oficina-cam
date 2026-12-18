// node tests/browser/relief-reedit-portable.cjs <portable directory>
// Offline end-to-end check of the tree command, invalidation and project persistence.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const out=path.resolve(process.argv[2]);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1520,height:930},offline:true}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('dialog',dialog=>dialog.accept(dialog.type()==='prompt'?'Reedição do relevo':undefined));
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 page.setDefaultTimeout(15000);
 const by=id=>page.locator('#'+id),click=id=>by(id).click();
 const idle=()=>page.waitForFunction(()=>!projectIOBusy&&!document.querySelector('dialog.relief-import'));
 const ready=async()=>{
  await by('editor-map').waitFor();
  await page.waitForFunction(()=>!document.getElementById('relief-accept').disabled);
 };
 async function openFile(button,file){
  const request=page.waitForEvent('filechooser');await click(button);await(await request).setFiles(file);
 }
 async function edit(){
  await click('tree-model');await click('model-edit-relief');await ready();
  assert.equal(Number(await by('relief-width').inputValue()),40.5);
  assert.equal(Number(await by('image-height').inputValue()),24.5);
 }
 async function paint(){
  await page.locator('[data-brush="raise"]').click();
  const b=await by('editor-map').boundingBox();
  await page.mouse.move(b.x+b.width*.41,b.y+b.height*.46);await page.mouse.down();
  await page.mouse.move(b.x+b.width*.55,b.y+b.height*.57,{steps:6});await page.mouse.up();
  await page.waitForFunction(()=>!document.getElementById('editor-undo').disabled);
 }
 async function addOperation(op,count){
  await page.locator('button[data-cam-help="'+op+'"]:visible').first().click();
  await page.waitForFunction(name=>operation===name,op);
  await by('operation-name').fill('Ensaio '+op);
  await click('generate');
  await page.waitForFunction(name=>result?.p.operation===name&&result.paths.length&&!worker,op,{timeout:60000});
  await click('save-operation');
  await page.waitForFunction(n=>entries.length===n&&entries.every(e=>e.result?.paths.length),count);
 }
 const info=()=>page.evaluate(()=>({
  tabCount:projectTabs.length,rotation:appliedRotation,marginX:captureSharedSetup().marginX,
  operations:entries.map(e=>{
   const p=operationParameters(e);
   return [e.id,e.name,e.toolNumber,e.selected!==false,p.operation,p.diameter,p.feed,p.rpm,p.step,p.allowance];
  })
 }));
 const remember=()=>page.evaluate(()=>{
  window.savedReliefMesh=JSON.stringify(originalModel.triangles);
  window.savedReliefResults=entries.map(e=>e.result);
 });
 const unchanged=()=>page.evaluate(()=>JSON.stringify(originalModel.triangles)===window.savedReliefMesh&&
  entries.every((e,i)=>e.result&&e.result===window.savedReliefResults[i])&&programReady());
 async function invalidated(){
  await idle();
  assert.ok(await page.evaluate(()=>JSON.stringify(originalModel.triangles)!==window.savedReliefMesh));
  assert.ok(await page.evaluate(()=>entries.every(e=>!e.result)&&!result&&!programReady()));
  assert.equal(await page.locator('#program-list .program-row[data-state=stale]').count(),2);
  assert.ok(await by('program-recalculate').isVisible());
  assert.ok(await by('export-program').isDisabled());
  assert.ok(await by('simulate-program').isDisabled());
 }
 try{
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  await by('startup-language').selectOption('pt');await click('startup-continue');
  await openFile('ribbon-model',path.join(__dirname,'../fixtures','relevo.png'));await ready();
  await by('relief-width').fill('40.5');await click('relief-accept');await idle();
  await page.evaluate(()=>{applyRotation([0,0,90]);camWorkspace.open('setup','stock',{force:true});});
  await by('marginX').fill('1.5');
  await addOperation('face',1);await addOperation('parallel',2);
  await page.locator('#program-list .operation-select').first().uncheck();
  const initial=await info();
  assert.deepEqual(initial.rotation,[0,0,90]);assert.equal(initial.marginX,1.5);
  assert.equal(initial.operations[0][3],false);assert.equal(initial.tabCount,1);
  await remember();
  await click('tree-model');
  await by('model-edit-relief').waitFor();
  assert.equal(await by('model-edit-relief').textContent(),'Editar relevo');
  await page.screenshot({path:path.join(out,'Editar-relevo.png')});
  await edit();await paint();await click('relief-cancel');await idle();
  assert.ok(await unchanged(),'Cancelled changes must preserve the model and both calculations');
  await edit();await paint();await click('editor-undo');
  await by('editor-light').fill('200');
  await click('relief-accept');await idle();
  assert.ok(await unchanged(),'Confirming an unchanged map must preserve the calculated operations');
  await edit();await paint();await click('relief-accept');await invalidated();
  assert.deepEqual(await info(),initial);
  const savedMesh=await page.evaluate(()=>JSON.stringify(originalModel.triangles));
  const project=path.join(out,'Relief-reedit.ofcam'),save=page.waitForEvent('download');
  await click('ribbon-project-save');await(await save).saveAs(project);
  const fileData=JSON.parse(fs.readFileSync(project));
  assert.equal(fileData.version,21);
  assert.equal(fileData.source.reliefEditor.original,fs.readFileSync(path.join(__dirname,'../fixtures','relevo.png')).toString('base64'));
  await page.reload();await openFile('startup-open',project);
  await page.waitForFunction(()=>entries.length===2&&!projectIOBusy);
  assert.deepEqual(await info(),initial);
  assert.ok(await page.evaluate(mesh=>JSON.stringify(originalModel.triangles)===mesh,savedMesh));
  await click('program-recalculate');
  await page.waitForFunction(()=>!recalculationRun&&entries.every(e=>e.result?.paths.length),null,{timeout:90000});
  await click('recalc-dialog-close');
  await remember();await edit();await click('relief-accept');await idle();
  assert.ok(await unchanged(),'The reopened map must not change on confirmation');
  await edit();await paint();await click('relief-accept');await invalidated();
  assert.deepEqual(await info(),initial);
  // Simulate a project made by the first editor build, with only the mesh.
  const legacy=await page.evaluate(()=>{
   const data=captureProjectState();
   data.source={...data.source};delete data.source.reliefEditor;
   return serializeProject(data);
  });
  await page.reload();await openFile('startup-open',{name:'legacy.ofcam',mimeType:'application/json',buffer:Buffer.from(legacy)});
  await page.waitForFunction(()=>entries.length===2&&!projectIOBusy);
  await edit();
  assert.match(await by('editor-feedback').textContent(),/recuperado da malha/);
  assert.equal(await by('photo-tab').isVisible(),false);
  assert.equal(await by('vector-tab').isVisible(),false);
  await by('relief-base').fill('4');await click('relief-accept');await idle();
  assert.equal(await page.evaluate(()=>projectSource.reliefEditor.baseMM),4);
  assert.ok(await page.evaluate(()=>parseProject(serializeProject(captureProjectState())).source.reliefEditor));
  await edit();await click('relief-cancel');await idle();
  assert.deepEqual(errors,[]);
  console.log('PASS: model-tree relief editing, cancel and unchanged confirmation, selected and unchecked operations invalidated, setup retained, project reload, recalculation and second edit.');
 }catch(error){
  console.error(await page.evaluate(()=>['status','project-message','calculation-status','relief-size','recalc-progress-label'].map(id=>document.getElementById(id)?.textContent)),errors);
  throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
