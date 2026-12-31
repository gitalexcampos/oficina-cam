// WEB-O01. The SW and its generator are from main. Only the fixture's asset list,
// revision label and HTTP transport vary. No real origin, credentials or saved user data.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {writeOfflineApp} from '../../scripts/build/web-install.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=path.resolve(import.meta.dirname,'../..');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=(...p)=>fs.readFileSync(path.join(...p));
const web=path.join(root,'artifacts/131/web-editor');
const site=path.join(root,'site');
const out=path.join(root,'artifacts/131/wasm-offline');
const fixture=path.join(out,'fixture');
const mb=1024*1024;
const files=['scripts/build/offline-worker.js','scripts/build/web-install.mjs',
 'scripts/build/build-pages.mjs','src/ui/tablet-offline.js','src/ui/tablet.js'];
execFileSync('git',['diff','--quiet',sha,'--',...files],{cwd:root,windowsHide:true});
const worker=read(root,files[0]).toString();
const sw='oficina-sw.js';
const source=read(site,sw).toString();
const initial=read(site,'index.html').toString();
const proof=JSON.parse(read(web,'report.json'));
const wasm=read(web,'tool_web_bg.wasm');
const js=read(web,'tool_web.js');
assert.equal(proof.sha,sha);
assert.equal(hash(wasm),proof.wasm);
assert.equal(hash(js),proof.js);
assert.ok(WebAssembly.validate(wasm));
const prefix=wasm.subarray(0,2*mb);
assert.ok(prefix.length<wasm.length);
function parse(text){
 const [,revision,version,json]=text.match(/^const revision="([a-f0-9]+)", buildVersion="([^"]+)", files=(.+);\n/);
 assert.equal(text.slice(text.indexOf('\n')+1),worker);
 assert.equal(revision,hash(json+worker));
 return {revision,version,files:JSON.parse(json)};
}
const base=parse(source);
assert.equal(base.revision,'c87dbef6f8ab1c6be287ea62424f63a99c60df48003a2f3c3d504dfc5573756a');
const plugins=Object.keys(base.files).filter(n=>n.startsWith('plugin-'));
const sizes=dir=>fs.readdirSync(dir,{withFileTypes:true}).reduce((s,e)=>{
 const f=path.join(dir,e.name);
 assert.ok(!e.isSymbolicLink());
 return s+(e.isDirectory()?sizes(f):fs.statSync(f).size);
},0);
fs.mkdirSync(out,{recursive:true});
assert.ok(sizes(out)+(fs.existsSync(fixture)?0:86*mb)+260*mb<450*mb,'Insufficient reserved test budget');
const profile=fs.mkdtempSync(path.join(out,'isolated-'));
const report={sha,worker:hash(worker),base:base.revision,js:hash(js),wasm:hash(wasm),
 wasmBytes:wasm.length,prefixBytes:prefix.length,prefixSha:hash(prefix),packages:{},cuts:[],
 snapshots:[],restarts:[],errors:[],passed:false};
const persist=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
const write=(file,data)=>{
 const dest=path.join(fixture,file);
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,data);
};
// The two URLs identify packages with identical real binaries. The normal SW
// rejects the interrupted body before caching it, even if A had the same bytes.
for(const [name,digest] of Object.entries(base.files)){
 const buf=read(site,name);
 assert.equal(hash(buf),digest,name);
 write(name,buf);
}
writeOfflineApp(fixture,plugins);
assert.equal(read(fixture,sw).toString(),source);
write('tool_web_bg.wasm',wasm);
write('tool_web.js',js);
function prepare(id){
 const version=base.version+'-lab-'+id;
 const tag='name="application-version" content="'+base.version+'"';
 write('index.html',initial.replace(tag,'name="application-version" content="'+version+'"'));
 // Reuse the same staging files and keep the immutable generated SW bytes in memory.
 for(const f of ['tool_web_bg.wasm','tool_web.js']){
  const dest=path.join(fixture,id,f);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.renameSync(path.join(fixture,f),dest);
 }
 const binary=id+'/tool_web_bg.wasm',glue=id+'/tool_web.js';
 writeOfflineApp(fixture,[...plugins,glue,binary]);
 const bytes=read(fixture,sw),html=read(fixture,'index.html');
 const pkg=parse(bytes.toString());
 assert.equal(pkg.version,version);
 assert.equal(pkg.files[binary],proof.wasm);
 assert.equal(pkg.files[glue],proof.js);
 assert.equal(Object.keys(pkg.files).length,Object.keys(base.files).length+2);
 for(const [name,digest] of Object.entries(base.files)){
  assert.equal(pkg.files[name],name==='index.html'?hash(html):digest);
 }
 for(const f of ['tool_web_bg.wasm','tool_web.js'])fs.renameSync(path.join(fixture,id,f),path.join(fixture,f));
 report.packages[id]={revision:pkg.revision,version,assets:Object.keys(pkg.files).length,
  sw:hash(bytes),html:hash(html),binary,glue};
 return {id,...pkg,bytes,html,binary,glue};
}
const A=prepare('A'),B=prepare('B');
assert.notEqual(A.revision,B.revision);
const types={'.html':'text/html;charset=utf-8','.webmanifest':'application/manifest+json',
 '.png':'image/png','.css':'text/css','.js':'text/javascript;charset=utf-8','.wasm':'application/wasm'};
