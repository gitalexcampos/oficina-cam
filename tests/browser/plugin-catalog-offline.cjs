// Run after npm run build. Persistent profile, real service worker, no route emulation.
const {chromium}=require('playwright-core');
const {mkdtempSync,rmSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const {tmpdir}=require('node:os');
const assert=require('node:assert/strict');
const root=join(__dirname,'../..');
const output=process.env.SHEET_EVIDENCE;
const browser=process.env.CAM_BROWSER;
const market=process.env.CAM_MARKET==='1';
const source=version=>readFileSync(join(root,'tests/fixtures/official-catalog',version+'.json'));

(async()=>{
 const {origin,previewServer}=await import('../../scripts/plugins/catalog-preview.mjs');
 const {interactionProject}=await import('../helpers/operation-ui.mjs');
 const project=interactionProject(10);
 const {examples}=await import('../../sdk/plugins/ui-example.mjs');
 const sdkDir=mkdtempSync(join(tmpdir(),'of109-sdk1-'));
 const [{fingerprint}]=await examples(sdkDir);
 let phase='first';
 let requests=0;
 const server=previewServer(root,({catalog,pkg,res,file})=>{
  if(!catalog&&!pkg)return;
  requests++;
  if(phase==='broken')res.writeHead(503).end();
  else if(phase==='redirect')res.writeHead(302,{location:'/'}).end();
  else if(phase==='invalid')res.end('{}');
  else if(phase==='tampered'&&pkg)res.end(readFileSync(file,'utf8').replace('Setup Sheet','Setup Spoof'));
  else if(catalog)res.end(source(['first','newer','market','market-update'].includes(phase)?phase:'index'));
  else return;
  return true;
 });
 const start=()=>new Promise(resolve=>server.listen(19109,'127.0.0.1',resolve));
 async function stop(){
  if(server.listening)await new Promise(resolve=>{
   server.close(resolve);
   server.closeAllConnections();
  });
 }
 let context,page;
 async function closeProfile(){
  if(!context)return;
  const active=context;
  context=null;
  // Release the app tab before closing the persistent profile. Edge can otherwise
  // leave the CDP connection pending after a window with an unload handler exits.
  await active.newPage();
  await page.close({runBeforeUnload:false});
  await active.close();
 }
 const by=id=>page.locator('#'+id);
 const tap=async item=>item.tap({timeout:9000});
 async function settings(tablet){
  if(tablet)await tap(page.locator('.touch-more>.touch-trigger'));
  await tap(by('app-settings-button'));
  await tap(by('tab-plugins'));
  await by('plugin-browse').waitFor();
 }
 const version=()=>page.locator('.plugin-settings article[data-plugin] h3').first().textContent();
 async function acquire(v){
  await tap(by('plugin-acquire'));
  await by('plugin-install').waitFor();
  assert.match(await page.locator('.plugin-review').innerText(),/current setup summary/);
  await tap(by('plugin-install'));
  await page.locator('.plugin-review').waitFor({state:'detached'});
  assert.ok((await version()).includes(v));
 }
 async function open(profile,mode,width,height,offline){
  context=await chromium.launchPersistentContext(profile,{executablePath:browser,headless:true,hasTouch:true,
   viewport:{width,height},args:['--disable-gpu','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--disable-background-mode','--disable-breakpad']});
  page=context.pages()[0]??await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>console.log('Page error',e.message));
  if(!offline)await context.addInitScript(({mode,project})=>{
   if(location.protocol!=='http:')return;
   localStorage.setItem('oficina-cam.startup-hidden.v1','true');
   localStorage.setItem('oficina-cam.language.v1','en');
   localStorage.setItem('oficina-cam.workspace-layout.v1',mode);
   localStorage.setItem('test.project',project);
  },{mode,project});
  if(offline)await context.setOffline(true);
  const response=await page.goto(origin,{timeout:60000});
  if(offline)assert.ok(response.fromServiceWorker());
  await by('cam-boot').waitFor({state:'detached',timeout:60000});
  console.log('boot',offline?'offline':'online',await page.evaluate(()=>matchMedia('(pointer: coarse)').matches));
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('tablet')),mode==='tablet');
 }
 try{
  for(const mode of ['classic','tablet'])for(const [w,h] of [[768,1024],[1024,768]]){
   const tablet=mode==='tablet';
   const profile=mkdtempSync(join(tmpdir(),'of109-pwa-'));
   const name=mode+'-'+w;
   console.log(name);
   try{
    phase='first';
    await start();
    await open(profile,mode,w,h,false);
    let ready=false;
    for(let i=0;i<240&&!ready;i++){
     ready=await page.evaluate(async()=>{
      const reg=await navigator.serviceWorker.getRegistration('./');
      if(reg?.active?.state!=='activated')return false;
      return !!await caches.match('./index.html')&&!!await caches.match('./plugin-worker.js');
     });
     if(!ready)await new Promise(resolve=>setTimeout(resolve,250));
    }
    assert.equal(ready,true,'Offline cache not complete');
    // First visit installs the worker. Open the installed app before editing a project.
    await page.goto('about:blank');
    const launch=await page.goto(origin,{timeout:60000});
    assert.ok(launch.fromServiceWorker());
    await by('cam-boot').waitFor({state:'detached',timeout:60000});
    console.log('cache ready');
    await by('project-file').setInputFiles({name:'Offline.ofcam',mimeType:'application/json',buffer:Buffer.from(project)});
    await page.waitForFunction(()=>document.querySelectorAll('#program-list .operation-node').length===9);
    await by('project-name').evaluate(el=>{
     el.value='Offline 109';
     el.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const recovery=()=>new Promise((resolve,reject)=>{
     const request=indexedDB.open('oficina-cam-project-recovery');
     request.onerror=()=>reject(request.error);
     request.onsuccess=()=>{
      const db=request.result;
      const read=db.transaction('projects').objectStore('projects').getAll();
      read.onsuccess=()=>resolve(read.result.find(r=>r.raw)?.raw);
      read.onerror=()=>reject(read.error);
      db.close();
     };
    });
    let original;
    for(let i=0;i<60&&!original;i++){
     original=await page.evaluate(recovery);
     if(!original)await new Promise(resolve=>setTimeout(resolve,300));
    }
    assert.ok(original,'Project autosave did not persist');
    console.log('recovery',original.length);
    await settings(tablet);
    await tap(by('plugin-browse'));
    await by('plugin-acquire').waitFor();
    if(output)await page.screenshot({path:join(output,name+'-catalog.png')});
    await acquire('1.0.0');
    if(name==='classic-768'){
     for(phase of ['broken','invalid','redirect']){
      await tap(by('plugin-browse'));
      await page.waitForFunction(()=>!document.querySelector('.plugin-settings[aria-busy]'));
      assert.ok(await by('plugin-feedback').isVisible());
      assert.match(await version(),/1\.0\.0/);
     }
     phase='tampered';
     await tap(by('plugin-browse'));
     await tap(by('plugin-acquire'));
     await page.waitForFunction(()=>document.querySelector('#plugin-feedback')?.textContent.includes('does not match'));
     assert.match(await version(),/1\.0\.0/);
    }
    phase='index';
    await tap(by('plugin-browse'));
    await acquire('1.0.1');
    if(w===768){
     await tap(page.locator('[data-action=rollback]'));
     await tap(by('plugin-confirm'));
     await by('plugin-acquire').waitFor();
     assert.match(await version(),/1\.0\.0/);
    }
    if(market){
     phase='market';
     await tap(by('plugin-browse'));
     const listing=id=>page.locator('[data-listing="'+id+'"]');
     const free=listing('org.example.workshop.inch');
     const paid=listing('org.example.merchant.units');
     await tap(free.locator('[data-action=acquire]'));
     await tap(by('plugin-install'));
     await page.locator('[data-plugin="org.example.workshop.inch"]').waitFor();
     assert.match(await paid.innerText(),/USD.*12\.90/);
     await page.evaluate(()=>{window.open=(...args)=>{window.lastSeller=args;};});
     await tap(paid.locator('[data-action=seller]'));
     assert.deepEqual(await page.evaluate(()=>window.lastSeller),['https://workshop.example/units','_blank','noopener,noreferrer']);
     if(output)await page.screenshot({path:join(output,name+'-market.png')});
     const dir=join(root,'tests/fixtures/official-catalog/purchase');
     await paid.locator('input[type=file]').setInputFiles(join(dir,'0/units-1.0.0.ofplugin'));
     await by('plugin-key-file').setInputFiles(join(dir,'0/publisher.sha256'));
     await tap(by('plugin-install'));
     await page.locator('[data-plugin="org.example.merchant.units"]').waitFor();
     assert.equal(await paid.locator('[data-action=seller]').count(),0);
     phase='market-update';
     await tap(by('plugin-browse'));
     await paid.locator('input[type=file]').setInputFiles(join(dir,'1/units-1.0.1.ofplugin'));
     await by('plugin-access-confirm').check();
     await tap(by('plugin-install'));
     await paid.getByText(/1\.0\.1/).first().waitFor();
     await tap(paid.locator('[data-action=rollback]'));
     await tap(by('plugin-confirm'));
     await paid.locator('h3').filter({hasText:/1\.0\.0/}).waitFor();
    }
    if(tablet){
     await page.evaluate(async({raw,fingerprint})=>{
      const {installedPlugins}=await import('./plugin-service.js');
      const service=installedPlugins();
      await service.install(raw,(await service.snapshot()).token,fingerprint);
     },{raw:readFileSync(join(sdkDir,'alpha.ofplugin'),'utf8'),fingerprint});
     await page.locator('article[data-plugin="org.example.alpha"]').waitFor();
    }
    await stop();
    await context.setOffline(true);
    await by('plugin-feedback').waitFor();
    if(w===768)assert.ok(await by('plugin-acquire').isDisabled());
    console.log('cold restart');
    await closeProfile();
    console.log('closed');
    await stop();
    const count=requests;
    await open(profile,mode,w,h,true);
    assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller&&!navigator.onLine),true);
    await settings(tablet);
    if(w===768)assert.ok(await by('plugin-acquire').isDisabled());
    assert.ok(await by('plugin-browse').isDisabled());
    assert.match(await by('plugin-freshness').innerText(),/out of date/);
    await tap(by('close-inspector'));
    const saved=await page.evaluate(()=>localStorage.getItem('test.project'));
    assert.equal(saved,project);
    const restored=await page.evaluate(recovery);
    assert.ok(original===restored);
    await by('project-file').setInputFiles({name:'Offline.ofcam',mimeType:'application/json',buffer:Buffer.from(restored)});
    await page.waitForFunction(()=>document.querySelectorAll('#program-list .operation-node').length===9);
    const command=page.locator('[data-plugin-command$=":print-sheet"]');
    await command.waitFor({state:'attached'});
    if(tablet&&!await command.isVisible())await tap(page.locator('.touch-sim>.touch-trigger'));
    await tap(command);
    const sheet=page.locator('.setup-sheet');
    await sheet.waitFor();
    assert.match(await sheet.innerText(),/Facing 9/);
    await page.evaluate(()=>{window.print=()=>{window.printCalled=true;};});
    await tap(page.locator('#plugin-action button').first());
    await page.waitForFunction(()=>window.printCalled&&document.querySelector('.setup-review.printing article'));
    if(output)await page.screenshot({path:join(output,name+'-offline.png')});
    const pdf=await page.pdf({format:'A4',printBackground:true,...(output?{path:join(output,name+'-offline.pdf')}:{})});
    assert.ok(pdf.length>5000);
    assert.equal(count,requests);
    await tap(page.locator('#plugin-action button').last());
    if(market)for(const id of ['org.example.merchant.units','org.example.workshop.inch']){
     const cmd=page.locator('[data-plugin-command="'+id+':show"]');
     if(tablet&&!await cmd.isVisible())await tap(page.locator('.touch-sim>.touch-trigger'));
     await tap(cmd);
     await by('plugin-action-message').waitFor();
     assert.match(await by('plugin-action-message').innerText(),/25\.4 mm/);
     await tap(page.locator('#plugin-action button').last());
     assert.equal(count,requests);
    }
    if(tablet){
     const toggle=by('ribbon-project-open-toggle');
     await toggle.waitFor({state:'attached'});
     if(!await toggle.isVisible())await tap(page.locator('.touch-project'));
     await tap(toggle);
     await tap(page.locator('#ribbon-project-open-menu [data-plugin-command="org.example.alpha:open"]'));
     await by('plugin-action-message').waitFor();
     assert.match(await by('plugin-action-message').innerText(),/Alpha/);
     await tap(page.locator('#plugin-action button').last());
    }
    await start();
    await context.setOffline(false);
    await page.waitForFunction(()=>navigator.onLine);
    await settings(tablet);
    if(w===768)await acquire('1.0.1');
    const row=page.locator('article[data-plugin$=".setup-sheet"]');
    await tap(row.locator('[data-action=remove]'));
    await tap(by('plugin-confirm'));
    await row.waitFor({state:'detached'});
    if(!market&&w===1024){
     phase='newer';
     await tap(by('plugin-browse'));
     await page.getByText(/Unsupported in this edition/).waitFor();
     assert.equal(await by('plugin-acquire').count(),0);
    }
    assert.equal(await page.locator('#program-list .operation-node').count(),9);
    assert.equal(await page.evaluate(()=>localStorage.getItem('test.project')),project);
    assert.ok(original===await page.evaluate(recovery));
    console.log('PASS',name,'offline PDF bytes',pdf.length);
   }catch(e){
    console.log(e.message);
    if(page&&!page.isClosed()){
     console.log((await page.locator('.plugin-settings').allInnerTexts().catch(()=>[])).join('').slice(-600));
     if(output)await page.screenshot({path:join(output,'error.png')}).catch(()=>{});
    }
    throw e;
   }finally{
    await closeProfile();
    await stop();
    rmSync(profile,{recursive:true,force:true,maxRetries:3});
   }
  }
 }finally{
  await stop();
  rmSync(sdkDir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
