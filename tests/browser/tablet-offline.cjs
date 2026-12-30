// Run after npm run build. Requires Playwright Core and a Chromium executable (OFICINA_BROWSER).
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const webRoot=path.resolve('site');
 const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.webmanifest':'application/manifest+json',
  '.wasm':'application/wasm','.css':'text/css','.png':'image/png'};
 const server=require('node:http').createServer((req,res)=>{
  const target=new URL(req.url,'http://localhost/').pathname;
  const filename=path.resolve(webRoot,target==='/'?'index.html':target.slice(1));
  if(!filename.startsWith(webRoot+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){
   res.writeHead(404);return res.end();
  }
  res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(filename).pipe(res);
 }).listen(0,'127.0.0.1');
 await require('events').once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.OFICINA_BROWSER});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:1024,height:768},acceptDownloads:true});
  page.setDefaultTimeout(20000);
  const touch=selector=>page.locator(selector).first().tap();
  const failures=[];
  page.on('pageerror',error=>failures.push(error.message));
  await page.addInitScript(()=>localStorage.setItem('oficina-cam.language.v1','en'));
  await page.goto(origin);
  await touch('#startup-continue');
  await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Save your project and reopen the app for offline use.');
  assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),false);
  await page.context().setOffline(true);
  await page.reload();
  await touch('#startup-continue');
  await page.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Available offline');
  assert.equal(await page.evaluate(()=>!!navigator.serviceWorker.controller),true);
  const session=await page.context().newCDPSession(page);
  const fingers=async(type,...points)=>{
   const touchPoints=points.map(([id,x,y])=>({id,x,y}));
   await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  };
  await touch('#pick-zero');
  await fingers('Start',[1,300,350]);
  await fingers('Start',[1,300,350],[2,420,350]);
  await fingers('Move',[1,312,366],[2,432,366]);
  await fingers('Move',[1,282,366],[2,462,366]);
  await fingers('Move',[1,252,366],[2,492,366]);
  await fingers('End');
  assert.equal(await page.locator('#pick-zero').getAttribute('aria-pressed'),'true');
  await touch('.touch-finish');
  await touch('.touch-ops .touch-trigger');
  await touch('.ribbon-command[data-cam-help=contours2d]');
  await touch('#tab-area');
  await touch('#pick-curved-boundary');
  assert.equal(await page.locator('body').getAttribute('data-dock'),'');
  await touch('.touch-restore');
  await touch('.touch-fold');
  assert.equal(await page.locator('#pick-curved-boundary').getAttribute('aria-pressed'),'true');
  await touch('.touch-finish');
  for(const [width,height] of [[1024,768],[768,1024],[768,370]]){
   await page.setViewportSize({width,height});
   await page.waitForFunction(w=>document.querySelector('#view').clientWidth>=w,width-320);
   assert.equal((await page.locator('.ribbon').boundingBox()).height,56);
   assert.ok(await page.locator('#tab-area').isVisible());
   assert.ok(await page.locator('.touch-fold').isVisible());
   const button=await page.locator('#generate').boundingBox();
   assert.ok(button.y>=0&&button.y+button.height<=height);
  }
  await page.setViewportSize({width:1024,height:768});
  await page.reload();
  await touch('#startup-continue');
  await touch('.touch-ops .touch-trigger');
  await touch('.ribbon-command[data-cam-help=face]');
  await touch('#generate');
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled);
  await touch('#save-operation');
  await touch('.touch-sim .touch-trigger');
  await touch('.ribbon [data-panel=simulation]');
  await page.locator('#sim-progress').waitFor({state:'visible'});
  const progress=await page.inputValue('#sim-progress');
  await touch('.touch-fold');
  await touch('.touch-restore');
  assert.equal(await page.inputValue('#sim-progress'),progress);
  await touch('.ribbon [data-panel=output]');
  const file=page.waitForEvent('download');
  await touch('#export');
  const data=fs.readFileSync(await (await file).path(),'utf8');
  assert.match(data,/G0?1[ X]/);
  assert.deepEqual(failures,[]);
  console.log('Touch, folded panels, offline simulation and NC export passed.');
 }finally{
  await browser.close();
  server.close();
  server.closeAllConnections();
 }
}
run().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
