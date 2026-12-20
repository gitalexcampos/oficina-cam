// Offline integration. Same Edge/Playwright setup as tests/browser/manual-browser.cjs.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const folder=path.resolve(process.argv[2]||'../rotary-local'),dir=process.argv[3]?path.resolve(process.argv[3]):null;
function cube(){
 const pts=[[0,0,0],[50,0,0],[50,30,0],[0,30,0],[0,0,-20],[50,0,-20],[50,30,-20],[0,30,-20]];
 const triangles=[];
 for(const [a,b,c,d] of [[0,1,2,3],[7,6,5,4],[4,5,1,0],[5,6,2,1],[6,7,3,2],[7,4,0,3]])triangles.push([...pts[a],...pts[b],...pts[c]],[...pts[a],...pts[c],...pts[d]]);
 return {size:[50,30,20],triangles};
}
(async()=>{
 if(dir)fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const errors=[];
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true});
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,380));errors.push(e.message);});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const $=id=>page.locator('#'+id),click=id=>$(id).click();
 const settings=page.locator('#panel-stock #rotary-settings');
 const indexed=async()=>{
  await click('ribbon-four-axis');await click('workbench-indexed');
  await settings.waitFor({state:'visible'});
  assert(await page.evaluate(()=>rotary?.config.axis==='A'));
 };
 const shot=async key=>{if(dir)await page.screenshot({path:path.join(dir,key+'.png')});};
 async function open(){
  await page.goto(pathToFileURL(path.join(folder,'Oficina-CAM.html')).href);
  await click('startup-continue');
  assert.equal(await $('rotary-settings').count(),0);
 }
 try{
  await open();
  // Retain the legacy no-hardware case for the exact 50 mm stock volume
  // reference. rotary-multiple-browser covers the mounted factory profile.
  await page.evaluate(obj=>{
   setModel(obj,'Index 50 × 30 × 20');
   applyProjectMachine({...defaultMachineProfile(),name:'Legacy A',rotaryA:{
    maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,side:'x-',continuous:true,safetyMargin:1,autoAvoid:true}});
  },cube());
  await indexed();
  const initial=await page.evaluate(()=>rotary.config);
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
  for(const lang of ['es','it','fr','de','ru','pt']){
   await page.evaluate(lang=>setLanguage(lang,{persist:false}),lang);
   assert(await settings.locator('[data-i]').evaluateAll(nodes=>nodes.length>0&&nodes.every(n=>n.textContent&&n.textContent!==n.dataset.i)));
  }
  assert.match(await $('rotary-apply').textContent(),/Aplicar bloco/);
  await $('rotary-height').fill(String(initial.height+7));
  await click('rotary-cancel');await settings.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>rotary.config),initial,'Cancel must leave the active indexed blank unchanged');
  assert.equal(await page.evaluate(()=>entries.length),0);
  await page.evaluate(()=>camWorkspace.open('setup','stock'));
  await settings.waitFor({state:'visible'});
  assert.equal(Number(await $('rotary-height').inputValue()),initial.height);
  await click('rotary-apply');await settings.waitFor({state:'hidden'});
  assert(await page.evaluate(()=>rotary?.config.axis==='A'));
  await click('ribbon-four-axis');page.once('dialog',d=>d.accept());await click('workbench-xyz');
  await page.waitForFunction(()=>!rotary);
  assert(await page.evaluate(()=>!rotary&&!assembly&&!document.getElementById('originRef').disabled));
  await indexed();
  await $('rotary-height').fill('5');await click('rotary-apply');
  assert(await $('rotary-error').isVisible());
  await $('rotary-width').fill('34');await $('rotary-height').fill('24');
  await $('rotary-fixtureRadius').fill('26');
  await shot('setup');await click('rotary-apply');
  await settings.waitFor({state:'hidden'});
  assert(await page.evaluate(()=>rotary?.view.safeZ===31),await $('rotary-error').textContent());
  assert(await $('assembly-mode').isHidden());
  await page.evaluate(()=>{try{changeStockMode(true)}catch{}if(assembly)throw Error('layout accepted');});
  await page.locator('[data-cam-help="face"]:visible').first().click();
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  await shot('area');
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({diameter:4,flute:14,step:2,feed:900,plunge:160,depth:1,faceExtraPasses:1,safe:24})){
    const node=document.getElementById(id);node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));
   }
   document.getElementById('faceMultiPass').checked=true;
   document.getElementById('tool-number').value='1';
  });
  await click('generate');
  await page.waitForFunction(()=>!worker);
  assert(await page.evaluate(()=>result?.paths?.length>0),await $('status').textContent());
  await click('save-operation');
  assert.equal(await page.evaluate(()=>entries.length),1,await $('status').textContent());
  await page.evaluate(()=>camWorkspace.open('setup','stock'));
  await settings.waitFor({state:'visible'});
  assert(await $('rotary-width').isDisabled());
  assert(await $('rotary-apply').isHidden());
  await click('rotary-cancel');await settings.waitFor({state:'hidden'});
  assert(await page.evaluate(()=>rotary?.config.axis==='A'&&entries.length===1));
  await page.locator('#rotary-repeats summary').click();
  await click('rotary-repeat');
  assert.equal(await page.evaluate(()=>entries.length),4,await $('status').textContent());
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  const info=await page.evaluate(()=>entries.map(e=>[e.parameters.rotaryAngle,e.result?.modelSize,e.result?.origin?.position,e.staleReason]));
  console.log('groups',JSON.stringify(info));
  assert(info.every(e=>e[1]),JSON.stringify(info));
  const serialized=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(serialized).version,32);
  assert.equal(JSON.parse(serialized).machine.rotaryA.continuous,true);
  const readNC=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
  const nc=await readNC();assert.deepEqual(nc.match(/^G1 A[^\n]+/gm),['G1 A0.000 F360.000','G1 A90.000 F360.000','G1 A180.000 F360.000','G1 A270.000 F360.000']);
  await page.locator('.ribbon [data-panel="output"]').first().click();
  assert(await $('post-processor').isEnabled());
  for(const post of ['mach4','ddcs31','ddcs41','ddcsexpert','fluidnc','linuxcnc','mach3']){
   await $('post-processor').selectOption(post);
   assert.equal(await page.evaluate(()=>exportTarget().rotaryNC.postProcessor),post);
  }
  assert(await $('post-processor').evaluate(node=>Array.from(node.options).every(opt=>opt.disabled===['grbl','estlcam'].includes(opt.value))));
  assert.equal((await readNC())===nc,true,'switching the post changed Mach3 output');
  // The legacy A machine has no measured chuck/jaws. Each access to NC
  // on this offline sample must request its own explicit acknowledgement.
  const acceptUnverifiedMount=async id=>{
   await click(id);
   assert(await $('rotary-output-proceed').isDisabled());
   await $('rotary-output-ack').check();
   await click('rotary-output-proceed');
  };
  await acceptUnverifiedMount('code');
  await page.locator('#modalbody pre').waitFor();
  const preview=await page.evaluate(()=>{
   const out=document.querySelector('#modalbody pre')?.textContent;
   document.getElementById('modal').close();
   return out;
  });
  assert.equal(preview===nc,true,'NC preview differs');
  const download=page.waitForEvent('download');
  await acceptUnverifiedMount('export');
  const saved=await download;
  assert.equal(fs.readFileSync(await saved.path(),'utf8')===nc,true,'actual NC file differs from preview');
  const total=await $('machining-estimate').textContent();
  await page.evaluate(()=>setOperationSelected(entries[1].id,false));
  assert.notEqual(await $('machining-estimate').textContent(),total);
  assert.equal((await readNC()).includes('G1 A90.000 '),false);
  await page.evaluate(()=>setOperationSelected(entries[1].id,true));
  assert.equal(await $('machining-estimate').textContent(),total);
  if(dir){
   fs.writeFileSync(path.join(dir,'Index-4.ofcam'),serialized);
   fs.writeFileSync(path.join(dir,'Index-4.tap'),nc);
  }
  await page.locator('.ribbon [data-panel="simulation"]').first().click();
  const settle=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-7,null,{timeout:30000});
  assert(await page.evaluate(()=>sim?.indexed&&sim.plan.groups.length===4),await $('status').textContent());
  assert.equal(total,await page.evaluate(()=>'3+1 · '+formatMachiningHours(Math.floor(sim.plan.duration))));
  const inspect=()=>page.evaluate(()=>[sim.groupIndex,sim.angle,sim.kind,sim.stock.removed,sim.time,sim.plan.duration,sim.position[2]-sim.result.origin.position[2]]);
  await $('rotary-group').selectOption('1');await settle();
  console.log('A90 start',await inspect());
  // The end planes remove the old overrun of the facing rows. Small
  // uncut crescents at their rounded ends depend on the voxel spacing.
  const afterFirst=await page.evaluate(()=>sim.stock.removed);
  assert(afterFirst>1690&&afterFirst<=1700);
  assert(await page.evaluate(()=>sim.result.p.rotaryAngle===90&&sim.angle===90));
  await shot('second');
  const midTurn=async()=>{
   await page.evaluate(()=>{
    const g=sim.plan.groups[1],slider=document.getElementById('sim-progress');
    slider.value=String(1000*(g.turnStart+g.turnEnd)/2/sim.plan.duration);
    slider.dispatchEvent(new Event('input'));
   });await settle();
  };
  await midTurn();
  console.log('turn',await inspect());
  assert(await page.evaluate(v=>{
   // The 1000-step scrubber may land half a tick off the exact midpoint.
   // Check both the tick and the exact interpolated angle at that time.
   const g=sim.plan.groups[1],dt=sim.time-(g.turnStart+g.turnEnd)/2;
   const expected=45+90*dt/(g.turnEnd-g.turnStart-g.rampSeconds);
   return sim.kind==='index'&&Math.abs(dt)<=sim.plan.duration/2000+1e-7&&
    Math.abs(sim.angle-expected)<1e-6&&sim.stock.removed===v&&Math.abs(sim.position[2]-sim.result.origin.position[2]-39)<1e-6;
  },afterFirst));
  await shot('turn');
  await click('sim-end');await settle();
  console.log('end',await inspect());
  const finalVolume=await page.evaluate(()=>sim.stock.removed);
  assert(finalVolume>5570&&finalVolume<=5600);
  assert(await page.evaluate(()=>sim.angle===270));
  await shot('simulation');
  await click('sim-reset');
  assert(await page.evaluate(()=>sim.time===0&&sim.stock.removed===0&&sim.angle===0));
  await $('rotary-group').selectOption('3');await settle();
  assert(await page.evaluate(()=>sim.stock.removed>4470&&sim.stock.removed<=4500));
  await $('sim-quality').selectOption('standard');await settle();
  assert(await page.evaluate(()=>sim.stock.removed>4470&&sim.stock.removed<=4500&&sim.groupIndex===3));
  await $('sim-material').selectOption('walnut');
  await midTurn();await shot('wood');
  await $('sim-quality').selectOption('detail');await settle();
  await click('sim-end');await settle();
  assert(await page.evaluate(v=>sim.stock.removed===v&&rotary.view.angle===0,finalVolume));
  assert.equal((await readNC())===nc,true,'playback changed NC');
  await page.evaluate(()=>{camWorkspace.close();});
  await page.evaluate(async()=>{await newProjectTab()});
  assert(await page.evaluate(()=>!rotary));
  const opened=await page.evaluate(async text=>await openProjectFile(new File([text],'Index-4.ofcam')),serialized);
  assert(opened.ok,opened.message);
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  assert.equal((await readNC())===nc,true,'reopened NC differs');
  await page.locator('#program-list li').nth(1).locator('.operation-node').click();
  console.log('edit',await page.evaluate(()=>[editingId,rotary.view.angle,entries.map(e=>e.id)]));
  assert(await page.evaluate(()=>rotary.view.angle===90&&editingId!=null));
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  await $('rotary-angle').fill('45');await click('rotary-angle-apply');await click('generate');
  await page.waitForFunction(()=>!worker);
  await click('save-operation');
  assert(await page.evaluate(()=>entries[1].parameters.rotaryAngle===45));
  assert((await readNC()).includes('G1 A45.000 '));
  // A fresh instance must recognize v27 before any 4-axis UI has been opened.
  await page.goto('about:blank');await open();
  const cold=await page.evaluate(async text=>await openProjectFile(new File([text],'Index-4.ofcam')),serialized);
  assert(cold.ok,cold.message);
  assert(await page.evaluate(()=>rotary&&entries.length===4&&rotaryUI!=null));
  await page.evaluate(async()=>{await newProjectTab()});
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  await indexed();await click('rotary-apply');await settings.waitFor({state:'hidden'});
  const step=fs.readFileSync(path.resolve(__dirname,'../fixtures/closed-profile-hole.step'));
  const geometry=await page.evaluate(async raw=>{
   await loadSTLFile(new File([Uint8Array.from(raw)],'closed-profile-hole.step'),null,false);
   return [projectSource?.format,model.size,originalModel.triangles.length];
  },[...step]);
  console.log('STEP',geometry);assert.equal(geometry[0],'step');
  assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
  await click('rotary-orientation-stock');
  await settings.waitFor({state:'visible'});await $('rotary-shape').selectOption('cylinder');
  await click('rotary-apply');await settings.waitFor({state:'hidden'});
  assert(await page.evaluate(()=>rotary?.config.shape==='cylinder'));
  // A user-defined cylinder cannot silently grow on reorientation. The STEP
  // is 50 mm long but the manually selected blank is only about Ø41 mm.
  const stockBefore=await page.evaluate(()=>rotary.config);
  await page.evaluate(()=>camWorkspace.open('setup','orientation'));
  await page.locator('[data-rotate-axis="1"][data-rotate-step="90"]').click();
  assert.deepEqual(await page.evaluate(()=>appliedRotation),[0,0,0]);
  assert.deepEqual(await page.evaluate(()=>rotary.config),stockBefore);
  assert.match(await $('status').textContent(),/ultrapassa o bloco/);
  await click('rotary-orientation-stock');await click('rotary-apply');
  assert(await page.evaluate(async()=>!(await loadSTLFile(new File([],'other.step'),null,false,{append:true})).ok));
  await page.locator('.ribbon [data-cam-help="parallel"]').first().click();
  await page.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
  await page.locator('#rotary-position [data-a="90"]').click();
  await page.evaluate(()=>{
   for(const [id,value] of Object.entries({step:1,meshTolerance:0.1,flute:70,reach:85})){
    const node=document.getElementById(id);if(node){node.value=value;node.dispatchEvent(new Event('input',{bubbles:true}));}
   }
  });
  await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:25000});
  assert(await page.evaluate(()=>result?.paths.length&&result.p.rotaryAngle===90),await $('status').textContent());
  assert((await readNC()).includes('G1 A90.000 '));
  await $('rotary-angle').fill('23');
  assert(await page.evaluate(()=>{try{exportTarget();return false}catch{return true}}));
  await $('rotary-angle').fill('90');
  await click('save-operation');
  const cad=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(cad).operations[0].parameters.rotaryAngle,90);
  if(dir)fs.writeFileSync(path.join(dir,'Index-STEP.ofcam'),cad);
  await shot('step');
  const stepNC=await readNC();
  await page.evaluate(async()=>{await newProjectTab()});
  const loaded=await page.evaluate(async text=>await openProjectFile(new File([text],'Index-STEP.ofcam')),cad);
  assert(loaded.ok,loaded.message);
  await page.evaluate(async()=>await recalculateProgram());
  await click('recalc-dialog-close');
  assert.equal((await readNC())===stepNC,true,'restored CAD changed NC');
  assert.deepEqual(errors,[]);
  console.log('PASS: offline 3+1 single part, cancellation, validation, 4 poses, simulation, reopen, edit and Mach3.');
 }catch(e){
  await shot('failed');
  console.log(await page.evaluate(()=>[document.body.className,...['status','project-summary','rotary-error','calculation-status','program-summary'].map(id=>document.getElementById(id)?.textContent?.slice(0,230))]));
  throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,720));process.exitCode=1;});
