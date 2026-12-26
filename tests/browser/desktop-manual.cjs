// Optional desktop smoke test. Run after desktop:prepare and generation of
// release assets with CAM_BROWSER and playwright-core as in manual-browser.cjs.
// node tests/browser/desktop-manual.cjs desktop-dist release-assets
// Only the native transport is mocked. Every request is served from local files.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const base=path.resolve(process.argv[2]||'desktop-dist'),release=path.resolve(process.argv[3]||'release-assets');
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--disable-background-networking']});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1440,height:920}});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')console.log('console:',msg.text().slice(0,200))});
  const csp=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../src-tauri/tauri.conf.json'))).app.security.csp;
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!=='https://tauri.localhost'){errors.push(u.href);return route.abort();}
   const name=path.basename(u.pathname);
   if(name==='index.html')return route.fulfill({headers:{'content-security-policy':csp},contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><a href="https://app.oficinacam.com/manual-en.html" id="documentation">Help</a><script type="module" src="fixture.js"></script>'});
   if(name==='fixture.js')return route.fulfill({contentType:'application/javascript',body:`
    import {installDesktopLinks} from './desktop-ui.js';
    import {setLanguage} from './i18n.js';
    window.opened=[];setLanguage('pt',{persist:false});
    installDesktopLinks({
     openExternal:async url=>window.opened.push(url),
     prepareManual:async language=>language!=='pt'||window.readyPT===true,
     readManual:async language=>(await fetch('./cached-'+language+'.html')).text()
    });window.ok=true;`});
   const file=name.startsWith('cached-')?path.join(release,name.replace('cached-','manual-')):path.join(base,name);
   if(!fs.existsSync(file)){errors.push(name);return route.abort();}
   return route.fulfill({path:file,headers:{'content-security-policy':csp}});
  });
  await page.goto('https://tauri.localhost/index.html');await page.waitForFunction(()=>window.ok);await page.click('#documentation');
  const viewer=page.frameLocator('iframe');
  await viewer.locator('html[lang=en] #inicio').waitFor();
  assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-same-origin allow-modals allow-downloads');
  await viewer.locator('a[data-chapter=maquinas]').click();await viewer.locator('#maquinas').waitFor();
  await viewer.locator('#open-search').click();await viewer.locator('#manual-search').fill('Machine');await viewer.locator('#search-results li a').first().waitFor();
  await viewer.locator('#search-results li a[href="#maquinas"]').first().click();
  await viewer.locator('#maquinas').waitFor();
  await page.evaluate(()=>{window.readyPT=true;window.dispatchEvent(new Event('online'))});
  await viewer.locator('html[lang=pt-BR] #maquinas').waitFor();
  for(const lang of ['fr','es','de','it','tr','pl','en']){
   await viewer.locator('#manual-language').selectOption(lang);await viewer.locator('html[lang='+lang+'] #maquinas').waitFor();
   await viewer.locator('#open-search').click();await viewer.locator('#manual-search').fill(await viewer.locator('#maquinas h1').textContent());await viewer.locator('#search-results li a[href="#maquinas"]').first().waitFor();
   await viewer.locator('#close-search').click();
   assert.equal(await viewer.locator('script').count(),0);
  }
  await viewer.locator('a[data-chapter=simulacao]').click();await viewer.locator('#simulacao').waitFor();
  await viewer.locator('.nav-footer a').click();
  assert.deepEqual(await page.evaluate(()=>window.opened),['https://github.com/gitalexcampos/oficina-cam']);
  await viewer.locator('.open-app').click();await page.locator('dialog').waitFor({state:'detached'});
  assert.equal(page.url(),'https://tauri.localhost/index.html');assert.deepEqual(errors,[]);
  console.log('PASS offline desktop CSP, sandbox, fallback, reconnect, 8 languages, chapter links and search, return to project');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
