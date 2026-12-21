// Local browser or offline portable. Optional CAM_SHOTS saves the working view.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {adaptivePocketProject}=await import('../helpers/adaptive-lead-model.mjs');
 const {parseProject}=await import('../../src/projects/project.js');
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const project=await adaptivePocketProject(),html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 const strategy=process.argv.includes('--auto')?'auto':process.argv.includes('--trochoidal')?'trochoidal':'engagement';
 const label={auto:'Automático',trochoidal:'Trocoidal',engagement:'Adaptativo'}[strategy];
 const example=strategy==='auto'?'Automatico-Ligacoes':label+'-Ligacoes';
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({offline:!!html,viewport:{width:1560,height:1040}});
  const errors=[],by=id=>page.locator('#'+id);
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Adaptive':undefined));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  const edit=async buffer=>{
   if(await by('startup-continue').isVisible())await by('startup-continue').click();
   await by('app-language').selectOption('pt');
   await by('project-file').setInputFiles({name:'Adaptativo.ofcam',mimeType:'application/json',buffer});
   await page.locator('#program-list button').filter({hasText:'Editar'}).first().click();
   await by('tab-linking').click();
  };
  const selectStrategy=async mode=>{
   await by('tab-strategy').click();
   await by('roughing2dStrategy').selectOption(mode);
   await by('tab-linking').click();
  };
  const generate=async()=>{
   await by('generate').click();
   await page.waitForFunction(()=>!document.getElementById('save-operation').disabled||/Não foi possível/.test(document.getElementById('calculation-status').innerText));
   assert.ok(await by('save-operation').isEnabled(),await by('calculation-status').innerText());
  };
  const snap=async name=>{
   if(!process.env.CAM_SHOTS)return;
   fs.mkdirSync(process.env.CAM_SHOTS,{recursive:true});
   await page.mouse.move(25,30);await page.waitForTimeout(350);
   await page.screenshot({path:process.env.CAM_SHOTS+'/'+name+'.png'});
  };
  await edit(Buffer.from(project));
  if(strategy!=='engagement'){
   await by('lead-enabled').check();
   await by('lead-in-length').fill('1.6');
   await selectStrategy(strategy);
   await by('operation-name').fill(label+' 2D');
   assert.equal(await by('lead-'+strategy).isVisible(),true);
   assert.equal(await by('lead-adaptive').isVisible(),false);
  }
  assert.equal(await by('lead-enabled').isChecked(),false);
  await by('lead-enabled').check();
  assert.equal(await by('lead-positions').isVisible(),false);
  await by('lead-match').uncheck();
  const input={'in-length':1,'in-radius':2,'in-angle':90,'in-vertical':.5,
   'out-length':.75,'out-radius':1,'out-angle':60,'out-vertical':.25};
  for(const [id,value] of Object.entries(input))await by('lead-'+id).fill(String(value));
  if(strategy!=='engagement'){
   await selectStrategy('engagement');
   assert.equal(await by('lead-in-length').inputValue(),'1.6');
   assert.equal(await by('lead-match').isChecked(),true);
   await selectStrategy(strategy);
   assert.equal(await by('lead-match').isChecked(),false);
   for(const [id,value] of Object.entries(input))assert.equal(Number(await by('lead-'+id).inputValue()),value);
  }
  await generate();
  if(strategy!=='engagement'){
   const status=await by('contour-result').innerText();
   assert.match(status,strategy==='auto'?/Ciclos trocoidais · 0.*automático escolheu o adaptativo/:/Ciclos trocoidais · [1-9]/);
   console.log(status);
  }
  await by('iso').click();
  await by('lead-match').evaluate(el=>el.scrollIntoView({block:'center'}));
  await snap(example);
  await by('save-operation').click();
  await page.locator('button[data-cam-help="output"]').click();
  await by('code').click();
  const nc=await page.locator('#modalbody pre').textContent();
  assert.match(nc,/G54 G61/);assert.match(nc,/G64/);
  assert.match(nc,/Z0\.7(?:0+)? F150/);
  await by('close').click();
  const download=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await download).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks);
  const saved=parseProject(buffer.toString('utf8')).operations[0].parameters;
  assert.equal(saved.leads.out.angle,60);assert.equal(saved.leads.in.radius,2);
  assert.equal(saved.adaptive2dStrategy,strategy);
  if(process.env.CAM_SHOTS)fs.writeFileSync(process.env.CAM_SHOTS+'/'+example+'.ofcam',buffer);
  await page.reload();await edit(buffer);
  assert.equal(await by('roughing2dStrategy').inputValue(),strategy);
  if(strategy!=='engagement'){
   await selectStrategy('contour');
   assert.equal(await by('lead-enabled').isChecked(),false);
   await selectStrategy(strategy);
  }
  assert.ok(await by('lead-enabled').isChecked());
  assert.equal(await by('lead-match').isChecked(),false);
  for(const [id,value] of Object.entries(input))assert.equal(Number(await by('lead-'+id).inputValue()),value);
  await generate();
  await by('lead-out-length').fill('150');
  await by('generate').click();
  await page.waitForFunction(()=>document.getElementById('calculation-status').innerText.includes('área livre'));
  if(strategy==='trochoidal')assert.match(await by('calculation-status').innerText(),/Trocoidal.*área livre/);
  if(strategy==='auto')assert.match(await by('calculation-status').innerText(),/automático.*modo automático.*área livre/);
  assert.ok(await by('save-operation').isDisabled());
  // An optional second sample exercises a narrow channel where automatic
  // roughing chooses trochoidal cycles instead of the adaptive STEP layout.
  if(strategy==='auto'&&process.env.CAM_CHANNEL){
   await page.reload();await edit(fs.readFileSync(process.env.CAM_CHANNEL));
   assert.equal(await by('roughing2dStrategy').inputValue(),'auto');
   assert.equal(await by('lead-auto').isVisible(),true);
   assert.ok(await by('lead-enabled').isChecked());
   await generate();
   const status=await by('contour-result').innerText();
   assert.match(status,/Ciclos trocoidais · [1-9]/);
   console.log(status);
   await by('iso').click();
   await by('lead-match').evaluate(el=>el.scrollIntoView({block:'center'}));
   await snap('Canal-Automatico');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: STEP, '+strategy+' leads, generated program, file round trip, edit, recalculate and unsafe exit blocked');
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(String(e.stack).slice(0,480));process.exitCode=1});
