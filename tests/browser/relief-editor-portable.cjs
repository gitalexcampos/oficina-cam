// node tests/browser/relief-editor-portable.cjs <portable directory> [optional image for the screenshot]
// Independent browser session. The model round trip uses the repository fixture.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const out=path.resolve(process.argv[2]),fixtures=path.join(__dirname,'../fixtures');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 async function exercise(lang){
  const page=await browser.newPage({viewport:{width:1600,height:920},locale:'en-US',offline:true});
  const by=id=>page.locator('#'+id);
  const click=id=>by(id).click();
  const paint=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const ready=async()=>{await page.waitForFunction(()=>document.querySelector('#relief-accept')?.disabled===false);await paint();};
  const file=async(button,filename)=>{
   const chooser=page.waitForEvent('filechooser');await click(button);await(await chooser).setFiles(filename);
  };
  const open=async filename=>{await file('ribbon-model',filename);await by('editor-map').waitFor();await ready();};
  async function download(button,name){
   const request=page.waitForEvent('download');await click(button);
   const d=await request,f=path.join(out,name);
   assert.equal(path.extname(d.suggestedFilename()),path.extname(name));await d.saveAs(f);return f;
  }
  async function stroke(id,x0=.43,x1=.58){
   const box=await by(id).boundingBox();
   await page.mouse.move(box.x+x0*box.width,box.y+.45*box.height);
   await page.mouse.down();await page.mouse.move(box.x+x1*box.width,box.y+.55*box.height,{steps:5});await page.mouse.up();
   await paint();
  }
  const pixels=id=>by(id).evaluate(c=>c.toDataURL());
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Relief browser test':undefined));
  await page.addInitScript(fallback=>{
   delete window.showOpenFilePicker;delete window.showSaveFilePicker;
   if(fallback){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(key,...args){return key.startsWith('webgl')?null:get.call(this,key,...args);};
   }
  },lang==='es');
  try{
   await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
   assert.equal(await by('startup-language').inputValue(),'en');
   await by('startup-language').selectOption(lang);await click('startup-continue');
   await open(lang==='pt'&&process.argv[3]?path.resolve(process.argv[3]):path.join(fixtures,'retrato.jpg'));
   assert.equal(await by('relief-tab').textContent(),{en:'3D Relief · Editor',pt:'Relevo 3D · Editor',es:'Relieve 3D · Editor'}[lang]);
   assert.equal(await by('editor-orbit').isVisible(),lang!=='es');
   const preview=lang==='es'?'editor-fallback':'editor-orbit';
   assert.ok(await by(preview).evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));
   await page.screenshot({path:path.join(out,'Editor-'+lang+'.png')});
   if(lang!=='pt'){
    const visible=await page.locator('.relief-import').innerText();
    assert.doesNotMatch(visible,/Relevo equilibrado|Prévia|Repor base|da peça|Pincéis|Relevo 3D|Peça inteira|edição|Altura do|retoques e|gerado a partir|Inverter claro|triângulos/);
    await click('relief-cancel');return;
   }
   const initialPreview=await pixels('editor-orbit');
   await stroke('editor-orbit');assert.ok(initialPreview!==await pixels('editor-orbit'));
   await click('editor-home');await paint();
   await click('editor-compare');await by('editor-gallery').waitFor();
   assert.equal(await by('editor-map').isVisible(),false);
   await page.keyboard.press('Escape');await by('editor-map').waitFor();
   await click('relief-cancel');
   assert.equal(await page.evaluate(()=>projectSource),null);
   await open(path.join(fixtures,'relevo.png'));
   await by('image-height').fill('24.5');assert.equal(await by('relief-width').inputValue(),'40.5');
   await by('relief-base').fill('0');assert.ok(await by('relief-accept').isDisabled());
   await by('relief-base').fill('2');await ready();
   const original=await pixels('editor-map');
   await stroke('editor-map');const changed=await pixels('editor-map');
   assert.ok(original!==changed);
   await page.keyboard.press('Control+z');await paint();assert.ok(original===await pixels('editor-map'));
   await click('editor-redo');await paint();assert.ok(changed===await pixels('editor-map'));
   for(const brush of ['lower','smooth','invert']){
    await page.locator('[data-brush='+brush+']').click();await stroke('editor-map');
    assert.ok(changed!==await pixels('editor-map'),brush);
    await click('editor-undo');await paint();assert.ok(changed===await pixels('editor-map'));
   }
   await by('relief-invert').check();await by('editor-rebuild').waitFor();
   assert.ok(await by('relief-accept').isDisabled());await click('editor-revert');await ready();
   assert.ok(changed===await pixels('editor-map'));
   await click('photo-tab');await click('vector-tab');await click('relief-tab');await ready();
   assert.ok(changed===await pixels('editor-map'));
   await click('editor-before');await by('editor-comparison').waitFor();await click('editor-before');
   const png=await download('editor-png','Relief-test.png');
   const raw=fs.readFileSync(png);assert.equal(raw[24],16);assert.equal(raw[25],0);
   const stl=await download('editor-stl','Relief-test.stl');
   const mesh=fs.readFileSync(stl);assert.equal(mesh.length,84+50*mesh.readUInt32LE(80));
   await click('relief-accept');await page.waitForFunction(()=>projectSource?.name.endsWith('.stl')&&!projectIOBusy);
   const model=()=>page.evaluate(()=>({name:projectSource.name,size:originalModel.size,triangles:originalModel.triangles}));
   const originalModel=await model();assert.deepEqual(originalModel.size.slice(0,2),[40.5,24.5]);
   assert.equal(originalModel.triangles.length,mesh.readUInt32LE(80));
   const project=await download('ribbon-project-save','Relief-test.ofcam');
   await page.reload();await file('startup-open',project);
   await page.waitForFunction(()=>projectSource?.name.endsWith('.stl')&&!projectIOBusy);
   assert.deepEqual(await model(),originalModel);
   await open(png);assert.match(await by('relief-size').textContent(),/PNG 16 bits/);
   const png2=await download('editor-png','Relief-roundtrip.png');
   assert.equal(Buffer.compare(raw,fs.readFileSync(png2)),0);
   await stroke('editor-map');await page.locator('details:has(#crop-w)>summary').click();
   await by('crop-w').fill('63');await click('editor-apply');await ready();
   assert.equal(await by('editor-undo').isDisabled(),true);
   await click('relief-cancel');assert.deepEqual(await model(),originalModel);
  }catch(error){
   console.error(lang,await page.evaluate(()=>[document.querySelector('#relief-size')?.textContent,document.querySelector('#project-message')?.textContent,document.querySelector('#status')?.textContent]));
   await page.screenshot({path:path.join(out,'Error-'+lang+'.png')});throw error;
  }finally{await page.close();}
 }
 try{
  for(const lang of ['pt','en','es'])await exercise(lang);
  assert.deepEqual(errors,[]);
  console.log('PASS: offline editor in PT/EN/ES, WebGL and fallback, JPEG/PNG, brushes, history, crop confirmation, tab switching, PNG16 round trip, STL and project replay.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
