// Run after npm run build and npm run portable. All HTTP traffic stays on loopback.
// node tests/browser/boot-browser.cjs <portable output directory>
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const output=path.resolve(process.argv[2]),site=path.resolve(__dirname,'../../site');
const files=['photo-contrast-worker.js','vendor/opencv-4.10.0/opencv.js'];
const source=fs.readFileSync(path.join(site,'index.html'),'utf8');
const split=source.indexOf('<script type="text/plain" id="vector-worker-source">');
assert.ok(split>0);
const scripts=new Map([...files,...fs.readdirSync(site).filter(name=>/^language-[a-z]{2}\.js$/.test(name))]
 .map(file=>[file,path.join(site,file)]));
const requests=[],errors=[];
let release;
const server=http.createServer((req,res)=>{
 const name=req.url.slice(1).split('?')[0],language=/^language-[a-z]{2}\.js$/.test(name);
 if(!language)requests.push(name);
 const script=scripts.get(name);
 if(script){
  res.writeHead(200,{'Content-Type':'text/javascript'});
  return fs.createReadStream(script).pipe(res);
 }
 if(!['slow','fail','normal'].includes(name)){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
 if(name==='normal')return res.end(source);
 // The page policy would stop the failure that this test injects.
 const start=source.slice(0,split);
 res.write(name==='fail'?start.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,''):start);
 if(name==='fail')return res.end('<dialog id="cam-startup"></dialog><script>document.querySelector("#cam-startup").showModal();throw new Error("test startup failure")</script></body></html>');
 // Keep the actual initial layout and styles in the browser without the CAM bundle.
 release=()=>res.end(source.slice(split));
});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const root='http://127.0.0.1:'+server.address().port+'/';
  const page=await browser.newPage({locale:'en-US',viewport:{width:1366,height:768}});
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.addInitScript(()=>{
   delete window.showOpenFilePicker;delete window.showSaveFilePicker;
   window.framesSeen={old:0,loading:0};
   const observe=()=>{
    const old=document.querySelector('main .intro h1');
    if(old&&getComputedStyle(old).visibility==='visible')framesSeen.old++;
    if(document.querySelector('#cam-boot'))framesSeen.loading++;
    if(!document.body?.classList.contains('cad-app'))requestAnimationFrame(observe);
   };
   requestAnimationFrame(observe);
  });
  const by=id=>page.locator('#'+id),ready=async()=>{
   await page.locator('body.cad-app .ribbon').waitFor();
   await by('cam-boot').waitFor({state:'detached'});
   assert.equal(await page.evaluate(()=>framesSeen.old),0);
   assert.ok(await page.evaluate(()=>document.querySelector('.viewport canvas').width>0));
  };
  for(const lang of ['en','pt','de','it','fr','es']){
   if(lang!=='en')await page.evaluate(l=>localStorage.setItem('oficina-cam.language.v1',l),lang);
   await page.goto(root+'slow',{waitUntil:'commit'});
   await by('cam-boot').waitFor();
   await page.locator('main .intro h1').waitFor({state:'attached'});
   assert.equal(await page.locator('main .intro h1').isVisible(),false);
   assert.equal(await by('cam-boot').getAttribute('lang'),lang);
   assert.ok(await page.getByRole('progressbar').isVisible());
   assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'),null);
   const message=await by('boot-message').textContent();
   assert.match(message,{en:/Loading/,pt:/Carregando/,es:/Cargando/,de:/wird geladen/,it:/Caricamento/,fr:/Chargement/}[lang]);
   if(lang==='pt')await page.screenshot({path:path.join(output,'Abertura.png')});
   release();await ready();
   assert.equal(await by('startup-language').inputValue(),lang);
   assert.equal(await page.evaluate(()=>document.activeElement.id),'startup-continue');
   console.log(lang,message,await page.evaluate(()=>framesSeen));
  }
  await by('startup-continue').click();
  await page.evaluate(()=>localStorage.setItem('oficina-cam.startup-hidden.v1','true'));
  await page.goto(root+'normal');await ready();
  assert.equal(await by('cam-startup').count(),0);
  const picker=page.waitForEvent('filechooser');
  await by('ribbon-model').click();await (await picker).setFiles(path.join(__dirname,'../fixtures/retrato.jpg'));
  await by('vector-tab').click();await by('relief-width').fill('50');
  await by('vector-mode').selectOption('photo');
  await page.locator('#vector-visual[aria-busy="false"]').waitFor();
  assert.deepEqual(requests.filter(n=>files.includes(n)),[]);
  await by('vector-method').selectOption('local');
  // Use the same contrast window as the offline OpenCV regression.
  await by('vector-grid').selectOption('128');await by('vector-min-area').fill('0.5');
  await by('vector-window').fill('7.5');
  await page.waitForFunction(()=>document.getElementById('vector-method').value==='local'&&
   document.getElementById('vector-visual').getAttribute('aria-busy')==='false'&&
   !document.getElementById('relief-accept').disabled&&/36 contornos/.test(document.getElementById('relief-size').textContent)).catch(async error=>{
    console.error('Local contrast',JSON.stringify({requests,errors,size:await by('relief-size').textContent(),
     warning:await by('vector-warning').textContent()}));
    throw error;
   });
  assert.deepEqual(requests.filter(n=>files.includes(n)),files);
  console.log('Web: no OpenCV until local contrast, then one request per file.',await by('relief-size').innerText());
  await by('relief-cancel').click();
  await page.goto(root+'fail');await by('cam-boot').locator('button').waitFor();
  assert.equal(await page.locator('main .intro h1').isVisible(),false);
  assert.match(await by('boot-message').textContent(),/No se pudo/);
  assert.deepEqual(errors,['test startup failure']);
  await page.route(root+'fail',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:source}));
  await by('cam-boot').locator('button').click();
  await ready();
  await page.context().setOffline(true);
  const url=pathToFileURL(path.join(output,'Oficina-CAM.html')).href;
  await page.goto(url);await ready();
  await page.evaluate(()=>localStorage.setItem('oficina-cam.startup-hidden.v1','true'));
  await page.reload();await ready();
  assert.equal(await by('cam-startup').count(),0);
  assert.deepEqual(errors,['test startup failure']);
  console.log('PASS: delayed loading, keyboard focus, saved languages, optional dialog, failure/retry, offline portable and reload.');
 } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
