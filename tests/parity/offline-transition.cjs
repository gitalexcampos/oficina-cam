// WEB-O02, two previously built editor binaries, one stable URL. No product edits.
// Run from an isolated checkout with the two reports and generated site already present.
'use strict';
const {chromium}=require('playwright-core');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createServer}=require('node:http');
const {once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.resolve(__dirname,'../..');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=(...p)=>fs.readFileSync(path.join(...p));
const site=path.join(root,'site');
const artifacts=path.join(root,'artifacts/131');
const out=path.join(artifacts,'offline-transition');
const sw='oficina-sw.js',binary='tool_web_bg.wasm',glue='tool_web.js';
const files=['scripts/build/offline-worker.js','scripts/build/web-install.mjs',
 'scripts/build/build-pages.mjs','src/ui/tablet-offline.js','src/ui/tablet.js'];
execFileSync('git',['diff','--quiet',sha,'--',...files],{cwd:root,windowsHide:true});
const worker=read(root,files[0]).toString(),source=read(site,sw).toString();
const initial=read(site,'index.html').toString();
function parse(text){
 const [,revision,version,json]=text.match(/^const revision="([a-f0-9]+)", buildVersion="([^"]+)", files=(.+);\n/);
 assert.equal(text.slice(text.indexOf('\n')+1),worker);
 assert.equal(revision,hash(json+worker));
 return {revision,version,files:JSON.parse(json)};
}
const base=parse(source);
assert.equal(base.revision,'c87dbef6f8ab1c6be287ea62424f63a99c60df48003a2f3c3d504dfc5573756a');
function input(id,folder){
 const d=path.join(artifacts,folder);
 const proof=JSON.parse(read(d,'report.json'));
 const wasm=read(d,binary),js=read(d,glue);
 assert.equal(proof.sha,sha);
 assert.equal(hash(wasm),proof.wasm);
 assert.equal(hash(js),proof.js);
 assert.ok(WebAssembly.validate(wasm));
 return {id,wasm,js,originReport:hash(read(d,'report.json'))};
}
const A=input('A','wasm-6fed859'),B=input('B','web-editor');
assert.equal(hash(A.wasm),'923decea03b5eb96fe72d426432afd66f412c79e63e5842ee736fc5a62c66101');
assert.notEqual(hash(A.wasm),hash(B.wasm));
const prefix=B.wasm.subarray(0,2*1024*1024);
assert.ok(prefix.length<B.wasm.length&&!prefix.equals(A.wasm.subarray(0,prefix.length)));
fs.mkdirSync(out,{recursive:true});
const run=fs.mkdtempSync(path.join(out,'run-'));
const fixture=path.join(run,'fixture'),profile=path.join(run,'profile');
const report={sha,worker:hash(worker),base:base.revision,packages:{},binary,glue,cut:{
 expected:B.wasm.length,prefix:prefix.length,hash:hash(prefix),flushed:0,received:0,destroyed:false},
 snapshots:[],restarts:[],errors:[],passed:false};
