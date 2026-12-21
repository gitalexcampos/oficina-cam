// Local smoke test. Set CAM_BROWSER and make playwright-core available.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {pathToFileURL}=require('node:url');
 const html=process.env.CAM_PORTABLE;
 const server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({offline:!!html,viewport:{width:1440,height:900}});
  page.setDefaultTimeout(8000);
  const errors=[],by=id=>page.locator('#'+id);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('response',r=>{if(r.status()>=400)console.error(r.url(),r.status());});
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  await by('startup-continue').click();
  // Concave vertex at the exact centre for screen-space picking in both strategies.
  const dxf=['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES','0','LWPOLYLINE','8','CUT','90','6','70','1',
   ...[[0,0],[40,0],[40,20],[20,20],[20,40],[0,40]].flatMap(([x,y])=>['10',x,'20',y]),'0','ENDSEC','0','EOF',''].join('\n');
  await by('file').setInputFiles({name:'Lead-test.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf)});
  await by('dxf-accept').click();
  await page.waitForFunction(()=>!document.querySelector('button[data-cam-help="trace"]').disabled);
  await page.locator('[aria-controls="ribbon-engraving-menu"]').click();
  await page.locator('#ribbon-engraving-menu [data-cam-help="trace"]').click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  await by('lead-enabled').check();
  for(const [lang,label] of Object.entries({pt:'Ligações',es:'Enlaces',de:'Verbindungen',fr:'Liaisons',it:'Collegamenti',ru:'Связки',en:'Linking'})){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(label=>document.getElementById('tab-linking').textContent===label,label);
   assert.equal(await by('lead-options').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(lang!=='pt')assert.doesNotMatch(await by('lead-options').innerText(),/Preferencial|Marcar saída|Inverter sentido|zero de trabalho/);
  }
  await by('lead-entry-kind').selectOption('point');
  await by('lead-entry-x').fill('10.7');
  await by('lead-entry-y').fill('1.5');
  assert.equal(await by('lead-entry-mode').inputValue(),'preferred');
  await by('lead-entry-clear').click();
  assert.equal(await by('lead-entry-mode').inputValue(),'auto');
  await by('lead-match').uncheck();
  await by('lead-out-radius').fill('1.5');
  await by('lead-out-side').selectOption('right');
  await by('lead-match').check();
  await by('tab-area').click();
  await by('pick-dxf-profile').click();
  const center=async()=>{
   const geometry=await by('view').boundingBox();
   assert(geometry.width>60);
   await page.mouse.click(geometry.x+geometry.width/2,geometry.y+geometry.height/2);
  };
  await center();
  await by('tab-linking').click();
  await by('lead-entry-kind').selectOption('vertex');
  await by('lead-entry-pick').click();
  assert.equal(await by('lead-entry-pick').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');
  assert.equal(await by('lead-entry-pick').getAttribute('aria-pressed'),'false');
  assert.equal(await by('tab-linking').isVisible(),true);
  await by('lead-entry-pick').click();
  await center();
  assert.equal(await by('lead-entry-mode').inputValue(),'preferred');
  const xy=await Promise.all(['x','y'].map(axis=>by('lead-entry-'+axis).inputValue()));
  assert(xy.every(v=>v!==''&&Number.isFinite(Number(v))));
  await by('lead-entry-mode').selectOption('required');
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled);
  await by('save-operation').click();
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),true);
  assert.equal(await by('lead-entry-mode').inputValue(),'required');
  assert.deepEqual(await Promise.all(['x','y'].map(axis=>by('lead-entry-'+axis).inputValue())),xy);
  await page.locator('#workbench-operations button[data-cam-help="profile2d"]').click();
  const discard=page.locator('#operation-confirm[open] #operation-confirm-discard');
  if(await discard.isVisible())await discard.click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  await by('tab-area').click();
  await by('pick-dxf-profile').click();
  await center();
  await by('tab-linking').click();
  await by('lead-enabled').check();
  await by('lead-exit-kind').selectOption('vertex');
  await by('lead-exit-pick').click();
  await center();
  assert.equal(await by('lead-exit-mode').inputValue(),'preferred');
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled);
  await by('save-operation').click();
  await page.locator('#workbench-operations button[data-cam-help="contours2d"]').click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS Trace and 2D Contour, seven locales, manual and picked positions, calculation, save/edit, reset and tab isolation');
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
