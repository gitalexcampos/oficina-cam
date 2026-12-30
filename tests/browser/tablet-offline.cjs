// Run after npm run build. Requires Playwright Core and a Chromium executable (OFICINA_BROWSER).
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const webRoot=path.resolve('site');
 const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.webmanifest':'application/manifest+json',
  '.wasm':'application/wasm','.css':'text/css','.png':'image/png'};
 const baseHTML=fs.readFileSync(path.join(webRoot,'index.html'),'utf8');
 const baseWorker=fs.readFileSync(path.join(webRoot,'oficina-sw.js'),'utf8');
 const hash=content=>require('node:crypto').createHash('sha256').update(content).digest('hex');
 const release=baseHTML.match(/<meta name="application-version" content="([^"]+)"/)[1];
 const next=release+'-test';
 const nextHTML=baseHTML.replace('name="application-version" content="'+release+'"','name="application-version" content="'+next+'"');
 const nextWorker=baseWorker.replace(/const revision="[a-f0-9]+"/,'const revision="'+hash(nextHTML)+'"')
  .replace('buildVersion="'+release+'"','buildVersion="'+next+'"').replace(hash(baseHTML),hash(nextHTML));
 let stage='initial';
 function serveStaged(target,res){
  if(stage==='offline'){res.destroy();return true;}
  if(stage==='initial')return false;
  if(target==='/oficina-sw.js')res.end(stage==='broken'?nextWorker.replace(hash(nextHTML),hash('incomplete')):nextWorker);
  else if(target==='/'||target==='/index.html')res.end(stage==='broken'?'interrupted':nextHTML);
  else return false;
  return true;
 }
 const server=require('node:http').createServer((req,res)=>{
  const target=new URL(req.url,'http://localhost/').pathname;
  const filename=path.resolve(webRoot,target==='/'?'index.html':target.slice(1));
  if(!filename.startsWith(webRoot+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){
   res.writeHead(404);return res.end();
  }
  res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});
  if(!serveStaged(target,res))fs.createReadStream(filename).pipe(res);
 }).listen(0,'127.0.0.1');
 await require('events').once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.OFICINA_BROWSER});
 try{
  const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:1024,height:768},acceptDownloads:true});
  const page=await context.newPage();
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
  // Device preferences must survive an offline reload. Moving the same controls back
  // and forth must not lose project tabs or the handlers on the original buttons.
  const isTablet=()=>page.locator('body').evaluate(body=>body.classList.contains('tablet'));
  const layout=page.locator('#workspace-layout');
  assert.ok(await page.locator('#project-tabs #web-version').isVisible());
  assert.equal(await page.locator('.ribbon .touch-project').count(),0);
  await touch('.touch-project');
  assert.ok((await page.locator('.project-tree').boundingBox()).width>300);
  assert.ok(await page.locator('body>#project-tabs').isVisible());
  await touch('.touch-collapse');
  assert.equal(await page.locator('.project-tree').isVisible(),false);
  await touch('.touch-more .touch-trigger');
  await touch('#app-settings-button');
  await touch('.touch-edit-setting');
  const editor=page.locator('#tablet-shortcuts');
  assert.ok(await editor.isVisible());
  const shortcuts=()=>page.locator('.touch-quick button').evaluateAll(buttons=>buttons.map(item=>item.dataset.shortcut));
  const dragIcon=async(from,to)=>{
   const a=await page.locator(from).boundingBox();
   const b=await page.locator(to).boundingBox();
   await fingers('Start',[1,a.x+a.width/2,a.y+a.height/2]);
   await fingers('Move',[1,b.x+b.width/2,b.y+b.height/2]);
   await fingers('End');
  };
  await dragIcon('.touch-catalog [data-shortcut=face] svg','.touch-pins');
  assert.deepEqual(await shortcuts(),['contours2d','parallel','face']);
  await dragIcon('.touch-quick [data-shortcut=parallel]','.touch-ops .touch-trigger');
  assert.deepEqual(await shortcuts(),['contours2d','face']);
  // After a drag a tablet can deliver touchend without a synthetic mouse click.
  // Keep the real tap below too, to catch click-through on controls behind the editor.
  const done=page.locator('.touch-edit-done');
  const gesture=kind=>done.evaluate((button,kind)=>{
   const rect=button.getBoundingClientRect();
   const finger=(identifier,offset=0)=>new Touch({identifier,target:button,
    clientX:rect.x+rect.width/2+offset,clientY:rect.y+rect.height/2});
   const send=(type,touches,changedTouches)=>button.dispatchEvent(new TouchEvent(type,{
    bubbles:true,cancelable:true,touches,changedTouches
   }));
   const first=finger(1);
   send('touchstart',[first],[first]);
   if(kind==='cancel')return send('touchcancel',[],[first]);
   if(kind==='move')send('touchmove',[finger(1,22)],[finger(1,22)]);
   if(kind==='pinch'){
    const second=finger(2,8);
    send('touchstart',[first,second],[second]);
    send('touchend',[first],[second]);
   }
   return send('touchend',[],[kind==='outside'?finger(1,75):first]);
  },kind);
  for(const kind of ['cancel','move','pinch','outside']){
   await gesture(kind);
   assert.ok(await editor.isVisible(),kind+' is not a tap');
  }
  const nativeClickAllowed=await gesture('tap');
  assert.equal(await editor.isVisible(),false,'one tap must finish even if Chromium omits click');
  assert.equal(nativeClickAllowed,false,'suppress a duplicate click on the panel below');
  await touch('.touch-edit svg');
  assert.ok(await editor.isVisible());
  await touch('.touch-edit svg');
  assert.equal(await editor.isVisible(),false,'each tap toggles the pencil only once');
  await touch('.touch-edit');
  assert.ok(await editor.isVisible());
  await done.press('Enter');
  assert.equal(await editor.isVisible(),false);
  await page.locator('.touch-edit').click();
  await done.click();
  assert.equal(await editor.isVisible(),false);
  await touch('.touch-edit');
  assert.ok(await editor.isVisible());
  await page.dragAndDrop('.touch-catalog [data-shortcut=parallel]','.touch-quick [data-shortcut=face]');
  assert.deepEqual(await shortcuts(),['contours2d','parallel','face']);
  await touch('.touch-edit-done');
  // Closing the editor must leave the settings underneath untouched.
  await editor.waitFor({state:'hidden'});
  assert.equal(await editor.isVisible(),false);
  assert.ok(await layout.isVisible(),'editing shortcuts must not start an operation');
  await layout.selectOption('classic');
  assert.equal(await page.locator('.touch-edit,.touch-edit-setting,#tablet-shortcuts').count(),0);
  assert.equal(await isTablet(),false);
  await page.reload();
  await touch('#startup-continue');
  assert.equal(await isTablet(),false);
  const canvas=page.locator('#view');
  const bounds=await canvas.boundingBox();
  const x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2;
  const before=await canvas.screenshot();
  await fingers('Start',[1,x,y],[2,x+70,y]);
  await fingers('Move',[1,x-30,y+15],[2,x+110,y+15]);
  await fingers('End');
  const zoomed=await canvas.screenshot();
  assert.notDeepEqual(zoomed,before,'pinch is still active in classic mode');
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+55,y+30,{steps:4});
  await page.mouse.up();
  assert.notDeepEqual(await canvas.screenshot(),zoomed,'mouse rotation remains active');
  await page.locator('#app-settings-button').focus();
  await page.keyboard.press('Enter');
  await layout.selectOption('tablet');
  assert.equal(await isTablet(),true);
  assert.deepEqual(await shortcuts(),['contours2d','parallel','face'],'persist across offline reload and layout changes');
  await touch('.touch-edit');
  assert.ok(await editor.isVisible());
  await touch('.touch-pins [data-shortcut=face]');
  await touch('.touch-edit');
  assert.deepEqual(await shortcuts(),['contours2d','parallel']);
  await touch('.touch-more .touch-trigger');
  await page.locator('.touch-more').getByText('Machines',{exact:true}).tap();
  assert.ok(await page.locator('#tab-machine[aria-selected=true]').isVisible());
  assert.ok(await page.locator('#tab-library').isVisible()&&await page.locator('#tab-presetlibrary').isVisible());
  for(const [left,right] of [['maxFeed','acceleration'],['holderDiameter','holderLength']]){
   const a=await page.locator('#machine-'+left).boundingBox();
   const b=await page.locator('#machine-'+right).boundingBox();
   assert.ok(Math.abs(a.y-b.y)<1&&a.height===b.height);
  }
  await touch('.ribbon [data-panel=setup]');
  assert.equal(await page.locator('#tab-machine').count(),0);
  assert.ok(await page.locator('#tab-stock').isVisible());
  await touch('#close-inspector');
  await touch('[data-shortcut="parallel"]');
  assert.ok(await page.locator('#tab-strategy').isVisible());
  await touch('#close-inspector');
  await page.reload();
  await touch('#startup-continue');
  assert.equal(await isTablet(),true);
  for(const width of [360,390,768,1024]){
   await page.setViewportSize({width,height:768});
   await page.waitForFunction(w=>innerWidth===w,width);
   const more=await page.locator('.touch-more .touch-trigger').boundingBox();
   assert.ok(more.x+more.width<=width&&more.y>=44);
  }
  const desktop=await browser.newPage({viewport:{width:1280,height:800}});
  await desktop.goto(origin);
  await desktop.locator('#startup-continue').click();
  await desktop.locator('body:not(.tablet)>.ribbon').waitFor();
  await desktop.setViewportSize({width:840,height:610});
  await desktop.locator('.touch-project').waitFor();
  await desktop.locator('.touch-more .touch-trigger').click();
  await desktop.locator('#app-settings-button').click();
  await desktop.locator('#workspace-layout').selectOption('tablet');
  await desktop.setViewportSize({width:1280,height:800});
  await desktop.locator('body.tablet>.ribbon').waitFor();
  await desktop.locator('#workspace-layout').selectOption('auto');
  await desktop.locator('body:not(.tablet)>.ribbon').waitFor();
  await desktop.close();
  await touch('#pick-zero');
  await fingers('Start',[1,300,350]);
  await fingers('Start',[1,300,350],[2,420,350]);
  await fingers('Move',[1,312,366],[2,432,366]);
  await fingers('Move',[1,282,366],[2,462,366]);
  await fingers('Move',[1,252,366],[2,492,366]);
  await fingers('End');
  assert.equal(await page.locator('#pick-zero').getAttribute('aria-pressed'),'true');
  await touch('.touch-finish');
  await touch('[data-shortcut="contours2d"]');
  await touch('#tab-area');
  await touch('#pick-curved-boundary');
  assert.equal(await page.locator('body').getAttribute('data-dock'),'');
  await touch('.touch-restore');
  await touch('.touch-fold');
  assert.equal(await page.locator('#pick-curved-boundary').getAttribute('aria-pressed'),'true');
  await touch('.touch-finish');
  for(const [width,height] of [[1024,768],[768,1024],[768,370]]){
   await page.setViewportSize({width,height});
   // The last rotation changes height only. Wait for the app's visualViewport handler.
   await page.waitForFunction(([w,h])=>innerWidth===w&&document.body.style.getPropertyValue('--touch-height')===h+'px'
    &&document.querySelector('#view').clientWidth>=w-320,[width,height]);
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
  // Neither the broken package nor the verified one can replace an active project.
  stage='broken';
  await context.setOffline(false);
  const checkUpdate=()=>page.evaluate(async()=>(await navigator.serviceWorker.getRegistration()).update().then(()=>true));
  await checkUpdate();
  await page.waitForFunction(()=>document.querySelector('.touch-missing')?.textContent.includes('Update incomplete'));
  await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.getRegistration();
   const job=registration.installing;
   if(job?.state==='installing')await new Promise(resolve=>job.addEventListener('statechange',resolve,{once:true}));
   if(registration.waiting||registration.installing)throw Error('incomplete update still pending');
  });
  assert.equal(await page.locator('#web-version[data-update]').count(),0);
  assert.equal(await page.locator('#web-version').textContent(),'v'+release);
  stage='complete';
  await checkUpdate();
  await page.locator('#web-version[data-update]').waitFor();
  await touch('#web-version');
  const status='.touch-update-status';
  assert.equal(await page.locator(status).innerText(),'Save and close your projects before updating.');
  assert.equal(await page.locator('#web-version').textContent(),'v'+release);
  assert.equal(await page.inputValue('#sim-progress'),progress);
  const other=await context.newPage();
  other.setDefaultTimeout(20000);
  other.on('pageerror',error=>failures.push(error.message));
  await other.goto(origin);
  await other.locator('#startup-continue').tap();
  const badge=other.locator('#web-version[data-update]');
  await badge.tap();
  await other.waitForFunction(()=>document.querySelector('.touch-update-status')?.textContent.includes('Close other Oficina CAM'));
  assert.equal(await badge.textContent(),'v'+release);
  await other.locator('#web-version-dialog .desktop-update-actions button:visible').last().tap();
  await page.close();
  stage='offline';
  await context.setOffline(true);
  await badge.tap();
  await other.waitForFunction(v=>document.querySelector('meta[name=application-version]')?.content===v,next);
  await other.locator('#startup-continue').tap();
  await other.waitForFunction(()=>document.querySelector('.touch-offline')?.textContent==='Available offline');
  assert.equal(await other.locator('#web-version').textContent(),'v'+next);
  assert.equal(await badge.count(),0);
  assert.deepEqual(failures,[]);
  console.log('Touch, offline CAM, failed download, project and window guards, and offline upgrade passed.');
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
