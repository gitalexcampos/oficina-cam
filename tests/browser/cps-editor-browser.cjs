// Run from the repository root with CAM_BROWSER and playwright-core.
// CAM_PORTABLE points to a standalone HTML build to repeat this test offline.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {demoFaces}=await import('../../src/cam/2d/area.js');
 const {serializeProject}=await import('../../src/projects/project.js');
 const {defaultMachineProfile}=await import('../../src/machines/machine-profile.js');
 const file=path.resolve('examples/postprocessors/cps/uccnc-xyz.cps'),bytes=fs.readFileSync(file);
 const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
 const machine={...defaultMachineProfile(),name:'Test XYZ',retractReference:{minZ:-150,maxZ:0,parkZ:-4,
  parkXY:{minX:-100,maxX:0,minY:0,maxY:45,x:-55,y:43}}};
 const project=serializeProject({name:'CPS',originalModel:demoFaces(),machine,setup:{top:0},tools:[],rotation:[0,0,0],
  operations:[{id:1,name:'Face',parameters:face,toolNumber:1,selected:true}],draft:{parameters:face,toolNumber:1,name:'T1'}});
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({offline:!!html,viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[],$=selector=>page.locator(selector),dialog=$('#ofpost-editor');
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,250));});
  let downloads=0;
  const dialogs=[];
  page.on('download',()=>downloads++);
  page.on('dialog',d=>{
   dialogs.push(d.type()+' '+d.message());
   return d.accept();
  });
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url());});
  page.setDefaultTimeout(16000);
  await page.goto(url);
  await $('#startup-continue').click();
  await $('#project-file').setInputFiles({name:'CPS.ofcam',mimeType:'application/json',buffer:Buffer.from(project)});
  await $('#program-list .operation-node').first().waitFor();
  await $('#program-recalculate').evaluate(b=>b.click());
  await $('#recalc-dialog-close').click();
  await $('button[data-panel="output"]').first().click();
  await $('#custom-post-library').click();
  const action=id=>dialog.locator('[data-action="'+id+'"]'),tab=id=>$('#ofpost-tab-'+id).click();
  const test=$('#ofpost-sample'),pick=$('#ofpost-list'),property=$('[data-cps-property=sequenceNumbers]');
  const note=$('#ofpost-editor .pe-note'),run=action('run-cps');
  async function load(input){
   const [chooser]=await Promise.all([page.waitForEvent('filechooser'),action('import').click()]);
   assert.match(await chooser.element().getAttribute('accept'),/\.cps/);
   await chooser.setFiles(input);
   await dialog.locator('.pe-body:not([inert])').waitFor();
  }
  async function download(id,ext){
   const [d]=await Promise.all([page.waitForEvent('download'),action(id).click()]);
   assert(d.suggestedFilename().endsWith(ext));
   return fs.readFileSync(await d.path());
  }
  const report=$('#cps-report > .cps-advisory'),previewReport=$('#modalbody .cps-advisory');
  async function codePreview(){
   const prior=dialogs.length;
   await $('#code').click();
   const text=await $('#modal[open] #modalbody pre').textContent();
   assert.deepEqual(dialogs.slice(prior),[],'No browser prompt before the preview');
   assert.equal(await $('dialog[open]').count(),1);
   assert.equal(await $('#cps-conditions,[data-cps-condition]').count(),0);
   return text;
  }
  async function exportOriginal(){
   const before=downloads,prior=dialogs.length;
   const [file]=await Promise.all([page.waitForEvent('download'),$('#export').click()]);
   const data=fs.readFileSync(await file.path());
   assert.equal(downloads,before+1);
   assert.deepEqual(dialogs.slice(prior),[],'No browser prompt before the download');
   assert.equal(await $('dialog[open]').count(),0);
   assert.equal(await $('#cps-conditions,[data-cps-condition]').count(),0);
   return data;
  }
  async function nc(which='current',dialect=''){
   const block=dialog.locator('pre[data-nc="'+which+'"][aria-busy="false"]');
   await block.waitFor();
   const text=await block.innerText();
   assert(!await block.evaluate(n=>n.classList.contains('pe-error')),text.slice(0,300));
   if(!dialect||dialect==='mach3mill')assert.match(text,/\bG21\b/);
   if(dialect==='estlcam')assert.match(text,/\(UNITS : MM\)[\s\S]*M05\s*$/);
   else assert.match(text,/\bM(?:30|0?2)\b/);
   return text;
  }
  await load(file);
  assert.notEqual(await note.getAttribute('data-kind'),'error',await note.innerText());
  await property.waitFor();
  const initial=await nc(),numbered=await property.isChecked();
  await property.setChecked(!numbered);
  const edited=await nc();
  assert.notEqual(edited,initial);
  assert.equal(/^\s*N\d+/m.test(edited),!numbered);
  const step=dialog.locator('[data-cps-property=sequenceStep]'),change=dialog.locator('[data-cps-property=change]');
  await step.fill('0');
  await dialog.locator('pre.pe-error[data-nc=current][aria-busy=false]').waitFor();
  await step.fill('5');
  assert.match(await nc(),/^N15\s/m);
  await step.fill('10');
  await change.selectOption({label:'M6'});
  await tab('general');
  await dialog.locator('[data-field=toolMode]').selectOption('automatic');
  await test.selectOption('tools');
  assert.match(await nc(),/\bM0?6\b/);
  await dialog.locator('[data-field=toolMode]').selectOption('single');
  await tab('properties');await change.selectOption({label:'One tool'});
  await test.selectOption('linear');
  assert.equal(await nc(),edited);
  assert(await $('.pe-content').evaluate(el=>el.scrollWidth===el.clientWidth));
  if(process.env.CAM_SCREENSHOTS)await page.screenshot({path:'portable-output/cps-properties.png'});
  await tab('preview');
  assert.equal(await nc('before'),initial);assert.equal(await nc(),edited);
  await test.selectOption('arcs');
  assert.match(await nc(),/\bG0?[23]\b/);
  await test.selectOption('origins');
  assert.match(await nc(),/\bG55\b/);
  await test.selectOption('drill');
  const holes=await nc();
  assert.match(holes,/\bZ-10\b/);assert.doesNotMatch(holes,/\bG8[13]\b/);
  await test.selectOption('simultaneous');
  await dialog.locator('pre.pe-error[data-nc=current][aria-busy=false]').waitFor();
  await test.selectOption('arcs');
  await test.selectOption('linear');
  assert.equal(await nc(),edited);
  await tab('source');
  const source=dialog.locator('textarea.pe-source');
  assert(await source.evaluate(n=>n.readOnly));
  assert.equal(await source.inputValue(),bytes.toString('utf8').replaceAll('\r\n','\n'));
  assert.deepEqual(await download('cps-original','.cps'),bytes);
  const exported=await download('export','.ofpost'),doc=JSON.parse(exported);
  assert.equal(doc.version,2);
  assert.equal(doc.profile.cps.source,bytes.toString('utf8'));
  assert.equal(doc.profile.cps.values.sequenceNumbers,!numbered);
  await action('save').click();
  await dialog.locator('.pe-note[data-kind=success]').waitFor();
  const id=await pick.inputValue();assert.match(id,/^custom-/);
  await action('done').click();
  await $('#post-processor').selectOption(id);
  // Exercise the actual operation, independently of the library sample.
  await $('#code').click();
  const live=await $('#modal[open] #modalbody pre').textContent();
  assert.match(live,/^N10 G21/);assert.match(live,/G0 Z6/);assert.match(live,/F800/);
  await $('#close').click();
  const [downloaded]=await Promise.all([page.waitForEvent('download'),$('#export').click()]);
  assert.match(downloaded.suggestedFilename(),/\.nc$/);
  assert.deepEqual(fs.readFileSync(await downloaded.path()),Buffer.from(live));
  await $('#custom-post-library').click();
  await run.waitFor();
  assert.equal(await property.isChecked(),!numbered);
  await tab('source');await tab('properties');
  assert(await run.isVisible());
  await run.click();assert.equal(await nc(),edited);
  await action('duplicate').click();await run.waitFor();
  await action('save').click();
  await dialog.locator('.pe-note[data-kind=success]').waitFor();
  assert.notEqual(await pick.inputValue(),id);
  await action('delete').click();
  await $('#ofpost-tab-moves').waitFor();
  await load({name:'saved.ofpost',mimeType:'application/json',buffer:exported});
  await run.waitFor();
  assert.equal(await property.isChecked(),!numbered);
  await run.click();assert.equal(await nc(),edited);
  for(const buffer of [Buffer.from([255,255]),Buffer.alloc(512*1024+1),Buffer.from('function onOpen( {')]){
   await load({name:'invalid.cps',mimeType:'text/plain',buffer});
   assert.equal(await note.getAttribute('data-kind'),'error');
   assert.equal(await property.isChecked(),!numbered);
  }
  // A scheduled CPS preview must not overwrite a subsequently opened declarative profile.
  await property.setChecked(numbered);
  await action('new').click();
  await $('#ofpost-tab-moves').waitFor();
  assert(await action('cps-original').isHidden());
  await action('done').click();
  const labels=new Set();
  for(const lang of ['en','pt','es','de','it','fr','ru']){
   await $('#app-language').selectOption(lang);
   await $('#custom-post-library').click();
   await run.waitFor();
   labels.add(await run.innerText());
   assert.equal(await property.isChecked(),!numbered);
   await tab('source');
   assert.equal(await source.inputValue(),bytes.toString('utf8').replaceAll('\r\n','\n'));
   assert(await run.isVisible());
   if(lang==='pt'&&process.env.CAM_SCREENSHOTS){
    await tab('properties');await run.click();await nc();
    await page.screenshot({path:'portable-output/cps-properties-pt.png'});
   }
   await action('done').click();
  }
  assert.equal(labels.size,7);
  await $('#app-language').selectOption('pt');
  // A self-contained test post that already supplies every required command.
  // Preserve even the mixed terminators, whitespace and missing final LF.
  const own=bytes.toString('utf8').replace(/description = .*?;/,'description = "Estlcam";')
   .replace('properties = {','properties = {\n'+
    'safePositionMethod:{type:"enum",value:"clearanceHeight",values:[{id:"clearanceHeight"}]},'+
    'splitFile:{type:"enum",value:"none",values:[{id:"none"}]},'+
    'useM06:{type:"boolean",value:false}, separateWordsWithSpace:{type:"boolean",value:true},')
   .replace(/function onOpen\(\)[\s\S]*?function onRapid/,[
    'function onOpen(){write("(UNITS : MM)\\r\\n  (original)  \\r\\n");}',
    'function onSection(){writeln("M5");writeln("(Insert tool #"+tool.number+")");writeln("M00");writeln("M03 S"+spindleSpeed);}',
    'function onRapid'].join('\n'))
   .replace('block("M30");','write("  (end)  ");');
  await $('#custom-post-library').click();
  await load({name:'check.cps',mimeType:'text/plain',buffer:Buffer.from(own)});
  await tab('general');
  assert.equal(await $('#ofpost-cps-dialect').inputValue(),'estlcam');
  const sample=dialog.locator('pre[data-nc=current][aria-busy=false]');
  await sample.waitFor();
  assert.match(await sample.textContent(),/\r\n  \(original\)  \r\n/);
  await action('save').click();
  await dialog.locator('.pe-note[data-kind=success]').waitFor();
  const positive=await pick.inputValue();
  await action('done').click();
  await $('#post-processor').selectOption(positive);
  const exact=await codePreview();
  assert(exact.startsWith('(UNITS : MM)\r\n  (original)  \r\nM5\n(Insert tool #1)\nM00\n'));
  assert(exact.endsWith('M5\n  (end)  '));
  await $('#close').click();
  assert.deepEqual(await exportOriginal(),Buffer.from(exact));
  console.log('Original mixed line endings and no final LF verified in the one-click project download');
  // Exercise conditional output even without the optional local reference files.
  // This post emits its first two rapids in XY, Z order and only stops at the end.
  const conditional=own.replace('writeln("M5");','').replace(/function onRapid\([^]*?\n\}/,[
   'var firstZ;',
   'function onRapid(x,y,z){',
   ' if(firstZ===undefined){firstZ=z;return;}',
   ' block("G0",word("X",x),word("Y",y),word("Z",z));',
   ' if(firstZ!==null){block("G0",word("Z",firstZ));firstZ=null;}',
   '}'].join('\n'));
  const cases=[['estlcam','conditional.cps',Buffer.from(conditional)]];
  if(process.env.CAM_CPS_REFERENCES)for(const name of ['grbl','estlcam','uccnc','mach3mill']){
   const filename=name+'.cps';
   cases.push([name,filename,fs.readFileSync(path.resolve(process.env.CAM_CPS_REFERENCES,filename))]);
  }
  function originalApproach(text,name,safeZ){
   // Exclude tool descriptions and clearance warnings from the NC words.
   const code=text.replace(/\([^)]*\)/g,'').trim();
   const blocks=code.split(/\r?\n/),xy=blocks.findIndex(line=>/\b[XY][-+.\d]/.test(line));
   assert(xy>=0,code.slice(0,300));
   assert.match(blocks[xy],/^G0?0 X[-+.\d]+ Y[-+.\d]+$/);
   assert.equal(blocks.findIndex(line=>/\bZ[-+.\d]/.test(line)),xy+1);
   assert.equal(Number(blocks[xy+1].match(/\bZ([-+.\d]+)/)[1]),safeZ);
   assert.equal((code.match(/\bM0?5\b/g)||[]).length,1);
   assert.match(code,/\bM0?5(?:\s+M30)?$/);
   if(name==='mach3mill'||name==='uccnc'){
    assert.match(code,/^T1 M6$/m);
    assert.match(code,/^G43 (?:Z[-+.\d]+ )?H1$/m);
   }
   if(name==='estlcam')assert.match(code,/^M00$/m);
  }
  for(const [name,filename,buffer] of cases){
   await $('#custom-post-library').click();
   const previous=dialogs.length;
   await load({name:filename,mimeType:'text/plain',buffer});
   const retract=dialog.locator('[data-cps-property=safePositionMethod]');
   assert.match(await retract.locator('option:checked').innerText(),/clearance\s*height/i);
   assert(await retract.isDisabled());
   await sample.waitFor();
   assert.equal(await $('#cps-conditions').count(),0);
   assert.deepEqual(dialogs.slice(previous),[]);
   const example=await sample.textContent();
   assert(!await sample.evaluate(n=>n.classList.contains('pe-error')),example.slice(0,300));
   originalApproach(example,name,5);
   await tab('general');
   const dialect=$('#ofpost-cps-dialect');
   assert.equal(await dialect.inputValue(),name);
   assert.match(await dialect.locator('option:checked').innerText(),/XYZ/);
   const inchCapable=name==='mach3mill'||name==='grbl';
   assert.equal(await $('#ofpost-output-unit option[value=in]').evaluate(o=>o.disabled),!inchCapable);
   if(inchCapable){
    await $('#ofpost-output-unit').selectOption('in');
    await sample.waitFor();
    assert.match(await sample.textContent(),/\bG20\b/);
    await $('#ofpost-output-unit').selectOption('mm');
    await sample.waitFor();
    assert.equal(await sample.textContent(),example);
   }
   if(filename==='estlcam.cps'){
    const arcs=dialog.locator('[data-field="?arcs"]');
    assert(await arcs.isEnabled());
    assert(!await arcs.isChecked());
    assert(await dialog.locator('[data-field="?helical"]').isDisabled());
    await test.selectOption('arcs');
    assert.doesNotMatch(await nc('current',name),/\bG0?[23]\b/);
    await arcs.check();
    const xy=await nc('current',name);
    assert.match(xy,/\bG0?2\b/);
    assert.match(xy,/\bG0?3\b/);
    assert.equal(JSON.parse(await download('export','.ofpost')).profile.arcs,true);
    await test.selectOption('linear');await nc('current',name);
   }
   if(process.env.CAM_SCREENSHOTS){
    await sample.waitFor();
    await page.screenshot({path:'portable-output/cps-'+filename.slice(0,-4)+'-pt.png'});
   }
   assert.deepEqual(await download('cps-original','.cps'),buffer);
   await action('save').click();
   await dialog.locator('.pe-note[data-kind=success]').waitFor();
   const selected=await pick.inputValue();
   await action('done').click();
   await $('#post-processor').selectOption(selected);
   const method=$('#post-retract-method');
   assert.equal(await method.inputValue(),'clearanceHeight');
   const table=name==='uccnc'||name==='mach3mill';
   assert.deepEqual(await method.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),
    ['clearanceHeight',...(table?['G53']:name==='grbl'?['G28']:[])]);
   // Download straight from the project, without opening the preview first.
   const data=await exportOriginal();
   assert(await report.isVisible());
   assert.equal(await report.locator('input,button').count(),0);
   const original=await codePreview();
   assert(await previewReport.isVisible());
   originalApproach(original,name,6);
   assert.match(original,/\bF800\b/);
   assert.deepEqual(data,Buffer.from(original));
   await $('#close').click();
   assert.equal(await $('#output-unit option[value=in]').evaluate(o=>o.disabled),!inchCapable,
    [filename,await $('#output-unit').evaluate(select=>select.outerHTML),await $('#post-processor-modes').textContent(),await $('#status').textContent(),...errors].join('\n'));
   if(inchCapable){
    await $('#output-unit').selectOption('in');
    const imperial=await codePreview();
    assert.match(imperial,/\bG20\b/);
    assert.doesNotMatch(imperial,/\bG21\b/);
    originalApproach(imperial,name,.2363);
    await $('#close').click();
    assert.deepEqual(await exportOriginal(),Buffer.from(imperial));
    await $('#output-unit').selectOption('mm');
    assert.deepEqual(await exportOriginal(),data);
   }
   if(filename!=='conditional.cps'){
    const coolant=$('#post-coolant');
    assert(await coolant.isVisible());
    assert.equal(await coolant.inputValue(),'off');
    for(const [mode,word] of table?[['flood',8],['mist',7]]:[['flood',8]]){
     await coolant.selectOption(mode);
     const wet=await codePreview();
     assert.match(wet,new RegExp('\\bM0?'+word+'\\b'));
     assert.match(wet,/\bM0?9\b/);
     await $('#close').click();
     assert.deepEqual(await exportOriginal(),Buffer.from(wet));
    }
    await coolant.selectOption('off');
    assert.deepEqual(await exportOriginal(),data);
   }
   if(table||name==='grbl'){
    const mode=table?'G53':'G28';
    await method.selectOption(mode);
    assert.equal(await method.inputValue(),mode);
    assert(await $('#post-retract-confirmed').isHidden());
    const advanced=await codePreview();
    assert.match(advanced,table?/G53 G0 Z-4/:/G28 G91 Z0/);
    assert.equal(await previewReport.locator('[data-cps-requirement=reference]').count(),1);
    assert.equal(await previewReport.locator('[data-cps-requirement=parking]').count(),name==='uccnc'?0:1);
    if(!table)assert(await previewReport.locator('.pe-live-return').isVisible());
    if(process.env.CAM_SCREENSHOTS)await page.screenshot({path:'portable-output/cps-'+name+'-'+mode+'.png'});
    await $('#close').click();
    assert.deepEqual(await exportOriginal(),Buffer.from(advanced));
   }
   console.log(filename,'XYZ sample, inline notices, single-click export and unchanged output passed');
  }
  // The generic sample never depends on the Autodesk reference files.
  // A vendor M-word may produce an advisory, but cannot hide a bad CAM move.
  const vendor=bytes.toString('utf8').replace(/description = .*?;/,'description = "Test vendor";')
   .replace('block("G21 G90 G17 G94");','block("G21 G90 G17 G94");\n writeln("M123");');
  async function useVendorPost(script){
   await $('#custom-post-library').click();
   await load({name:'vendor.cps',mimeType:'text/plain',buffer:Buffer.from(script)});
   assert.match(await nc(),/^M123$/m);
   await action('save').click();
   await dialog.locator('.pe-note[data-kind=success]').waitFor();
   const selected=await pick.inputValue();
   await action('done').click();
   await $('#post-processor').selectOption(selected);
  }
  await useVendorPost(vendor);
  const vendorNC=await codePreview();
  assert.match(vendorNC,/^M123$/m);
  assert.match(await previewReport.locator('[data-cps-warning]').first().textContent(),/M123/);
  await $('#close').click();
  assert.deepEqual(await exportOriginal(),Buffer.from(vendorNC));
  assert.match(await report.locator('[data-cps-warning]').first().textContent(),/M123/);
  // Keep the library sample valid (F600), but shift the actual F800 cut by 1 mm.
  await useVendorPost(vendor.replace('function onLinear(x, y, z, feed) {',
   'function onLinear(x, y, z, feed) { if(feed===800 && x!==undefined)x+=1;'));
  const beforeFailure=downloads,prior=dialogs.length;
  await $('#export').click();
  await page.waitForFunction(()=>document.querySelector('#calculation-status').dataset.kind==='error'&&
   /CPS.*motion X/i.test(document.getElementById('status').textContent));
  assert.equal(downloads,beforeFailure);
  assert.deepEqual(dialogs.slice(prior),[]);
  assert.equal(await $('dialog[open]').count(),0);
  console.log('Vendor token retained with an advisory, conflicting X move blocked');
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(html?'Portable':'Web','CPS library, property change, preview, source, .ofpost, quick sample switch, duplicate/delete and invalid files passed.');
 }finally{
  server?.close();
  server?.closeAllConnections();
  await browser?.close();
 }
})().then(()=>process.exit(0),error=>{console.error(error);process.exit(1);});
