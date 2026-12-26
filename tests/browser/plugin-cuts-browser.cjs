// Serve an already built HTTPS edition entirely from local files. Compile
// guest packages afterwards, leaving the frozen application untouched.
const assert=require('node:assert/strict');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium}=require('playwright-core');

(async()=>{
 const {buildCrosshatch}=await import('../../sdk/plugins/crosshatch-example.mjs');
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-review-'));
 const site=process.env.CAM_SITE||join(__dirname,'../../site'),origin='https://127.0.0.1';
 let browser;
 try{
  const releases=await buildCrosshatch(dir);
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:880}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let hold;
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   if(url.origin!==origin)return route.abort();
   if(path==='/')return route.fulfill({path:join(site,'index.html'),contentType:'text/html; charset=utf-8'});
   if(!/^\/plugin-[a-z-]+\.js$/.test(path))return route.abort();
   if(path==='/plugin-worker.js'&&hold)await hold;
   return route.fulfill({path:join(site,path.slice(1)),contentType:'text/javascript'});
  });
  await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.startup-hidden.v1','true');
   localStorage.setItem('oficina-cam.language.v1','en');
  });
  await page.goto(origin);
  const by=id=>page.locator('#'+id),cuts=key=>by('cuts-'+key);
  const command=page.locator('[data-plugin-command="org.example.crosshatch:plan"]');
  await by('cam-boot').waitFor({state:'detached'});
  await by('ribbon-project-open').waitFor();
  await by('file').setInputFiles(join(dir,'region.dxf'));
  await by('dxf-thickness').fill('5');await by('dxf-accept').click();
  await page.waitForFunction(()=>model.dxf?.name==='region.dxf'&&!projectTabsBusy);
  if(await by('close-inspector').isVisible())await by('close-inspector').click();
  const navigate=async()=>{
   const info=()=>page.evaluate(()=>[yaw,zoom,projectRevision]);
   const before=await info();
   const box=await by('view').boundingBox();
   const x=box.x+box.width*.36,y=box.y+box.height*.33;
   await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+35,y+18,{steps:4});
   await page.mouse.up();await page.mouse.wheel(0,-90);
   await page.waitForFunction(([a,z,r])=>yaw!==a&&zoom!==z&&projectRevision>r,before);
   assert.ok(await cuts('run').isDisabled());
  };
  const waitReady=()=>page.waitForFunction(()=>!document.getElementById('cuts-run')?.disabled&&
   document.getElementById('cuts-status')?.textContent.includes('25 × 2 XYZ'));
  let expected;
  for(const [i,{raw,report}] of releases.entries()){
   await page.evaluate(async({raw,pin})=>{
    const {installedPlugins}=await import('./plugin-service.js');
    const api=installedPlugins(),{token}=await api.snapshot();
    await api.install(raw,token,pin);
   },{raw,pin:report.fingerprint});
   await command.click();await cuts('run').waitFor();
   if(!i){
    for(const cancel of [true,false]){
     let resume;
     hold=new Promise(resolve=>resume=resolve);
     try{
      await cuts('run').click();await navigate();
      if(cancel)await cuts('cancel').click();
     }finally{resume();hold=null;}
     if(cancel){
      await by('plugin-cuts').waitFor({state:'detached'});
      await command.click();await cuts('run').waitFor();
     }
    }
   }else await cuts('run').click();
   await waitReady();
   assert.match(await cuts('status').innerText(),new RegExp(['js','wasm','hybrid'][i]));
   assert.ok(await cuts('export').isDisabled());
   await cuts('code').click();await cuts('text').waitFor();
   assert.ok(await cuts('export').isDisabled());
   const nc=await cuts('text').textContent();
   if(expected)assert.equal(nc,expected);else expected=nc;
   await cuts('confirm').check();assert.ok(await cuts('export').isEnabled());
   await cuts('simulate').click();
   if(!i)await navigate();
   await page.waitForFunction(()=>document.getElementById('cuts-status')?.textContent.includes('673.69 mm³'));
   assert.ok(await cuts('export').isDisabled());
   await cuts('simulate').click();await cuts('cancel').click();
   await by('plugin-cuts').waitFor({state:'detached'});
   assert.ok(await page.evaluate(()=>!entries.length&&!result&&!draftPending));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: three installed XYZ updates, camera navigation, cancellation, simulation, gated manual review and NC parity');
 }finally{
  await browser?.close();
  rmSync(dir,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
