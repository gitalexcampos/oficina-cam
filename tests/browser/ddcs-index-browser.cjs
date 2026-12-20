// Offline Edge smoke test. Same CAM_BROWSER/NODE_PATH as rotary-indexed-browser.cjs.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const html=path.resolve(process.argv[2]||'portable-output/ddcs-indexado','Oficina-CAM.html');

// Same 50 × 30 × 20 blank as the offline indexed regression.
function blank(){
 const v=[[0,0,0],[50,0,0],[50,30,0],[0,30,0],[0,0,-20],[50,0,-20],[50,30,-20],[0,30,-20]];
 const sides=[[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]];
 return {size:[50,30,20],triangles:sides.flatMap(([a,b,c,d])=>[[...v[a],...v[b],...v[c]],[...v[a],...v[c],...v[d]]])};
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const page=await browser.newPage({viewport:{width:1366,height:768},offline:true,acceptDownloads:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(12000);
 const errors=[],downloads=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 page.on('download',d=>downloads.push(d));
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 const gate=$('rotary-output-confirm'),proceed=$('rotary-output-proceed');
 const ddcs=$('rotary-output-ddcs-ack'),mount=$('rotary-output-ack');
 const preview=page.locator('#modalbody pre');
 try{
  await page.goto(pathToFileURL(html).href);
  await click('startup-continue');
  await page.evaluate(model=>{setModel(model,'DDCS 3+1');camWorkspace.open('setup','machine');},blank());
  await click('machine-new');await $('machine-name').fill('DDCS test');
  await $('machine-rotary').check();
  await $('machine-a-maxFeed').fill('720');
  await page.locator('#machine-a-ddcsIndex summary').click();
  const letter=$('machine-a-ddcs-letter'),stop=$('machine-a-ddcs-stopMs'),settle=$('machine-a-ddcs-settleMs');
  assert.deepEqual(await Promise.all([letter.inputValue(),stop.inputValue(),settle.inputValue()]),['A','0','1']);
  await letter.selectOption('B');await stop.fill('1450');await settle.fill('525');
  await click('machine-save');await click('machine-apply');
  const profile={letter:'B',stopMs:1450,settleMs:525};
  assert.deepEqual(await page.evaluate(()=>selectedMachine.rotaryA?.ddcsIndex),profile,await $('machine-message').textContent());
  assert.deepEqual(await page.evaluate(()=>readMachineLibrary().find(m=>m.name==='DDCS test')?.rotaryA?.ddcsIndex),profile);
  await page.evaluate(()=>camWorkspace.close());
  await click('ribbon-four-axis');await click('workbench-indexed');
  await $('rotary-width').fill('34');await $('rotary-height').fill('24');
  await $('rotary-fixtureRadius').fill('26');await click('rotary-apply');
  await $('rotary-settings').waitFor({state:'hidden'});
  await page.locator('[data-cam-help="face"]:visible').first().click();
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({diameter:4,flute:14,step:2,feed:900,plunge:160,depth:1,faceExtraPasses:1,safe:24})){
    const field=document.getElementById(id);field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));
   }
   document.getElementById('faceMultiPass').checked=true;
   document.getElementById('tool-number').value='1';
  });
  await click('generate');await page.waitForFunction(()=>!worker);
  assert.ok(await page.evaluate(()=>result?.paths?.length>0),await $('status').textContent());
  await click('save-operation');
  await page.locator('#rotary-repeats summary').click();
  await click('rotary-repeat');
  await page.evaluate(()=>recalculateProgram());
  await click('recalc-dialog-close');
  assert.deepEqual(await page.evaluate(()=>entries.map(e=>e.result&&e.parameters.rotaryAngle)),[0,90,180,270]);
  await $('post-processor').selectOption('ddcs41',{force:true});
  const saved=await page.evaluate(()=>serializeProject({...captureProjectState(),name:'DDCS 3+1 - TEST'}));
  assert.deepEqual(JSON.parse(saved).machine.rotaryA.ddcsIndex,profile);
  const loaded=await page.evaluate(raw=>openProjectFile(new File([raw],'DDCS-3mais1.ofcam')),saved);
  assert.ok(loaded.ok,loaded.message);
  assert.deepEqual(await page.evaluate(()=>selectedMachine.rotaryA.ddcsIndex),profile);
  assert.equal(await $('post-processor').inputValue(),'ddcs41');
  await page.evaluate(()=>recalculateProgram());
  await click('recalc-dialog-close');
  assert.deepEqual(await page.evaluate(()=>entries.map(e=>e.result&&e.parameters.rotaryAngle)),[0,90,180,270]);
  await page.locator('.ribbon [data-panel="output"]').first().click();
  for(const [post,name,param] of [['ddcs41','DDCS 4.1','#039=1'],['ddcsexpert','DDCS Expert','#443=B']]){
   await $('post-processor').selectOption(post);
   const open=async id=>{
    await click(id);await gate.waitFor({state:'visible'});
    assert.ok((await $('rotary-output-ddcs-title').textContent()).includes(name));
    assert.ok((await $('rotary-output-ddcs-params').textContent()).includes(param));
    assert.match(await $('rotary-output-ddcs-data').textContent(),/B ∥ X.*0° … 270°.*F360 .*39 mm/);
    assert.match(await $('rotary-output-ddcs-wait').textContent(),/M5 1450 ms · B 525 ms/);
    assert.ok(await proceed.isDisabled());
    assert.equal(await ddcs.isChecked(),false);
    assert.equal(await mount.isChecked(),false);
   };
   const accept=async id=>{
    await open(id);
    await mount.check();assert.ok(await proceed.isDisabled());
    await ddcs.check();assert.ok(await proceed.isEnabled());
    await click('rotary-output-proceed');await gate.waitFor({state:'detached'});
   };
   const before=downloads.length;
   await open('code');
   await page.keyboard.press('Escape');await gate.waitFor({state:'detached'});
   assert.ok(await preview.isHidden());
   await open('export');
   await ddcs.check();assert.ok(await proceed.isDisabled());
   await click('rotary-output-cancel');await gate.waitFor({state:'detached'});
   assert.equal(downloads.length,before);
   await accept('code');await preview.waitFor();
   const nc=await preview.textContent();
   assert.match(nc,/B ABOUT X/);
   assert.doesNotMatch(nc,/\bG93\b/);
   assert.deepEqual(nc.match(/^G1 B[^\n]+/gm),[0,90,180,270].map(a=>'G1 B'+a.toFixed(3)+' F360.000'));
   assert.match(nc,/M5\nG4 P1450\nG0 Z39\.000\nG4 P1\nG1 B90\.000 F360\.000\nG4 P525/);
   await page.evaluate(()=>document.getElementById('modal').close());
   const event=page.waitForEvent('download');
   await accept('export');
   const file=await event;
   assert.ok(fs.readFileSync(await file.path(),'utf8')===nc,'NC download must equal the reviewed preview');
   assert.equal(downloads.length,before+1);
   console.log('PASS',post,'offline B 0/90/180/270, Escape, cancel, fresh DDCS + mount checks, identical preview/download, no G93.');
  }
  // A DDCS machine/saved project may have a B wire name. LinuxCNC uses A
  // exclusively and must not inherit the DDCS dwell units or letter.
  await $('post-processor').selectOption('linuxcnc');
  await $('post-coolant').selectOption('mist');
  const confirmLinux=async id=>{
   await click(id);await gate.waitFor({state:'visible'});
   assert.ok(await ddcs.isHidden());await mount.check();assert.ok(await proceed.isEnabled());
   await click('rotary-output-proceed');await gate.waitFor({state:'detached'});
  };
  await confirmLinux('code');await preview.waitFor();
  const indexedText=await preview.textContent();
  assert.deepEqual(indexedText.match(/^G1 A[^\n]+/gm),[0,90,180,270].map(a=>'G1 A'+a.toFixed(3)+' F360.000'));
  assert.equal(indexedText.match(/^G54 G61\.1$/gm).length,4);
  assert.equal(indexedText.match(/^M7$/gm).length,4);
  assert.equal(indexedText.match(/^M9$/gm).length,4);
  assert.doesNotMatch(indexedText,/^(?:G1 B|G4 P(?:1450|525)|G93|M30)/m);
  assert.match(indexedText,/M2$/);
  await page.evaluate(()=>document.getElementById('modal').close());
  const downloaded=page.waitForEvent('download');
  await confirmLinux('export');
  const linuxFile=await downloaded;
  assert.ok(linuxFile.suggestedFilename().endsWith('.ngc'));
  assert.equal(fs.readFileSync(await linuxFile.path(),'utf8'),indexedText);
  console.log('PASS LinuxCNC offline A 0/90/180/270, exact stops, M7/M9, preview/download and no DDCS settings.');
  assert.deepEqual(errors,[]);
  if(process.argv[3])fs.writeFileSync(path.resolve(process.argv[3]),saved);
 }catch(error){
  console.error('Status:',await $('status').textContent().catch(()=>''),'Dialog:',await gate.allTextContents(),errors);
  throw error;
 }finally{
  // Discard this temporary project without asking about unsaved controller
  // changes when shutting down the offline test browser.
  await page.close({runBeforeUnload:false}).catch(()=>{});
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
