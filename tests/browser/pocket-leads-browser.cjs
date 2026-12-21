// Set CAM_BROWSER and make playwright-core available. CAM_PORTABLE tests a local HTML offline.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

// Two distinct pockets on an 80 x 30 mm drawing. Keep the geometry in memory.
const drawing=[
 '0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES',
 '0','CIRCLE','8','CUT','10',15,'20',15,'40',15,
 '0','LWPOLYLINE','8','CUT','90',4,'70',1,
 ...[[50,0],[80,0],[80,30],[50,30]].flatMap(([x,y])=>['10',x,'20',y]),
 '0','ENDSEC','0','EOF',''
].join('\n');

(async()=>{
 const {createDevServer}=await import('../../scripts/development/serve.mjs');
 const html=process.env.CAM_PORTABLE,server=html?null:createDevServer();
 if(server)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,page;
 try{
  browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true,args:['--enable-unsafe-swiftshader']});
  page=await browser.newPage({offline:!!html,viewport:{width:1440,height:900}});
  page.setDefaultTimeout(25000);
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  page.on('dialog',d=>d.accept(d.type()==='prompt'?'Multiple leads':undefined));
  const errors=[],by=id=>page.locator('#'+id);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.goto(html?pathToFileURL(html).href:'http://127.0.0.1:'+server.address().port);
  await by('startup-continue').click();
  await by('file').setInputFiles({name:'Pockets.dxf',mimeType:'application/dxf',buffer:Buffer.from(drawing)});
  await by('dxf-thickness').fill('8');
  await by('dxf-accept').click();
  await page.locator('#workbench-operations button[data-cam-help="contours2d"]').click();
  assert.equal(await by('contourOrder').inputValue(),'cavity');
  await by('contourMultiLayer').check();
  await by('depth').fill('1');
  await by('contourDepth').fill('2');
  await by('tab-area').click();
  await by('pick-dxf-profile').click();

  // Use actual pointer events in the fitted overhead view, with no access to the CAM state.
  const clickModel=async(x,y)=>{
   const box=await by('view').boundingBox();
   const margin=Math.max(...await Promise.all(['marginX','marginY'].map(async id=>Number(await by(id).inputValue()))));
   const scale=Math.min((box.width-80)/(80+2*margin),(box.height-65)/(30+2*margin));
   await page.mouse.click(box.x+box.width/2+(x-40)*scale,box.y+box.height/2-(y-15)*scale);
  };
  await clickModel(30,15);
  await clickModel(50,15);
  assert.match(await by('area-summary').textContent(),/\b2\b/);
  await by('pick-dxf-profile').click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  await by('lead-enabled').check();
  const hints=new Set();
  for(const [lang,label] of Object.entries({pt:'Ligações',es:'Enlaces',de:'Verbindungen',fr:'Liaisons',it:'Collegamenti',ru:'Связки',en:'Linking'})){
   await by('app-language').selectOption(lang);
   await page.waitForFunction(label=>document.getElementById('tab-linking').textContent===label,label);
   assert(await by('lead-pockets').isVisible()&&await by('lead-pocket-tip').isVisible());
   hints.add(await by('lead-pockets').innerText());
   assert.equal(await by('lead-options').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
   if(lang!=='pt')assert.doesNotMatch(await by('lead-options').innerText(),/Preferencial|Marcar saída|\bcavidade\b|zero de trabalho/i);
  }
  assert.equal(hints.size,7);
  const position=role=>Promise.all(['x','y'].map(async axis=>{
   const value=await by('lead-'+role+'-'+axis).inputValue();
   assert(value!==''&&Number.isFinite(Number(value)));
   return Number(value);
  }));
  const pick=async(role,kind,x,y,additional)=>{
   await by('lead-'+role+'-kind').selectOption(kind);
   await by('lead-'+role+'-pick').click();
   assert.equal(await by('lead-'+role+'-pick').getAttribute('aria-pressed'),'true');
   await clickModel(x,y);
   const first=await position(role);
   const list=by('lead-'+role+'-list').locator('.lead-position-row');
   assert.equal(await list.count(),1);
   assert.equal(await by('lead-'+role+'-pick').getAttribute('aria-pressed'),'true');
   if(additional){
    const [next,u,v]=additional;
    await by('lead-'+role+'-kind').selectOption(next);
    await clickModel(u,v);
    assert.equal(await list.count(),2);
    assert.equal(await by('lead-'+role+'-count').textContent(),'2');
    assert.notDeepEqual(await position(role),first);
   }
   if(role==='entry')await page.keyboard.press('Escape');
   else await by('lead-'+role+'-pick').click();
   assert.equal(await by('lead-'+role+'-pick').getAttribute('aria-pressed'),'false');
   assert.equal(await by('lead-'+role+'-mode').inputValue(),'preferred');
   return first;
  };
  const floor=await pick('entry','point',65,15);
  await by('lead-entry-clear').click();
  const center=await pick('entry','center',15,15,['point',65,15]);
  assert.deepEqual(await position('entry'),floor);
  await by('lead-entry-mode').selectOption('required');
  const edge=await pick('exit','edge',50,15,['point',16,18]);
  const leftExit=await position('exit');
  await by('lead-exit-mode').selectOption('required');
  // Compare differences, independent of the default work origin.
  assert(Math.abs(floor[0]-center[0]-50)<.3&&Math.abs(floor[1]-center[1])<.3);
  assert(Math.abs(edge[0]-center[0]-35)<.3&&Math.abs(edge[1]-center[1])<.3);
  await by('generate').click();
  await page.waitForFunction(()=>!document.getElementById('save-operation').disabled);
  await by('save-operation').click();
  // Inspect the actual Mach3 preview, not just the selected order in the form.
  await page.locator('button[data-cam-help="output"]').click();
  await by('code').click();
  const nc=await page.locator('#modalbody pre').textContent();
  const sequence=[];
  let x,y,z;
  const lifts=[];
  for(const line of nc.split(/\r?\n/)){
   const previous=[x,y,z];
   const words=line.replace(/\([^)]*\)/g,'');
   const mx=/\bX(-?[\d.]+)/.exec(words),my=/\bY(-?[\d.]+)/.exec(words),mz=/\bZ(-?[\d.]+)/.exec(words);
   if(mx)x=Number(mx[1]);
   if(my)y=Number(my[1]);
   if(mz)z=Number(mz[1]);
   if(previous[2]<0&&z>previous[2])lifts.push(previous);
   if(x===undefined||!(z===-1||z===-2))continue;
   const cut=(x<center[0]+25?'circle':'rectangle')+z;
   if(sequence.at(-1)===cut)continue;
   sequence.push(cut);
   if(cut.startsWith('circle'))assert.deepEqual([x,y],center);
   else assert.ok(Math.hypot(x-floor[0],y-floor[1])<.002);
  }
  assert.deepEqual(sequence,['circle-1','circle-2','rectangle-1','rectangle-2']);
  assert.equal(lifts.length,4);
  for(const [x,y] of lifts.slice(0,2))assert.ok(Math.hypot(x-leftExit[0],y-leftExit[1])<.002);
  for(const [x,y] of lifts.slice(2))assert.ok(x>edge[0]&&x<edge[0]+6&&Math.abs(y-edge[1])<.5);
  await by('close').click();
  const download=page.waitForEvent('download');
  await by('ribbon-project-save').click();
  const chunks=[];
  for await(const chunk of await (await download).createReadStream())chunks.push(chunk);
  const buffer=Buffer.concat(chunks);
  const {parseProject}=await import('../../src/projects/project.js');
  const saved=parseProject(buffer.toString('utf8')).operations[0].parameters.leads;
  for(const role of ['entry','exit'])assert.equal(saved[role].additional.length,1);
  await page.reload();
  if(await by('startup-continue').isVisible())await by('startup-continue').click();
  await by('project-file').setInputFiles({name:'Pockets.ofcam',mimeType:'application/json',buffer});
  await page.locator('#program-list button').filter({hasText:'Edit'}).last().click();
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),true);
  assert.equal(await by('lead-entry-kind').inputValue(),'center');
  assert.equal(await by('lead-entry-mode').inputValue(),'required');
  for(const role of ['entry','exit'])assert.equal(await by('lead-'+role+'-count').textContent(),'2');
  assert.deepEqual(await position('entry'),center);
  assert.deepEqual(await position('exit'),edge);
  await by('tab-strategy').click();
  assert.equal(await by('contourOrder').inputValue(),'cavity');
  assert.equal(await by('contourMultiLayer').isChecked(),true);
  await by('roughing2dStrategy').selectOption('engagement');
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  assert.equal(await by('lead-adaptive').isVisible(),true);
  await by('lead-enabled').check();
  for(const id of ['lead-entry-pick','lead-exit-pick','lead-reverse','lead-profiles','lead-legend'])
   assert.equal(await by(id).isVisible(),false,id);
  await by('lead-in-radius').fill('1.7');
  await by('lead-match').uncheck();
  await by('lead-out-length').fill('0.8');
  await by('tab-strategy').click();
  await by('roughing2dStrategy').selectOption('contour');
  await by('tab-linking').click();
  assert.equal(await by('lead-adaptive').isVisible(),false);
  assert.equal(await by('lead-entry-pick').isVisible(),true);
  assert.equal(await by('lead-enabled').isChecked(),true);
  assert.deepEqual(await position('entry'),center);
  assert.deepEqual(await position('exit'),edge);
  await by('tab-strategy').click();
  await by('roughing2dStrategy').selectOption('auto');
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  assert.equal(await by('lead-auto').isVisible(),true);
  await by('lead-enabled').check();
  await by('lead-in-length').fill('0.5');
  await by('tab-strategy').click();
  await by('roughing2dStrategy').selectOption('trochoidal');
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),false);
  assert.equal(await by('lead-auto').isVisible(),false);
  await by('lead-enabled').check();
  await by('lead-in-length').fill('1.5');
  await by('tab-strategy').click();
  await by('roughing2dStrategy').selectOption('engagement');
  await by('tab-linking').click();
  assert.equal(await by('lead-enabled').isChecked(),true);
  assert.equal(await by('lead-in-radius').inputValue(),'1.7');
  assert.equal(await by('lead-out-length').inputValue(),'0.8');
  for(const [mode,length] of [['auto','0.5'],['trochoidal','1.5']]){
   await by('tab-strategy').click();
   await by('roughing2dStrategy').selectOption(mode);
   await by('tab-linking').click();
   assert.equal(await by('lead-in-length').inputValue(),length);
   assert.equal(await by('lead-match').isChecked(),true);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 2D Roughing, 2 entries and 2 exits, DXF circle + rectangle, two depths, Mach3, seven locales, save, reopen, edit, Adaptive isolation');
 }catch(error){
  if(page)console.error(await page.locator('#status,#area-summary,#calculation-status').allTextContents());
  throw error;
 }finally{await browser?.close();server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
