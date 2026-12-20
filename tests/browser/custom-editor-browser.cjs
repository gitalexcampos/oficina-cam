// Run from the repository root with CAM_BROWSER and playwright-core.
// Exercise the actual editor modules, native styling, storage, downloads and
// offline G-code preview independently from onboarding or project selection.
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {genericProfile}=await import('../../src/postprocessors/custom-profiles.js');
 const server=createDevServer().listen(0,'127.0.0.1');
 await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.route(base+'editor',route=>route.fulfill({contentType:'text/html',body:
   '<!doctype html><html><head><link rel="stylesheet" href="style.css"><link rel="stylesheet" href="workspace.css">'+
   '<link rel="stylesheet" href="custom-editor.css"></head><body class="cad-app"></body></html>'}));
  await page.goto(base+'editor');
  await page.evaluate(async()=>{
   window.openP=(await import('./custom-editor.js')).openCustomEditor;
   window.openP({language:'pt'});
  });
  const $=s=>page.locator(s),action=s=>$('[data-action="'+s+'"]'),field=s=>$('[data-field="'+s+'"]');
  const tab=key=>$('#ofpost-tab-'+key).click();
  const valid=async()=>assert.equal(await $('pre[data-nc="current"].pe-error').count(),0,await $('pre[data-nc="current"]').textContent());
  await valid();
  const all=new Set();
  for(const key of ['general','moves','axes','tools','power','coordinates','format','sequences','preview']){
   await tab(key);
   const fields=await $('[data-field]').evaluateAll(els=>els.map(n=>n.dataset.field.replace(/^\?/,'')));
   for(const f of fields)all.add(f);
   assert(await $('.pe-content').evaluate(el=>el.scrollWidth===el.clientWidth));
  }
  const p=genericProfile();
  for(const key of Object.keys(p))if(!['offsets','templates'].includes(key))assert(all.has(key),key);
  for(const key in p.templates)assert(all.has('@'+key),key);
  for(const key of [...p.offsets.split(' '),'G59.1','G59.2','G59.3'])assert(all.has(key),key);

  await tab('moves');
  await field('arcMode').selectOption('radius');
  await $('#ofpost-sample').selectOption('arcs');
  await valid();
  assert.match(await $('pre[data-nc="current"]').innerText(),/G3 [^\n]*R\d/);
  await field('@linear').fill('G1 X{x} Y{y} Z{z} F{unknown}');
  assert.match(await $('pre[data-nc="current"]').innerText(),/unknown/);
  await field('@linear').fill('G1 X{x} Y{y} Z{z} F');
  await action('variables').click();
  await action('insert-feed').click();
  assert.match(await field('@linear').inputValue(),/F\{feed\}/);
  await action('variables').click();await valid();
  await tab('preview');
  assert.match(await $('pre[data-nc="before"]').innerText(),/G3 [^\n]*I-?\d/);
  assert.match(await $('pre[data-nc="current"]').innerText(),/G3 [^\n]*R\d/);
  await tab('general');
  await field('name').fill('Teste customizado');
  await action('save').click();
  const id=await $('#ofpost-list').inputValue();
  assert.match(id,/^custom-/);
  await action('duplicate').click();
  await action('save').click();
  assert.notEqual(await $('#ofpost-list').inputValue(),id);
  await action('delete').click();
  assert.equal(await $('#ofpost-list').inputValue(),id);
  const [download]=await Promise.all([page.waitForEvent('download'),action('export').click()]);
  assert.match(download.suggestedFilename(),/\.ofpost$/);
  const raw=readFileSync(await download.path(),'utf8');
  assert.equal(JSON.parse(raw).profile.name,'Teste customizado');
  await field('version').fill('1.1');
  await action('save').click();
  assert.notEqual(await $('#ofpost-list').inputValue(),id);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{window.openP({language:'pt'});});
  assert.equal(await field('version').inputValue(),'1.1');
  await $('input[type=file]').setInputFiles({name:'invalid.ofpost',mimeType:'application/json',buffer:Buffer.from('{"format":"INVALID"}')});
  await $('.pe-note[data-kind=error]').waitFor();
  assert.equal(await field('version').inputValue(),'1.1');
  await action('new').click();
  await field('?indexed').check();await field('?simultaneous').check();
  await $('#ofpost-sample').selectOption('indexed');await valid();
  assert.match(await $('pre[data-nc="current"]').innerText(),/A90/);
  await $('#ofpost-sample').selectOption('simultaneous');await valid();
  assert.match(await $('pre[data-nc="current"]').innerText(),/G93/);
  for(const path of ['fanuc-0i-mf-plus','sinumerik-828d']){
   const filename='examples/postprocessors/'+path+'.ofpost';
   const {profile}=JSON.parse(readFileSync(filename,'utf8'));
   // Recreate each example through visible fields before exercising import.
   // The example is used only as an assertion and source of input values.
   await action('new').click();
   for(const key of ['general','moves','axes','tools','power','coordinates','format','sequences']){
    await tab(key);
    for(const input of await $('[data-field]').all()){
     const token=await input.getAttribute('data-field'),name=token.replace(/^[@?]/,'');
     if(token.startsWith('?')){
      const checked=name.startsWith('G')?profile.offsets.split(' ').includes(name):profile[name];
      if(await input.isChecked()!==checked)await input.setChecked(checked);
     }else{
      const value=String(token.startsWith('@')?profile.templates[name]:profile[name]);
      if(await input.inputValue()===value)continue;
      if(await input.evaluate(el=>el.tagName==='SELECT'))await input.selectOption(value);
      else await input.fill(value);
     }
    }
   }
   await valid();
   const [example]=await Promise.all([page.waitForEvent('download'),action('export').click()]);
   assert.deepEqual(JSON.parse(readFileSync(await example.path(),'utf8')).profile,profile);
   await action('new').click();
   await $('input[type=file]').setInputFiles(filename);
   await page.waitForFunction(name=>document.querySelector('[data-field=name]').value===name,profile.name);
   for(const kind of ['linear','arcs','tools','origins']){
    await $('#ofpost-sample').selectOption(kind);await valid();
   }
  }
  await $('#ofpost-list').selectOption('mach3');
  await valid();
  await tab('general');
  for(const [width,height] of [[1024,768],[768,900],[420,650]]){
   await page.setViewportSize({width,height});
   assert(await $('.ofpost-editor').evaluate(el=>el.scrollWidth===el.clientWidth));
  }
  await page.keyboard.press('Escape');
  assert.equal(await $('.ofpost-editor[open]').count(),0);
  const titles=new Set();
  for(const lang of ['en','es','pt','de','fr','it','ru']){
   await page.evaluate(language=>{window.openP({language});},lang);
   titles.add(await $('#pe-title').innerText());
   await page.keyboard.press('Escape');
  }
  assert.equal(titles.size,7);
  assert.deepEqual(errors,[]);
  console.log('PASS: post editor, all fields, comparison, storage, creating both demos via the editor, download, import and seven locales.');
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
