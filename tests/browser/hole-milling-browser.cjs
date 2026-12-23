// Use a temporary, offline browser profile. The NC text stays in memory.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1510,height:890},offline:true});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 const by=id=>page.locator('#'+id);
 try{
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
  await by('startup-continue').click();
  for(const op of ['bore','thread']){
   await page.locator('[aria-controls="ribbon-holes-menu"]').click();
   await page.locator('#ribbon-holes-menu [data-cam-help="'+op+'"]').click();
   if(op==='bore')await by('boreDiameter').fill('6.8');
   else{
    assert.equal(await by('threadSize').inputValue(),'M8x1.25');
    const picker=by('operation-library-select');
    assert.equal(await picker.inputValue(),'default-thread-single-45-60');
    for(const [id,d,teeth,minPitch] of [['default-thread-multi-m8-125',5.95,3,1.25],['default-thread-single-45-60',4.5,1,1]]){
     await picker.selectOption(id);await by('operation-library-use').click();
     assert.equal(Number(await by('diameter').inputValue()),d);
     assert.equal(Number(await by('threadTeeth').inputValue()),teeth);
     assert.equal(Number(await by('threadPitchMin').inputValue()),minPitch);
     assert.equal(Number(await by('threadPitchMax').inputValue()),1.25);
    }
    await by('threadStandard').selectOption('unc');
    assert.equal(Number(await by('threadPitch').inputValue()),25.4/20);
    assert.equal(await by('threadPitch-tpi').inputValue(),'20');
    assert.equal(await by('threadPitch-tpi').isEditable(),false);
    await by('threadStandard').selectOption('unf');
    await by('threadSize').selectOption('#10-32');
    assert.equal(await by('threadPitch-tpi').inputValue(),'32');
    await by('threadStandard').selectOption('custom');
    await by('threadPitch-tpi').fill('24');
    assert.equal(await by('threadPitch').evaluate(el=>el.valueAsNumber),25.4/24);
    await by('project-unit').selectOption('in');
    assert.equal(await by('threadPitch-tpi').inputValue(),'24');
    assert.equal(await by('threadPitch').evaluate(el=>el.valueAsNumber),25.4/24);
    await by('threadPitch-tpi').fill('0');
    assert.equal(await by('threadPitch').inputValue(),'');
    await by('project-unit').selectOption('mm');
    await by('threadStandard').selectOption('iso');
    await by('threadSize').selectOption('M8x1.25');
    assert.equal(await by('pilotDiameter').inputValue(),'6.8');
    for(const lang of ['pt','es','fr','it','de','ru','tr','en']){
     await page.evaluate(lang=>setLanguage(lang),lang);
     const names=await picker.locator('option[value^="default-thread-"]').allTextContents();
     assert.equal(names.length,2);
     if(lang!=='pt')assert.doesNotMatch(names.join(' '),/Rosca 60°|perfil múltiplo/);
     const text=await by('hole-milling-controls').innerText();
     if(lang!=='pt')assert.doesNotMatch(text,/Padrão de rosca|Passo da rosca|ao redor|do raio|abaixo da ponta|Entradas da rosca|Confirmo o pré-furo/);
    }
   }
   await by('tab-area').click();
   await by('drill-x').fill('30');await by('drill-y').fill('30');await by('add-drill-point').click();
   await by('tab-heights').click();
   await by('limitBottomRef').selectOption('custom');await by('limitBottomOffset').fill(op==='bore'?'-10':'-8');
   await by('tab-strategy').click();
   if(op==='thread'){
    assert.equal(await by('blankConfirmed').isChecked(),false);
    await by('blankConfirmed').check();
   }
   await by('generate').click();
   await page.waitForFunction(op=>result?.p.operation===op&&result.holeMilling?.holes===1,op);
   await by('save-operation').click();
   await page.waitForFunction(op=>entries.at(-1)?.result?.p.operation===op,op);
  }
  const info=await page.evaluate(()=>{
   const state=captureProjectState(),raw=serializeProject(state),data=parseProject(raw);
   const program=createProgram(entries);
   const nc=[...programGcodeLines(program,{postProcessor:'mach3',manualPause:true})].join('\n');
   return [data.operations.map(op=>op.parameters.operation),data.tools.map(t=>t.tool),nc.match(/\bG[23]\s.*Z/g)?.length??0];
  });
  console.log('reopen, tools and G2/G3 blocks',info);
  assert.deepEqual(info[0],['bore','thread']);assert.ok(info[1].includes('threadMill'));assert.ok(info[2]>1);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('threadSize').inputValue(),'M8x1.25');
  assert.equal(await by('blankConfirmed').isChecked(),true);
  await by('threadSide').selectOption('external');
  assert.equal(await by('blankConfirmed').isChecked(),false);
  assert.equal(await by('pilotDiameter').inputValue(),'8');
  await page.evaluate(()=>camWorkspace.open('library','library'));
  const list=by('library-list');
  assert.equal(await list.locator('option[value^="default-inch-"]').count(),7);
  await list.selectOption('default-inch-flat-1-4');
  assert.equal(await by('library-diameter').evaluate(el=>el.valueAsNumber),6.35);
  await by('project-unit').selectOption('in');
  assert.equal(await by('library-diameter').evaluate(el=>Number(Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el))),.25);
  await list.selectOption('default-thread-single-45-60');
  assert.equal(await by('library-threadPitchMin-tpi').inputValue(),'25.4');
  assert.equal(await by('library-threadPitchMax-tpi').inputValue(),'20.32');
  await by('library-threadPitchMin-tpi').fill('24');
  assert.equal(await by('library-threadPitchMin').evaluate(el=>el.valueAsNumber),25.4/24);
  await list.selectOption('default-tap-cut-m6');
  await by('library-threadPitch-tpi').fill('32');
  assert.equal(await by('library-threadPitch').evaluate(el=>el.valueAsNumber),25.4/32);
  assert.deepEqual(errors,[]);
  console.log('PASS: bore and thread commands, standards, languages, manual centers, edit, reset, project, Mach3.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
