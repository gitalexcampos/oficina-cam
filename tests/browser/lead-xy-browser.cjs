// Run with playwright-core and CAM_BROWSER pointing at a local Chromium build.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const server=createDevServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[],by=id=>page.locator('#'+id);
  page.setDefaultTimeout(9000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await by('startup-continue').click();
  await page.locator('#workbench-operations button[data-cam-help="contours2d"]').click();
  await by('tab-linking').click();
  await by('lead-enabled').check();
  for(const role of ['entry','exit']){
   const field=id=>by('lead-'+role+'-'+id),list=field('list'),rows=list.locator('.lead-position-row');
   const xy=async(x,y)=>{
    await field('x').fill(String(x));await field('y').fill(String(y));
   };
   const select=i=>list.locator('[data-select="'+i+'"]').click();
   const remove=i=>list.locator('[data-remove="'+i+'"]').click();
   await field('kind').selectOption('point');
   await xy(10,14);
   for(let i=1;i<8;i++){
    await field('add').click();
    assert.equal(await field('x').inputValue(),'');
    assert.equal(await field('y').inputValue(),'');
    await xy(10+5*i,14+2*i);
   }
   assert.equal(await field('count').textContent(),'8');
   assert.equal(await rows.count(),8);
   assert.ok(await list.evaluate(el=>el.scrollTop>0&&el.scrollHeight>el.clientHeight));
   await select(0);
   assert.equal(Number(await field('x').inputValue()),10);
   assert.equal(Number(await field('y').inputValue()),14);
   await xy(12.25,15.125);
   await select(7);
   assert.equal(Number(await field('x').inputValue()),45);
   await select(0);
   assert.equal(Number(await field('x').inputValue()),12.25);
   assert.equal(Number(await field('y').inputValue()),15.125);
   await remove(0);await remove(3);
   assert.equal(await rows.count(),6);
   await select(0);
   assert.equal(Number(await field('x').inputValue()),15);
   await select(3);
   assert.equal(Number(await field('x').inputValue()),35);
   assert.equal(await field('mode').inputValue(),'preferred');
  }
  for(const lang of ['pt','de','it','ru','es','fr','en']){
   await by('app-language').selectOption(lang);
   assert.ok(await by('lead-options').evaluate(el=>el.scrollWidth<=el.clientWidth+1),lang);
   if(lang!=='pt')assert.doesNotMatch(await by('lead-options').innerText(),/posição|pontos|\bcavidade\b/i);
   if(lang==='pt'&&process.env.CAM_XY_SCREENSHOT){
    await by('lead-entry-list').scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.CAM_XY_SCREENSHOT});
   }
  }
  await by('lead-entry-clear').click();
  assert.equal(await by('lead-entry-list').locator('button').count(),0);
  assert.equal(await by('lead-entry-mode').inputValue(),'auto');
  assert.equal(await by('lead-exit-count').textContent(),'6');
  await by('lead-exit-mode').selectOption('auto');
  assert.equal(await by('lead-exit-list').locator('button').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS 2D Roughing · two sets of XY picks, scroll, edit and remove positions, clear by role, seven languages.');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
