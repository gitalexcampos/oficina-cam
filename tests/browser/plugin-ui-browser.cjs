// Run after npm run build. Fulfill every request from the local build in a
// fresh profile. No server, trusted certificates, external origin or account.
const assert=require('node:assert/strict');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium}=require('playwright-core');

(async()=>{
 const {examples}=await import('../../sdk/plugins/ui-example.mjs');
 const dir=mkdtempSync(join(tmpdir(),'ofplugin-local-'));
 const site=join(__dirname,'../../site'),origin='https://oficina.invalid';
 let browser;
 try{
  const [{fingerprint}]=await examples(dir);
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[],requests=[],workers=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('worker',w=>workers.push(w.url()));
  await page.route('**/*',route=>{
   const {origin:from,pathname}=new URL(route.request().url());
   requests.push(pathname);
   if(from!==origin)return route.abort();
   if(pathname==='/')return route.fulfill({path:join(site,'index.html'),contentType:'text/html; charset=utf-8'});
   if(/^\/plugin-[a-z-]+\.js$/.test(pathname))return route.fulfill({path:join(site,pathname.slice(1)),contentType:'text/javascript'});
   return route.abort();
  });
  await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.startup-hidden.v1','true');
   localStorage.setItem('oficina-cam.language.v1','en');
  });
  await page.goto(origin);
  const by=id=>page.locator('#'+id);
  await by('cam-boot').waitFor({state:'detached'});
  await by('ribbon-project-open').waitFor();
  const primary=()=>Promise.all(['open','save'].map(id=>by('ribbon-project-'+id).textContent()));
  const original=await primary(),toggle=by('ribbon-project-open-toggle');
  assert.equal(await toggle.count(),0);
  for(const name of ['alpha','beta']){
   await page.evaluate(async({raw,pin})=>{
    const {installedPlugins}=await import('./plugin-service.js');
    const api=installedPlugins(),{token}=await api.snapshot();
    await api.install(raw,token,pin);
   },{raw:readFileSync(join(dir,name+'.ofplugin'),'utf8'),pin:fingerprint});
   await page.locator('#ribbon-project-open-menu [data-plugin-command="org.example.'+name+':open"]').waitFor({state:'attached'});
  }
  assert.deepEqual(await primary(),original);
  await page.locator('#app-settings-button').click();
  for(const language of ['pt','en']){
   await by('settings-language').selectOption(language);
   if(language==='en')assert.deepEqual(await primary(),original);
   else assert.notDeepEqual(await primary(),original);
  }
  await by('close-inspector').click();
  const before=[workers.length,requests.length];
  await toggle.focus();await page.keyboard.press('ArrowDown');
  const selected=()=>page.evaluate(()=>document.activeElement.dataset.pluginCommand);
  assert.equal(await selected(),'org.example.beta:open');
  await page.keyboard.press('ArrowDown');
  assert.equal(await selected(),'org.example.alpha:open');
  await page.keyboard.press('Escape');
  assert.ok(await toggle.evaluate(el=>el===document.activeElement));
  assert.deepEqual([workers.length,requests.length],before);
  assert.ok(!requests.includes('/plugin-runtime.js'));
  await by('ribbon-four-axis').click();
  await page.locator('[data-plugin-workbench="org.example.alpha:bench"]').click();
  await page.locator('#plugin-workbench table').waitFor();
  await page.locator('#plugin-workbench [data-plugin-command="org.example.alpha:inspect"]').click();
  await by('plugin-action-message').waitFor();
  assert.equal(await by('plugin-action-message').textContent(),'<b>Alpha</b>');
  assert.equal(await by('plugin-action-message').locator('b').count(),0);
  await by('plugin-action-close').click();
  await page.evaluate(async()=>{
   const {installedPlugins}=await import('./plugin-service.js');
   const api=installedPlugins(),{token}=await api.snapshot();
   await api.change(token,'revoke','org.example');
  });
  await toggle.waitFor({state:'detached'});
  await by('plugin-workbench').waitFor({state:'detached'});
  assert.deepEqual(await primary(),original);
  assert.deepEqual(errors,[]);
  console.log('PASS: signed menus, native languages, keyboard, workbench, literal message and revocation');
 }finally{
  await browser?.close();
  rmSync(dir,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
