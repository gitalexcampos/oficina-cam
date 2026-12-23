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
  page.setDefaultTimeout(35000);
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href);
  await by('startup-continue').click();
  await page.evaluate(()=>camWorkspace.open('setup','machine'));
  assert.equal(await by('machine-tapping').isChecked(),false);
  await by('machine-tapping').check();
  for(const field of ['synchronized','positionFeedback','reversible'])await by('machine-tapping-'+field).check();
  for(const [field,value] of Object.entries({minRPM:120,maxRPM:550,overrun:1.2}))await by('machine-tapping-'+field).fill(String(value));
  await by('machine-apply').click();
  assert.equal(await page.locator('#machine-form :invalid').count(),0);
  assert.equal(await page.evaluate(()=>selectedMachine.tapping?.overrun),1.2);
  await by('ribbon-holes-menu').locator('..').locator('.ribbon-split-toggle').click();
  await page.locator('[data-cam-help="tap"]:visible').first().click();
  for(const [kind,number,pilot,shank] of [['form',22,5.55,6.48],['cut',21,5,6]]){
   await by('operation-library-select').selectOption('default-tap-'+kind+'-m6');
   await by('operation-library-use').click();
   const actual=await page.evaluate(()=>{
    const p=readParameters();
    return [p.tapKind,Number($('tool-number').value),p.pilotDiameter,p.shankDiameter,p.flute,p.tapLeadLength,
     $('rpm').value,$('tapConfirmed').checked,$('flutes').closest('label').hidden];
   });
   assert.deepEqual(actual,[kind,number,pilot,shank,12,2.5,'',false,kind==='form']);
  }
  await by('tap-use-linuxcnc').click();
  await by('tab-tool').click();
  assert.equal(await by('tapKind').inputValue(),'cut');
  await by('rpm').fill('360');
  assert.equal(await by('feed').inputValue(),'360');
  await by('tapPitch-tpi').fill('20');
  assert.equal(await by('tapPitch').inputValue(),'1.27');
  assert.equal(Number(await by('feed').inputValue()),457.2);
  await by('tapPitch').fill('0.875');
  assert.equal(await by('feed').inputValue(),'315');
  await by('tapPitch').fill('1');
  assert.equal(await by('tapLeadLength').inputValue(),'');
  await by('tapLeadLength').fill('2.5');
  await by('tab-heights').click();
  assert.equal(await by('tapRetract').isVisible(),true);
  await by('limitBottomOffset').fill('-7');
  await by('tab-area').click();
  for(const x of [20,45]){
   await by('drill-x').fill(String(x));await by('drill-y').fill('16');await by('add-drill-point').click();
  }
  await by('tab-strategy').click();
  assert.equal(await by('tapPilotDiameter').inputValue(),'');
  await by('tapPilotDiameter').fill('5');
  await by('tapPilotDepth').fill('10');
  assert.equal(await by('tapConfirmed').isChecked(),false);
  await by('tapConfirmed').check();
  for(const lang of ['pt','es','de','it','fr','ru','tr','en']){
   await page.evaluate(lang=>setLanguage(lang),lang);
   if(lang!=='pt')assert.doesNotMatch(await by('tap-controls').innerText(),/Confirmo o pré-furo|Avanço sincronizado|Rosca completa|Sobrecurso de inversão/);
   assert.equal(await by('tapConfirmed').isChecked(),true);
  }
  for(const hand of ['right','left']){
   if(hand==='left'){
    await by('tab-tool').click();
    await by('tapKind').selectOption('form');
    assert.equal(await by('rpm').inputValue(),'');
    await by('tapHand').selectOption('left');
    await by('tapLeadLength').fill('2');
    await by('rpm').fill('310');
    await by('tab-strategy').click();
    assert.equal(await by('tapPilotDiameter').inputValue(),'');
    await by('tapPilotDiameter').fill('5.5');
    await by('tapConfirmed').check();
   }
   await by('generate').click();
   try{await page.waitForFunction(h=>result?.tapping?.threadHand===h,hand);}
   catch(e){console.log(hand,await by('status').innerText(),await page.evaluate(()=>JSON.stringify(readParameters())));throw e;}
   const info=await page.evaluate(()=>{
    const snapshot=parseProject(serializeProject(captureProjectState()));
    const sim=new Simulation(result,{machine:selectedMachine});
    sim.advance(sim.plan.duration,Infinity,Infinity);
    return [snapshot.draft.parameters.threadHand,sim.kind,Array.from(exportLines(result)).filter(line=>/^G33|^S\d+/.test(line))];
   });
   assert.deepEqual(info,[hand,'done',[hand==='right'?'S360 M3':'S310 M4','G33.1 Z-7.000 K1','G33.1 Z-7.000 K1']]);
   console.log(hand,'OK');
  }
  await by('save-operation').click();
  await page.waitForFunction(()=>entries.at(-1)?.result?.tapping);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('tapPilotDepth').inputValue(),'10');
  assert.equal(await by('tapConfirmed').isChecked(),true);
  await by('tab-tool').click();
  assert.equal(await by('tapHand').inputValue(),'left');
  assert.equal(await by('tapKind').inputValue(),'form');
  await by('rpm').fill('300');
  await by('tab-strategy').click();
  assert.equal(await by('tapConfirmed').isChecked(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS offline tapping, machine, left and right, simulation, LinuxCNC, language switching, save and edit.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
