// Run against the offline build with Playwright and CAM_BROWSER.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1510,height:900},offline:true});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const by=id=>page.locator('#'+id);
  page.setDefaultTimeout(20000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
  await by('startup-continue').click();
  await page.locator('[data-cam-help="drill"]:visible').first().click();
  assert.equal(await by('drillCycle').inputValue(),'simple');
  await by('tab-area').click();
  for(const x of [20,45]){
   await by('drill-x').fill(String(x));await by('drill-y').fill('16');await by('add-drill-point').click();
  }
  for(const cycle of ['simple','peck','chipBreak','dwell','center','countersink','ream']){
   await by('tab-strategy').click();
   await by('drillCycle').selectOption(cycle);
   assert.equal(await by('drillPeck').isVisible(),['peck','chipBreak'].includes(cycle));
   assert.equal(await by('drillChipLift').isVisible(),cycle==='chipBreak');
   if(cycle==='dwell'){
    await by('drillDwell').fill('0.875');
    await by('drillDwellUnit').selectOption('milliseconds');
   }
   await by('tab-tool').click();
   if(['center','countersink','ream'].includes(cycle)){
    assert.equal(await by('feed').inputValue(),'');
    assert.equal(await by('drillTipDiameter').isVisible(),true);
   }
   await by('rpm').fill('2000');await by('feed').fill('100');
   await by('tab-heights').click();
   const depth=cycle==='center'?3.5:cycle==='countersink'?3:10;
   await by('limitBottomRef').selectOption('custom');await by('limitBottomOffset').fill('-'+depth);
   await by('tab-strategy').click();
   if(['countersink','ream'].includes(cycle)){
    await by('drillPilotDiameter').fill(cycle==='ream'?'5.8':'5');
    await by('drillPilotDepth').fill('12');
    assert.equal(await by('drillPrepared').isChecked(),false);
    await by('drillPrepared').check();
   }
   if(cycle==='ream'){
    for(const lang of ['pt','es','de','it','fr','ru','en']){
     await page.evaluate(lang=>setLanguage(lang),lang);
     if(lang!=='pt')assert.doesNotMatch(await by('drill-controls').innerText(),/Alargamento de precisão|Confirmo o pré-furo|A retração curta|Furação de centro|Profundidade útil/);
     assert.equal(await by('drillPrepared').isChecked(),true);
    }
   }
   await by('generate').click();
   try{await page.waitForFunction(c=>result?.p?.drillCycle===c&&result.drilling?.holes===2,cycle);}
   catch(e){console.log(cycle,await by('status').innerText(),await page.evaluate(()=>JSON.stringify(readParameters()).slice(-380)));throw e;}
   const summary=await page.evaluate(()=>{
    const saved=parseProject(serializeProject(captureProjectState()));
    const sim=new Simulation(result);
    sim.advance(sim.plan.duration,Infinity,Infinity);
    return [saved.draft.parameters.drillCycle,sim.kind,Array.from(gcodeLines(result,{postProcessor:'mach3'})).filter(l=>l==='G4 P875').length];
   });
   assert.deepEqual(summary,[cycle,'done',cycle==='dwell'?2:0]);
   console.log(cycle,'OK');
  }
  await by('save-operation').click();
  await page.waitForFunction(()=>entries.at(-1)?.result?.p.drillCycle==='ream');
  const info=await page.evaluate(()=>{
   const saved=parseProject(serializeProject(captureProjectState()));
   const p=saved.operations.at(-1).parameters;
   return [p.drillKind,p.drillTipDiameter,p.drillPilotDepth,p.blankConfirmed,p.drillHoles.length];
  });
  assert.deepEqual(info,['reamer',5.6,12,true,2]);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('drillCycle').inputValue(),'ream');
  assert.equal(await by('drillPrepared').isChecked(),true);
  await by('drillPilotDiameter').fill('5.9');
  assert.equal(await by('drillPrepared').isChecked(),false);
  // Real browser constraint validation must accept optional cutting data.
  await page.evaluate(()=>camWorkspace.open('library'));
  for(const [i,kind] of ['center','countersink','reamer','boring'].entries()){
   await by('library-new').click();
   await by('library-tool').selectOption('drill');
   await by('library-drillKind').selectOption(kind);
   await by('library-name').fill('Demo '+kind);
   await by('library-toolNumber').fill(String(i+61));
   if(kind==='boring'){
    await by('library-diameter').fill('20');
    await by('library-flute').fill('22');
    await by('library-flutes').fill('1');
   }
   assert.ok(await page.evaluate(()=>$('library-form').checkValidity()),kind);
   await by('library-save').click();
   const saved=await page.evaluate(name=>readToolLibrary(appStorage()).find(t=>t.name===name),'Demo '+kind);
   assert.equal(saved?.drillKind,kind);
   assert.equal(saved?.toolNumber,i+61);
   if(kind==='boring')assert.ok(await by('library-use').isDisabled());
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: drilling cycles, tools, two holes, project, simulation, Mach3, seven languages and editing.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
