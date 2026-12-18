// node tests/browser/image-layout-portable.cjs <portable directory> [legacy depth project]
const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 const out=path.resolve(process.argv[2]),browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});
 try{
  const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  await ctx.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  const page=await ctx.newPage(),by=id=>page.locator('#'+id),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  async function open(button,file){
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),by(button).click()]);
   await picker.setFiles(file);
  }
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  await by('startup-language').selectOption('pt');await by('startup-continue').click();
  await open('ribbon-model',path.join(__dirname,'../fixtures','relevo.png'));
  const dialog=page.locator('dialog.relief-import');await dialog.waitFor();
  assert.equal(await by('relief-tab').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#depth-worker-source,#relief-method').count(),0);
  await dialog.locator('#editor-crop summary').click();
  async function fits(name){
   const bounds=await dialog.evaluate(d=>{
    const rect=selector=>d.querySelector(selector).getBoundingClientRect();
    const box=d.getBoundingClientRect(),footer=rect('.image-import-footer');
    const editor=d.classList.contains('editing-relief');
    const aligned=editor?
     rect('.relief-side').right<=rect('#editor-flat').left&&rect('#editor-flat').right<=rect('#editor-model').left&&
     rect('#editor-stage').height>0&&rect('#editor-stage').width>0&&rect('#editor-model').width>0&&
     [...d.querySelectorAll('#editor-measures input')].every(e=>e.getBoundingClientRect().right<=rect('.relief-side').right):
     [...d.querySelectorAll('input,select')].filter(e=>e.getClientRects().length).every(e=>{
      const field=e.getBoundingClientRect(),preview=rect('.image-preview-column');
      if(e.id==='photo-material')return field.left>=preview.left&&field.right<=preview.right&&field.top>=preview.top&&field.bottom<=preview.bottom;
      return field.left>=box.left&&field.right<=preview.left;
     });
    return {w:box.width,h:box.height,scrollY:d.scrollHeight-d.clientHeight,scrollX:d.scrollWidth-d.clientWidth,
     aligned,
     visible:box.top>=0&&box.bottom<=innerHeight+1&&footer.bottom<=box.bottom};
   });
   assert.ok(bounds.aligned&&bounds.visible&&bounds.scrollY<=1&&bounds.scrollX<=1,name+' '+JSON.stringify(bounds));
   return bounds;
  }
  for(const [w,h] of [[1366,768],[1280,650],[1024,600]]){
   await page.setViewportSize({width:w,height:h});await by('relief-tab').click();
   assert.equal(await dialog.locator('#editor-measures input:visible').count(),4);
   assert.equal(await dialog.locator('#editor-crop #crop-w:visible').count(),1);
   console.log(w+'x'+h,'relief',await fits('relief'));
   if(w===1366)await dialog.screenshot({path:path.join(out,'Mapa-de-altura.png')});
   await by('photo-tab').click();await fits('Photo V-Carve');
   assert.equal(await dialog.locator('.image-preview-column #photo-material:visible').count(),1);
   assert.equal(await dialog.locator('.image-dimensions #crop-w:visible').count(),1);
   assert.equal(await dialog.locator('.image-dimensions #relief-width:visible').count(),1);
   await by('vector-tab').click();await by('vector-mode').selectOption('logo');
   await by('vector-view').selectOption('both');
   await dialog.locator('#vector-panel details').evaluate(e=>e.open=true);
   await fits('Logo');
   await by('vector-mode').selectOption('photo');
   for(const method of ['local','tones']){
    await by('vector-method').selectOption(method);
    await page.waitForFunction(()=>!document.querySelector('#relief-size').textContent.includes('Preparando'));
    console.log(w+'x'+h,method,await fits(method));
   }
  }
  await by('relief-tab').click();await by('relief-accept').click();
  await page.waitForFunction(()=>projectSource?.name?.endsWith('.stl')&&!projectIOBusy);
  assert.equal(await page.evaluate(()=>projectSource.format??'stl'),'stl');
  assert.equal(await page.evaluate(()=>projectSource.relief),undefined);
  // Previous image projects store a baked mesh with a link to the source PNG.
  const legacy=await page.evaluate(()=>{
   const project=captureProjectState();
   project.modelName='legacy.png';
   project.source={name:project.modelName,format:'image',key:'previous-relief',size:123,lastModified:0,
    relief:{widthMM:80,reliefMM:3,baseMM:2,samples:129,invert:false}};
   return serializeProject(project);
  });
  await page.reload();
  await open('startup-open',{name:'legacy.ofcam',mimeType:'application/json',buffer:Buffer.from(legacy)});
  await page.waitForFunction(()=>projectSource?.format==='image'&&!projectIOBusy);
  const restored=await page.evaluate(()=>({source:projectSource,triangles:originalModel.triangles.length,size:originalModel.size}));
  const savedImage=JSON.parse(legacy);
  assert.deepEqual(restored,{source:savedImage.source,triangles:savedImage.model.triangleCount,size:savedImage.model.size});
  if(process.argv[3]){
   const file=path.resolve(process.argv[3]),saved=JSON.parse(fs.readFileSync(file));
   await page.reload();await open('startup-open',file);
   await page.waitForFunction(()=>projectSource?.relief?.method==='depth-v2-small'&&!projectIOBusy);
   const state=await page.evaluate(()=>({triangles:originalModel.triangles.length,size:originalModel.size,op:entries[0]?.parameters.operation}));
   assert.deepEqual(state,{triangles:saved.model.triangleCount,size:saved.model.size,op:'parallel'});
  }
  assert.deepEqual(errors,[]);console.log('PASS image dialog, compact layout and project compatibility');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
