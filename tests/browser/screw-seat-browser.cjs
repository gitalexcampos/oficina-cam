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
  await page.locator('[aria-controls="ribbon-holes-menu"]').click();
  await page.locator('#ribbon-holes-menu [data-cam-help="screwSeat"]').click();
  assert.equal(await by('seatType').inputValue(),'counterbore');
  assert.equal(await by('seatSize').inputValue(),'M6');
  assert.equal(await by('pilotDiameter').inputValue(),'6.6');
  assert.equal(await by('seatDepth').inputValue(),'6.8');
  await by('tab-area').click();
  for(const x of [20,45]){
   await by('drill-x').fill(String(x));await by('drill-y').fill('16');await by('add-drill-point').click();
  }
  await by('tab-strategy').click();
  const calculate=async(type,z)=>{
   assert.equal(await by('blankConfirmed').isChecked(),false);
   await by('blankConfirmed').check();
   await by('generate').click();
   await page.waitForFunction(type=>result?.screwSeat?.type===type&&result.screwSeat.holes===2,type);
   assert.equal(await page.evaluate(()=>result.screwSeat.bottom),z);
  };
  await calculate('counterbore',-6.8);
  await by('seatType').selectOption('spotface');
  await by('seatSize').selectOption('M8');
  assert.equal(await by('seatDiameter').inputValue(),'17');
  await by('pilotDiameter').fill('9.1');
  assert.equal(await by('seatSize').inputValue(),'custom');
  await calculate('spotface',-.2);
  await by('seatSize').selectOption('M6');
  await by('seatType').selectOption('countersink');
  assert.equal(await by('seatDepth').inputValue(),'3.55');
  assert.equal(await by('seatDepth').isDisabled(),true);
  assert.equal(await by('tool').inputValue(),'vbit');
  assert.equal(await by('seat-example').isVisible(),true);
  for(const lang of ['pt','es','de','it','fr','ru','en']){
   await page.evaluate(lang=>setLanguage(lang),lang);
   const controls=await by('screw-seat-controls').innerText();
   if(lang!=='pt')assert.doesNotMatch(controls,/Tipo de alojamento|Escareamento cônico|Profundidade livre do pré-furo|parte cônica da fresa|Medida do parafuso/);
   assert.equal(await by('seatSize').inputValue(),'M6');
  }
  await by('seat-example').click();
  assert.equal(await by('libraryToolId').inputValue(),'');
  await calculate('countersink',-3.65);
  await by('save-operation').click();
  await page.waitForFunction(()=>entries.at(-1)?.result?.screwSeat?.type==='countersink');
  const info=await page.evaluate(()=>{
   const saved=parseProject(serializeProject(captureProjectState()));
   const p=saved.operations.at(-1).parameters;
   const program=createProgram(entries);
   const nc=[...programGcodeLines(program,{postProcessor:'mach3'})].join('\n');
   return [p.seatSize,p.seatDiameter,p.drillHoles.length,p.tool,nc.includes('Z-3.65')];
  });
  assert.deepEqual(info,['M6',13.7,2,'vbit',true]);
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-strategy').click();
  assert.equal(await by('seatType').inputValue(),'countersink');
  assert.equal(await by('blankConfirmed').isChecked(),true);
  assert.equal(await by('diameter').inputValue(),'16');
  await by('seatType').selectOption('counterbore');
  assert.equal(await by('tool').inputValue(),'flat');
  await calculate('counterbore',-6.8);
  assert.deepEqual(errors,[]);
  console.log('PASS: screw seats, two centers, standard/custom, seven languages, tool filtering, saved settings, Mach3 and editing.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