let active=A,interrupt=true,server,origin,port=0,context,page;
let phase='init';
function serve(req,res){
 const pkg=active;
 const name=new URL(req.url,origin).pathname.slice(1)||'index.html';
 if(req.headers.host!==new URL(origin).host||req.method!=='GET'||
   (name!==sw&&!Object.hasOwn(pkg.files,name)))return res.writeHead(404).end();
 const body=name===sw?pkg.bytes:name==='index.html'?pkg.html:name===pkg.binary?wasm:
  name===pkg.glue?js:read(fixture,name);
 res.writeHead(200,{'Content-Type':types[path.extname(name)]||'application/octet-stream',
  'Cache-Control':'no-store','Content-Length':body.length,'Connection':'close'});
 if(name===pkg.binary&&interrupt){
  const cut={phase,name,expected:body.length,flushed:0,destroyed:false};
  report.cuts.push(cut);
  res.write(prefix,error=>{
   if(error)return;
   cut.flushed=prefix.length;
   setTimeout(()=>{
    cut.destroyed=!res.destroyed;
    res.destroy();
   },450);
  });
 }else res.end(body);
}
async function online(){
 server=createServer(serve).listen(port,'127.0.0.1');
 await once(server,'listening');
 port=server.address().port;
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
async function cut(pkg){
 await page.waitForFunction(name=>window.installMiss.includes(name),pkg.binary);
 await page.waitForFunction(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  return !reg?.installing&&!reg?.waiting;
 });
 await page.waitForFunction(name=>document.querySelector('.touch-missing')?.textContent.includes(name),pkg.binary);
 const last=report.cuts.at(-1);
 assert.equal(last.name,pkg.binary);
 assert.equal(last.phase,phase);
 assert.equal(last.flushed,prefix.length);
 assert.equal(last.destroyed,true);
}
async function inspect(expected,controlled){
 const snap=await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  const controller=navigator.serviceWorker.controller;
  const cacheNames=await caches.keys();
  const entries={};
  for(const key of cacheNames){
   const cache=await caches.open(key);
   for(const request of await cache.keys()){
    const response=await cache.match(request);
    const bytes=await response.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    entries[new URL(request.url).pathname.slice(1)]=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   }
  }
  return {online:navigator.onLine,controller:!!controller,state:reg?.active?.state??null,
   waiting:!!reg?.waiting,installing:!!reg?.installing,
   caches:cacheNames.map(key=>key.split(':').at(-1)),entries,miss:window.installMiss,
   update:!!document.querySelector('#web-version[data-update]'),
   badge:document.querySelector('#web-version')?.textContent,
   status:document.querySelector('.touch-offline')?.textContent};
 });
 const {entries,...summary}=snap;
 report.snapshots.push({phase,...summary,checkedAssets:Object.keys(entries).length});
 console.log(phase,summary.badge,summary.status,summary.controller,Object.keys(entries).length);
 assert.equal(summary.controller,controlled);
 assert.equal(summary.waiting,false);
 assert.equal(summary.installing,false);
 assert.equal(summary.update,false);
 assert.equal(summary.state,expected?'activated':null);
 assert.deepEqual(summary.caches,expected?[expected.revision]:[]);
 assert.deepEqual(entries,expected?.files??{});
 if(expected)assert.equal(summary.badge,'v'+expected.version);
 if(!summary.online&&expected){
  assert.equal(server,null);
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
  },[expected.binary,expected.glue]);
  assert.deepEqual(pair,[[200,types['.wasm'],wasm.length,proof.wasm,true],[200,types['.js'],js.length,proof.js,null]]);
  report.snapshots.at(-1).offlinePair=pair;
 }
 persist();
}
async function run(){
 phase='first-cut';
 await online();
 await open(false);
 await cut(A);
 await inspect(null,false);
 assert.ok(!report.snapshots.at(-1).status.includes('Available offline'));
 await stop();

 phase='cold-empty';
 await launch(true);
 const err=await page.goto(origin,{waitUntil:'domcontentloaded'}).then(()=>null,e=>e.message);
 report.coldEmpty=err?.match(/net::ERR_[A-Z_]+/)?.[0];
 assert.ok(['net::ERR_INTERNET_DISCONNECTED','net::ERR_CONNECTION_REFUSED'].includes(report.coldEmpty),report.coldEmpty);
 assert.equal(await page.locator('#startup-continue').count(),0);
 await stop();

 phase='complete-A';
 interrupt=false;
 await online();
 await open(false);
 await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Save your project and reopen the app for offline use.');
 await inspect(A,false);
 await stop();

 phase='cold-A';
 await open(true);
 await inspect(A,true);
 phase='update-cut';
 active=B;
 interrupt=true;
 await online();
 await context.setOffline(false);
 // The real tablet controller checks on "online". Avoid overlapping updates.
 await cut(B);
 await inspect(A,true);
 assert.ok(report.snapshots.at(-1).status.includes('Update incomplete'));
 await stop();

 phase='cold-after-cut';
 await open(true);
 await inspect(A,true);
 assert.deepEqual(report.errors,[]);
 assert.deepEqual(report.cuts.map(c=>c.name),[A.binary,B.binary]);
 report.passed=true;
}
try{
 await run();
}finally{
 await stop();
 report.artifactBytes=sizes(out);
 persist();
 console.log('WEB-O01',report.passed,report.artifactBytes);
 assert.ok(report.artifactBytes<450*mb);
}
