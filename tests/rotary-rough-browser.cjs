// node tests/rotary-rough-browser.cjs <portable> <surface samples> <evidence>
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),dir=path.resolve(process.argv[4]);
const samples=path.resolve(process.argv[3]);
fs.mkdirSync(dir,{recursive:true});
const profile={name:'Oficina · A40 contínuo',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0,
 holderDiameter:17,holderLength:22,rotaryA:{maxFeed:5400,acceleration:720,continuous:true,minAngle:-360,maxAngle:360,side:'x-',
 chuck:{diameter:66,length:18},jaws:{count:3,gripDiameter:40,depth:7,width:9,height:8,phase:90},
 tailstock:{diameter:26,length:21,tipDiameter:16,tipLength:14}}};
const file=(name,data)=>fs.writeFileSync(path.join(dir,name),typeof data==='string'?data:JSON.stringify(data,null,2));
file('Maquina-A40.json',{format:'oficina-cam-machine-library',version:1,machines:[{id:'cabo-a40',...profile}]});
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
  const group=k==='rough'?'rough':'finish';
  await page.locator('[aria-controls="ribbon-rotary-'+group+'-menu"]').hover();
  await click('ribbon-rotary-'+k);await $('finish-dialog').waitFor({state:'visible'});
 };
 const generate=async()=>{await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:150000});};
 const active=()=>page.evaluate(()=>[document.getElementById('status')?.innerText,document.querySelector('dialog[open]')?.innerText?.slice(0,240),entries.map(e=>[e.selected,e.staleReason])]);
 try{
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  await menu('rough');await click('finish-cancel');assert(await page.evaluate(()=>!entries.length&&!projectSource));
  await menu('rough');await $('finish-file').setInputFiles(path.join(samples,'Cabo-canelado.stl'));
  await $('finish-strategy').waitFor({state:'visible'});
  await click('finish-machine');
  await page.evaluate(profile=>{applyProjectMachine(profile);machineLibraryUI.resetToProject();},profile);
  await click('wrap-return');
  await page.locator('[data-page="area"]').first().click();
  await fill('finish-diameter',40);await fill('finish-length',98);await shot('Cabo-Geometria');
  await page.locator('[data-page="strategy"]').first().click();
  const stages=['Desbaste','Redesbaste','Acabamento'];
  for(const [i,diameter] of [10,6,4].entries()){
   if(i){
    await menu(i<2?'rough':'model');await click('finish-current');
    await $('finish-strategy').waitFor({state:'visible'});assert(await $('finish-useRest').isChecked());
   }
   assert.equal(await $('finish-stepDown').isVisible(),i<2);
   assert.equal(await $('finish-prepared').isVisible(),false);
   await $('finish-strategy').selectOption('spiral');
   await fill('finish-step',[3,1.25,.6][i]);
   if(i<2){await fill('finish-allowance',i ? .20 : .6);await fill('finish-stepDown',1.5);}
   console.log('inputs',await page.evaluate(({i,diameter})=>{
    const values={tool:i?'ball':'flat',diameter,flute:16,reach:30,shankDiameter:diameter,feed:1150,plunge:275,rpm:16000};
    for(const [key,v] of Object.entries(values))document.getElementById(key).value=v;
    document.getElementById('tool-number').value=String(i+1);
    document.getElementById('libraryToolId').value='';
    invalidate();return readParameters().rotaryFinish;
   },{i,diameter}));
   if(i===2){
    await fill('finish-restLimit',.05);await generate();
    assert(await page.evaluate(()=>!result&&entries.length===2));
    console.log('blocked',await active());await fill('finish-restLimit',2.5);
   }
   const start=Date.now();await generate();
   assert(await page.evaluate(()=>!!result?.p.rotaryFinish),JSON.stringify(await active()));
   console.log('calculated',stages[i],Date.now()-start,await page.evaluate(()=>result.surfaceStats.points));
   await page.evaluate(()=>{yaw=-.23;pitch=.91;roll=0;zoom=1.16;draw();});
   await shot(stages[i]+'-Previa');await $('finish-lines').check();await shot(stages[i]+'-Passadas');
   await click('save-operation');await page.waitForFunction(n=>entries.length===n,i+1);
  }
  const data=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.equal(JSON.parse(data).version,30);file('Cabo-Completo.ofcam',data);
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
  assert(report.stages[1].restRemovedSegments>0);assert(report.stages[2].restMaxMM<=2.5);
  const nc=await page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
  assert(nc.includes('G93')&&nc.endsWith('M30')&&!nc.includes('PRE-ROUGHED')&&nc.match(/ M6\n/g).length===2);
  await page.locator('.ribbon [data-panel="simulation"]').first().click();await page.waitForFunction(()=>sim?.rotaryFinish);
  await $('sim-material').selectOption('oak');
  await page.evaluate(()=>{yaw=-.29;pitch=.82;roll=0;zoom=1.18;draw();});
  await click('sim-reset');await settle();await shot('Tarugo');
  await click('sim-end');await settle();await click('sim-inspect');await settle();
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
  await cold.goto(pathToFileURL(html).href);await cold.locator('#startup-continue').click();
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
