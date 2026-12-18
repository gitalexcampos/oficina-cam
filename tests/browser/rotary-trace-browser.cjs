// node tests/browser/rotary-trace-browser.cjs <offline folder> tests/fixtures/rotary-trace <output folder>
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),dir=path.resolve(process.argv[4]);
const samples=path.resolve(process.argv[3]);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];let savedNC;
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},acceptDownloads:true});
 page.setDefaultTimeout(7000);
 page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,300));errors.push(e.message);});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),fill=(id,v)=>$(id).fill(String(v));
 const shot=name=>page.screenshot({path:path.join(dir,name+'.png')});
 const file=(name,data)=>fs.writeFileSync(path.join(dir,name),typeof data==='string'?data:JSON.stringify(data));
 const post=()=>page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
 const menu=async()=>{
  await click('ribbon-active-trace');await $('wrap-dialog').waitFor({state:'visible'});
 };
 const profile={name:'Oficina · Trace A40',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0,
  holderDiameter:17,holderLength:22,rotaryA:{maxFeed:2400,acceleration:360,minAngle:-360,maxAngle:360,side:'x-',
  chuck:{diameter:66,length:18},jaws:{count:3,gripDiameter:40,depth:7,width:9,height:8,phase:90},
  tailstock:{diameter:26,length:21,tipDiameter:16,tipLength:14}}};
 const settle=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6&&!simPlaying);
 try{
  await page.goto(pathToFileURL(html).href);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  assert.equal(await $('wrap-dialog').count(),0);
  await click('ribbon-four-axis');await click('workbench-continuous');
  // Explicit XYZ-only machine still needs the setup shortcut.
  await page.evaluate(()=>{applyProjectMachine(defaultMachineProfile());machineLibraryUI.resetToProject();});
  await menu();await shot('Dialog');await click('wrap-cancel');
  assert(await page.evaluate(()=>!model.dxf&&!entries.length));
  for(const [sample,name] of [['Serra-e-Sol.svg','Logo'],['Arcos-e-Diagonais.dxf','Arcos'],['','Texto'],['Ondas-360.svg','Volta']]){
   await menu();
   if(sample){
    await $('wrap-file').setInputFiles(path.join(samples,sample));
    await click(sample.endsWith('svg')?'svg-accept':'dxf-accept');
   }else{
    await fill('wrap-string','OFICINA');await fill('wrap-height',10);await click('wrap-create');
   }
   await $('finish-stock-diameter').waitFor({state:'visible'});await click('finish-continue');
   await $('wrap-fields').waitFor({state:'visible'});
   assert(await $('wrap-on').isChecked());
   assert.deepEqual(await page.locator('.ribbon [data-rotary-action]:visible:enabled').evaluateAll(ns=>ns.map(n=>n.dataset.rotaryAction)),['trace']);
   assert.equal(await page.locator('.ribbon [data-cam-help="vcarve"]:visible').count(),0);
   if(name==='Logo'){
    assert(await $('wrap-setup').isVisible());
    await click('wrap-setup');
    await page.evaluate(profile=>{applyProjectMachine(profile);machineLibraryUI.resetToProject();},profile);
    await click('wrap-return');
    file('Trace-A40.json',{format:'oficina-cam-machine-library',version:1,machines:[{id:'trace-cylinder-a40',...profile}]});
   }
   await fill('wrap-diameter',40);await fill('wrap-length',98);
   await fill('wrap-angle',name==='Arcos'?12:0);
   const params=await page.evaluate(()=>{
    const values={tool:'vbit',vAngle:90,tipDiameter:0,diameter:6,flute:12,reach:24,shankDiameter:6,depth:.7,feed:420,plunge:155,rpm:12000,step:1,resolution:.25};
    for(const [key,v] of Object.entries(values))document.getElementById(key).value=v;
    invalidate();
    return [model.size,selectedMachine.name,readParameters().cylinderTrace,dxfProfileIds.length];
   });
   console.log(name,params);
   await shot(name+'-Plano');
   await click('generate');await page.waitForFunction(()=>!worker);
   const statusText=await $('status').textContent();console.log(statusText);
   assert(await page.evaluate(()=>!!result?.p.cylinderTrace),statusText);
   await shot(name+'-Previa');
   assert(await $('wrap-show').isChecked());
   assert.equal(await $('wrap-dims').textContent(),'Ø40.00 × 98.00 mm');
   assert(!await $('pick-zero').isVisible());
   await click('save-operation');
   await page.waitForFunction(()=>entries.length===1);
   const data=await page.evaluate(()=>JSON.parse(serializeProject(captureProjectState())));
   assert.equal(data.version,28);file(name+'.ofcam',data);
   const nc=await post();assert(nc.includes('G93')&&nc.endsWith('M30'));
   assert(nc.includes('GRAVACAO CILINDRICA EXPERIMENTAL'));
   if(name==='Volta'){
    const runs=await page.evaluate(()=>exportTarget().rotaryNC.moves.filter(m=>m.kind==='cut').map(m=>[m.pathIndex,m.b[3]-m.a[3],m.b[0]-m.a[0]]));
    assert.equal(params[3],3);
    for(const stroke of [0,1,2]){
     const one=runs.filter(m=>m[0]===stroke);
     assert(one.every(m=>m[1]!==0&&m[2]!==0));
     assert(Math.abs(Math.abs(one.reduce((d,m)=>d+m[1],0))-360)<.00002);
    }
   }
   assert.equal((nc.match(/^G93$/gm)||[]).length,params[3]);
   await page.locator('.ribbon [data-panel="simulation"]').first().click();
   await page.waitForFunction(()=>sim?.cylindrical);
   await $('sim-material').selectOption('oak');
   await page.evaluate(()=>{yaw=-.34;pitch=1.04;roll=0;zoom=1.20;draw();});
   await $('sim-show-paths').check();
   await click('sim-end');await settle();
   await shot(name+'-Linhas');
   await $('sim-show-paths').uncheck();
   await click('sim-inspect');await settle();
   const report=await page.evaluate(()=>[sim.plan.duration,sim.stock.removed,sim.angle,sim.source.rotaryNC.moves.length]);
   assert(report[1]>0);console.log(name,report);await shot(name+'-Acabamento');
   await click('sim-reset');await settle();assert.equal(await page.evaluate(()=>sim.stock.removed),0);
   await page.evaluate(()=>camWorkspace.close());
   if(name==='Logo'){
    savedNC=nc;
    assert(await page.evaluate(()=>{
     const p=operationParameters(entries[0]);
     const other={...p,cylinderTrace:{...p.cylinderTrace,diameter:44}};
     try{checkOperationMetadata([...entries,{parameters:other,toolNumber:8}]);}
     catch(err){return err.message===cylTrace.t('mixed');}
     return false;
    }));
    const reopened=await page.evaluate(async raw=>await openProjectFile(new File([raw],'Logo.ofcam')),JSON.stringify(data));
    assert(reopened.ok,reopened.message);
    await page.evaluate(()=>recalculateProgram());await click('recalc-dialog-close');
    assert.equal(await post(),nc);
    await page.evaluate(()=>editOperation(entries[0].id,true));
    await $('wrap-angle').waitFor({state:'visible'});
    await fill('wrap-angle',33);
    await click('generate');await page.waitForFunction(()=>!worker);await click('save-operation');
    assert.notEqual(await post(),nc);
   }
  }
  // A saved project must itself load the optional bundle in a fresh offline tab.
  const cold=await browser.newPage({offline:true,acceptDownloads:true});
  cold.setDefaultTimeout(10000);
  cold.on('pageerror',e=>errors.push(e.message));
  cold.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await cold.goto(pathToFileURL(html).href);
  await cold.locator('#startup-language').selectOption('pt');
  await cold.locator('#startup-continue').click();
  assert.equal(await cold.locator('#wrap-dialog').count(),0);
  await cold.evaluate(async raw=>{
   const opened=await openProjectFile(new File([raw],'Logo.ofcam'));
   if(!opened.ok)throw Error(opened.message);
   await recalculateProgram();
  },fs.readFileSync(path.join(dir,'Logo.ofcam'),'utf8'));
  await cold.locator('#recalc-dialog-close').click();
  const [download]=await Promise.all([cold.waitForEvent('download'),cold.evaluate(async()=>await document.getElementById('export').onclick())]);
  const actual=fs.readFileSync(await download.path(),'utf8');
  assert.equal(actual.trim().replaceAll('\r',''),savedNC.trim());
  await cold.close();
  assert.deepEqual(errors,[]);console.log('PASS: offline SVG, DXF, lettering, preview, G93, volume, edit and reopen.');
 }catch(e){
  console.error(await page.evaluate(()=>[document.getElementById('status')?.textContent,document.querySelector('dialog[open]')?.innerText?.slice(0,150)]));
  await shot('Error');throw e;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
