// node tests/browser/vector-reedit-portable.cjs <portable directory>
// The source PNG exists only in memory. A fresh offline context gets just the saved project.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const url=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href;
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 let page;
 const errors=[],by=id=>page.locator('#'+id),click=id=>by(id).click();
 async function start(){
  page=await browser.newPage({offline:true,viewport:{width:1536,height:960}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Estudo de hachuras':undefined));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await page.goto(url);
  await by('startup-language').selectOption('pt');
 }
 async function openFile(button,file){
  const picker=page.waitForEvent('filechooser');await click(button);await(await picker).setFiles(file);
 }
 const ready=()=>page.waitForFunction(()=>document.querySelector('#vector-visual[aria-busy="false"]')&&
  document.querySelector('#relief-accept')?.disabled===false);
 const idle=()=>page.waitForFunction(()=>!projectIOBusy&&!document.querySelector('dialog.relief-import'));
 async function accept(){await ready();await click('relief-accept');await idle();}
 async function edit(angle=0,stock=4.5){
  await click('tree-model');
  assert.equal(await by('model-edit-vectorization').innerText(),'Editar vetorização');
  await click('model-edit-vectorization');await ready();
  assert.equal(await by('vector-tab').getAttribute('aria-selected'),'true');
  assert.equal(await by('vector-mode').inputValue(),'photo');
  assert.equal(await by('vector-method').inputValue(),'hatch');
  const expected={'crop-x':12,'crop-y':8,'crop-w':192,'crop-h':128,'relief-width':48,'image-height':32,
   'vector-grid':128,'vector-angle':angle,'vector-spacing':1.25,'vector-stock':stock};
  for(const [id,value] of Object.entries(expected))assert.equal(Number(await by(id).inputValue()),value,id);
 }
 const info=()=>page.evaluate(()=>({
  name:document.getElementById('project-name').value,tabs:projectTabs.length,marginX:captureSharedSetup().marginX,
  operations:entries.map(e=>{
   const p=operationParameters(e);
   return [e.id,e.name,e.toolNumber,e.selected!==false,p.operation,p.tool,p.diameter,p.depth,p.feed,p.rpm];
  })
 }));
 const remember=()=>page.evaluate(()=>{
  window.previousVectors={drawing:JSON.stringify(model.dxf),source:JSON.stringify(projectSource),revision:projectRevision,
   results:entries.map(e=>e.result)};
 });
 const unchanged=()=>page.evaluate(()=>{
  const before=window.previousVectors;
  return before.drawing===JSON.stringify(model.dxf)&&before.source===JSON.stringify(projectSource)&&
   before.revision===projectRevision&&entries.length===before.results.length&&
   entries.every((e,i)=>e.result?.paths.length&&e.result===before.results[i])&&programReady();
 });
 async function trace(index,review=false){
  if(review){
   await page.locator('#program-list .operation-node').nth(index).click();
   await page.waitForFunction(i=>editingId===entries[i].id&&draftNeedsAreaReview,index);
  }else{
   assert(!await page.locator('[aria-controls="ribbon-engraving-menu"]').isVisible());
   await page.locator('#workbench-operations > [data-cam-help="trace"]').click();
   await by('operation-name').fill('Hachura '+(index+1));
  }
  await click('tab-area');await click('pick-dxf-profile');
  // Pick two different individual lines. Reusing their IDs after rotating the hatching would cut unrelated lines.
  const point=await page.evaluate(i=>{
   const paths=dxfPaths(model.dxf),line=paths[Math.floor(paths.length*(i+1)/3)];
   const [a,b]=line.chains[0],p=faceProjection([(a[0]+b[0])/2,(a[1]+b[1])/2,0]),r=canvas.getBoundingClientRect();
   return [p[0]+r.x,p[1]+r.y];
  },index);
  await page.mouse.click(...point);await page.waitForFunction(()=>dxfProfileIds.length===1);
  await click('pick-dxf-profile');
  if(review&&await by('project-area-confirm').isVisible())await click('project-area-confirm');
  await click('generate');
  await page.waitForFunction(()=>result?.p.operation==='trace'&&result.paths.length===1&&!worker,null,{timeout:60000});
  await click('save-operation');
  await page.waitForFunction(i=>editingId===null&&entries[i]?.result?.paths.length===1&&!entries[i].needsAreaReview,index);
 }
 async function recalculate(){
  await click('program-recalculate');
  await page.waitForFunction(()=>!recalculationRun&&entries.length===2&&entries.every(e=>e.result?.paths.length),null,{timeout:60000});
  await click('recalc-dialog-close');assert.ok(await page.evaluate(()=>programReady()));
 }
 async function invalidated(state){
  assert.ok(await page.evaluate(()=>entries.length===2&&entries.every(e=>!e.result)&&!result&&!programReady()));
  assert.equal(await page.locator('#program-list .program-row[data-state="'+state+'"]').count(),2);
  assert.ok(await by('program-recalculate').isVisible());
  for(const id of ['export-program','simulate-program','export','code'])assert.ok(await by(id).isDisabled(),id);
 }
 async function save(){
  const download=page.waitForEvent('download');await click('ribbon-project-save');
  const buffer=fs.readFileSync(await(await download).path());
  await idle();return {name:'Estudo de hachuras.ofcam',mimeType:'application/json',buffer};
 }
 async function reopen(file){
  await page.close();await start();await openFile('startup-open',file);
  await page.waitForFunction(()=>model.dxf?.sourceFormat==='bitmap'&&entries.length===2&&!projectIOBusy);
 }
 try{
  await start();await click('startup-continue');
  const png=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=216;canvas.height=144;
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,216,144);
   ctx.fillStyle='#181818';ctx.fillRect(24,18,168,108);ctx.fillStyle='#888';ctx.fillRect(103,40,54,60);
   return canvas.toDataURL('image/png').split(',')[1];
  });
  await openFile('ribbon-model',{name:'tons.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await click('vector-tab');await by('vector-mode').selectOption('photo');await by('vector-method').selectOption('hatch');
  await page.locator('.image-dimensions details summary').click();
  for(const [id,value] of Object.entries({'crop-w':192,'crop-h':128,'crop-x':12,'crop-y':8,'relief-width':48,
   'vector-stock':4.5,'vector-spacing':1.25,'vector-angle':0}))await by(id).fill(String(value));
  await by('vector-grid').selectOption('128');await accept();
  assert.ok(await page.evaluate(()=>model.dxf?.sourceFormat==='bitmap'&&model.dxf.vectorPaths.length>3&&
   model.dxf.segments.every(s=>Math.abs(s.a[1]-s.b[1])<1e-7)));
  await by('marginX').fill('1.5');
  await trace(0);await trace(1);await page.locator('#program-list .operation-select').first().uncheck();
  const initial=await info();
  assert.equal(initial.tabs,1);assert.equal(initial.marginX,1.5);
  assert.deepEqual(initial.operations.map(o=>o[3]),[false,true]);
  const selections=()=>page.evaluate(()=>entries.map(e=>operationParameters(e).dxfProfileIds));
  const ids=await selections();assert.notDeepEqual(ids[0],ids[1]);
  await remember();await edit();await by('vector-angle').fill('90');await ready();await click('relief-cancel');await idle();
  assert.ok(await unchanged(),'Cancel must preserve the drawing, source, revision and both calculations');
  await edit();await accept();
  assert.ok(await unchanged(),'An unchanged confirmation must preserve both calculations');
  assert.deepEqual(await info(),initial);
  const project=await save(),data=JSON.parse(project.buffer);
  assert.equal(data.version,22);assert.equal(data.source.vectorEditor.original,png);
  const saved={...initial,name:'Estudo de hachuras'};
  await reopen(project);assert.deepEqual(await info(),saved);assert.deepEqual(await selections(),ids);
  await recalculate();await remember();await edit();await accept();
  assert.ok(await unchanged(),'Reopening and confirming must not change the drawing');
  await edit();await by('vector-stock').fill('5');await accept();await invalidated('stale');
  assert.equal(await page.evaluate(()=>model.dxf.thickness),5);
  assert.deepEqual(await selections(),ids);assert.deepEqual(await info(),saved);
  await recalculate();await edit(0,5);await by('vector-angle').fill('90');await accept();
  await invalidated('review');assert.deepEqual(await info(),saved);
  assert.ok(await page.evaluate(()=>model.dxf.vectorPaths.length>3&&model.dxf.segments.every(s=>Math.abs(s.a[0]-s.b[0])<1e-7)));
  assert.deepEqual(await selections(),[[],[]]);
  await reopen(await save());await invalidated('review');assert.deepEqual(await info(),saved);
  await edit(90,5);await click('relief-cancel');await idle();
  await trace(0,true);await trace(1,true);
  assert.ok(await page.evaluate(()=>programReady()&&entries.every(e=>e.result?.paths.length&&!e.needsAreaReview)));
  assert.deepEqual(await info(),saved);
  // Older bitmap projects have the final drawing but no source pixels or controls to recover.
  const legacy=await page.evaluate(()=>serializeProject({...captureProjectState(),source:null}));
  await reopen({...project,buffer:Buffer.from(legacy)});await click('tree-model');
  assert.ok(await by('model-edit-vectorization').isHidden());
  assert.deepEqual(await info(),saved);assert.deepEqual(errors,[]);
  console.log('PASS: offline photo vector re-edit, cancel, unchanged confirmation, project reload, stock and geometry changes, unchecked operations and Trace reselection.');
 }catch(error){
  console.error(await page.evaluate(()=>['status','project-summary','relief-size','vector-warning','recalc-progress-label'].map(id=>document.getElementById(id)?.textContent)),errors);
  throw error;
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
