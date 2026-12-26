// Run with node tests/browser/plugin-installer-browser.cjs after npm run build.
// All browser traffic stays inside the local HTTPS fixture.
const assert=require('node:assert/strict');
const {createPublicKey}=require('node:crypto');
const {join}=require('node:path');
const {chromium}=require('playwright-core');

(async()=>{
 const {fixture,id,publisher}=await import('../helpers/plugin-fixture.mjs');
 const author=fixture(),other=fixture(),first=author.pack();
 const second=author.pack('1.0.0',m=>{m.id=publisher+'.second';m.name='Second';});
 const update=author.pack('2.0.0',m=>{
  Object.assign(m.actions[0],{optional:true,scopes:['network.https'],origins:['https://example.org']});
 });
 const forged=other.pack('3.0.0');
 // Simulate the publisher's separate SPKI download using the fixture's public key.
 const pem=createPublicKey({key:Buffer.from(JSON.parse(first).publicKey,'base64'),format:'der',type:'spki'})
  .export({type:'spki',format:'pem'});
 const site=join(__dirname,'../../site'),origin='https://oficina.invalid';
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1100,height:800}});
  const errors=[],guests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('worker',worker=>{
   if(/\/plugin-(?:object-)?worker\.js$/.test(worker.url()))guests.push(worker.url());
  });
  await page.route('**/*',route=>{
   const {origin:from,pathname}=new URL(route.request().url());
   if(from!==origin)return route.abort();
   if(pathname==='/')return route.fulfill({path:join(site,'index.html'),contentType:'text/html; charset=utf-8'});
   if(/^\/plugin-[a-z0-9-]+\.js$/.test(pathname))return route.fulfill({path:join(site,pathname.slice(1)),contentType:'text/javascript'});
   return route.abort();
  });
  await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.startup-hidden.v1','true');
   localStorage.setItem('oficina-cam.language.v1','en');
  });
  const by=name=>page.locator('#'+name),install=by('plugin-install'),key=by('plugin-key-file');
  const review=page.locator('.plugin-settings .plugin-review');
  const file=(name,data)=>({name,mimeType:'application/octet-stream',buffer:Buffer.from(data)});
  const snapshot=()=>page.evaluate(async()=>{
   const {installedPlugins}=await import('./plugin-service.js');
   return installedPlugins().snapshot();
  });
  async function open(){
   await page.goto(origin);
   await by('cam-boot').waitFor({state:'detached'});
   await by('app-settings-button').click();
   await by('tab-plugins').click();
   await by('plugin-file').waitFor({state:'attached'});
  }
  async function select(raw){
   await by('plugin-file').setInputFiles(file('local.ofplugin',raw));
   await install.waitFor();
  }
  async function evidence(name,data){
   await key.setInputFiles(file(name,data));
   await page.locator('#plugin-install:enabled').waitFor();
  }
  async function commit(){
   await install.click();
   await review.waitFor({state:'detached'});
   return snapshot();
  }

  await open();
  const empty=await snapshot();
  assert.equal(empty.publishers.length,0);
  assert.equal(empty.records.length,0);
  await select(first);
  assert.equal(await review.getAttribute('data-trust'),'external');
  assert.ok(await install.isDisabled());
  assert.equal(await review.locator('input[type=text]').count(),0);
  await evidence('fingerprint.txt',author.pin);
  await review.locator('[data-action=cancel]').click();
  await review.waitFor({state:'detached'});
  assert.deepEqual(await snapshot(),empty);

  await select(first);
  assert.ok(await install.isDisabled(),'cancelled evidence must not carry over');
  await evidence('fingerprint.txt',other.pin);
  await install.click();
  await page.locator('#plugin-status[data-kind=error]').waitFor();
  assert.deepEqual(await snapshot(),empty);
  await evidence('author.pem',pem);
  const accepted=await commit();
  assert.deepEqual(accepted.publishers,[{id:publisher,fingerprint:author.pin,revoked:false}]);
  assert.deepEqual(accepted.records.map(r=>r.id),[id]);

  // A fresh page must recover the pin from storage, even for a different package.
  await open();
  await select(second);
  assert.equal(await key.count(),0);
  assert.ok(await install.isEnabled());
  const known=await commit();
  assert.deepEqual(known.publishers,accepted.publishers);
  assert.deepEqual(known.records.map(r=>r.id).sort(),[id,publisher+'.second'].sort());

  await select(update);
  const access=by('plugin-access-confirm');
  assert.equal(await key.count(),0);
  assert.ok(await install.isDisabled());
  assert.ok(!await access.isChecked());
  await access.check();
  const updated=await commit();
  assert.equal(updated.records.find(r=>r.id===id).manifest.version,'2.0.0');

  // A valid signature by another key cannot supersede the pinned publisher.
  await by('plugin-file').setInputFiles(file('update.ofplugin',forged));
  await page.locator('#plugin-status[data-kind=error]').waitFor();
  assert.equal(await install.count(),0);
  assert.deepEqual(await snapshot(),updated);
  assert.equal(await page.evaluate(()=>globalThis.ofpluginInstallExecuted),undefined);
  assert.deepEqual(guests,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS: installer cancellation, key mismatch, SPKI retry, persisted publisher, access review and forged update');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