const persist=()=>fs.writeFileSync(path.join(run,'report.json'),JSON.stringify(report,null,2)+'\n');
function prepare(writeOfflineApp){
 const plugins=Object.keys(base.files).filter(n=>n.startsWith('plugin-'));
 const write=(name,bytes)=>{
  const dest=path.join(fixture,name);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,bytes);
 };
 for(const [name,digest] of Object.entries(base.files)){
  const bytes=read(site,name);
  assert.equal(hash(bytes),digest,name);
  write(name,bytes);
 }
 writeOfflineApp(fixture,plugins);
 assert.equal(read(fixture,sw).toString(),source);
 for(const pkg of [A,B]){
  const version=base.version+'-lab-'+pkg.id;
  const tag='name="application-version" content="'+base.version+'"';
  const html=Buffer.from(initial.replace(tag,'name="application-version" content="'+version+'"'));
  write('index.html',html);
  write(binary,pkg.wasm);
  write(glue,pkg.js);
  writeOfflineApp(fixture,[...plugins,glue,binary]);
  const bytes=read(fixture,sw);
  Object.assign(pkg,parse(bytes.toString()),{bytes,html});
  assert.equal(pkg.version,version);
  assert.equal(pkg.files[binary],hash(pkg.wasm));
  assert.equal(pkg.files[glue],hash(pkg.js));
  assert.equal(Object.keys(pkg.files).length,Object.keys(base.files).length+2);
  for(const [name,digest] of Object.entries(base.files)){
   assert.equal(pkg.files[name],name==='index.html'?hash(html):digest);
  }
  report.packages[pkg.id]={revision:pkg.revision,version,assets:Object.keys(pkg.files).length,
   sw:hash(bytes),html:hash(html),wasm:hash(pkg.wasm),wasmBytes:pkg.wasm.length,
   js:hash(pkg.js),jsBytes:pkg.js.length,originReport:pkg.originReport};
 }
 assert.notEqual(A.revision,B.revision);
}
const types={'.html':'text/html;charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.js':'text/javascript;charset=utf-8','.wasm':'application/wasm'};
let active=A,interrupt=false,server,origin,port=0,context,page,phase='init';
let pending;
function serve(req,res){
 const pkg=active;
 const name=new URL(req.url,origin).pathname.slice(1)||'index.html';
 if(req.headers.host!==new URL(origin).host||req.method!=='GET'||
   (name!==sw&&!Object.hasOwn(pkg.files,name)))return res.writeHead(404).end();
 const body=name===sw?pkg.bytes:name==='index.html'?pkg.html:name===binary?pkg.wasm:
  name===glue?pkg.js:read(fixture,name);
 res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream',
  'Cache-Control':'no-store','Content-Length':body.length,'Connection':'close'});
 if(name===binary&&interrupt){
  if(pending){report.errors.push('duplicate transfer');return res.destroy();}
  pending=res;
  res.write(prefix,error=>{if(!error)report.cut.flushed=prefix.length;});
 }else res.end(body);
}
async function online(){
 server=createServer(serve).listen(port,'127.0.0.1');
 await once(server,'listening');
 const bound=server.address().port;
 if(port)assert.equal(bound,port);
 port=bound;
 origin='http://127.0.0.1:'+port+'/';
}
async function disconnect(){
 if(!server)return;
 const closed=once(server,'close');
 server.close();
 server.closeAllConnections();
 await closed;
 server=null;
}
async function launch(offline){
 assert.equal(offline,!server);
 context=await chromium.launchPersistentContext(profile,{
  executablePath:process.env.CAM_BROWSER,headless:true,offline,locale:'en-US',
  viewport:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true,
  acceptDownloads:false,serviceWorkers:'allow',
  args:['--disable-background-networking','--disable-sync','--no-proxy-server',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disk-cache-size=1048576']
 });
 report.browser=context.browser()?.version();
 context.setDefaultTimeout(30000);
 await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 page=context.pages()[0]||await context.newPage();
 page.on('pageerror',e=>report.errors.push({phase,name:e.name}));
 await page.addInitScript(()=>{
  if(!location.protocol.startsWith('http'))return;
  localStorage.setItem('oficina-cam.language.v1','en');
  window.installMiss=[];
  navigator.serviceWorker.addEventListener('message',e=>{
   if(e.data?.type==='oficina-missing'&&e.data.installing)window.installMiss.push(e.data.name);
  });
 });
 report.restarts.push({phase,offline,server:!!server});
}
async function stop(){
 if(context)await context.close();
 context=null;
 await disconnect();
 persist();
}
async function open(offline){
 await launch(offline);
 const response=await page.goto(origin,{waitUntil:'domcontentloaded'});
 assert.equal(response.status(),200);
 assert.equal(response.fromServiceWorker(),offline);
 assert.equal(await page.evaluate(()=>navigator.onLine),!offline);
 await page.locator('#startup-continue').tap();
 if(offline)await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Available offline');
}
// Observe only this test browser's worker targets via the standard Network domain.
// Wait for dataReceived on the actual SW fetch, rather than relying on socket writes.
async function observeTransfer(){
 const browser=await context.browser().newBrowserCDPSession();
 const tracked=new Set(),requests=new Map();
 const cut=report.cut;
 const watch=async targetInfo=>{
  if(targetInfo.type!=='service_worker'||targetInfo.url!==origin+sw||tracked.has(targetInfo.targetId))return;
  tracked.add(targetInfo.targetId);
  const {sessionId}=await browser.send('Target.attachToTarget',{targetId:targetInfo.targetId,flatten:false});
  await browser.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:1,method:'Network.enable',params:{}})});
 };
 browser.on('Target.receivedMessageFromTarget',({sessionId,message})=>{
  const {method,params}=JSON.parse(message);
  if(!params?.requestId)return;
  const key=sessionId+':'+params.requestId;
  if(method==='Network.responseReceived'&&params.response?.url===origin+binary){
   requests.set(key,true);
   cut.status=params.response.status;
   cut.mime=params.response.mimeType;
  }
  if(!requests.has(key))return;
  if(method==='Network.dataReceived')cut.received+=params.dataLength;
  if(method==='Network.loadingFailed')cut.failed=params.errorText;
 });
 browser.on('Target.targetCreated',({targetInfo})=>watch(targetInfo).catch(e=>report.errors.push(e.name)));
 browser.on('Target.targetInfoChanged',({targetInfo})=>watch(targetInfo).catch(e=>report.errors.push(e.name)));
 await browser.send('Target.setDiscoverTargets',{discover:true,filter:[{type:'service_worker'}]});
 return browser;
}
async function interruptTransfer(){
 const monitor=await observeTransfer();
 active=B;
 interrupt=true;
 await online();
 await context.setOffline(false);
 const until=Date.now()+25000;
 while(Date.now()<until&&(!pending||report.cut.received<prefix.length||!report.cut.flushed))await delay(30);
 persist();
 assert.ok(pending,'no worker transfer');
 assert.equal(report.cut.status,200);
 assert.equal(report.cut.mime,types['.wasm']);
 assert.equal(report.cut.flushed,prefix.length);
 assert.equal(report.cut.received,prefix.length,'incomplete browser receipt evidence');
 assert.ok(!pending.destroyed);
 pending.destroy();
 report.cut.destroyed=true;
 await page.waitForFunction(name=>window.installMiss.includes(name),binary);
 await page.waitForFunction(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  return !reg?.installing&&!reg?.waiting;
 });
 await page.waitForFunction(name=>document.querySelector('.touch-missing')?.textContent.includes(name),binary);
 await monitor.detach();
}
async function examine(expected,controlled,waiting=null){
 const snap=await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  const controller=navigator.serviceWorker.controller;
  const entries={};
  for(const key of await caches.keys()){
   const cache=await caches.open(key);
   const records=entries[key.split(':').at(-1)]={};
   for(const request of await cache.keys()){
    const response=await cache.match(request);
    const digest=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
    records[new URL(request.url).pathname.slice(1)]=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   }
  }
  return {online:navigator.onLine,controller:!!controller,state:reg?.active?.state??null,
   waiting:!!reg?.waiting,installing:!!reg?.installing,entries,miss:window.installMiss,
   update:!!document.querySelector('#web-version[data-update]'),
   badge:document.querySelector('#web-version')?.textContent,
   status:document.querySelector('.touch-offline')?.textContent};
 });
 const {entries,...summary}=snap;
 const checked=Object.entries(entries).map(([revision,files])=>({revision,count:Object.keys(files).length,wasm:files[binary]}));
 const observation={phase,...summary,checked};
 report.snapshots.push(observation);
 console.log(phase,summary.badge,summary.status,summary.controller,checked.map(v=>v.count));
 assert.equal(summary.controller,controlled);
 assert.equal(summary.waiting,!!waiting);
 assert.equal(summary.installing,false);
 assert.equal(summary.update,!!waiting);
 assert.equal(summary.state,'activated');
 assert.deepEqual(entries,Object.fromEntries([expected,waiting].filter(Boolean).map(p=>[p.revision,p.files])));
 assert.equal(summary.badge,'v'+expected.version);
 if(controlled){
  if(!summary.online)assert.equal(server,null);
  const pair=await page.evaluate(async names=>{
   const out=[];
   for(const name of names){
    const response=await fetch(name,{cache:'no-store'});
    const bytes=await response.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    out.push([response.status,response.headers.get('Content-Type'),bytes.byteLength,
     Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join(''),
     name.endsWith('.wasm')?WebAssembly.validate(bytes):null]);
   }
   return out;
  },[binary,glue]);
  assert.deepEqual(pair,[[200,types['.wasm'],expected.wasm.length,hash(expected.wasm),true],
   [200,types['.js'],expected.js.length,hash(expected.js),null]]);
  observation.served=pair;
 }
 persist();
}
async function runTransition(){
 const {writeOfflineApp}=await import('../../scripts/build/web-install.mjs');
 prepare(writeOfflineApp);
 phase='complete-A';
 await online();
 await open(false);
 await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Save your project and reopen the app for offline use.');
 await examine(A,false);
 await stop();

 phase='cold-A';
 await open(true);
 await examine(A,true);
 phase='cut-B';
 await interruptTransfer();
 await examine(A,true);
 assert.ok(report.snapshots.at(-1).status.includes('Update incomplete'));
 await stop();

 phase='cold-after-cut';
 await open(true);
 await examine(A,true);
 phase='staged-B';
 interrupt=false;
 await online();
 await context.setOffline(false);
 const badge=page.locator('#web-version[data-update]');
 await badge.waitFor();
 await examine(A,true,B);
 // The worker rechecks the sole-client constraint during activation.
 const other=await context.newPage();
 try{
  await other.goto(origin,{waitUntil:'domcontentloaded'});
  await other.locator('#startup-continue').tap();
  await other.locator('#web-version[data-update]').waitFor();
  await badge.tap();
  await page.waitForFunction(()=>document.querySelector('.touch-update-status')?.textContent.includes('Close other Oficina CAM'));
  report.twoTabs=await page.locator('.touch-update-status').innerText();
  assert.equal(await page.locator('#web-version').textContent(),'v'+A.version);
  await page.locator('#web-version-dialog .desktop-update-actions button:visible').last().tap();
 }finally{
  await other.close();
 }
 phase='apply-B';
 await context.setOffline(true);
 await disconnect();
 await badge.tap();
 await page.waitForFunction(v=>document.querySelector('meta[name=application-version]')?.content===v,B.version);
 await page.locator('#startup-continue').tap();
 await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Available offline');
 await examine(B,true);
 await stop();

 phase='cold-B';
 await open(true);
 await examine(B,true);
 assert.deepEqual(report.errors,[]);
 report.passed=true;
}
(async()=>{
 try{
  await runTransition();
 }finally{
  if(pending&&!pending.destroyed)pending.destroy();
  await stop();
  console.log('WEB-O02',path.basename(run),report.passed,phase,report.cut);
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
