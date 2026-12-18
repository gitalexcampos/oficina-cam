// Offline: node tests/browser/rotary-heights-browser.cjs <portable folder> [evidence]
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.argv[2],'Oficina-CAM.html')).href,folder=process.argv[3];
(async()=>{
 if(folder)fs.mkdirSync(folder,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
 const errors=[],page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.setDefaultTimeout(16000);
 page.on('pageerror',e=>{console.error(e.message,e.stack?.slice(0,380));errors.push(e.message)});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const $=id=>page.locator('#'+id),click=id=>$(id).click(),fill=(id,n)=>$(id).fill(String(n));
 const shot=async k=>{if(folder)await page.screenshot({path:path.join(folder,k+'.png')});};
 async function open(mode){
  await page.goto('about:blank');await page.goto(url);await click('startup-continue');
  await page.evaluate(()=>setLanguage('pt',{persist:false}));
  if(mode!=='xyz'){await click('ribbon-four-axis');await click('workbench-'+mode);}
  if(mode==='indexed')await click('rotary-apply');
 }
 const op=id=>page.locator('#workbench-operations [data-cam-help="'+id+'"]').first().click();
 const values=()=>page.evaluate(()=>{const p=readParameters();return [p.safe,p.rotarySides??null,p.limitBottomRef,p.limitBottomOffset]});
 async function heights(drill=false){
  await click('tab-tool');
  assert.equal(await page.locator('#panel-tool :is(#safe,#drill-safe)').count(),0);
  await click('tab-heights');
  assert.equal(await $('safe').isVisible(),!drill);assert.equal(await $('drill-safe').isVisible(),drill);
  const id=drill?'drill-safe':'safe';
  await fill(id,36.25);assert.equal((await values())[0],36.25);
 }
 try{
  await open('xyz');await op('parallel');await heights();
  assert.equal((await values())[1],null);await shot('XYZ');
  await open('indexed');await op('adaptive3d');await heights();
  assert.deepEqual(await values(),[36.25,{left:22,right:22},'custom',0]);
  await fill('rotary-side-left',24);await fill('rotary-side-right',26);
  assert.deepEqual((await values())[1],{left:24,right:26});
  await click('tab-area');await click('tab-heights');
  assert.deepEqual((await values())[1],{left:24,right:26});
  await shot('Indexado');
  await fill('rotary-side-left',20);await click('generate');
  assert(await page.evaluate(()=>!worker&&!result&&document.getElementById('rotary-side-range').classList.contains('invalid')));
  await fill('rotary-side-left',24);
  const labels=[];
  for(const lang of ['en','es','it','fr','de','ru','pt']){
   await page.evaluate(l=>setLanguage(l,{persist:false}),lang);
   assert.deepEqual((await values())[1],{left:24,right:26});
   labels.push(await page.locator('#rotary-sides strong').textContent());
  }
  assert.equal(new Set(labels).size,7);
  await open('indexed');await op('drill');await heights(true);
  assert.deepEqual((await values())[1],{left:22,right:22});await shot('Furacao');
  await open('continuous');await click('ribbon-active-rough');await click('finish-current');
  await heights();assert(await $('finish-clearance').isVisible());assert(await $('wrap-clearance').isHidden());
  assert.deepEqual((await values())[1],{left:0,right:0});
  await fill('rotary-side-right',29);assert.deepEqual((await values())[1],{left:0,right:29});
  await shot('Rotativo');
  await open('continuous');await click('ribbon-active-trace');await $('wrap-string').fill('CAM');await click('wrap-create');await click('finish-continue');
  await heights();assert(await $('wrap-clearance').isVisible());assert(await $('finish-clearance').isHidden());
  assert.deepEqual((await values())[1],{left:0,right:0});
  await shot('Trace');assert.deepEqual(errors,[]);
  console.log('PASS: safety height and axial reserves, XYZ, indexed roughing and drilling, continuous roughing and Trace, seven languages.');
 }catch(error){await shot('Error');throw error;}finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,700));process.exitCode=1});
