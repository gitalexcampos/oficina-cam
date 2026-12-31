// @ts-check
// Trace first, then compare every viewport pixel. Full app captures stay alongside the crops.
'use strict';
const fs=require('node:fs');
const {join,resolve,dirname}=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
const root=resolve('artifacts/131/detail-scene');
const dir=resolve(process.env.OFICINA_DETAIL_SCENE||'');
assert.equal(dirname(dir),root);
assert.match(dir.slice(root.length+1),/^run-[0-9]+$/);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ref=name=>fs.readFileSync(join(root,'reference',name));
const raw=ref('report.json');
assert.equal(hash(raw),'a4674268a54d91f64965bbe1722f9ce146055157623a424af566084605337e7f');
const reference=JSON.parse(raw);
assert.equal(reference.sha,sha);
assert.equal(hash(fs.readFileSync(join(__dirname,'detail-scene.cjs'),'utf8').replaceAll('\r\n','\n')),reference.script);
assert.equal(reference.runs.length,6);
const nameOf=r=>r.mode+'-'+r.route;
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const get=name=>fs.readFileSync(join(dir,name));
function input(r){
 const d=r.data;
 const {x0,x1,y0,y1}=d.grid.region;
 const {W,H,yaw,pitch,roll,panX,panY,zoom}=d.camera;
 const {mx,my,top,bottom}=d.view;
 const [operation,tool,diameter,step]=d.cutter;
 assert.deepEqual([operation,tool],r.route==='face'?['face','flat']:['parallel','ball']);
 assert.equal(d.paused,r.route==='parallel');
 assert.equal(d.camera.frame.anchorY,0);
 const upper=Math.max(d.boundsTool??0,top,d.view.showLimits?d.safe:-Infinity);
 const words=[...d.size,mx,my,top,bottom,upper,x0,x1,y0,y1,W,H,yaw,pitch,roll,panX,panY,zoom,diameter,
   operation==='parallel'?step:0,...d.spans.flat()];
 assert.ok(words.every(Number.isFinite));
 return Buffer.from(new Float64Array(words).buffer);
}
function prepare(){
 fs.mkdirSync(dir);
 for(const r of reference.runs){
  const key=nameOf(r);
  assert.ok(r.passed);
  assert.deepEqual(r.errors,[]);
  for(const kind of ['full','view'])assert.equal(hash(ref(key+'-'+kind+'.png')),r[kind]);
  put(key+'.input',input(r));
 }
 console.log('Inputs prepared',reference.runs.length);
}
const html='<!doctype html><style>html,body,canvas{margin:0;width:100%;height:100%;overflow:hidden;display:block}</style><canvas></canvas>';
async function browserRun(browser,r,route){
 const key=nameOf(r);
 const name=route+'-'+key;
 const url='http://127.0.0.1:18437';
 const source=get(key+'.input');
 assert.deepEqual(source,input(r));
 const assets=new Map([
  ['/',[html,'text/html']],
  ['/view',[source,'application/octet-stream']],
  ['/detail_web.js',[get('detail_web.js'),'text/javascript']],
  ['/detail_web_bg.wasm',[get('detail_web_bg.wasm'),'application/wasm']]
 ]);
 const width=Math.ceil(r.data.camera.W);
 const height=Math.ceil(r.data.camera.H);
 const context=await browser.newContext({viewport:{width,height},hasTouch:r.hasTouch,locale:'pt-BR',
   deviceScaleFactor:1,serviceWorkers:'block',offline:true,acceptDownloads:false});
 const errors=[];
 try{
  await context.route('**/*',req=>{
   const u=new URL(req.request().url());
   const file=assets.get(u.pathname);
   if(u.origin!==url||!file){errors.push('network');return req.abort()}
   return req.fulfill({body:file[0],contentType:file[1]});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.evaluate(async route=>{
   if(route==='gl')Object.defineProperty(navigator,'gpu',{value:undefined});
   const {default:init,DetailProbe}=await import('/detail_web.js');
   await init();
   const probe=window.detailProbe=new DetailProbe();
   const input=new Float64Array(await (await fetch('/view')).arrayBuffer());
   await probe.start(document.querySelector('canvas'),input);
  },route);
  await page.waitForFunction(()=>!!window.detailProbe.backend());
  const data=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const hex=async words=>{
    const bits=await crypto.subtle.digest('SHA-256',words);
    return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('');
   };
   const trace=p.trace();
   return {backend:p.backend(),trace:await hex(trace),length:trace.length,
    heights:await hex(p.heights()),metrics:Array.from(p.metrics())};
  });
  assert.equal(data.backend,route==='gl'?'Gl':'BrowserWebGpu');
  assert.deepEqual(errors,[]);
  put(name+'.json',JSON.stringify(data));
  put(name+'.png',await page.screenshot());
  console.log(name,data.backend,data.metrics,data.trace===r.data.commands);
 }finally{await context.close()}
}
async function web(){
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  assert.equal(browser.version(),reference.browser);
  for(const r of reference.runs){
   for(const route of ['gpu','gl'])await browserRun(browser,r,route);
  }
 }finally{await browser.close()}
}

function compare(r,backend){
 const key=nameOf(r);
 const name=backend+'-'+key;
 const meta=backend==='windows'?{
  backend:'Windows',trace:hash(get(name+'.trace')),heights:hash(get(name+'.heights')),
  length:fs.statSync(join(dir,name+'.trace')).size/8,metrics:[...new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer)]
 }:JSON.parse(get(name+'.json'));
 const source=ref(key+'-view.png');
 assert.equal(hash(source),r.view);
 const image=get(name+'.png');
 const left=PNG.sync.read(source);
 const right=PNG.sync.read(image);
 const {width,height}=left;
 assert.deepEqual([right.width,right.height],[width,height]);
 let different=0;
 for(let i=0;i<left.data.length;i+=4){
  if(left.data.readUInt32LE(i)!==right.data.readUInt32LE(i))different++;
 }
 const pair=new PNG({width:width*2,height});
 PNG.bitblt(left,pair,0,0,width,height,0,0);
 PNG.bitblt(right,pair,0,0,width,height,width,0);
 const file='Oficina-CAM-131-'+name+'.png';
 put(file,PNG.sync.write(pair));
 const d=r.data;
 const trace=meta.trace===d.commands&&meta.length===d.traceLength;
 assert.equal(meta.heights,d.heights,name);
 assert.deepEqual(meta.metrics.slice(0,2),[d.grid.removed,d.grid.revision]);
 assert.equal(meta.metrics[2],r.route==='face'?25990:27376);
 console.log(name,trace,meta.metrics,different,width*height);
 return {name,file,width,height,different,trace,meta,source:r.view,candidate:hash(image)};
}
if(process.argv.includes('--prepare'))prepare();
else if(process.argv.includes('--web'))web().catch(e=>{console.error(e);process.exitCode=1});
else {
 const rows=reference.runs.flatMap(r=>['windows','gpu','gl'].map(b=>compare(r,b)));
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!rows.every(r=>r.trace))throw Error('different command sequence');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>r.different===0),'visual differences');
}
