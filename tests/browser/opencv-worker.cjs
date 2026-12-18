// Verify the modular worker under the same script policy as the desktop app.
const {chromium}=require('playwright-core'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const {runtimeBytes}=await import('../../scripts/build/sources.mjs');
 const paths=['/photo-contrast-worker.js','/vendor/opencv-4.10.0/opencv.js','/photo-local-contrast.js'];
 const csp=JSON.parse(fs.readFileSync(path.join(__dirname,'../../src-tauri/tauri.conf.json'),'utf8')).app.security.csp;
 const srv=http.createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',csp);
  if(req.url==='/favicon.ico'){res.writeHead(204).end();return;}
  if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>OpenCV offline test</title>');return;}
  if(!paths.includes(req.url)){res.writeHead(404).end();return;}
  res.setHeader('Content-Type','application/javascript');res.end(runtimeBytes(req.url.slice(1)));
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER});const page=await browser.newPage();page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320));});
  await page.goto('http://127.0.0.1:'+srv.address().port+'/');
  const result=await page.evaluate(async()=>{
   const {photoContrastSession,localInkRaster}=await import('./photo-local-contrast.js');
   let notify;
   const session=photoContrastSession(document,()=>notify());
   async function run(raster){
    const ready=new Promise(ok=>notify=ok);
    const immediate=session.get(raster,4,7.5,10);
    if(!immediate)await Promise.race([ready,new Promise((_,fail)=>setTimeout(()=>fail(Error('Worker timeout')),15000))]);
    return localInkRaster(raster,session.get(raster,4,7.5,10),7,1).tones;
   }
   try{
    const alpha=Uint8Array.from({length:64*64},(_,i)=>i%64<18?0:i%64===18?120:255);
    const tones=Uint8Array.from(alpha,(_,i)=>i%64>29&&i%64<33?42:180),other=tones.map((x,i)=>alpha[i]?x:0);
    const a=await run({width:64,height:64,tones,alpha}),b=await run({width:64,height:64,tones:other,alpha});
    return {same:a.every((x,i)=>!alpha[i]||b[i]===x),uniform:a[25*64+20],mark:a[25*64+30],alphaIntact:alpha[18]===120};
   }finally{session.close();}
  });
  assert.ok(result.same&&result.uniform>128&&result.mark<128&&result.alphaIntact,JSON.stringify(result));console.log('PASS modular OpenCV worker, desktop CSP, local contrast and transparent RGB isolation.');
 }finally{await browser?.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
