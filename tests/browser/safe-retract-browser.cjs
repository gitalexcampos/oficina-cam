// CAM_BROWSER + playwright-core. Set CAM_PORTABLE to repeat completely offline.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const {demoFaces}=await import('../../src/cam/2d/area.js');
 const {serializeProject}=await import('../../src/projects/project.js');
 const {defaultMachineProfile}=await import('../../src/machines/machine-profile.js');
 const {retractText}=await import('../../src/i18n/retract-text.js');
 const face={operation:'face',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,depth:2,flute:25,
  allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0};
 const machine={...defaultMachineProfile(),name:'CNC XYZ',retractReference:{minZ:-150,maxZ:0,parkZ:-4,storedZ:-5,
  parkXY:{minX:-200,maxX:200,minY:-200,maxY:200,x:-55,y:43}}};
 const project=serializeProject({name:'Position',originalModel:demoFaces(),setup:{top:0},machine,tools:[],rotation:[0,0,0],
  operations:[{id:1,name:'Face',parameters:face,toolNumber:1,selected:true}],draft:{parameters:face,toolNumber:1,name:'T1'}});
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url=html?pathToFileURL(path.resolve(html)).href:'http://127.0.0.1:'+server.address().port+'/';
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({offline:!!html,viewport:{width:1366,height:768},acceptDownloads:true});
  const errors=[],$=selector=>page.locator(selector),method=$('#post-retract-method'),end=$('#post-retract-end'),
   zero=$('#post-retract-zero'),measure=$('#post-retract-measure'),confirm=$('#post-retract-confirmed'),post=$('#post-processor');
  let downloads=0;
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,420));});
  page.on('download',()=>downloads++);
  page.on('dialog',d=>d.accept());
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url());});
  page.setDefaultTimeout(12000);
  await page.goto(url);
  await $('#startup-continue').click();
  await $('button[data-panel="output"]').first().click();
  assert.equal(await method.inputValue(),'clearanceHeight');
  // Playwright's locator state can disagree with Chromium for native option elements.
  const optionState=async value=>method.locator('option[value='+value+']').evaluate(el=>[el.disabled,el.matches(':disabled')]);
  assert.deepEqual(await optionState('G53'),[true,true]);
  const open=async(name,raw)=>{
   await $('#project-file').setInputFiles({name:name+'.ofcam',mimeType:'application/json',buffer:Buffer.from(raw)});
   await page.waitForFunction(name=>document.querySelector('#program-list .operation-node')?.textContent.includes(name),name);
   await $('#program-recalculate').evaluate(b=>b.click());
   await $('#recalc-dialog-close').click();
   await $('button[data-panel="output"]').first().click();
   await method.waitFor();
   assert.match(await $('#post-retract-safe').innerText(),/Z6\.000/);
  };
  await open('Face',project);
  const preview=async()=>{
   await $('#code').click();
   const text=await $('#modal[open] #modalbody pre').textContent();
   await $('#close').click();return text;
  };
  const blocked=async key=>{
   const count=downloads;
   await $('#export').click();
   await page.waitForFunction(message=>document.getElementById('status').textContent.includes(message),retractText(key,'pt'));
   assert.equal(downloads,count);
  };
  const capture=async name=>{
   if(!process.env.CAM_SCREENSHOTS)return;
   await $('#post-retract-panel').evaluate(n=>n.scrollIntoView({block:'start'}));
   await $('#post-retract-safe').click();
   await page.waitForFunction(()=>!document.querySelector('.ribbon-split-toggle[aria-expanded="true"]'));
   await page.screenshot({path:'portable-output/'+name+'-pt.png'});
  };
  for(const lang of ['en','de','es','it','fr','ru','pt']){
   await $('#app-language').selectOption(lang);
   assert.equal(await $('#post-retract-panel summary').textContent(),retractText('title',lang));
   for(const key of ['unmeasured','measure','controller','check','zero']){
    assert.equal(await $('[data-retract-text="'+key+'"]').textContent(),retractText(key,lang));
   }
   assert(!await measure.isVisible());assert(!await zero.isVisible());
   assert(await $('#post-retract-panel').evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  }
  for(const id of ['mach3','mach4','grbl','linuxcnc','fluidnc','masso','ddcs31','ddcs41','ddcsexpert','estlcam']){
   await post.selectOption(id);
   assert.equal(await method.inputValue(),'clearanceHeight',id);
   assert.doesNotMatch(await preview(),/^G(?:28|53) /m);
  }
  await post.selectOption('grbl');
  await capture('clearance');
  await end.selectOption('first');
  assert.match(await preview(),/M5\nG4 P0.01\nG0 X-3.002 Y0.000\nM30/);
  await method.selectOption('G28');
  await blocked('missing');
  assert(await $('#post-retract-controller').isVisible());
  assert(await $('#post-retract-unmeasured').isVisible());assert(!await zero.isVisible());
  await confirm.check();
  const unmeasured=await preview();
  await measure.check();assert(!await confirm.isChecked());
  assert(await zero.isVisible());assert(!await $('#post-retract-unmeasured').isVisible());
  await confirm.check();await blocked('measurement');
  await zero.fill('-8');await confirm.check();await blocked('blocked');
  await zero.fill('-80');assert(!await confirm.isChecked());await confirm.check();
  const stored=await preview();
  assert.equal(stored,unmeasured);
  assert.match(stored,/\nG0\nG91\nG28 Z0\nG90\nG0 Z6\.000/);
  assert(!(await $('#status').textContent()).includes(retractText('blocked','pt')));
  assert.equal(stored.match(/G91\nG28 Z0\nG90/g)?.length,2);
  await method.selectOption('G53');
  assert(!await zero.isVisible());assert.equal(await zero.inputValue(),'');assert(!await measure.isChecked());
  assert(!await $('#post-retract-controller').isVisible());assert(await $('#post-retract-unmeasured').isVisible());
  await confirm.check();
  await end.selectOption('park');
  assert(!await confirm.isChecked());await confirm.check();
  const parked=await preview();
  await capture('positioning');
  assert.equal(parked.match(/G53 G0 Z-4.000/g)?.length,2);
  assert.match(parked,/M5\nG53 G0 Z-4.000\nG4 P0.01\nG53 G0 X-55.000 Y43.000\nM30/);
  const [download]=await Promise.all([page.waitForEvent('download'),$('#export').click()]);
  assert.equal(fs.readFileSync(await download.path(),'utf8'),parked);
  await post.selectOption('mach3');
  assert.equal(await method.inputValue(),'clearanceHeight');assert.equal(await end.inputValue(),'none');
  assert(!await confirm.isChecked());assert.equal(await zero.inputValue(),'');
  const custom=await post.locator('option[value^=custom-]').first().getAttribute('value');
  await post.selectOption(custom);
  assert.equal(await method.inputValue(),'clearanceHeight');
  assert(!await end.isVisible());assert(!await zero.isVisible());
  assert(!await method.locator('option[value=G53]').count());
  const plain=JSON.parse(project);
  delete plain.machine.retractReference;
  plain.name='Plain';plain.operations[0].name='Plain';
  await open('Plain',JSON.stringify(plain));
  await post.selectOption('linuxcnc');
  assert.deepEqual(await optionState('G53'),[true,true]);
  assert.deepEqual(await optionState('G28'),[false,false]);
  await method.selectOption('G28');
  assert(!await measure.isVisible());assert(!await zero.isVisible());
  assert(await $('#post-retract-controller').isVisible());assert(!await confirm.isChecked());
  await blocked('missing');
  await confirm.check();
  assert.equal((await preview()).match(/G91\nG28 Z0\nG90/g)?.length,2);
  await capture('g28');
  assert.deepEqual(errors,[]);
  console.log(html?'Portable':'Web','10 default posts, 7 languages, confirmation, optional measurement, G53 parking, G28 with and without machine data, first XY, preview/download, reset and .ofpost passed');
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
