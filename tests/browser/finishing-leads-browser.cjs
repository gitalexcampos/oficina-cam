// Local server by default. Set CAM_PORTABLE to exercise the offline single-file build.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');

(async()=>{
 const {plate}=await import('../helpers/roughing-3d-lead-model.mjs');
 const {detectCavity}=await import('../../src/cam/3d/cavity.js');
 const {serializeProject,parseProject}=await import('../../src/projects/project.js');
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {leadGeometryKey}=await import('../../src/cam/leads/options.js');
 const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const tool={id:'ball',name:'Ball 2',toolNumber:4,tool:'ball',diameter:2,flute:12,reach:26,flutes:2,feed:800,plunge:150,rpm:15000,notes:''};
 function project(operation,{splitLevels=false}={}){
  const model=plate();
  // One available pocket and one whose floor is exactly at the upper Z limit.
  if(splitLevels)for(const t of model.triangles)for(let i=2;i<t.length;i+=3)if(t[i]===-6.5&&t[i-2]<40)t[i]=-3;
  const areaCavities=[15,57].map(x=>detectCavity(model,{x,y:15}));
  const parameters={...setup,...tool,operation,areaMode:'cavity',areaCavities,safe:10,resolution:.25,step:.5,depth:.5,direction:'x',
   meshMode:'adaptive',meshTolerance:.05,allowance:.05,pathControl:'continuous',
   limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
  if(operation!=='parallel')Object.assign(parameters,{zPrecleared:true,zSlopeMin:operation==='scallop'?0:45,zSlopeMax:operation==='scallop'?45:90});
  if(operation==='scallop')parameters.scallopHeight=.06;
  if(splitLevels)Object.assign(parameters,{scallopRefine:true,limitTopOffset:-3});
  return Buffer.from(serializeProject({name:'Finishing',modelName:'Pockets.stl',originalModel:model,rotation:[0,0,0],setup,
   draft:{parameters,toolNumber:4},operations:[{id:1,name:'Finishing',toolNumber:4,parameters}],tools:[tool]}));
 }
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port;
 let browser,page;
 const errors=[],by=id=>page.locator('#'+id);
 async function edit(buffer){
  await page.goto(url);
  if(await by('startup-continue').isVisible())await by('startup-continue').click();
  await by('project-file').setInputFiles({name:'Finishing.ofcam',mimeType:'application/json',buffer});
  await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
  await by('tab-linking').click();
 }
 async function test(operation,hint){
  await edit(project(operation));
  assert.ok(await by('lead-finish-'+hint).isVisible());
  assert.equal(await by('lead-enabled').isChecked(),false);
  const transfers=by('lead-optimize-transfers'),joins=by('lead-reduce-fragments'),report=by('lead-finish-report');
  assert.equal(await by('lead-finish-links').isVisible(),false);
  await by('lead-enabled').check();
  assert.ok(await transfers.isVisible()&&await joins.isVisible());
  assert.equal(await transfers.isChecked(),false);
  assert.equal(await joins.isChecked(),false);
  assert.equal(await report.isVisible(),false);
  assert.ok(await by('lead-finish-tip').isVisible());
  assert.ok(await by('lead-finish-stock').isVisible());
  assert.equal(await by('lead-reverse').isVisible(),false);
  assert.equal(await by('lead-follow-surface').isVisible(),operation!=='zContour');
  assert.equal(await by('lead-precleared').isVisible(),operation==='parallel');
  if(operation==='parallel'){
   assert.equal(await by('lead-precleared').isChecked(),false);
   assert.ok(await joins.isDisabled()&&await transfers.isEnabled());
   assert.ok(await by('lead-fragment-confirm').isVisible());
   await by('lead-precleared').check();
   await joins.check();
   await by('tab-strategy').click();
   await by('parallelMultiLayer').check();
   await by('tab-linking').click();
   assert.equal(await by('lead-precleared').isVisible(),false);
   assert.ok(await joins.isDisabled()&&await transfers.isEnabled());
   assert.ok(await by('lead-fragment-restricted').isVisible());
   assert.equal(await joins.isChecked(),false);
   await by('tab-strategy').click();
   await by('parallelMultiLayer').uncheck();
   await by('tab-linking').click();
   assert.equal(await by('lead-precleared').isChecked(),false);
   await by('lead-precleared').check();
  }else{
   await by('tab-area').click();
   await by('zPrecleared').uncheck();
   await by('tab-linking').click();
   assert.ok(await joins.isDisabled()&&await by('lead-fragment-area').isVisible());
   await by('tab-area').click();
   await by('zPrecleared').check();
   await by('tab-linking').click();
  }
  assert.ok(await joins.isEnabled());
  const optimizeTransfers=operation!=='scallop',reduceFragments=operation!=='parallel';
  if(optimizeTransfers)await transfers.check();
  if(reduceFragments)await joins.check();
  if(operation!=='zContour'){
   assert.ok(await by('lead-follow-surface').isChecked());
   if(operation==='parallel')await by('lead-follow-surface').uncheck();
  }
  for(const role of ['entry','exit']){
   assert.equal(await by('lead-'+role+'-kind').inputValue(),'point');
   assert.ok(await by('lead-'+role+'-kind').isDisabled());
   assert.ok(await by('lead-'+role+'-mode').locator('[value="required"]').isDisabled());
  }
  const texts=new Set(),transferLabels=new Set(),joinLabels=new Set();
  for(const lang of ['pt','es','de','it','fr','ru','en']){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(({id,previous})=>!previous.includes(document.getElementById(id).innerText),
    {id:'lead-finish-'+hint,previous:[...texts]});
   texts.add(await by('lead-finish-'+hint).innerText());
   transferLabels.add(await transfers.locator('..').innerText());
   joinLabels.add(await joins.locator('..').innerText());
  }
  assert.equal(texts.size,7);
  assert.equal(transferLabels.size,7);
  assert.equal(joinLabels.size,7);
  await by('lead-entry-pick').click();
  const box=await by('view').boundingBox(),scale=Math.min((box.width-80)/72,(box.height-65)/30);
  // Request a reachable endpoint on the left and a point away from the
  // available ends on the right. The second must trigger the visual warning.
  const left=operation==='parallel'?[23.75,15.5]:operation==='zContour'?[6.058,13.461]:[11.141,11.049];
  for(const [x,y] of [left,[49,15]]){
   await page.mouse.click(box.x+box.width/2+(x-36)*scale,box.y+box.height/2+(15-y)*scale);
   assert.ok(Math.abs(Number(await by('lead-entry-x').inputValue())-x)<.3);
   assert.ok(Math.abs(Number(await by('lead-entry-y').inputValue())-y)<.3);
  }
  await page.keyboard.press('Escape');
  for(const [x,y] of [operation==='parallel'?[6.25,6.5]:left,[49,20]]){
   if(x===49)await by('lead-exit-add').click();
   await by('lead-exit-x').fill(String(x));
   await by('lead-exit-y').fill(String(y));
  }
  for(const role of ['entry','exit']){
   assert.equal(await by('lead-'+role+'-mode').inputValue(),'preferred');
   assert.equal(await by('lead-'+role+'-count').textContent(),'2');
  }
  await by('lead-match').uncheck();
  const shape={'in-length':.2,'in-radius':.2,'in-angle':90,'in-vertical':.15,'out-length':.2,'out-radius':.2,'out-angle':60,'out-vertical':.1};
  for(const [key,value] of Object.entries(shape))await by('lead-'+key).fill(String(value));
  console.log('PASS',operation,'defaults, hints in seven languages, multiple XY points, independent shapes');
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||
   document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
  assert.ok(await report.isVisible());
  assert.match(await by('lead-chain-count').textContent(),/^\d+ → \d+$/);
  assert.match(await by('lead-saved-time').textContent(),/^(?:[\d,.]+|\d+ h \d\d min \d\d) s$/);
  assert.match(await report.innerText(),/Estimated time saved/);
  assert.match(await by('lead-retract-count').textContent(),/^\d+$/);
  if(!optimizeTransfers)assert.equal(await by('lead-transfer-count').textContent(),'0');
  if(!reduceFragments)assert.equal(await by('lead-join-count').textContent(),'0');
  assert.ok(await by('lead-warning').isVisible());
  assert.match(await by('lead-warning').innerText(),/preferred position/i);
  if(process.env.CAM_SHOTS){
   const folder=process.env.CAM_SHOTS;
   fs.mkdirSync(folder,{recursive:true});
   await by('app-language').selectOption('pt');
   await report.evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.mouse.move(20,30);
   await page.screenshot({path:folder+'/'+operation+'-links.png'});
   await by('lead-enabled').evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.mouse.move(20,30);
   await page.screenshot({path:folder+'/'+operation+'-positions.png'});
   await by('iso').click();
   await by('lead-match').evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.screenshot({path:folder+'/'+operation+'-shapes.png'});
   await by('app-language').selectOption('en');
  }
  await by('save-operation').click();
  await page.locator('button[data-cam-help="output"]').click();
  await by('code').click();
  const nc=await page.locator('#modalbody pre').textContent();
  assert.match(nc,/G54 G64/);
  assert.match(nc,/G1 .*Z-/);
  await by('close').click();
  const download=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await download).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks),saved=parseProject(buffer.toString('utf8')).operations[0].parameters;
  assert.equal(saved.operation,operation);
  assert.equal(saved.leads.reverse,false);
  assert.equal(saved.leads.precleared,operation==='parallel'?true:undefined);
  assert.equal(saved.leads.optimizeTransfers,optimizeTransfers||undefined);
  assert.equal(saved.leads.reduceFragments,reduceFragments||undefined);
  if(operation!=='zContour')assert.equal(saved.leads.followSurface,operation==='scallop');
  for(const role of ['entry','exit']){
   assert.equal(saved.leads[role].id,leadGeometryKey(saved));
   assert.equal(saved.leads[role].additional.length,1);
  }
  await edit(buffer);
  assert.equal(await transfers.isChecked(),optimizeTransfers);
  assert.equal(await joins.isChecked(),reduceFragments);
  assert.equal(await report.isVisible(),false);
  if(operation==='parallel')assert.ok(await by('lead-precleared').isChecked());
  assert.equal(await by('lead-entry-count').textContent(),'2');
  assert.equal(await by('lead-exit-count').textContent(),'2');
  if(operation!=='zContour')assert.equal(await by('lead-follow-surface').isChecked(),operation==='scallop');
  for(const [key,value] of Object.entries(shape))assert.equal(Number(await by('lead-'+key).inputValue()),value);
  await by('tab-area').click();
  await by('cavity-list').locator('button').last().click();
  await by('tab-linking').click();
  for(const role of ['entry','exit'])assert.equal(await by('lead-'+role+'-mode').inputValue(),'auto');
  assert.equal(await by(operation==='parallel'?'lead-precleared':'zPrecleared').isChecked(),false);
  assert.ok(await joins.isDisabled());
  assert.equal(await joins.isChecked(),false);
  await edit(buffer);
  await page.locator('button[data-panel="setup"][data-cam-help="setup"]').click();
  await by('tab-stock').click();
  await by('marginX').fill('1');
  const approval=by(operation==='parallel'?'lead-precleared':'zPrecleared');
  assert.equal(await approval.isChecked(),false,'Stock change must invalidate the draft confirmation');
  await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
  await by('tab-linking').click();
  assert.equal(await approval.isChecked(),false,'Editing must not restore a confirmation for earlier stock');
  assert.ok(await joins.isDisabled());
  if(operation==='parallel'){
   const stale=parseProject(buffer.toString('utf8'));
   stale.operations[0].parameters.leads.entry.id='review';
   stale.operations[0].needsAreaReview=true;
   await edit(Buffer.from(serializeProject(stale)));
   assert.ok(await by('lead-finish-review').isVisible());
   assert.equal(await by('lead-entry-list').locator('[data-review]').count(),1);
   await by('tab-area').click();
   await by('project-area-confirm').click();
   assert.ok(await by('project-area-confirm').isVisible());
   await by('tab-linking').click();
   await by('lead-entry-clear').click();
   assert.equal(await by('lead-finish-review').isVisible(),false);
   await by('tab-area').click();
   await by('project-area-confirm').click();
   assert.equal(await by('project-area-confirm').isVisible(),false);
  }
  console.log('PASS',operation,'calculation, Mach3 preview, save/reopen, edit and geometry change');
 }
 async function testRefinement(){
  await edit(project('scallop'));
  assert.equal(await by('lead-enabled').isChecked(),false);
  await by('tab-strategy').click();
  const toggle=by('scallopRefine'),hint=by('scallop-refine-hint'),report=by('scallop-result');
  assert.ok(await toggle.isVisible()&&await hint.isVisible());
  assert.equal(await toggle.isChecked(),false);
  await toggle.check();
  const captions=new Set(),tips=new Set();
  for(const lang of ['pt','es','de','it','fr','ru','en']){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(previous=>!previous.includes(document.getElementById('scallop-refine-hint').innerText),[...tips]);
   captions.add(await toggle.locator('..').innerText());
   tips.add(await hint.innerText());
  }
  assert.equal(captions.size,7);
  assert.equal(tips.size,7);
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||
   document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
  assert.ok(await report.isVisible());
  assert.match(await report.innerText(),/Additional passes [\d,.]+ · Covered samples [\d,.]+ → [\d,.]+/);
  await by('app-language').selectOption('pt');
  await page.waitForFunction(()=>document.getElementById('scallop-result').innerText.includes('Passadas adicionais'));
  assert.match(await report.innerText(),/Amostras cobertas \d+\.\d{3} → \d+\.\d{3}/);
  if(process.env.CAM_SHOTS){
   const folder=process.env.CAM_SHOTS;
   fs.mkdirSync(folder,{recursive:true});
   await toggle.evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.mouse.move(20,30);
   await page.screenshot({path:folder+'/scallop-refinement.png'});
  }
  await by('app-language').selectOption('en');
  await by('save-operation').click();
  const download=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await download).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks);
  assert.equal(parseProject(buffer.toString('utf8')).operations[0].parameters.scallopRefine,true);
  await edit(buffer);
  await by('tab-strategy').click();
  assert.ok(await toggle.isChecked());
  await page.locator('button[data-panel="setup"][data-cam-help="setup"]').click();
  await by('tab-stock').click();
  await by('marginX').fill('1');
  assert.equal(await by('zPrecleared').isChecked(),false,'Changing the stock must revoke refinement approval even with links off');
  await page.locator('#program-list button').filter({hasText:'Edit'}).first().click();
  assert.equal(await by('zPrecleared').isChecked(),false);
  await edit(project('scallop',{splitLevels:true}));
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||
   document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
  const {translateText}=await import('../../src/i18n/i18n.js');
  for(const lang of ['pt','es','de','it','fr','ru','en']){
   await by('app-language').selectOption(lang);
   const key=translateText('Amostras sem cobertura pelo limite superior de Z',lang);
   await page.waitForFunction(key=>document.getElementById('scallop-result').innerText.includes(key),key);
   const missed=(await report.innerText()).split(key)[1];
   assert.match(missed,/^ · [1-9]/);
  }
  console.log('PASS Scallop refinement, seven languages, calculation, save/reopen and stock update without links');
 }
 async function testCone(file){
  await edit(fs.readFileSync(file));
  assert.ok(await by('lead-optimize-transfers').isChecked()&&await by('lead-reduce-fragments').isChecked());
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||
   document.getElementById('calculation-status').innerText.includes('Could not calculate'));
  assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
  const report=by('lead-finish-report'),joins=Number(await by('lead-join-count').textContent());
  const [before,after]=(await by('lead-chain-count').textContent()).split(' → ').map(Number);
  assert.ok(joins>0&&before-after===joins);
  const summaries=new Set();
  for(const lang of ['en','es','de','it','fr','ru','pt']){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(previous=>!previous.includes(document.getElementById('lead-finish-report').innerText),[...summaries]);
   summaries.add(await report.innerText());
  }
  assert.equal(summaries.size,7);
  assert.match(await report.innerText(),/Economia estimada/);
  assert.match(await by('lead-saved-time').textContent(),/^\d+ h \d\d min \d\d s$/);
  console.log('PASS STL cone',await report.innerText());
  if(process.env.CAM_SHOTS){
   const folder=process.env.CAM_SHOTS;
   fs.mkdirSync(folder,{recursive:true});
   await by('iso').click();
   await report.evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.mouse.move(20,30);
   await page.screenshot({path:folder+'/cone-links.png'});
  }
 }
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({offline:!!html,viewport:{width:1560,height:1040}});
  page.setDefaultTimeout(30000);
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Finishing':undefined));
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  if(process.env.CAM_CONE_TEST)await testCone(process.env.CAM_CONE_TEST);
  else{
   await testRefinement();
   if(!process.env.CAM_REFINE_TEST)for(const [op,hint] of [['parallel','parallel'],['zContour','z'],['scallop','scallop']])await test(op,hint);
  }
  assert.deepEqual(errors,[]);
 }catch(error){
  if(page&&!page.isClosed())console.error(await page.locator('#status,#area-summary,#calculation-status').allTextContents());
  throw error;
 }finally{await browser?.close();server?.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
