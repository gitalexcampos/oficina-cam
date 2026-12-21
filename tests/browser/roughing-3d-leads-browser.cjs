// Run against a local development server or set CAM_PORTABLE for the offline HTML.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
 const {plate}=await import('../helpers/roughing-3d-lead-model.mjs');
 const {detectCavity}=await import('../../src/cam/3d/cavity.js');
 const {serializeProject,parseProject}=await import('../../src/projects/project.js');
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const model=plate(),areaCavities=[15,57].map(x=>detectCavity(model,{x,y:15}));
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const tool={id:'flat',name:'Flat 4',toolNumber:4,tool:'flat',diameter:4,flute:20,reach:22,flutes:2,feed:1000,plunge:333,rpm:12000,notes:''};
 const parameters={...setup,...tool,operation:'adaptive3d',areaMode:'cavity',areaCavities,contourOrder:'cavity',depth:3,step:1,
  safe:10,resolution:.5,meshMode:'adaptive',meshTolerance:.1,allowance:.2,direction:'x',adaptiveLoad:.8,adaptiveFineStep:0,
  adaptiveHelixDiameter:2,adaptiveRampAngle:3,limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:-6.202};
 const project=serializeProject({name:'3D pockets',modelName:'Pockets.stl',originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters,toolNumber:4},operations:[{id:1,name:'3D pockets',toolNumber:4,parameters}],tools:[tool]});
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,page;
 const errors=[],by=id=>page.locator('#'+id);
 const edit=async buffer=>{
  if(await by('startup-continue').isVisible())await by('startup-continue').click();
  await by('project-file').setInputFiles({name:'Pockets.ofcam',mimeType:'application/json',buffer});
  await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
  await by('tab-linking').click();
 };
 const strategy=async mode=>{
  await by('tab-strategy').click();
  await by('adaptiveStrategy').selectOption(mode);
  await by('tab-linking').click();
 };
 const clickModel=async x=>{
  const box=await by('view').boundingBox(),scale=Math.min((box.width-80)/72,(box.height-65)/30);
  await page.mouse.click(box.x+box.width/2+(x-36)*scale,box.y+box.height/2);
 };
 const calculate=async()=>{
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||
   document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
 };
 const snap=async name=>{
  if(!process.env.CAM_SHOTS)return;
  fs.mkdirSync(process.env.CAM_SHOTS,{recursive:true});
  await page.mouse.move(25,30);
  await page.screenshot({path:process.env.CAM_SHOTS+'/'+name+'.png'});
 };
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({offline:!!html,viewport:{width:1560,height:1040}});
  page.setDefaultTimeout(30000);
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'3D pockets':undefined));
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  await edit(Buffer.from(project));
  const lengths={contour:'.2',engagement:'.15',trochoidal:'.1',auto:'.25'};
  for(const [mode,value] of Object.entries(lengths)){
   await strategy(mode);
   assert.equal(await by('lead-enabled').isChecked(),false,mode);
   await by('lead-enabled').check();
   assert.ok(await by('lead-spatial').isVisible());
   assert.ok(await by('lead-spatial-tip').isVisible());
   assert.equal(await by('lead-reverse').isVisible(),false);
   assert.equal(await by('lead-entry-kind').inputValue(),'point');
   assert.ok(await by('lead-entry-kind').isDisabled());
   assert.ok(await by('lead-entry-mode').locator('[value="required"]').isDisabled());
   await by('lead-in-length').fill(value);
  }
  for(const mode of ['engagement','trochoidal','auto','contour']){
   await strategy(mode);
   assert.equal(Number(await by('lead-in-length').inputValue()),Number(lengths[mode]));
   if(mode!=='contour'){
    await calculate();
    assert.equal(await by('contourOrder').inputValue(),'cavity');
    assert.equal(await by('adaptiveMotion').inputValue(),'continuous');
    console.log('PASS',mode,'calculation');
   }
  }
  const hints=new Set();
  for(const lang of ['pt','es','de','it','fr','ru','en']){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(previous=>!previous.includes(document.getElementById('lead-spatial').innerText),[...hints]);
   hints.add(await by('lead-spatial').innerText());
  }
  assert.equal(hints.size,7);
  assert.match(await by('lead-spatial').innerText(),/3D Roughing/);
  await by('lead-in-length').fill('9');
  await calculate();
  assert.ok(await by('lead-warning').isVisible());
  assert.match(await by('lead-warning').innerText(),/above the stock/);
  await by('lead-in-length').fill('42');
  await by('generate').click();
  await page.waitForFunction(()=>document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isDisabled());
  await by('lead-in-length').fill(lengths.contour);
  assert.equal(await by('lead-warning').isVisible(),false);
  console.log('PASS clearance warning and oversized lead rejected');
  await by('lead-entry-pick').click();
  for(const [i,x] of [15,57].entries()){
   await clickModel(x);
   assert.equal(await by('lead-entry-count').textContent(),String(i+1));
   assert.ok(Math.abs(Number(await by('lead-entry-x').inputValue())-x)<.3);
  }
  await page.keyboard.press('Escape');
  assert.equal(await by('lead-entry-mode').inputValue(),'preferred');
  assert.equal(await by('lead-entry-pick').getAttribute('aria-pressed'),'false');
  for(const x of [15,57]){
   if(x===57)await by('lead-exit-add').click();
   await by('lead-exit-x').fill(String(x));
   await by('lead-exit-y').fill('15');
  }
  assert.equal(await by('lead-exit-count').textContent(),'2');
  await by('lead-match').uncheck();
  const shapes={'in-radius':.2,'in-angle':90,'in-vertical':.15,'out-length':.2,'out-radius':.2,'out-angle':60,'out-vertical':.1};
  for(const [id,value] of Object.entries(shapes))await by('lead-'+id).fill(String(value));
  await strategy('auto');
  assert.equal(await by('lead-entry-mode').inputValue(),'auto');
  await strategy('contour');
  assert.equal(await by('lead-entry-count').textContent(),'2');
  await snap('3d-positions');
  console.log('PASS drafts, position picking, manual XY and seven languages');
  await calculate();
  await by('iso').click();
  await by('lead-match').evaluate(el=>el.scrollIntoView({block:'center'}));
  await snap('3d-leads');
  await by('save-operation').click();
  await page.locator('button[data-cam-help="output"]').click();
  await by('code').click();
  const nc=await page.locator('#modalbody pre').textContent();
  assert.match(nc,/G54 G64/);
  assert.match(nc,/G1 .*Z-/);
  await by('close').click();
  const downloaded=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await downloaded).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks);
  const saved=parseProject(buffer.toString('utf8')).operations[0].parameters;
  assert.equal(saved.contourOrder,'cavity');
  assert.equal(saved.leads.out.angle,60);
  assert.equal(saved.leads.in.vertical,.15);
  for(const role of ['entry','exit']){
   assert.equal(saved.leads[role].kind,'point');
   assert.equal(saved.leads[role].additional.length,1);
   assert.equal(saved.leads[role].additional[0].kind,'point');
  }
  await page.reload();
  await edit(buffer);
  assert.equal(await by('lead-entry-count').textContent(),'2');
  assert.equal(await by('lead-exit-count').textContent(),'2');
  for(const [id,value] of Object.entries(shapes))assert.equal(Number(await by('lead-'+id).inputValue()),value);
  await by('tab-area').click();
  await by('cavity-list').locator('button').last().click();
  await by('tab-linking').click();
  assert.equal(await by('lead-entry-mode').inputValue(),'auto');
  assert.equal(await by('lead-exit-mode').inputValue(),'auto');
  assert.equal(await by('lead-entry-add').isVisible(),false);
  await by('lead-entry-pick').click();await clickModel(15);
  assert.equal(await by('lead-entry-pick').getAttribute('aria-pressed'),'false');
  assert.equal(await by('lead-entry-mode').inputValue(),'preferred');
  await by('tab-area').click();await by('area-clear').click();
  await by('tab-linking').click();
  assert.equal(await by('lead-positions').isVisible(),false);
  assert.ok(await by('lead-in-radius').isVisible());
  assert.ok(await by('lead-spatial-area').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS 3D Roughing leads, calculation, Mach3, save/reopen and cavity changes');
 }catch(error){
  if(page&&!page.isClosed())console.error(await page.locator('#status,#area-summary,#calculation-status').allTextContents());
  throw error;
 }finally{await browser?.close();server?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
