// node tests/browser/rotary-loader-browser.cjs <portable dir> [site dir] [baseline HTML] [desktop-dist]
// As in boot-browser.cjs, set CAM_BROWSER and provide playwright-core.
// All requests are intercepted in memory. The portable check runs offline.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const portable=path.resolve(process.argv[2],'Oficina-CAM.html'),site=path.resolve(process.argv[3]||'site');
const main=fs.readFileSync(path.join(site,'index.html')),prev=process.argv[4]&&process.argv[4]!=='-'&&fs.readFileSync(process.argv[4]);
const address='https://oficina.invalid/';
const assets=['rotary-avoidance.js','rotary-collisions.js','rotary-geometry.js','rotary-guards.js','rotary-hardware.js','rotary-machine.js','rotary-nc.js','rotary-regions.js','rotary-renderer.js','rotary-simulation.js','rotary-surface-ui.js','rotary-text.js','rotary-trace-plan.js','rotary-trace-simulation.js','rotary-trace.js','rotary-volume.js','rotary.css','rotary.js'];
function hasRotaryStyle(){
 return Array.from(document.styleSheets).some(sheet=>Array.from(sheet.cssRules).some(rule=>rule.selectorText==='#rotary-settings'));
}
// Observe requests even if the optional loader catches a missing resource.
function observeOptionalLoads(page){
 const unexpected=[];
 page.on('request',request=>{
  const name=new URL(request.url()).pathname.split('/').pop();
  if(/^(?:mcp-(?:model-input|xyz-policy)|plate-.*|plugin-(?:worker|object-worker|runtime|abi|cuts|rotary|connectors))\.js$/.test(name))unexpected.push(name);
 });
 return ()=>assert.deepEqual(unexpected,[],'manual XYZ loaded an optional execution module');
}
async function checkManualOutput(page){
 await page.evaluate(()=>document.getElementById('demo-faces').click());
 await page.locator('.ribbon [data-cam-help="face"]').click();
 await page.locator('#generate').click();
 await page.waitForFunction(()=>!worker&&result?.paths.length>0,null,{timeout:20000});
 const nc=await page.evaluate(async()=>{
  const tab=activeProjectTab(),before=tab.configurationBook;
  // Only the dependency header changes here. Keep the actual calculated
  // operation and a previously obtained legacy export target throughout.
  const previous={id:'locked',externalOperation:{calculation:{packageId:'org.example.locked'}}};
  const active={id:before?.activeId??tab.id,workOffset:activeWorkOffset()};
  tab.configurationBook={...before,activeId:active.id,items:[previous,active]};
  try{
   const target=exportTarget(),legacy=()=>[...exportLines(target)].join('\n');
   const staged=await checkedOutputTarget(false),text=await staged.blob.text();
   if(legacy()!==text)throw Error('legacy program mismatch');
   const denied=async(action,code)=>{
    try{await action();}catch(error){if(error.code===code)return;throw error;}
    throw Error('stale output accepted');
   };
   active.stockFrom=previous.id;
   await denied(staged.check,'OUTPUT_CHANGED');
   await denied(legacy,'NC_ACCESS_DENIED');
   for(const preview of [true,false])await denied(()=>checkedOutputTarget(preview),'NC_ACCESS_DENIED');
   delete active.stockFrom;
   if((await checkedOutputTarget(true)).text!==text)throw Error('independent output changed');
   return text;
  }finally{tab.configurationBook=before;}
 });
 assert.match(nc,/^M30\b/m);
 assert.doesNotMatch(nc,/^G0?[01]\b[^\n]*\s[AB][-+\d.]/m);
 return nc;
}
// The ball-contact solver is a separate cancellable worker even after the
// indexed setup UI is loaded. Exercise all three delivery formats.
async function checkSurfaceWorker(page,desktop=false){
 const rows=await page.evaluate(async desktop=>{
  const kit=await (desktop?(await import('/rotary-loader.js')).loadRotary():loadRotary());
  const worker=kit.surfaceWorker();
  try{
   const relief={size:[8,10,1],triangles:[[0,0,-1,8,0,0,8,10,0],[0,0,-1,8,10,0,0,10,-1]]};
   const solid={size:[8,10,10],triangles:[]};
   const vertex=(x,i)=>[x,5+5*Math.sin(Math.PI*i/12),5*Math.cos(Math.PI*i/12)-5];
   for(let i=0;i<24;i++){
    const a=vertex(0,i),b=vertex(0,i+1),c=vertex(8,i),d=vertex(8,i+1);
    solid.triangles.push([...a,...c,...b],[...b,...c,...d],[0,5,-5,...a,...b],[8,5,-5,...d,...c]);
   }
   const calculate=(p,previous=[],link)=>new Promise((resolve,reject)=>{
    worker.onmessage=({data})=>{
     if(data.error)reject(Error(data.error));
     if(data.result)resolve(data.result);
    };
    worker.onerror=event=>reject(Error(event.message||'Worker load failed'));
    worker.postMessage({model:p.rotaryFinish.mode==='model'?solid:relief,
     p,context:{lang:'en',previous,link}});
   });
   const p={operation:'parallel',tool:'ball',flute:10,diameter:3,rotaryFinish:{mode:'relief',strategy:'spiral',depth:1,diameter:12,length:20,offsetX:0,offsetY:0,offsetZ:0,angle:0,clearance:3,step:.6,scallop:.03,tolerance:.05,prepared:true,reverse:false}};
   const first=await calculate(p);
   p.rotaryFinish.mode='model';
   // Exercise the secondary worker module on demand, independent of UI.
   const rough=await calculate({...p,tool:'flat',rotaryFinish:{...p.rotaryFinish,roughing:true,prepared:false,stepDown:.5,allowance:.1,useRest:false}});
   const link={safeZ:9,machine:{maxFeed:1800,rapidFeed:2500,acceleration:150,rotaryA:{continuous:true,maxFeed:5400,acceleration:720}}};
   const rest=await calculate({...p,feed:800,plunge:180,rotaryFinish:{...p.rotaryFinish,roughing:true,
    prepared:false,stepDown:.5,allowance:0,useRest:true}},[rough],link);
   const final=await calculate({...p,rotaryFinish:{...p.rotaryFinish,prepared:false,useRest:true,restLimit:2}},[rough,rest]);
   if(!final.surfaceStats.restApplied||final.paths.length!==first.paths.length)throw Error('stock worker');
   return first.paths.length;
  }finally{worker.terminate();}
 },desktop);
 assert.equal(rows,1);
}
async function mainTest(browser,{html=main,offline=false,fail=false,measure=false}={}){
 const ctx=await browser.newContext({offline,reducedMotion:'reduce',viewport:{width:1366,height:768}});
 try{
  const page=await ctx.newPage(),downloads=[],errors=[],idle=observeOptionalLoads(page);
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
   new MutationObserver(()=>{
    if(!window.startupTime&&document.getElementById('startup-continue')&&!document.documentElement.hasAttribute('data-cam-boot'))window.startupTime=performance.now();
   }).observe(document,{subtree:true,attributeFilter:['data-cam-boot']});
  });
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(!/^https?:/.test(url.protocol))return route.continue();
   if(offline||!url.href.startsWith(address)){errors.push(url.href);return route.abort();}
   if(url.pathname==='/')return route.fulfill({body:html,contentType:'text/html; charset=utf-8'});
   const name=url.pathname.slice(1);
   if(/^plugin-(?:service|catalog|store|package)\.js$/.test(name))return route.fulfill({path:path.join(site,name),contentType:'text/javascript'});
   if(!['rotary-surface.js','rotary-rest.js'].includes(name)&&!assets.includes(name))return route.fulfill({status:404});
   downloads.push(name);
   if(fail&&name==='rotary-nc.js'&&!url.searchParams.has('retry'))return route.fulfill({status:503});
   return route.fulfill({body:fs.readFileSync(path.join(site,name)),contentType:name.endsWith('.css')?'text/css':'text/javascript'});
  });
  await page.goto(offline?pathToFileURL(portable).href:address);
  await page.waitForFunction(()=>window.startupTime>0,null,{timeout:20000});
  await page.locator('#startup-continue').click();
  assert.deepEqual(downloads,[],'opening the 3-axis workspace fetched a rotary asset');
  assert.equal(await page.evaluate(hasRotaryStyle),false);
  assert.deepEqual(errors,[]);
  if(measure)return page.evaluate(()=>window.startupTime);
  assert.equal(await page.locator('#panel-plugins').count(),offline?0:1);
  assert.equal(await page.locator('#mcp-settings').count(),0);
  idle();
  let nc;
  if(!fail){
   nc=await checkManualOutput(page);
   assert.deepEqual(downloads,[],'XYZ machining or export fetched a rotary asset');
   idle();
  }
  if(!fail&&!offline){
   await page.evaluate(async()=>{await newProjectTab();});
   await page.locator('#ribbon-four-axis').click();
   assert.deepEqual(downloads,[],'opening the workbench selector fetched a rotary asset');
   await page.locator('#workbench-indexed').click();
   const settings=page.locator('#panel-stock #rotary-settings');
   await settings.waitFor({state:'visible'});
   assert(await page.locator('body.has-rotary').count());
   await page.locator('#rotary-cancel').click();
   await settings.waitFor({state:'hidden'});
   assert(await page.locator('body.has-rotary').count());
  }
  if(fail){
   assert.equal(await page.evaluate(async()=>{try{await loadRotary();return true;}catch{return false;}}),false);
   assert.equal(await page.locator('link[href*="rotary.css"]').count(),0);
   assert.equal(await page.locator('#view').isVisible(),true);
  }
  const exports=await page.evaluate(async()=>{
   const [first,second]=await Promise.all([loadRotary(),loadRotary()]);
   if(first!==second||first!==await loadRotary())throw Error('duplicate initialization');
   return Object.keys(first);
  });
  for(const name of ['mountRotary','createIndexedGeometry','createRotaryProgram'])assert(exports.includes(name),name);
  assert.equal(await page.evaluate(hasRotaryStyle),true);
  if(offline)assert.deepEqual(downloads,[]);
  else if(fail)assert.equal(downloads.filter(f=>f==='rotary-nc.js').length,2);
  else assert.deepEqual(downloads.sort(),assets);
  assert.deepEqual(errors,[]);
  if(!fail){
   await checkSurfaceWorker(page);
   assert.equal(downloads.filter(x=>x==='rotary-surface.js').length,offline?0:1);
   assert.equal(downloads.filter(x=>x==='rotary-rest.js').length,offline?0:1);
  }
  console.log('PASS:',offline?'portable offline':fail?'failed request and retry':'web, first use only',exports.length,'exports');
  return nc;
 }finally{await ctx.close();}
}
async function desktopTest(browser,dir){
 // Run the real modular frontend under the packaged script policy, with no
 // native bridge. No remote origin, inline JS or unrestricted script URL.
 const csp=require('../../src-tauri/tauri.conf.json').app.security.csp;
 const ctx=await browser.newContext({reducedMotion:'reduce'});
 try{
  const page=await ctx.newPage(),downloads=[],files=new Set(fs.readdirSync(dir)),idle=observeOptionalLoads(page);
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1)||'index.html';
   if(!url.href.startsWith(address)||!files.has(file))return route.abort();
   if(assets.includes(file)||file==='rotary-surface.js'||file==='rotary-rest.js')downloads.push(file);
   const contentType=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
   return route.fulfill({path:path.join(dir,file),contentType,headers:{'Content-Security-Policy':csp}});
  });
  await page.goto(address);
  await page.locator('#startup-continue').click({timeout:15000});
  assert.deepEqual(downloads,[]);
  assert.equal(await page.evaluate(hasRotaryStyle),false);
  await page.locator('#ribbon-four-axis').click();
  assert.deepEqual(downloads,[]);
  idle();
  await page.locator('#workbench-indexed').click();
  const settings=page.locator('#panel-stock #rotary-settings');
  await settings.waitFor({state:'visible',timeout:15000});
  await page.locator('body.has-rotary').waitFor({timeout:10000});
  await page.locator('#rotary-apply').click();
  await settings.waitFor({state:'hidden'});
  assert(await page.locator('body.has-rotary').count());
  assert.deepEqual(downloads.sort(),assets);
  assert.equal(await page.evaluate(hasRotaryStyle),true);
  await checkSurfaceWorker(page,true);
  assert.equal(downloads.filter(x=>x==='rotary-surface.js').length,1);
  assert.equal(downloads.filter(x=>x==='rotary-rest.js').length,1);
  console.log('PASS: desktop frontend local modules under the desktop content security policy.');
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const web=await mainTest(browser);
  await mainTest(browser,{fail:true});
  assert.ok(await mainTest(browser,{offline:true})===web,'portable and web facing NC differ');
  if(process.argv[5])await desktopTest(browser,path.resolve(process.argv[5]));
  if(prev){
   const sample=[[],[]],count=7;
   for(let i=0;i<count;i++)for(const n of [i%2,1-i%2])sample[n].push(await mainTest(browser,{html:n?main:prev,measure:true}));
   for(const [i,html] of [prev,main].entries()){
    const times=sample[i].sort((a,b)=>a-b);
    console.log(i?'indexed':'baseline',{bytes:html.length,gzip:zlib.gzipSync(html).length,medianMs:times[Math.floor(count/2)],times});
   }
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
