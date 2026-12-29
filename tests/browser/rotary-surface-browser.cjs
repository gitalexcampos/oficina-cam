// node tests/browser/rotary-surface-browser.cjs <portable folder> <input fixtures> <output folder> [name or names separated by |] [--regions] [--t3] [--b]
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const html=path.resolve(process.argv[2],'Oficina-CAM.html'),dir=path.resolve(process.argv[4]);
const samples=path.resolve(process.argv[3]),regional=process.argv.includes('--regions');
const t3=process.argv.includes('--t3'),pattern=process.argv.slice(5).find(arg=>!arg.startsWith('--'));
fs.mkdirSync(dir,{recursive:true});
const mountedY=process.argv.includes('--b');
const profile={name:mountedY?'Oficina · B40 contínuo':'Oficina · A40 contínuo',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0,
 holderDiameter:17,holderLength:22,rotaryA:{...(mountedY?{orientation:'B'}:{}),maxFeed:5400,acceleration:720,continuous:true,minAngle:-360,maxAngle:360,side:'x-',
 chuck:{diameter:66,length:18},jaws:{count:3,gripDiameter:40,depth:7,width:9,height:8,phase:90},
 tailstock:{diameter:26,length:21,tipDiameter:16,tipLength:14}}};
const file=(name,data)=>fs.writeFileSync(path.join(dir,name),typeof data==='string'?data:JSON.stringify(data));
file(mountedY?'Maquina-B40.json':'Maquina-A40.json',{format:'oficina-cam-machine-library',version:1,machines:[{id:'acabamento-a40',...profile}]});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[];
 const terms=pattern?.split('|');
 if(terms?.some(term=>!term))throw Error('Choose one or more nonempty name fragments');
 let executed=0;
 try{
 for(const [mode,strategy,fn,name] of [
  ['model','spiral','Cabo-canelado.stl','Cabo-Espiral'],
  ['relief','longitudinal','Faixa-ondulada.png','Relevo-Longitudinal'],
  ['model','circular','Cabo-canelado.stl','Cabo-Circular'],
  ['model','longitudinal','Cabo-canelado.stl','Cabo-Longitudinal'],
  ['relief','spiral','Faixa-ondulada.png','Relevo-Espiral'],
  ['relief','circular','Faixa-ondulada.png','Relevo-Circular']
 ]){
  if(terms&&!terms.some(term=>name.includes(term)))continue;
  executed++;
  const page=await browser.newPage({offline:true,viewport:{width:1480,height:910},acceptDownloads:true});
  page.setDefaultTimeout(8500);
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,320));});
  page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,320));errors.push(e.message);});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const $=id=>page.locator('#'+id),click=id=>$(id).click(),fill=(id,v)=>$(id).fill(String(v));
  const shot=key=>page.screenshot({path:path.join(dir,key+'.png')});
  const settle=()=>page.waitForFunction(()=>sim&&Math.abs(simTarget-sim.time)<1e-6&&!simPlaying,null,{timeout:90000});
  const menu=async()=>{await click('ribbon-active-'+mode);await $('finish-dialog').waitFor({state:'visible'});};
  try{
   await page.goto(pathToFileURL(html).href);await click('startup-continue');
   await page.evaluate(()=>setLanguage('pt',{persist:false}));
   assert.equal(await $('finish-dialog').count(),0);
   await click('ribbon-four-axis');await click('workbench-continuous');
   await menu();await click('finish-cancel');
   assert(await page.evaluate(()=>!entries.length&&!projectSource));
   await menu();await $('finish-file').setInputFiles(path.join(samples,fn));
   if(mode==='relief'){
    await fill('relief-width',60);await fill('relief-range',2.4);
    await page.locator('[data-preset="tones"][aria-pressed="true"]').waitFor();await click('relief-accept');
   }else{
    await $('apply-rotation').waitFor({state:'visible'});
    assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'orientation');
    await click('rotary-orientation-stock');
   }
   await $('finish-stock-diameter').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>camWorkspace.getViewState().tab),'stock');
   await click('finish-continue');
   await $('finish-strategy').waitFor({state:'visible',timeout:12000});
   assert.deepEqual(await page.locator('.ribbon [data-rotary-action]:visible:enabled').evaluateAll(ns=>ns.map(n=>n.dataset.rotaryAction)),mode==='relief'?['relief']:['rough','model']);
   assert.equal(await page.locator('.ribbon [data-cam-help="parallel"]:visible').count(),0);
   await click('finish-machine');
   const sample=t3&&regional&&!mountedY;
   if(!sample)await page.evaluate(profile=>{applyProjectMachine(profile);machineLibraryUI.resetToProject();},profile);
   if(name==='Cabo-Espiral'&&!sample){
    const flag=$('machine-a-continuous');
    await flag.waitFor({state:'visible'});
    assert(await flag.isChecked());
    await flag.uncheck();await click('machine-apply');
    await page.waitForFunction(()=>!selectedMachine.rotaryA.continuous);
    await click('wrap-return');
    await $('finish-strategy').selectOption('spiral');
    await $('finish-prepared').check();await click('generate');
    assert.match(await $('status').textContent(),/contínuo/);
    assert(await page.evaluate(()=>!worker&&!result));
    await click('finish-machine');await flag.check();await click('machine-apply');
    await page.waitForFunction(()=>selectedMachine.rotaryA.continuous);
   }
   await click('wrap-return');
   await $('finish-strategy').selectOption(strategy);
   if(mode==='relief')assert.equal(Number(await $('finish-depth').inputValue()),2.4);
   await page.locator('[data-page="area"]').first().click();
   await fill('finish-diameter',40);await fill('finish-length',98);
   if(regional){
    assert.equal(await $('rr-mode').inputValue(),'whole');
    await $('rr-mode').selectOption('regions');await fill('rr-x0',-16);await fill('rr-x1',16);
    if(mode==='relief'){
     await $('rr-shape').selectOption('sector');
     await fill('rr-a0',305);await fill('rr-span',150);
     await page.waitForFunction(()=>cylTrace.preview()?.regional,null,{timeout:30000});
     await click('rr-aim');
     assert(Math.abs(await page.evaluate(()=>cylTrace.preview().angle)-20)<1e-8);
    }else assert.equal(await $('rr-shape').inputValue(),'band');
    await page.evaluate(()=>{yaw=-.23;pitch=.91;roll=0;zoom=1.16;draw();});
   }
   await shot(name+'-Geometria');
   await page.locator('[data-page="strategy"]').first().click();
   if(t3){
    await $('operation-library-select').selectOption('default-tapered-ball-1-20');
    await click('operation-library-use');
    assert.deepEqual(await page.evaluate(()=>{
     const p=readParameters();return [p.tool,p.diameter,p.taperAngle,p.flute,Number(document.getElementById('tool-number').value)];
    }),['tapered-ball',1,4.18,20,3]);
    // The factory mounting supplies an example shank only for its own machine.
    await page.locator('[data-page="tool"]').first().click();
    if(sample)assert.equal(await $('shankDiameter').inputValue(),'6');
    else{
     assert.equal(await $('shankDiameter').inputValue(),'');
     await fill('shankDiameter',6);
    }
    await page.locator('[data-page="strategy"]').first().click();
   }
   const params=await page.evaluate(t3=>{
    if(t3)return [model.size,readParameters().rotaryFinish];
    const values={tool:'ball',diameter:4,flute:16,reach:30,shankDiameter:4,feed:1150,plunge:275,rpm:16000};
    for(const [key,v] of Object.entries(values))document.getElementById(key).value=v;
    document.getElementById('tool-number').value='3';
    document.getElementById('libraryToolId').value='';
    invalidate();
    return [model.size,readParameters().rotaryFinish];
   },t3);
   console.log(name,params);
   await click('generate');await page.waitForFunction(()=>!worker);
   assert(!await page.evaluate(()=>!!result),'Requires finishing confirmation.');
   await $('finish-prepared').check();
   if(name==='Cabo-Espiral'){
    await page.evaluate(()=>{document.getElementById('generate').click();document.getElementById('cancel-calc').click();});
    assert(await page.evaluate(()=>!worker&&!result&&!entries.length));
   }
   const t=Date.now();await click('generate');
   await page.waitForFunction(()=>!worker,null,{timeout:150000});
   if(regional&&mode==='relief'&&strategy==='spiral'){
    assert.match(await $('status').textContent(),/espiral exige 360/);
    assert(await page.evaluate(()=>!result&&!worker&&!entries.length));
    await shot('Espiral-Bloqueada');
    await page.locator('[data-page="area"]').first().click();
    await $('rr-shape').selectOption('band');
    await page.locator('[data-page="strategy"]').first().click();
    await click('generate');await page.waitForFunction(()=>!worker,null,{timeout:150000});
   }
   const status=await $('status').textContent();
   assert(await page.evaluate(()=>!!result?.p.rotaryFinish),status);
   console.log('Calculated',Date.now()-t,await page.evaluate(()=>result.surfaceStats));
   await page.evaluate(()=>{yaw=-.23;pitch=.91;roll=0;zoom=1.16;draw();});
   await shot(name+'-Previa');
   await $('finish-lines').check();await shot(name+'-Passadas');
   await click('save-operation');await page.waitForFunction(()=>entries.length===1);
   const data=await page.evaluate(()=>JSON.parse(serializeProject(captureProjectState())));
   assert.equal(data.version,regional?31:29);file(name+'.ofcam',data);
   const report=await page.evaluate(()=>{
    const target=exportTarget(),plan=target.rotaryNC,cuts=plan.moves.filter(m=>m.kind==='cut');
    const simultaneous=cuts.filter(m=>m.a[0]!==m.b[0]&&m.a[2]!==m.b[2]&&m.a[3]!==m.b[3]).length;
    return {duration:plan.duration,finish:plan.rotaryFinish,points:entries[0].result.surfaceStats.points,moves:plan.moves.length,cuts:cuts.length,simultaneous,angle:plan.moves.at(-1).b[3],safe:plan.safeZ};
   });
   assert(report.finish&&report.cuts>0);
   if(strategy==='spiral')assert(report.simultaneous>0&&report.angle>360);
   const nc=await page.evaluate(()=>Array.from(exportLines(exportTarget())).join('\n'));
   if(mountedY)assert.match(nc,/^G1 Y-?[\d.]+ Z-?[\d.]+ B-?[\d.]+ F/m);
   assert(nc.includes('G93')&&nc.endsWith('M30'));
   assert(nc.includes('ACABAMENTO ROTATIVO EXPERIMENTAL')&&nc.includes('BLOCO JA DESBASTADO'));
   await page.locator('.ribbon [data-panel="simulation"]').first().click();
   await page.waitForFunction(()=>sim?.rotaryFinish);
   await $('sim-material').selectOption('oak');
   await page.evaluate(()=>{yaw=-.29;pitch=.82;roll=0;zoom=1.18;draw();});
   if(t3){
    await page.evaluate(()=>{
     const cuts=sim.source.rotaryNC.moves.filter(m=>m.kind==='cut');
     const move=cuts[Math.floor(cuts.length*.58)];
     simTarget=(move.start+move.end)/2;scheduleSimulation();
    });
    await settle();
    assert(await page.evaluate(()=>sim.kind==='cut'&&!sim.safety.paused&&sim.currentParameters.tool==='tapered-ball'));
    await shot(name+'-T3');
   }
   await click('sim-end');await settle();await click('sim-inspect');await settle();
   assert(await page.evaluate(()=>!sim.safety.paused&&Math.abs(sim.time-sim.plan.duration)<1e-6));
   report.removed=await page.evaluate(()=>sim.stock.removed);
   console.log('Done',name,report);assert(report.removed>0);
   file(name+'.json',report);await shot(name+'-Acabamento');
   await click('sim-reset');await settle();assert.equal(await page.evaluate(()=>sim.stock.removed),0);
   if(regional||['Cabo-Espiral','Relevo-Longitudinal'].includes(name)){
    const cold=await browser.newPage({offline:true,acceptDownloads:true});
    cold.on('pageerror',e=>errors.push(e.message));
    await cold.goto(pathToFileURL(html).href);
    await cold.locator('#startup-language').selectOption('pt');
    await cold.locator('#startup-continue').click();
    await cold.evaluate(async raw=>{
     const loaded=await openProjectFile(new File([raw],'Modelo.ofcam'));
     if(!loaded.ok)throw Error(loaded.message);
     await recalculateProgram();
    },JSON.stringify(data));
    await cold.locator('#recalc-dialog-close').click();
    const [download]=await Promise.all([cold.waitForEvent('download',{timeout:30000}),(async()=>{
     await cold.evaluate(()=>document.getElementById('export').click());
     if(sample){
      await cold.locator('#rotary-output-confirm').waitFor({state:'visible'});
      assert(await cold.locator('#rotary-output-proceed').isDisabled());
      await cold.locator('#rotary-output-ack').check();
      await cold.locator('#rotary-output-proceed').click();
     }
    })()]);
    assert(fs.readFileSync(await download.path(),'utf8').trim().replaceAll('\r','')===nc.trim(),'Regenerated NC mismatch');
    await cold.evaluate(()=>editOperation(entries[0].id,true));
    assert.equal(await cold.locator('#finish-strategy').inputValue(),strategy);
    if(t3){
     assert.equal(await cold.locator('#tool').inputValue(),'tapered-ball');
     assert.equal(await cold.locator('#taperAngle').inputValue(),'4.18');
    }
    if(regional){
     assert.equal(await cold.locator('#rr-x1').inputValue(),'16');
     await cold.evaluate(()=>camWorkspace.open('operation','area',{force:true}));
     assert(await cold.locator('#rr-center').isVisible());
     assert.match(await cold.locator('#rr-center').textContent(),mountedY?/Y .+ mm/:/X .+ mm/);
     assert(await cold.evaluate(()=>!document.getElementById('finish-preview-controls').hidden&&!editingDirty));
     await cold.evaluate(()=>camWorkspace.open('operation','strategy',{force:true}));
    }
    await cold.locator('#finish-step').fill('0.45');
    if(regional)assert(await cold.evaluate(()=>document.getElementById('finish-preview-controls').hidden&&document.getElementById('rr-center').hidden));
    assert(await cold.evaluate(()=>editingDirty&&!result));await cold.close();
   }
  }catch(e){
   console.log(await page.evaluate(()=>[document.getElementById('status')?.innerText,document.querySelector('dialog[open]')?.innerText?.slice(0,120)]));await shot('Erro');throw e;
  }finally{await page.close();}
 }
 assert.ok(executed>0,'No rotary fixtures matched. Use literal name fragments separated by |.');
 assert.deepEqual(errors,[]);console.log('PASS: offline rotary relief and solid model, simulation, Mach3, edit and project restore.');
 }finally{await browser.close();}
})().catch(e=>{console.error(String(e.stack||e).slice(0,650));process.exitCode=1;});
