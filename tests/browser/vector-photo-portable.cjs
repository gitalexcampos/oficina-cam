// Optional offline visual and geometric check with an external photo and a silhouette.
const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),fs=require('node:fs');
(async()=>{
 const out=path.resolve(process.argv[2]),photo=path.resolve(process.argv[3]);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1760,height:980},offline:true}),errors=[];
 page.setDefaultTimeout(35000);
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 const by=id=>page.locator('#'+id),click=id=>by(id).click();
 const ready=()=>page.waitForFunction(()=>!document.getElementById('relief-accept').disabled&&document.getElementById('vector-visual').getAttribute('aria-busy')==='false');
 async function open(file){
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('ribbon-model')]);await chooser.setFiles(file);
  await click('vector-tab');await by('relief-width').fill('160');
 }
 const snapshot=async name=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await page.screenshot({path:path.join(out,name+'.png')});
 };
 const status=()=>page.evaluate(()=>['vector-counts','vector-warning','vector-budget','relief-size'].map(id=>document.getElementById(id)?.textContent));
 try{
  await page.goto(pathToFileURL(path.join(out,'Oficina-CAM.html')).href);
  await by('startup-language').selectOption('pt');await click('startup-continue');
  if(process.argv[4]){
   await open(path.resolve(process.argv[4]));await ready();await snapshot('Aguia-desenho');console.log('PNG',await status());
   await by('vector-quality').selectOption('original');await ready();
   const grid=await by('vector-grid').inputValue();
   for(const action of ['keep','adopt']){
    await click('vector-feasible');await by('vector-choice').waitFor();
    assert.equal(await by('vector-grid').inputValue(),grid);
    assert.ok(await by('relief-accept').isDisabled());
    console.log('Alternative',await status());
    if(action==='keep')await snapshot('Desenho-alternativa');
    await click('vector-'+action);await ready();
    assert.equal(await by('vector-grid').inputValue()===grid,action==='keep');
   }
   await click('relief-cancel');await page.waitForFunction(()=>!projectIOBusy);
  }
  await open(photo);await by('vector-mode').selectOption('photo');await ready();
  assert.equal(await by('vector-grid').inputValue(),'384');assert.equal(await by('vector-method').inputValue(),'mixed');
  assert.equal(await by('vector-invert').isChecked(),true,'Mixed starts with light tones');
  await snapshot('Aguia-misto-claros');
  // The approved SVG and its V-Carve check use the original dark-tone selection.
  await by('vector-invert').uncheck();await ready();
  const report=await status();console.log('JPEG',report);
  await snapshot('Aguia-misto');
  await click('vector-compare');await ready();await snapshot('Aguia-comparacao');await click('vector-compare');await ready();
  await click('vector-feasible');await page.waitForFunction(()=>document.getElementById('vector-visual').getAttribute('aria-busy')==='false');
  console.log('V',await by('vector-budget').innerText());
  if(await by('vector-keep').isVisible()){await snapshot('Aguia-alternativa');await click('vector-keep');}
  await ready();
  for(const lang of ['en','es']){
   await page.evaluate(l=>setLanguage(l),lang);await snapshot('Aguia-'+lang);console.log(lang,await status());
  }
  if(process.argv[5]){
   const fixed=fs.readFileSync(process.argv[5]);
   const diff=await page.evaluate(async encoded=>{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const bitmap=await decodeRasterImage(bytes.buffer);
    const r=sampleRasterImage(bitmap,384,document);
    bitmap.close();return {tones:[...r.tones],opaque:r.alpha.every(t=>t===255)};
   },fs.readFileSync(photo).toString('base64'));
   const errors=diff.tones.map((v,i)=>Math.abs(v-fixed[i]));
   console.log('Browser tone delta',{opaque:diff.opaque,different:errors.filter(Boolean).length,max:errors.reduce((a,b)=>Math.max(a,b)),mean:errors.reduce((a,b)=>a+b)/errors.length});
  }
  await click('relief-accept');await page.waitForFunction(()=>model.dxf?.sourceFormat==='bitmap'&&!projectIOBusy);
  const summary=await page.evaluate(()=>{
   const drawing=model.dxf,rings=vcarveTopology(drawing);
   const ids=rings.filter(r=>r.level%2===0).map(r=>r.id);
   const p={...projectDefaultParameters,...imageToolChoices()[0],operation:'vcarve',dxfProfileIds:ids,areaMode:'dxf-profile',depth:3,safe:5,marginX:0,marginY:0,top:0,meshTolerance:.1};
   const metrics={bounds:model.size,edges:drawing.segments.length,count:rings.length,holes:rings.length-ids.length,invalid:rings.filter(r=>r.invalid).length};
   try{const plan=generate(model,p);return {...metrics,paths:plan.paths.length,moves:motionPlan(plan).segments.length};}
   catch(error){return {...metrics,error:error.message};}
  });
  console.log('Project',summary);assert.equal(summary.invalid,0);assert.ok(summary.paths>0,summary.error);
  if(process.argv[6]){
   const data=fs.readFileSync(process.argv[6],'utf8').match(/ d="([MLZ0-9. -]+)"/i)[1];
   const comparison=await page.evaluate(d=>{
    // Compare the two even/odd fills at 20 samples/mm, including the full frame.
    const c=document.createElement('canvas');c.width=3200;c.height=2240;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.scale(20,20);
    ctx.fill(new Path2D(d),'evenodd');
    const expected=ctx.getImageData(0,0,c.width,c.height).data;
    ctx.clearRect(0,0,160,112);ctx.beginPath();
    const [x,y]=model.dxf.originMM;
    for(const p of dxfPaths(model.dxf)){
     p.chains[0].forEach(([u,v],i)=>ctx[i?'lineTo':'moveTo'](u+x,112-v-y));ctx.closePath();
    }
    ctx.fill('evenodd');
    const actual=ctx.getImageData(0,0,c.width,c.height).data;
    let delta=0,union=0;
    for(let i=3;i<actual.length;i+=4){
     delta+=Math.abs(expected[i]-actual[i]);union+=Math.max(expected[i],actual[i]);
    }
    return {differenceMM2:delta/255/400,iou:1-delta/union};
   },data);
   console.log('Area comparison',comparison);assert.ok(comparison.iou>.98);
  }
  assert.deepEqual(errors,[]);
 }catch(error){console.error(await status(),errors);await snapshot('Photo-error');throw error;}
 finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
