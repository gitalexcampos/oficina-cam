// Use a frozen HTTPS build. All requests, including plugin imports, stay local.
const assert=require('node:assert/strict');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium}=require('playwright-core');

(async()=>{
 const {buildBoard}=await import('../../sdk/plugins/pcb-example.mjs');
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-vectors-'));
 const site=process.env.CAM_SITE||join(__dirname,'../../site'),origin='https://127.0.0.1';
 let browser;
 try{
  const {fingerprint}=await buildBoard(dir);
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:760}});
  const errors=[],workers=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('worker',worker=>workers.push(worker.url()));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(url.origin!==origin)return route.abort();
   if(path==='/')return route.fulfill({path:join(site,'index.html'),contentType:'text/html; charset=utf-8'});
   if(/^\/plugin-[a-z-]+\.js$/.test(path))return route.fulfill({path:join(site,path.slice(1)),contentType:'text/javascript'});
   return route.abort();
  });
  await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.startup-hidden.v1','true');
   localStorage.setItem('oficina-cam.language.v1','en');
  });
  page.setDefaultTimeout(15000);
  await page.goto(origin);
  const by=id=>page.locator('#'+id);
  const command=key=>page.locator('#plugin-workbench [data-plugin-command="org.example.pcb:'+key+'"]');
  const bench=async()=>{
   await by('ribbon-four-axis').click();
   await page.locator('[data-plugin-workbench="org.example.pcb:board"]').click();
   await command('import').waitFor();
  };
  const state=()=>page.evaluate(()=>({tab:activeProjectTab().id,setup:captureProjectState(true).setup,
   camera:[yaw,pitch,roll,zoom,panX,panY],dirty:projectDirty,ops:entries.length}));
  const calculate=async n=>{
   await by('program-recalculate').click();
   await page.waitForFunction(n=>entries.length===n&&entries.every(e=>e.result?.paths.length),n);
   return page.evaluate(async()=>{
    const program=createProgram(entries),sim=new Simulation(program,{machine:selectedMachine});
    while(!sim.advance(sim.plan.duration,10000,25))await new Promise(resolve=>setTimeout(resolve,0));
    const stock=await crypto.subtle.digest('SHA-256',sim.stock.heights);
    return {moves:sim.plan.segmentCount,time:sim.time,removed:sim.stock.removed,stock:Array.from(new Uint8Array(stock)),
     nc:programGcode(program,{post:'mach3',language:'en'}),
     ops:entries.map(e=>({tool:e.toolNumber,parameters:operationParameters(e),paths:e.result.paths}))};
   });
  };
  const save=async n=>{
   await by('save-operation').click();
   await page.waitForFunction(n=>entries.length===n&&!draftPending,n);
  };
  const openEmptyTab=async()=>{
   const previous=await page.evaluate(()=>activeProjectTabId);
   await by('project-tab-new').click();
   await page.waitForFunction(id=>activeProjectTabId!==id&&!projectTabsBusy&&!projectIOBusy,previous);
  };
  const pocket=async()=>{
   await openEmptyTab();
   await by('file').setInputFiles(join(dir,'pocket.dxf'));
   if(!await by('dxf-unit').isDisabled())await by('dxf-unit').selectOption('mm');
   await by('dxf-thickness').fill('6');await by('dxf-accept').click();
   await page.waitForFunction(()=>model.dxf?.name==='pocket.dxf'&&!projectTabsBusy);
  };
  await by('cam-boot').waitFor({state:'detached'});
  await by('ribbon-project-open').waitFor();
  const initial=await state();
  await page.evaluate(async({raw,pin})=>{
   const {installedPlugins}=await import('./plugin-service.js');
   const api=installedPlugins(),{token}=await api.snapshot();
   await api.install(raw,token,pin);
  },{raw:readFileSync(join(dir,'pcb.ofplugin'),'utf8'),pin:fingerprint});
  await bench();
  assert.deepEqual(await state(),initial);
  assert.ok(!workers.some(url=>url.endsWith('/plugin-worker.js')));
  const tabs=page.locator('.project-tab-select'),count=await tabs.count();
  await command('import').click();
  for(const [role,file] of [['layout','board.pcbxy'],['holes','board.pcbdr']])
   await page.locator('#plugin-geometry [data-role="'+role+'"]').setInputFiles(join(dir,file));
  await by('plugin-preview').click();await by('plugin-accept').waitFor();
  assert.deepEqual(await state(),initial);
  assert.equal(await by('plugin-geometry').locator('[data-profile]').count(),7);
  for(const [width,height] of [[630,490],[1280,760]]){
   await page.setViewportSize({width,height});
   assert.ok(await by('plugin-accept').evaluate(b=>{
    const r=b.getBoundingClientRect();
    return r.bottom<=innerHeight&&document.elementFromPoint(r.x+5,r.bottom-5)===b;
   }));
  }
  await by('plugin-accept').click();await command('trace').waitFor();
  await by('plugin-geometry').waitFor({state:'detached'});
  assert.equal(await tabs.count(),count+1);
  const board=await state();assert.notEqual(board.tab,initial.tab);
  await page.locator('#plugin-workbench [data-distance="10-11"]').click();
  assert.deepEqual(await page.evaluate(()=>vectorHighlight.paths.map(p=>p.id)),[10,11]);
  await by('plugin-workbench-close').click();
  assert.equal(await page.evaluate(()=>vectorHighlight),null);assert.deepEqual(await state(),board);
  await bench();
  let n=0;
  for(const [id,kind,diameter] of [['trace','trace'],['small','drill',1],['large','drill',2],['outline','profile2d']]){
   await command(id).click();
   await page.waitForFunction(kind=>operation===kind&&draftPending&&editingId===null&&!worker&&!rotary,kind);
   await by('plugin-geometry').waitFor({state:'detached'});
   assert.equal((await state()).ops,n);
   if(diameter){
    assert.equal(await by('diameter').inputValue(),String(diameter));
    for(const [field,value] of [['flute',5],['rpm',3000],['feed',60]]){
     assert.equal(await by(field).inputValue(),'');await by(field).fill(String(value));
    }
   }
   await save(++n);
  }
  const first=await calculate(4);
  const doc=await page.evaluate(()=>serializeProject(captureProjectState()));
  assert.ok(!doc.includes('org.example.pcb'));
  await tabs.first().click();
  assert.deepEqual(await state(),initial);
  await tabs.last().click();
  assert.equal((await state()).tab,board.tab);
  await pocket();await bench();await command('pocket').click();
  await page.waitForFunction(()=>draftPending&&operation==='contours2d');
  await save(1);
  const rough=await calculate(1);
  await page.evaluate(async()=>{
   const {installedPlugins}=await import('./plugin-service.js');
   const api=installedPlugins(),{token}=await api.snapshot();
   await api.change(token,'remove','org.example.pcb');
  });
  await by('plugin-workbench').waitFor({state:'detached'});
  const before=workers.length;
  await by('project-file').setInputFiles({name:'native.ofcam',mimeType:'application/octet-stream',buffer:Buffer.from(doc)});
  await page.waitForFunction(()=>entries.length===4&&entries.every(e=>!e.result));
  assert.deepEqual(await calculate(4),first);
  // Use the native editor and its projected hit tests, without a guest or
  // any references from the workbench. Simulate software fixtures only.
  const manual=async(kind,depth,index,diameter)=>{
   await page.evaluate(({kind,diameter,depth})=>{
    startNewOperation(kind,()=>camWorkspace.open('operation','area',{force:true}));
    const fields={areaMode:diameter?'stock':'dxf-profile',limitTopRef:'stock-top',limitTopOffset:0,
     limitBottomRef:'model-top',limitBottomOffset:-depth};
    if(diameter)Object.assign(fields,{diameter,libraryToolId:'','operation-library-select':'',
     'tool-number':exampleToolNumber(),reach:'',shankDiameter:'',flute:5,feed:60,rpm:3000,plunge:60});
    if(kind==='trace')fields.depth=depth;
    if(kind==='profile2d')fields.silhouetteSide='outside';
    if(kind==='contours2d')fields.contourDepth=depth;
    for(const [key,value] of Object.entries(fields))document.getElementById(key).value=String(value);
    invalidate();draw();
    const select=(x,y)=>{
     const [u,v]=faceProjection([x,y,0]);
     if(diameter)pickDrillAt(u,v);else pickDXFAt(u,v);
    };
    if(diameter)for(const x of [5,55])select(x+diameter/2,diameter===1?5:35);
    else if(kind==='trace'){select(16,12);select(16,22);}
    else select(20,0);
   },{kind,diameter,depth});
   await save(index);
  };
  await pocket();await manual('contours2d',1,1);
  assert.deepEqual(await calculate(1),rough);
  const raw=[0,'SECTION',2,'ENTITIES'];
  for(const chain of [[[0,0],[60,0],[60,40],[0,40],[0,0]],[[10,12],[25,12],[31,18],[50,18]],[[10,22],[29,22],[35,28],[50,28]]]){
   for(let i=1;i<chain.length;i++)raw.push(0,'LINE',10,chain[i-1][0],20,chain[i-1][1],11,chain[i][0],21,chain[i][1]);
  }
  for(const [x,y,r] of [[5,5,.5],[55,5,.5],[5,35,1],[55,35,1]])raw.push(0,'CIRCLE',10,x,20,y,40,r);
  raw.push(0,'ENDSEC',0,'EOF','');
  await openEmptyTab();
  await by('file').setInputFiles({name:'manual.dxf',mimeType:'application/dxf',buffer:Buffer.from(raw.join('\n'))});
  await by('dxf-unit').selectOption('mm');await by('dxf-thickness').fill('1.6');await by('dxf-accept').click();
  await page.waitForFunction(()=>model.dxf?.name==='manual.dxf'&&!projectTabsBusy);
  await manual('trace',.1,1);await manual('drill',.8,2,1);await manual('drill',.8,3,2);await manual('profile2d',.8,4);
  assert.deepEqual(await calculate(4),first);
  assert.ok(!workers.slice(before).some(url=>url.endsWith('/plugin-worker.js')));
  assert.deepEqual(errors,[]);
  console.log('PASS: reviewed vectors, two tab views, four native editors and manual XYZ parity after removal');
 }finally{
  await browser?.close();
  rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
