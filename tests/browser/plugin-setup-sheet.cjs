// Run after npm run build with CAM_BROWSER pointing to Chromium or Edge.
const assert=require('node:assert/strict');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {chromium}=require('playwright-core');
const id='io.github.gitalexcampos.plugins.preview.setup-sheet';
const root=join(__dirname,'../..');
const pkg=v=>join(root,'plugins/official/setup-sheet','Oficina-Setup-Sheet-'+v+'.ofplugin');

(async()=>{
 const {examples}=await import('../../sdk/plugins/ui-example.mjs');
 const {interactionProject}=await import('../helpers/operation-ui.mjs');
 const dir=mkdtempSync(join(tmpdir(),'of-sheet-'));
 const [{fingerprint}]=await examples(dir);
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  for(const [mode,width,height] of [['classic',1440,880],['tablet',1024,768],['tablet',768,1024]]){
   const tablet=mode==='tablet';
   const page=await browser.newPage({viewport:{width,height},hasTouch:tablet});
   page.setDefaultTimeout(8000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const by=id=>page.locator('#'+id);
   const click=el=>tablet?el.tap():el.click();
   await page.route('**/*',route=>{
    const {origin,pathname}=new URL(route.request().url());
    if(origin!=='https://oficina.invalid')return route.abort();
    if(pathname==='/')return route.fulfill({path:join(root,'site/index.html'),contentType:'text/html; charset=utf-8'});
    if(/^\/[a-zA-Z0-9_.-]+$/.test(pathname))return route.fulfill({path:join(root,'site',pathname.slice(1))});
    return route.abort();
   });
   await page.addInitScript(layout=>{
    localStorage.setItem('oficina-cam.startup-hidden.v1','true');
    localStorage.setItem('oficina-cam.language.v1','en');
    localStorage.setItem('oficina-cam.workspace-layout.v1',layout);
    window.print=()=>{
     window.dispatchEvent(new Event('beforeprint'));
     window.printed=!!document.querySelector('.setup-review.printing article');
    };
   },mode);
   try{
    await page.goto('https://oficina.invalid');
    await by('cam-boot').waitFor({state:'detached'});
    assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('tablet')),tablet);
    if(tablet)await click(page.locator('.touch-more>.touch-trigger'));
    await click(by('app-settings-button'));
    await click(by('tab-plugins'));
    for(const version of ['1.0.0','1.0.1']){
     await by('plugin-file').setInputFiles(pkg(version));
     await by('plugin-install').waitFor();
     assert.equal(await page.locator('.plugin-review').getAttribute('data-trust'),'official');
     assert.match(await page.locator('.plugin-review').innerText(),/current setup summary/);
     await click(by('plugin-install'));
     await page.locator('.plugin-review').waitFor({state:'detached'});
    }
    await click(by('close-inspector'));
    const api=async(command)=>page.evaluate(async({command,id})=>{
     const {installedPlugins}=await import('./plugin-service.js');
     const host=installedPlugins();
     const {token}=await host.snapshot();
     return (await host.change(token,command,id)).records.find(r=>r.id===id)?.manifest?.version;
    },{command,id});
    const command=page.locator('[data-plugin-command="'+id+':print-sheet"]');
    async function open(){
     await command.waitFor({state:'attached'});
     if(tablet&&!await command.isVisible())await click(page.locator('.touch-sim>.touch-trigger'));
     await click(command);
     await page.locator('#plugin-action article').waitFor();
    }
    await open();
    assert.match(await by('plugin-action').innerText(),/Incomplete sheet/);
    await click(page.locator('#plugin-action button').last());
    const many=width===768;
    const project=JSON.parse(interactionProject(many?30:10));
    if(many)project.activeConfigurationId=project.configurations[1].id;
    const buffer=Buffer.from(JSON.stringify(project));
    await by('project-file').setInputFiles({name:'Sheet.ofcam',mimeType:'application/json',buffer});
    await page.waitForFunction(n=>document.querySelectorAll('#program-list .operation-node').length===n,many?20:9);
    await open();
    const sheet=page.locator('.setup-sheet');
    assert.match(await sheet.innerText(),/Facing 9/);
    if(many){
     assert.match(await sheet.innerText(),/Facing 20/);
     assert.match(await sheet.innerText(),/Setup 2/);
     assert.doesNotMatch(await sheet.innerText(),/Setup 1/);
    }else assert.doesNotMatch(await sheet.innerText(),/Facing 10/);
    if(!tablet){
     await click(page.locator('#plugin-action button').last());
     await click(by('program-recalculate'));
     await page.waitForFunction(()=>document.querySelectorAll('.operation-state[data-icon="✓"]').length===9,null,{timeout:45000});
     await open();
     assert.match(await sheet.innerText(),/T1/);
     assert.doesNotMatch(await sheet.innerText(),/Incomplete sheet/);
    }
    await click(page.locator('#plugin-action button').first());
    await page.waitForFunction(()=>window.printed===true);
    if(process.env.SHEET_EVIDENCE){
     const prefix=join(process.env.SHEET_EVIDENCE,'Sheet-'+width);
     await page.screenshot({path:prefix+'.png'});
     const pdf=await page.pdf({path:prefix+'.pdf',format:'A4',printBackground:true});
     assert.ok(pdf.length>5000);
    }
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    assert.equal(await api('rollback'),'1.0.0');
    await sheet.waitFor({state:'detached'});
    await open();
    assert.match(await sheet.innerText(),/Facing 9/);
    await api('disable');
    await command.waitFor({state:'detached'});
    await api('enable');
    await open();
    await api('remove');
    await command.waitFor({state:'detached'});
    if(tablet){
     await page.evaluate(async({raw,pin})=>{
      const {installedPlugins}=await import('./plugin-service.js');
      const host=installedPlugins();
      await host.install(raw,(await host.snapshot()).token,pin);
     },{raw:readFileSync(join(dir,'alpha.ofplugin'),'utf8'),pin:fingerprint});
     const toggle=by('ribbon-project-open-toggle');
     await toggle.waitFor({state:'attached'});
     if(!await toggle.isVisible())await click(page.locator('.touch-project'));
     await click(toggle);
     await click(page.locator('#ribbon-project-open-menu [data-plugin-command="org.example.alpha:open"]'));
     await by('plugin-action-message').waitFor();
     assert.match(await by('plugin-action-message').innerText(),/Alpha/);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,width,height);
   }catch(error){
    console.error(mode,width,errors,await by('plugin-action').allTextContents(),await by('plugin-status').allTextContents());
    if(process.env.SHEET_EVIDENCE)await page.screenshot({path:join(process.env.SHEET_EVIDENCE,'diagnostic.png')});
    throw error;
   }finally{await page.close();}
  }
 }finally{
  await browser.close();
  rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
