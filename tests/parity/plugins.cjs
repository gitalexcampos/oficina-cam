// @ts-check
// F0 only. Match tests/browser/plugin-ui-browser.cjs with a fresh context per viewport.
// The repository fixture is reviewed, then cancelled. No plugin or trust record may be installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const root = join(__dirname,'../..');
const site = join(root,'site');
const out = join(root,'artifacts/131/plugins');
const origin = 'https://oficina.invalid';
const baseline = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const report = {
 baseline,origin,host:'Windows / Microsoft Edge headless',scale:1,locale:'pt-BR',
 source:'site/index.html',assets:{},cases:[],browser:'',playwright:require('playwright-core/package.json').version
};
function asset(name) {
 const bytes = fs.readFileSync(join(site,name));
 const sha256 = hash(bytes);
 if (report.assets[name]) assert.equal(report.assets[name],sha256);
 report.assets[name] = sha256;
 return bytes;
}
async function audit(browser,fixture,width,height,touch){
 const key = (touch?'tablet':'classic')+'-'+width+'x'+height;
 const trace = {key,width,height,touch,shots:[],blocked:0,foreign:0,errors:0,workers:[]};
 const context = await browser.newContext({
  viewport:{width,height},locale:report.locale,deviceScaleFactor:report.scale,hasTouch:touch,serviceWorkers:'block'
 });
 try{
  await context.route('**/*',route=>{
   const url = new URL(route.request().url());
   if(url.origin===origin){
    if(url.pathname==='/') return route.fulfill({body:asset('index.html'),contentType:'text/html; charset=utf-8'});
    if(/^\/plugin-[a-z0-9-]+\.js$/.test(url.pathname)){
     return route.fulfill({body:asset(url.pathname.slice(1)),contentType:'text/javascript'});
    }
   }else trace.foreign++;
   trace.blocked++;
   return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12500);
  page.on('pageerror',()=>trace.errors++);
  page.on('worker',w=>trace.workers.push(new URL(w.url()).pathname.split('/').pop()));
  await page.addInitScript(()=>{
   localStorage.setItem('oficina-cam.language.v1','pt');
  });
  const by = selector=>page.locator(selector);
  const hit = selector=>touch?by(selector).tap():by(selector).click();
  const review = by('.plugin-settings .plugin-review');
  const status = by('#plugin-status');
  const idle = ()=>by('.plugin-settings:not([aria-busy]) #plugin-choose').waitFor();
  async function choose(selector,name,data){
   const [chooser] = await Promise.all([page.waitForEvent('filechooser'),hit(selector)]);
   await chooser.setFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(data)});
   await idle();
  }
  async function snapshot(){
   return page.evaluate(async()=>{
    const {installedPlugins} = await import('./plugin-service.js');
    const {safe,records,publishers,generation,directory} = await installedPlugins().snapshot();
    return {safe,records:records.length,publishers:publishers.length,generation,directory:!!directory};
   });
  }
  async function capture(state){
   await idle();
   await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   });
   const observed = await page.evaluate(()=>{
    const panel = document.querySelector('#panel-plugins');
    const controls = [...panel.querySelectorAll('button,input,[role=status],summary')].map(el=>{
     const {x,y,width,height} = el.getBoundingClientRect();
     const style = getComputedStyle(el);
     const visible = width>0 && height>0 && style.visibility==='visible';
     const hit = document.elementFromPoint(x+width/2,y+height/2);
     return {
      key:el.id||el.dataset.action,role:el.getAttribute('role')||el.localName,type:el.type,accept:el.accept,
      label:el.getAttribute('aria-label')||el.labels?.[0]?.innerText||el.innerText,
      checked:el.checked,disabled:el.disabled,visible,centerHit:visible&&!!hit&&el.contains(hit),
      box:[x,y,width,height],font:style.font,overflow:visible&&el.scrollWidth>el.clientWidth+1
     };
    });
    return {
     size:[innerWidth,innerHeight],dpr:devicePixelRatio,language:document.documentElement.lang,
     tablet:document.body.classList.contains('tablet'),touchPoints:navigator.maxTouchPoints,online:navigator.onLine,
     dock:document.body.dataset.dock,focus:document.activeElement?.id||document.activeElement?.tagName,
     overflow:panel.scrollWidth>panel.clientWidth+1,controls
    };
   });
   assert.deepEqual(observed.size,[width,height]);
   assert.equal(observed.dpr,1);
   assert.equal(observed.language,'pt');
   assert.equal(observed.tablet,touch);
   assert.equal(observed.touchPoints>0,touch);
   const library = await snapshot();
   assert.equal(library.records+library.publishers,0);
   assert.equal(library.directory,false);
   const file = key+'-'+state+'.png';
   const image = await page.screenshot({path:join(out,file),animations:'disabled'});
   assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],observed.size);
   const aria = await by('#panel-plugins').ariaSnapshot();
   trace.shots.push({state,file,sha256:hash(image),library,aria,...observed});
   console.log(key,state);
  }
  await page.goto(origin);
  await by('#cam-boot').waitFor({state:'detached'});
  await hit('#startup-continue');
  if(touch) await hit('.touch-more>.touch-trigger');
  await hit('#app-settings-button');
  await hit('#tab-plugins');
  await idle();
  assert.equal(await by('#tab-plugins').getAttribute('aria-selected'),'true');
  assert.equal(await status.getAttribute('aria-live'),'polite');
  assert.equal(await by('#plugin-file').getAttribute('accept'),'.ofplugin');
  assert.equal(await by('#plugin-safe').isChecked(),false);
  assert.ok(await by('#plugin-browse').isEnabled());
  await capture('01-empty');
  await hit('#plugin-safe');
  await by('#plugin-safe:checked').waitFor();
  await capture('02-safe');
  assert.equal((await snapshot()).safe,true);
  await hit('#plugin-safe');
  await by('#plugin-safe:not(:checked)').waitFor();
  await idle();
  const initial = await snapshot();
  assert.equal(initial.safe,false);
  await context.setOffline(true);
  await by('#plugin-browse:disabled').waitFor();
  assert.match(await by('#plugin-feedback').innerText(),/Conecte-se/);
  await capture('03-offline');
  await context.setOffline(false);
  await by('#plugin-browse:enabled').waitFor();
  assert.equal(await by('#plugin-feedback').count(),0);
  for(const [state,name,bytes,error] of [
   ['04-extension','invalid.txt','{}','format'],
   ['05-empty-file','empty.ofplugin','', 'limit'],
   ['06-encoding','bad.ofplugin',Buffer.from([0xff]),'format']
  ]){
   await choose('#plugin-choose',name,bytes);
   assert.equal(await status.getAttribute('data-kind'),'error');
   assert.ok((await status.textContent()).endsWith(error));
   assert.equal(await review.count(),0);
   assert.deepEqual(await snapshot(),initial);
   await capture(state);
  }
  const raw = fixture().pack();
  await choose('#plugin-choose','example.ofplugin',raw);
  await by('#plugin-install:disabled').waitFor();
  assert.equal(await review.getAttribute('data-trust'),'external');
  assert.equal(await by('#plugin-key-file').getAttribute('accept'),'.pem,.txt,.sha256');
  await by('#plugin-install').scrollIntoViewIfNeeded();
  await capture('07-review');
  await choose('#plugin-key-choose','invalid.txt','invalid');
  await by('#plugin-install:enabled').waitFor();
  await capture('08-selection');
  // publisherProof rejects this malformed input before the install service is called.
  await hit('#plugin-install');
  await by('#plugin-status[data-kind=error]').waitFor();
  assert.match(await status.innerText(),/inválido ou não corresponde/);
  await status.scrollIntoViewIfNeeded();
  await capture('09-rejected');
  await hit('.plugin-review [data-action=cancel]');
  await review.waitFor({state:'detached'});
  await capture('10-cancel');
  await choose('#plugin-choose','example.ofplugin',raw);
  await by('#plugin-install:disabled').waitFor();
  assert.equal(await by('#plugin-key-name').textContent(),'');
  await hit('.plugin-review [data-action=cancel]');
  await hit('#close-inspector');
  await by('#panel-plugins').waitFor({state:'hidden'});
  assert.deepEqual(await snapshot(),initial);
  assert.equal(await page.evaluate(()=>globalThis.ofpluginInstallExecuted),undefined);
  assert.equal(trace.errors,0);
  assert.ok(trace.workers.includes('plugin-verifier-worker.js'));
  assert.equal(trace.workers.filter(s=>/^plugin-(object-)?worker\.js$/.test(s)).length,0);
  assert.equal(context.pages().length,1);
  report.cases.push(trace);
 }finally{
  await context.close();
 }
}
(async()=>{
 const {fixture} = await import('../helpers/plugin-fixture.mjs');
 execFileSync('git',['diff','--quiet',baseline,'--','src','scripts/build','tests/helpers/plugin-fixture.mjs'],{cwd:root});
 fs.mkdirSync(out,{recursive:true});
 const browser = await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER,
  args:['--enable-unsafe-swiftshader','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{
  report.browser = browser.version();
  await audit(browser,fixture,1440,900,false);
  await audit(browser,fixture,1024,768,true);
  await audit(browser,fixture,768,1024,true);
  assert.ok(!report.assets['plugin-runtime.js']);
  fs.writeFileSync(join(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report.browser,report.cases.map(c=>[c.key,c.shots.length,c.blocked,c.foreign]));
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
