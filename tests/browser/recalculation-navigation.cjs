// Chromium integration for manual batch navigation. Run with CAM_BROWSER and
// playwright-core from the repository root. Hold a real result only in the
// cancellation case so fast and slow machines exercise the same race.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {once}=require('node:events');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {runtimeSource}=await import('../../scripts/build/sources.mjs');
 const {interactionProject,interactionMesh}=await import('../helpers/operation-ui.mjs');
 const server=createDevServer().listen(0,'127.0.0.1');await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'pt-BR',serviceWorkers:'block'});
  page.setDefaultTimeout(15000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=route.request().url();if(!url.startsWith(origin))return route.abort();
   if(url===origin+'app.js')return route.fulfill({contentType:'text/javascript',body:runtimeSource('app.js')+`
    window.loadFixture=openProjectFile;
    window.inspect=()=>({yaw,pitch,zoom,revision:projectRevision,dirty:projectDirty,worker:!!worker,run:!!recalculationRun,
     state:recalculationProgress?.state,simTime:sim?.time,playing:simPlaying,ids:entries.map(e=>e.id),results:entries.filter(e=>e.result).length});
   `});
   return route.continue();
  });
  await page.addInitScript(()=>{
   window.hold=true;
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',event=>{
      if(!window.hold||!event.data?.result)return;
      event.stopImmediatePropagation();
      window.release=()=>{window.hold=false;this.dispatchEvent(new MessageEvent('message',{data:event.data}));};
     });
    }
   };
  });
  const inspect=()=>page.evaluate(()=>window.inspect());
  const click=selector=>page.locator(selector).first().click();
  const navigate=async()=>{
   const b=await page.locator('#view').boundingBox(),x=b.x+b.width*.45,y=b.y+b.height*.40;
   const before=await inspect();
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+65,y+28,{steps:6});await page.mouse.up();
   await page.mouse.wheel(0,-80);
   await page.waitForFunction(v=>window.inspect().zoom!==v.zoom&&window.inspect().yaw!==v.yaw,before);
   const after=await inspect();assert.ok(after.dirty&&after.revision>before.revision);
   console.log('camera',JSON.stringify(after));
  };
  try{
   await page.goto(origin);await click('#startup-continue');
   const loaded=await page.evaluate(raw=>window.loadFixture(new File([raw],'Grid.ofcam')),interactionProject(10,interactionMesh()));
   assert.ok(loaded.ok,loaded.message);
   await click('#program-recalculate');await page.waitForSelector('#project-cancel:visible');
   assert.equal(await page.locator('#recalc-dialog').getAttribute('aria-modal'),'false');
   await navigate();
   const toggle=page.locator('.ribbon-split-toggle:visible').first();
   await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');
   await page.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'project-cancel');
   const firstRow=page.locator('.program-row').first();
   await firstRow.evaluate(row=>row.scrollIntoView({block:'center',behavior:'instant'}));
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const rowBox=await firstRow.boundingBox();
   await page.mouse.click(rowBox.x+rowBox.width*.45,rowBox.y+rowBox.height*.4,{button:'right'});
   await page.locator('#tree-context-menu').waitFor({state:'visible'});
   assert.equal(await page.locator('#tree-context-menu button').first().isDisabled(),true);
   await page.keyboard.press('Escape');
   const guarded=await page.evaluate(()=>{
    const commands=['ribbon-project-save','ribbon-project-open','tree-setup','export','project-new'];
    for(const id of commands){const el=document.getElementById(id);if(!el?.closest('[inert]')&&!el?.disabled)return id;el.click();}
    if(document.querySelector('.program-row :is(input,button):not(:disabled)'))return 'enabled operation';
    if(!document.querySelector('#view').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true})))return 'ok';
    return 'unguarded drop';
   });
   assert.equal(guarded,'ok');
   await page.waitForFunction(()=>!!window.release);
   assert.equal((await inspect()).run,true);
   await page.keyboard.press('Escape');await page.keyboard.press('Enter');
   await page.waitForFunction(()=>window.inspect().state==='cancelled');
   await page.evaluate(()=>window.release());
   const cancelled=await inspect();assert.ok(!cancelled.worker&&!cancelled.run&&!cancelled.results);
   assert.deepEqual(cancelled.ids,[1,2,3,4,5,6,7,8,9]);
   await click('#recalc-dialog-close');
   assert.equal(await page.locator('#tree-setup').evaluate(e=>!!e.closest('[inert]')),false);
   await click('#program-recalculate');
   await navigate();
   await page.waitForFunction(()=>!window.inspect().run,null,{timeout:60000});
   const completed=await inspect();
   assert.equal(completed.state,'done');assert.equal(completed.results,9);
   await click('#recalc-dialog-close');
   await click('.ribbon [data-panel=simulation]');await click('#sim-play');
   await page.waitForFunction(()=>window.inspect().simTime>0);
   await navigate();await click('#sim-play');
   const paused=await inspect();assert.ok(!paused.playing&&paused.simTime>0);
   await click('#close-inspector');
   // Add to a sequence with real results and machine-time estimates. Keep the
   // completed paths and leave the new row pending, with no new worker.
   await click('.ribbon [data-cam-help="face"]');
   await page.locator('#operation-name').fill('Pending');
   await page.evaluate(()=>{
    const button=document.getElementById('save-operation');
    button.addEventListener('click',()=>{
     const t=performance.now();
     window.mixed=new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now()-t)));
    },{capture:true,once:true});
   });
   await click('#save-operation');
   const mixed=await inspect();assert.equal(mixed.results,9);assert.equal(mixed.ids.length,10);
   assert.ok(!mixed.run&&!mixed.worker);
   assert.ok(await page.locator('#export-program').isDisabled());
   console.log('pending add with nine calculated predecessors, next frame ms',await page.evaluate(()=>window.mixed));
   assert.deepEqual(errors,[]);
   console.log('PASS manual navigation, action guards, keyboard cancellation, late result, completion and playback.');
  }catch(e){
   console.error(errors,await inspect().catch(()=>null),await page.evaluate(()=>[document.activeElement?.id,document.getElementById('status')?.textContent,document.getElementById('recalc-progress-label')?.textContent]));
   throw e;
  }
 }finally{await browser?.close();server.close();server.closeAllConnections();}
})().catch(error=>{console.error(error);process.exitCode=1;});
