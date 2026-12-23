// node tests/browser/rotary-rough-browser.cjs <portable> <surface samples> <evidence> [--regions] [--t3] [--b]
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),dir=path.resolve(process.argv[4]);
const samples=path.resolve(process.argv[3]),regional=process.argv.includes('--regions');
const tapered=process.argv.includes('--t3');
const name=regional?'Cabo-Regioes':'Cabo-Completo';
fs.mkdirSync(dir,{recursive:true});
const mountedY=process.argv.includes('--b');
const profile={name:mountedY?'Oficina · B40 contínuo':'Oficina · A40 contínuo',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0,
 holderDiameter:17,holderLength:22,rotaryA:{...(mountedY?{orientation:'B'}:{}),maxFeed:5400,acceleration:720,continuous:true,minAngle:-360,maxAngle:360,side:'x-',
 chuck:{diameter:66,length:18},jaws:{count:3,gripDiameter:40,depth:7,width:9,height:8,phase:90},
 tailstock:{diameter:26,length:21,tipDiameter:16,tipLength:14}}};
const file=(name,data)=>fs.writeFileSync(path.join(dir,name),typeof data==='string'?data:JSON.stringify(data,null,2));
file(mountedY?'Maquina-B40.json':'Maquina-A40.json',{format:'oficina-cam-machine-library',version:1,machines:[{id:'cabo-a40',...profile}]});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 function track(page){
  page.setDefaultTimeout(13500);
  page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,320));errors.push(e.message);});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 }
 const page=await browser.newPage({offline:true,viewport:{width:1480,height:910},acceptDownloads:true});track(page);
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),fill=(id,v)=>$(id).fill(String(v));
 const shot=key=>page.screenshot({path:path.join(dir,key+'.png')});
 const settle=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6&&!simPlaying,null,{timeout:120000});
 const menu=async k=>{
  await click('ribbon-active-'+k);await $('finish-dialog').waitFor({state:'visible'});
 };
 const generate=async()=>{await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:150000});};
 const active=()=>page.evaluate(()=>[document.getElementById('status')?.innerText,document.querySelector('dialog[open]')?.innerText?.slice(0,240),entries.map(e=>[e.selected,e.staleReason])]);
 try{
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  await click('ribbon-four-axis');await click('workbench-continuous');
  await menu('rough');await click('finish-cancel');assert(await page.evaluate(()=>!entries.length&&!projectSource));
  await menu('rough');await $('finish-file').setInputFiles(path.join(samples,'Cabo-canelado.stl'));
  await $('apply-rotation').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
  await click('rotary-orientation-stock');
  await $('finish-stock-diameter').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'stock');
   await click('finish-continue');
   await $('finish-strategy').waitFor({state:'visible'});
  await click('finish-machine');
  await page.evaluate(profile=>{applyProjectMachine(profile);machineLibraryUI.resetToProject();},profile);
  await click('wrap-return');
  await page.locator('[data-page="area"]').first().click();
  await fill('finish-diameter',40);await fill('finish-length',98);await shot('Cabo-Geometria');
  await page.locator('[data-page="strategy"]').first().click();
  const stages=['Desbaste','Redesbaste','Acabamento'];
  const tab=k=>page.locator('[data-page="'+k+'"]').first().click();
  const windows=[[[-29,-2,310,150],[2,29,105,140]],[[-28,-3,315,140],[3,28,110,130]]];
  async function limits(r){
   if(await $('rr-shape').inputValue()==='band')await $('rr-shape').selectOption('sector');
   for(const [j,k] of ['x0','x1','a0','span'].entries())await fill('rr-'+k,r[j]);
  }
  async function selectAreas(){
   await tab('area');assert.equal(await $('rr-mode').inputValue(),'whole');
   await $('rr-mode').selectOption('regions');
   await page.evaluate(()=>{yaw=-.22;pitch=.78;roll=0;zoom=1.12;draw();});
   await shot('Faixa');
   const box=await $('view').boundingBox();
   const pick=(x,y)=>page.mouse.click(box.x+x*box.width,box.y+y*box.height);
   const read=()=>page.evaluate(()=>readParameters().rotaryFinish.regions);
   const saved=await read();
   await click('rr-pick');await pick(.43,.5);await page.keyboard.press('Escape');
   assert.deepEqual(await read(),saved);
   await click('rr-pick');await pick(.425,.48);await pick(.58,.53);
   assert.notDeepEqual(await read(),saved,'3D point pick');
   assert.equal((await read())[0].span,360);
   await $('rr-shape').selectOption('sector');
   await $('rr-map').scrollIntoViewIfNeeded();
   const rect=await $('rr-map').boundingBox();
   await page.mouse.move(rect.x+.2*rect.width,rect.y+.24*rect.height);
   await page.mouse.down();await page.mouse.move(rect.x+.61*rect.width,rect.y+.67*rect.height,{steps:4});await page.mouse.up();
   const r=(await read())[0];assert(r.x0< -20&&r.x1>0&&r.span>150&&r.span<240);
   await click('rr-swap');assert(Math.abs((await read())[0].span+r.span-360)<.002);
   await limits(windows[0][0]);
   assert(await $('rr-circle').isVisible());await click('rr-circle');
   assert.equal(await $('finish-strategy').inputValue(),'circular');
   await click('rr-add');await limits(windows[0][0]);assert.match(await $('rr-warning').textContent(),/sobrepostas/);
   await click('rr-remove');await click('rr-add');await limits(windows[0][1]);
   await $('rr-list').selectOption('0');assert.equal((await read()).length,2);
   await $('rr-mode').selectOption('whole');assert.equal(await read(),undefined);
   await $('rr-mode').selectOption('regions');assert.equal((await read()).length,2);
   await shot('Regioes');
   await $('rr-list').selectOption('1');await click('rr-aim');await shot('Outra-regiao');await click('rr-aim');
   assert.deepEqual((await read()).map(r=>[r.x0,r.x1,r.a0,r.span]),windows[0]);
   const names=[];
   for(const lang of ['en','es','it','de','fr','pt']){
    await page.evaluate(lang=>setLanguage(lang,{persist:false}),lang);
    names.push(await $('rr-pick').textContent());
    assert.equal(await page.evaluate(()=>document.getElementById('rr-editor').scrollWidth<=document.getElementById('rr-editor').clientWidth+1),true);
    assert.equal(await $('rr-mode').inputValue(),'regions');
   }
   assert.equal(new Set(names).size,6);await tab('strategy');
  }
  for(const [i,diameter] of [10,6,4].entries()){
   if(i){
    await menu(i<2?'rough':'model');await click('finish-current');
    await $('finish-strategy').waitFor({state:'visible'});assert(await $('finish-useRest').isChecked());
   }
   assert.equal(await $('finish-stepDown').isVisible(),i<2);
   assert.equal(await $('finish-prepared').isVisible(),false);
   await $('finish-strategy').selectOption(regional&&i?(i===1?'longitudinal':'circular'):'spiral');
   await fill('finish-step',[3,1.25,.6][i]);
   if(i<2){await fill('finish-allowance',i ? .20 : .6);await fill('finish-stepDown',1.5);}
   if(tapered&&i===2){
    await $('operation-library-select').selectOption('default-tapered-ball-1-20');
    await click('operation-library-use');
    await tab('tool');await fill('shankDiameter',6);await tab('strategy');
   }else console.log('inputs',await page.evaluate(({i,diameter})=>{
    const values={tool:i?'ball':'flat',diameter,flute:16,reach:30,shankDiameter:diameter,feed:1150,plunge:275,rpm:16000};
    for(const [key,v] of Object.entries(values))document.getElementById(key).value=v;
    document.getElementById('tool-number').value=String(i+1);
    document.getElementById('libraryToolId').value='';
    invalidate();return readParameters().rotaryFinish;
   },{i,diameter}));
   if(regional&&i===0)await selectAreas();
   if(regional&&i)assert.equal(await page.evaluate(()=>readParameters().rotaryFinish.regions.length),2);
   if(i===2){
    await fill('finish-restLimit',regional?1:.05);await generate();
    assert(await page.evaluate(()=>!result&&entries.length===2));
    console.log('blocked',await active());
    if(regional){
     assert.match(await $('status').innerText(),/sobremetal/i);
     await tab('area');
     for(const [j,r] of windows[1].entries()){await $('rr-list').selectOption(String(j));await limits(r);}
     await tab('strategy');
    }else await fill('finish-restLimit',2.5);
   }
   const start=Date.now();await generate();
   assert(await page.evaluate(()=>!!result?.p.rotaryFinish),JSON.stringify(await active()));
   console.log('calculated',stages[i],Date.now()-start,await page.evaluate(()=>result.surfaceStats.points));
   await page.evaluate(()=>{yaw=-.23;pitch=.91;roll=0;zoom=1.16;draw();});
   if(regional)assert.equal(await page.evaluate(()=>result.surfaceStats.regions.length),2);
   await shot(stages[i]+'-Previa');await $('finish-lines').check();await shot(stages[i]+'-Passadas');
   await click('save-operation');await page.waitForFunction(n=>entries.length===n,i+1);
  }
  const data=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(data).version,regional?31:30);file(name+'.ofcam',data);
  const report=await page.evaluate(()=>{
   const plan=exportTarget().rotaryNC;
   return {duration:plan.duration,changes:plan.toolChanges,safe:plan.safeZ,moves:plan.moves.length,
    stages:entries.map((e,i)=>{
     const ms=plan.moves.filter(m=>m.operationIndex===i),s=e.result.surfaceStats;
     return {tool:e.result.p.tool,diameter:e.result.p.diameter,seconds:ms.at(-1).end-ms[0].start,
      cuts:ms.filter(m=>m.kind==='cut').length,maxIndex:ms.reduce((x,m)=>m.kind==='index'?Math.max(x,Math.abs(m.b[3]-m.a[3])):x,0),...s};
    })};
  });
  assert.equal(report.changes,2);assert(report.stages.every(s=>s.maxIndex<=180.00001));
  if(tapered)assert.equal(report.stages[2].tool,'tapered-ball');
  assert(report.stages[1].restRemovedSegments>0);assert(report.stages[2].restMaxMM<=2.5);
  const nc=await page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
  if(mountedY)assert.match(nc,/^G1 Y-?[\d.]+ Z-?[\d.]+ B-?[\d.]+ F/m);
  assert(nc.includes('G93')&&nc.endsWith('M30')&&nc.match(/ M6\n/g).length===2);
  assert(nc.includes('DESBASTE ROTATIVO EXPERIMENTAL')&&!nc.includes('BLOCO JA DESBASTADO'));
  await page.locator('.ribbon [data-panel="simulation"]').first().click();await page.waitForFunction(()=>sim?.rotaryFinish);
  await $('sim-material').selectOption('oak');
  await page.evaluate(()=>{yaw=-.29;pitch=.82;roll=0;zoom=1.18;draw();});
  await click('sim-reset');await settle();await shot('Tarugo');
  await click('sim-end');await settle();await click('sim-inspect');await settle();
  assert(await page.evaluate(()=>!sim.safety.paused&&Math.abs(sim.time-sim.plan.duration)<1e-6));
  report.removed=await page.evaluate(()=>sim.stock.removed);
  report.removal=await page.evaluate(()=>sim.removedByOperation.slice());assert(report.removal.every(v=>v>0));
  assert(Math.abs(report.removal.reduce((a,b)=>a+b,0)-report.removed)<1e-4);
  await shot('Acabamento');file('Cabo.json',report);
  console.log('total',report.duration,report.removal);
  for(const i of [1,2]){
   await page.evaluate(i=>{simPlaying=false;simActive=true;simTarget=sim.groupTime(i);scheduleSimulation();},i);await settle();
   const counts=await page.evaluate(()=>sim.removedByOperation.slice());assert.deepEqual(counts,report.removal.map((v,j)=>j<i?v:0));
   await shot(stages[i-1]);
  }
  await click('sim-reset');await settle();assert.deepEqual(await page.evaluate(()=>sim.removedByOperation),[0,0,0]);
  const cold=await browser.newPage({offline:true,acceptDownloads:true});track(cold);
  await cold.goto(pathToFileURL(html).href);
  await cold.locator('#startup-language').selectOption('pt');
  await cold.locator('#startup-continue').click();
  await cold.evaluate(async raw=>{
   const loaded=await openProjectFile(new File([raw],'Cabo.ofcam'));
   if(!loaded.ok)throw Error(loaded.message);
   await recalculateProgram();
  },data);
  assert.deepEqual(await cold.evaluate(()=>entries.filter(e=>!e.result).map(e=>e.staleReason)),[]);
  await cold.locator('#recalc-dialog-close').click();
  const [download]=await Promise.all([cold.waitForEvent('download',{timeout:15000}),cold.evaluate(async()=>await document.getElementById('export').onclick())]);
  assert.equal(fs.readFileSync(await download.path(),'utf8').trim().replaceAll('\r','')===nc.trim(),true,'Regenerated NC mismatch');
  assert(await cold.evaluate(()=>{
   setOperationSelected(entries[0].id,false);
   try{exportTarget();return false;}catch{return !programReady()&&document.getElementById('simulate-program').disabled;}
   finally{setOperationSelected(entries[0].id,true);}
  }));
  await cold.evaluate(()=>editOperation(entries[0].id,true));
  if(regional){
   assert.equal(await cold.locator('#rr-mode').inputValue(),'regions');
   assert.equal(await cold.locator('#rr-x0').inputValue(),'-29');
   await cold.locator('[data-page="area"]').first().click();await cold.locator('#rr-x0').fill('-28.5');
   assert(await cold.evaluate(()=>editingDirty&&!result));
   await cold.locator('[data-page="strategy"]').first().click();
  }
  const allowance=cold.locator('#finish-allowance');assert.equal(Number(await allowance.inputValue()),.6);
  await allowance.fill('0.65');assert(await cold.evaluate(()=>editingDirty&&!result));
  await cold.locator('#generate').click();await cold.waitForFunction(()=>!worker&&result!=null);
  await cold.locator('#save-operation').click();
  assert.deepEqual(await cold.evaluate(()=>entries.map(e=>!!e.result)),[true,false,false]);
  assert.deepEqual(errors,[]);console.log('PASS offline billet, rest milling, finish, simulation, Mach3, restore and dependency changes.');
 }catch(e){
  console.error(await active());await shot('Erro');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack||e).slice(0,800));process.exitCode=1;});
