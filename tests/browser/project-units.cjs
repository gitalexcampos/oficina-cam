// Exercise the actual standalone export dialog, setup switching and .ofcam
// download, without invoking a machine, an installed controller or a backend.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const development=process.argv[2]==='--web';
 const server=development?createDevServer().listen(0,'127.0.0.1'):null;
 if(server)await require('node:events').once(server,'listening');
 const url=server?'http://127.0.0.1:'+server.address().port+'/':pathToFileURL(path.resolve(process.argv[2]||'portable-output','Oficina-CAM.html')).href;
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Units':undefined));
  const by=id=>page.locator('#'+id);
  const choose=(id,unit)=>by(id).selectOption(unit);
  const click=id=>by(id).click();
  const waitValue=(id,value)=>page.waitForFunction(([id,value])=>document.getElementById(id).value===value,[id,value]);
  const show=async()=>{await page.goto(url);await click('startup-continue');};
  const raw=async id=>by(id).evaluate(el=>Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el));
  const download=async id=>{
   const pending=page.waitForEvent('download');await click(id);
   return fs.readFileSync(await (await pending).path());
  };
  await show();
  assert.equal(await by('project-unit').inputValue(),'mm');
  await choose('project-unit','in');
  await page.locator('.ribbon button').filter({hasText:'Face Milling'}).first().click();
  await click('tab-tool');
  await by('diameter').fill('1/4');await by('diameter').blur();
  assert.equal(await raw('diameter'),'0.25');
  await by('feed').fill('50');await by('feed').blur();
  await choose('project-unit','mm');
  assert.equal(Number(await raw('feed')),1270);assert.equal(Number(await raw('diameter')),6.35);
  await choose('project-unit','in');
  await click('generate');await click('save-operation');
  await page.locator('.ribbon [data-panel=output]').click();
  let metric,imperial;
  for(const [display,output,isInch] of [['in','project',true],['in','mm',false],['mm','in',true],['mm','project',false]]){
   await choose('project-unit',display);await choose('output-unit',output);
   await click('code');const nc=await page.locator('#modalbody pre').innerText();
   assert.match(nc,isInch?/\bG20\b/:/\bG21\b/);
   assert.doesNotMatch(nc,isInch?/\bG21\b/:/\bG20\b/);
   if(isInch){assert.match(nc,/\bF50(?:\.0+)?\b/);if(imperial)assert.equal(nc,imperial);imperial=nc;}
   else{assert.match(nc,/\bF1270(?:\.0+)?\b/);if(metric)assert.equal(nc,metric);metric=nc;}
   await click('close');
  }
  await choose('project-unit','in');
  const downloaded=(await download('export')).toString('utf8');
  assert.equal(downloaded.replaceAll('\r','').trim(),imperial.replaceAll('\r','').trim());
  for(const lang of ['pt','es','de','it','fr','ru','tr','en']){
   await choose('app-language',lang);
   for(const post of ['mach3','grbl','linuxcnc']){
    await choose('post-processor',post);
    assert.match(await by('post-processor-modes').innerText(),/G20/);
    const note=await by('post-processor-note').innerText();
    assert.match(note,post==='linuxcnc'?/0\.00039370 in/:/in\/min/);
    assert.doesNotMatch(note,/mm\/|мм\/|in in\/min/);
   }
  }
  await choose('post-processor','ddcs41');await click('code');
  assert.match(await by('output-unit-note').textContent(),/millimeters/);
  assert.equal(await by('modal').isVisible(),false);
  await choose('output-unit','mm');await click('code');
  assert.match(await page.locator('#modalbody pre').innerText(),/\bG21\b/);await click('close');
  await choose('post-processor','ddcs31');await choose('output-unit','in');
  assert.match(await by('output-unit-note').innerText(),/F mm\/min/);
  await click('code');
  assert.match(await page.locator('#modalbody pre').innerText(),/\bG20\b[\s\S]*\bF1270\b/);await click('close');
  await choose('post-processor','estlcam');
  assert.equal(await by('estlcam-inch-confirm').isVisible(),true);
  await click('code');assert.equal(await by('modal').isVisible(),false);
  await by('estlcam-inch-confirm').check();await click('code');
  const est=await page.locator('#modalbody pre').innerText();
  assert.match(est,/IN \/ IN\/MIN[\s\S]*\bF50\b/);assert.doesNotMatch(est,/^G2[01]\b/m);await click('close');
  await choose('output-unit','mm');await choose('output-unit','in');
  assert.equal(await by('estlcam-inch-confirm').isChecked(),false);
  console.log('PASS: DDCS 3.1 metric F, explicit Estlcam units and confirmation reset.');
  await choose('post-processor','mach3');
  await click('custom-post-library');
  const dialog=by('ofpost-editor'),action=k=>dialog.locator('[data-action="'+k+'"]').click();
  const sample=dialog.locator('[data-nc=current]');
  for(const [name,metric,inch] of [['SINUMERIK','G710','G700'],['FANUC','G21','G20']]){
   const option=by('ofpost-list').locator('option[value^="custom-"]').filter({hasText:name}).first();
   await choose('ofpost-list',await option.getAttribute('value'));
   await action('duplicate');
   assert.equal(await by('ofpost-output-unit').locator('option[value=in]').isDisabled(),true);
   await dialog.locator('[data-post-unit=inch]').check();
   await choose('ofpost-sample','arcs');
   await page.waitForFunction(code=>document.querySelector('[data-nc=current]').innerText.includes(code),inch);
   assert.match(await sample.innerText(),name==='FANUC'?/I-0\./:/CR=0\./);
   await choose('ofpost-output-unit','mm');
   await page.waitForFunction(code=>document.querySelector('[data-nc=current]').innerText.includes(code),metric);
   await action('save');
   await page.waitForFunction(()=>document.getElementById('ofpost-list').value.startsWith('custom-'));
  }
  const profileId=await by('ofpost-list').inputValue();await action('done');
  await choose('post-processor',profileId);await click('code');
  const fanuc=await page.locator('#modalbody pre').innerText();
  assert.match(fanuc,/\bG20\b[\s\S]*G43[\s\S]*\bF50\b/);await click('close');
  await choose('output-unit','mm');
  console.log('PASS: imperial FANUC and SINUMERIK profiles, actual operation and paired previews.');
  await choose('post-processor','mach3');
  console.log('PASS: mixed project / NC units, fractional tool, real download and blocked unsupported output.');
  await click('configuration-new');await by('configuration-name').fill('Setup 2');await click('configuration-confirm');
  await page.waitForSelector('.configuration-row:nth-child(2)');
  assert.equal(await by('project-unit').inputValue(),'in');
  await choose('project-unit','mm');await page.locator('.configuration-select').first().click();
  await page.waitForSelector('.configuration-row[data-active=true] + #configuration-content .operation-node');
  assert.equal(await by('project-unit').inputValue(),'mm');
  await choose('project-unit','in');
  const buffer=await download('ribbon-project-save'),doc=JSON.parse(buffer.toString('utf8'));
  assert.deepEqual(doc.units,{display:'in',output:'mm'});
  assert.equal(doc.configurations.length,2);
  assert.ok(doc.configurations.every(s=>!s.state.units));
  await click('project-tab-new');await waitValue('project-unit','mm');
  await page.locator('.project-tab-select').first().click();await waitValue('project-unit','in');
  assert.equal(await by('output-unit').inputValue(),'mm');
  await page.reload();await click('startup-continue');
  await by('project-file').setInputFiles({name:'Units.ofcam',mimeType:'application/json',buffer});
  await waitValue('project-unit','in');assert.equal(await by('output-unit').inputValue(),'mm');
  assert.equal(await page.locator('.configuration-select').count(),2);
  console.log('PASS: shared unit between setups, independent tabs, .ofcam file save/reopen.');
  await page.locator('.header-settings-button').click();
  await choose('default-unit','in');await click('project-tab-new');
  await waitValue('project-unit','in');
  await page.reload();await click('startup-continue');await waitValue('project-unit','in');
  const stl=Buffer.from('solid unit\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 2 1 0\nvertex 0 1 0.25\nendloop\nendfacet\nendsolid unit');
  await by('file').setInputFiles({name:'inches.stl',mimeType:'application/octet-stream',buffer:stl});
  await choose('stl-source-unit','in');
  assert.match(await page.locator('.obj-import-dialog p').innerText(),/50\.8 × 25\.4 × 6\.35 mm/);
  await page.locator('.obj-import-dialog .primary').click();
  await page.waitForFunction(()=>document.querySelector('#viewport-stl-dimensions').textContent.includes('2 × 1 × 0.25'));
  const scaled=JSON.parse((await download('ribbon-project-save')).toString('utf8'));
  assert.deepEqual(scaled.model.size,[50.8,25.4,6.35]);assert.equal(scaled.source.stlUnit,'in');
  delete doc.units;
  await by('project-file').setInputFiles({name:'legacy.ofcam',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
  await waitValue('project-unit','mm');
  assert.equal(await by('output-unit').inputValue(),'project');
  assert.deepEqual(errors,[]);
  console.log('PASS: default persistence, STL physical preview, metric legacy project under imperial defaults.');
 }finally{await browser.close();server?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
