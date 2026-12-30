// Run from the repo root with CAM_BROWSER and playwright-core as in CONTRIBUTING.
// node tests/browser/operation-ui-benchmark.cjs 30 --idle > ui.jsonl
// --idle also waits for real debounced recovery on the 80k / 10 and 50 cases.
// Run the same script against both source trees. No product flags or external files.
// In-page click dispatch isolates synchronous UI work from Playwright transport.
// nextFrameMs includes observer work up to the next RAF, not GPU presentation.
// Timings are inclusive (nested phases overlap). No hardware-specific CI threshold.
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {chromium}=require('playwright-core');

 function probe(name,fn){
  return function(...args){
   if(!window.phases)return fn.apply(this,args);
   const start=performance.now();
   try{return fn.apply(this,args);}
   finally{
    const phase=window.phases[name]??={calls:0,ms:0};
    phase.calls++;phase.ms+=performance.now()-start;
   }
  };
 }

function instrument(source){
 const names=['renderProgram','draw','markProjectChanged','checkOperationMetadata','syncProjectTabs',
  'syncConfigurationTree','captureProjectState','projectSnapshot','prepareSimulation','calculateProjectOperation'];
 // Only the copy served to this isolated test page receives timing probes.
 for(const name of ['invalidateMachiningDependencies','invalidateStockSessions']){
  const alias='original_'+name;
  source=source.replace(name+'} from',name+' as '+alias+'} from');
  assert.ok(source.includes(' as '+alias),'missing import '+name);
  source='const '+name+'=probe("'+name+'",'+alias+');\n'+source;
 }
 return source+'\n'+`
${probe.toString()}
 window.loadFixture=async raw=>{
  const opened=await openProjectFile(new File([raw],'Grid.ofcam'));
  if(!opened.ok)throw Error(opened.message);
 };
 window.uiState=()=>({autosave:projectAutosaveEnabled,dirty:projectDirty,computing:!!(worker||recalculationRun),
  entries:entries.map(e=>({id:e.id,name:e.name,ready:!!e.result}))});
 `+names.map(n=>n+'=probe("'+n+'",'+n+');').join('\n');
}

async function gestures(){
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const measurements=[];
 const rows=()=>[...document.querySelectorAll('#program-list .program-row')];
 const ids=()=>rows().map(row=>Number(row.dataset.operationId));
 const check=(test,reason)=>{if(!test)throw Error(reason+': '+document.getElementById('status').textContent);};
 const gesture=async(name,element,action=el=>el.click())=>{
  check(element&&!element.disabled,name+' unavailable');
  await frame();await frame();window.phases={};
  const t=performance.now();action(element);
  const syncMs=performance.now()-t;await frame();
  const nextFrameMs=performance.now()-t;await frame();
  measurements.push({name,syncMs,nextFrameMs,phases:window.phases});
  window.phases=null;
 };
 const control=id=>document.getElementById(id);
 const confirm=async name=>{
  await gesture('close',control('close-inspector'));
  check(control('operation-confirm').open,'missing pending guard');
  await gesture(name,control('operation-confirm-save'));
  check(!control('operation-confirm').open,'save failed');
 };
 const before=ids();
 await gesture('new',document.querySelector('.ribbon [data-cam-help="face"]'));
 await gesture('modify',control('operation-name'),field=>{field.value='Draft';field.dispatchEvent(new Event('input',{bubbles:true}));});
 await confirm('add');
 const added=ids().at(-1),row=()=>rows().find(e=>Number(e.dataset.operationId)===added);
 check(!before.includes(added)&&ids().length===before.length+1,'add');
 check(row().dataset.state==='pending'&&control('export-program').disabled,'pending export guard');
 if(before.length){
  await gesture('move',row().querySelector('.program-actions button:first-child'));
  check(ids().at(-2)===added,'move');
 }
 await gesture('edit',row().querySelector('.operation-node'));
 await gesture('rename',control('operation-name'),field=>{
  field.value='Renamed '+added;field.dispatchEvent(new Event('input',{bubbles:true}));
 });
 await confirm('update');
 check(row().querySelector('strong').textContent.includes('Renamed '+added),'rename');
 await gesture('remove',row().querySelector('.program-actions button:last-child'));
 const state=window.uiState();
 check(String(before)===String(ids())&&String(before)===String(state.entries.map(e=>e.id)),'restore ordering');
 check(!state.computing&&state.autosave&&state.dirty&&!state.entries.some(e=>e.ready),'unexpected calculation or dirty state');
 return measurements;
}

(async()=>{
 const repetitions=Number(process.argv[2]??5);
 assert.ok(Number.isSafeInteger(repetitions)&&repetitions>0);
 const {interactionMesh,interactionProject}=await import('../helpers/operation-ui.mjs');
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {runtimeSource}=await import('../../scripts/build/sources.mjs');
 const app=instrument(runtimeSource('app.js'));
 const project=runtimeSource('project.js')+'\n'+probe.toString()+'\n'+
  ['serializeProject','projectEncodeModel','projectModelGeometry'].map(name=>
   'if(typeof window!=="undefined")'+name+'=probe("'+name+'",'+name+');').join('\n');
 const server=createDevServer().listen(0,'127.0.0.1');await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  for(const [mesh,model] of [['demo',undefined],['80k',interactionMesh()]])for(const total of [1,10,20,30,50]){
   const page=await browser.newPage({viewport:{width:1366,height:768},locale:'pt-BR',serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith(origin))return route.abort();
    if(url===origin+'project.js')return route.fulfill({contentType:'text/javascript',body:project});
    if(url===origin+'app.js')return route.fulfill({contentType:'text/javascript',body:app});
    return route.continue();
   });
   try{
    await page.goto(origin);await page.locator('#startup-continue').click({timeout:20000});
    await page.evaluate(raw=>window.loadFixture(raw),interactionProject(total,model));
    const active=total>20?10:total;
    assert.equal(await page.locator('#program-list .program-row').count(),active-1);
    const samples=[];
    for(let i=0;i<=repetitions;i++){
     const values=await page.evaluate(gestures);
     if(i)samples.push(...values); // one untimed warm-up per fixture
    }
    assert.deepEqual(errors,[]);
    const p95=values=>values.sort((a,b)=>a-b)[Math.ceil(.95*values.length)-1];
    const summary={};
    for(const name of new Set(samples.map(s=>s.name))){
     const events=samples.filter(s=>s.name===name);
     summary[name]={syncMs:p95(events.map(s=>s.syncMs)),nextFrameMs:p95(events.map(s=>s.nextFrameMs))};
    }
    let autosave;
    if(process.argv.includes('--idle')&&mesh==='80k'&&[10,50].includes(total)){
     autosave=await page.evaluate(async()=>{
      const start=performance.now();let previous=start,maxFrameMs=0;
      window.phases={};
      do{
       await new Promise(requestAnimationFrame);
       const now=performance.now();maxFrameMs=Math.max(maxFrameMs,now-previous);previous=now;
       if(now-start>15000)throw Error('No recovery write within 15 s');
      }while(window.uiState().dirty);
      const phases=window.phases;window.phases=null;
      return {elapsedMs:previous-start,maxFrameMs,phases};
     });
     assert.ok(autosave.phases.projectSnapshot,'missing project snapshot');
    }
    console.log(JSON.stringify({mesh,total,active,repetitions,p95:summary,autosave,samples}));
   }finally{await page.close();}
  }
 }finally{if(browser)await browser.close();server.close();server.closeAllConnections();}
})().catch(error=>{console.error(error);process.exitCode=1;});
