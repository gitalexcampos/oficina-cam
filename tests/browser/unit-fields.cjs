// Exercise real native editing, including focus/blur, changes, input events and
// dynamically mounted dialogs. Run like the other playwright-core checks.
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {chromium}=require('playwright-core');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const server=createDevServer().listen(0,'127.0.0.1');
 await once(server,'listening');
 const site='http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=route.request().url();
   if(url===site)return route.fulfill({contentType:'text/html',body:`
    <input id="diameter" type="number" min=".001" step=".1" value="4">
    <input id="feed" type="number" step="any" value="254">
    <input id="feedPerTooth" type="number" step="any">
    <input id="flutes" type="number" value="2">
    <input id="cuttingSpeed" type="number" step="any">
    <input id="rpm" type="number" value="12000">
    <input id="fixture-rotation" type="number" value="45">
    <input id="machine-a-acceleration" type="number" value="90">
    <input id="machine-acceleration" type="number" value="127">`});
   return url.startsWith(site)?route.continue():route.abort();
  });
  await page.goto(site);
  await page.evaluate(async()=>{
   const units=await import('./units.js'),fields=await import('./unit-fields.js');
   fields.installUnitFields();
   window.switchUnits=unit=>{units.setProjectUnit(unit);fields.refreshUnitFields();};
   window.read=input=>[input.value,input.valueAsNumber,fields.displayedFieldValue(input),input.checkValidity()];
   window.changes=[];
   document.getElementById('diameter').addEventListener('change',e=>changes.push(e.target.valueAsNumber));
   const {syncCuttingParameters}=await import('./feed-per-tooth.js');
   const field=id=>document.getElementById(id);
   const controls={diameter:field('diameter'),rpm:field('rpm'),flutes:field('flutes'),feed:field('feed'),
    tooth:field('feedPerTooth'),vc:field('cuttingSpeed')};
   controls.tooth.oninput=()=>syncCuttingParameters(controls,'tooth');
   controls.feed.oninput=()=>syncCuttingParameters(controls,'feed');
  });
  const d=page.locator('#diameter'),read=locator=>locator.evaluate(el=>window.read(el));
  await d.selectText();
  await page.keyboard.type('1/4 in');
  await d.blur();
  assert.deepEqual((await read(d)).slice(0,3),['6.35',6.35,'6.35']);
  assert.equal(await page.evaluate(()=>changes.at(-1)),6.35);
  await d.selectText();await page.keyboard.type('0.125000012 in');await d.blur();
  assert.equal((await read(d))[1],3.1750003048);
  await d.evaluate(el=>{el.value=6.35;});
  await page.evaluate(()=>switchUnits('in'));
  assert.deepEqual(await read(d),['6.35',6.35,'0.25',true]);
  for(const [id,value] of [['feed','10'],['rpm','12000'],['fixture-rotation','45'],['machine-a-acceleration','90'],['machine-acceleration','5']]){
   assert.equal((await read(page.locator('#'+id)))[2],value,id);
  }
  await page.locator('#feedPerTooth').fill('0.001');
  assert.deepEqual(await read(page.locator('#feed')),['609.6',609.6,'24',true]);
  await page.locator('#feed').fill('48 in/min');
  assert.equal((await read(page.locator('#feedPerTooth')))[2],'0.002');
  assert.ok(Math.abs(Number((await read(page.locator('#cuttingSpeed')))[2])-Math.PI*250)<1e-6);
  await d.fill('2 1/2');await d.blur();
  assert.deepEqual(await read(d),['63.5',63.5,'2.5',true]);
  await d.fill('6,35 mm');await d.blur();
  assert.deepEqual(await read(d),['6.35',6.35,'0.25',true]);
  await d.fill('1/0');
  assert.equal((await read(d))[3],false);
  await d.fill('0');
  assert.equal((await read(d))[3],false);
  await d.fill('0.25');
  await d.press('ArrowUp');
  assert.equal((await read(d))[1],6.45);
  await d.evaluate(el=>el.max='6');
  assert.equal((await read(d))[3],false);
  await d.press('ArrowDown');
  assert.equal((await read(d))[1],6);
  await d.blur();
  const precise=1.012345678912345;
  await d.evaluate((el,v)=>{el.valueAsNumber=v;},precise);
  await page.evaluate(()=>{
   for(let i=0;i<20;i++){switchUnits('mm');switchUnits('in');}
   document.body.insertAdjacentHTML('beforeend','<input type="number" id="library-feed" value="508"><input type="number" id="library-diameter" value="3.175">');
  });
  assert.equal((await read(d))[1],precise);
  assert.equal((await read(page.locator('#library-feed')))[2],'20');
  assert.equal((await read(page.locator('#library-diameter')))[2],'0.125');
  await page.evaluate(()=>switchUnits('mm'));
  assert.equal(await d.getAttribute('type'),'number');
  assert.equal((await read(d))[1],precise);
  assert.deepEqual(errors,[]);
  console.log('PASS: dimensional inputs, metric and imperial editing, dynamic forms and precision');
 }finally{
  await browser?.close();server.close();server.closeAllConnections();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
