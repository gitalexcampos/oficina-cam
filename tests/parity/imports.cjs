// @ts-check
// Isolated portable control, following language-browser.cjs, vector-portable.cjs and photo-portable.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const root = join(__dirname,'../..');
const portable = 'portable-output/Oficina-CAM.html';
const drawing = 'tests/fixtures/vcarve/Letra-O.dxf';
const portrait = 'tests/fixtures/retrato.jpg';
const output = join(root,'artifacts/131/imports');
const baseline = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
const fileHash = path=>hash(fs.readFileSync(join(root,path)));
const locale = 'pt-BR';
const report = {
 baseline,locale,scale:1,host:'Windows / Microsoft Edge headless',playwright:require('playwright-core/package.json').version,
 inputs:Object.fromEntries([portable,drawing,portrait].map(path=>[path,fileHash(path)])),cases:[],browser:''
};
async function audit(browser,width,height,touch,photo){
 const key = (touch?'tablet':'classic')+'-'+width+'x'+height+'-'+(photo?'photo':'dxf');
 const trace = {key,width,height,touch,photo,shots:[],points:[],remote:0,errors:0};
 const context = await browser.newContext({viewport:{width,height},locale,offline:true,hasTouch:touch,deviceScaleFactor:1});
 const page = await context.newPage();
 const by = selector=>page.locator(selector);
 const hit = selector=>touch?by(selector).tap():by(selector).click();
 const state = ()=>page.evaluate(()=>[projectRevision,entries.length,model.size,activeProjectTabId,projectSource?.key]);
 const quiet = ()=>page.waitForFunction(()=>!projectIOBusy);
 const settle = ()=>page.evaluate(async()=>{
  await document.fonts.ready;
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 });
 async function capture(name){
  await settle();
  const observed = await page.evaluate(()=>{
   const visible = el=>!!el.getClientRects().length && getComputedStyle(el).visibility==='visible';
   const controls = [...document.querySelectorAll('dialog[open],.inspector-page:not([hidden]),.operation-footer')]
    .flatMap(root=>[...root.querySelectorAll('input,button,select,[role=status]')]).map(el=>{
     const {x,y,width,height} = el.getBoundingClientRect();
     const at = document.elementFromPoint(x+width/2,y+height/2);
     return {
      id:el.id,role:el.getAttribute('role'),type:el.type,visible:visible(el),hidden:el.hidden,disabled:el.disabled,
      label:el.getAttribute('aria-label')||el.labels?.[0]?.innerText?.slice(0,120)||el.innerText?.slice(0,120),
      value:el.type!=='file' ? el.value : undefined,checked:el.checked,min:el.min,max:el.max,step:el.step,
      options:el.options?[...el.options].map(o=>[o.value,o.text,o.selected,o.disabled,o.hidden]):undefined,
      box:[x,y,width,height],hit:!!at&&el.contains(at),overflow:visible(el)&&el.scrollWidth>el.clientWidth+1
     };
    });
   const operations = [...document.querySelectorAll('#workbench-operations [data-cam-help]')].map(el=>({
    id:el.dataset.camHelp,visible:visible(el),hidden:el.hidden,disabled:el.disabled
   }));
   const rough = [...document.querySelectorAll('[data-op=rough]')].map(el=>({hidden:el.hidden,visible:visible(el)}));
   const text = id=>document.getElementById(id)?.textContent;
   return {
    dpr:devicePixelRatio,size:[innerWidth,innerHeight],touchPoints:navigator.maxTouchPoints,
    tablet:document.body.classList.contains('tablet'),dock:document.body.dataset.dock,language:document.documentElement.lang,
    online:navigator.onLine,focus:document.activeElement?.id||document.activeElement?.tagName,
    modelName:text('filename'),modelSize:model.size,status:text('status'),area:text('area-summary'),message:text('relief-size'),
    controls,operations,rough,operation,selection:[...dxfProfileIds],rows:entries.length
   };
  });
  assert.equal(observed.dpr,1);
  assert.deepEqual(observed.size,[width,height]);
  assert.equal(observed.language,'pt');
  assert.equal(observed.online,false);
  assert.equal(observed.tablet,touch);
  assert.equal(observed.touchPoints>0,touch);
  assert.equal(observed.operations.some(item=>item.id==='rough'),false);
  assert.deepEqual(observed.rough,[{hidden:true,visible:false}]);
  const file = key+'-'+name+'.png';
  const image = await page.screenshot({path:join(output,file),animations:'disabled'});
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],observed.size);
  const aria = await by('body').ariaSnapshot();
  trace.shots.push({name,file,sha256:hash(image),aria,...observed});
  console.log(key,name);
 }
 async function open(file){
  if(touch && !(await by('#ribbon-model').isVisible())) await hit('.touch-project');
  const [picker] = await Promise.all([page.waitForEvent('filechooser'),hit('#ribbon-model')]);
  await picker.setFiles(join(root,file));
 }
 async function pick(x,y){
  await settle();
  const point = await page.evaluate(([x,y])=>{
   const rect = canvas.getBoundingClientRect();
   const [u,v] = faceProjection([x,y,0]);
   const a = u+rect.x;
   const b = v+rect.y;
   return {a,b,hit:document.elementFromPoint(a,b)?.id};
  },[x,y]);
  assert.equal(point.hit,'view');
  trace.points.push({x,y,...point});
  if(touch) await page.touchscreen.tap(point.a,point.b);
  else await page.mouse.click(point.a,point.b);
 }
 async function dxfFlow(){
  if(touch) await hit('.touch-ops>.touch-trigger');
  await capture('01-model');
  assert.equal(await by('#workbench-operations [data-cam-help=vcarve]').isVisible(),false);
  if(touch) await hit('.touch-ops>.touch-trigger');
  const before = await state();
  await open(drawing);
  await by('#dxf-accept').waitFor();
  assert.equal(await by('#dxf-unit').inputValue(),'mm');
  assert.ok(await by('#dxf-unit').isDisabled());
  assert.equal(await by('#dxf-thickness').inputValue(),'3');
  await capture('02-dialog');
  await by('#dxf-thickness').fill('0');
  assert.ok(await by('#dxf-accept').isDisabled());
  await capture('03-invalid');
  await hit('#dxf-cancel');
  await by('#dxf-accept').waitFor({state:'detached'});
  await quiet();
  assert.deepEqual(await state(),before);
  await open(drawing);
  await by('#dxf-accept:enabled').waitFor();
  assert.equal(await by('#dxf-thickness').inputValue(),'3');
  await hit('#dxf-accept');
  await quiet();
  await by('#tab-stock[aria-selected=true]').waitFor();
  await capture('04-stock');
  assert.equal(await page.evaluate(()=>operation),'profile2d');
  if(touch) await hit('.touch-ops>.touch-trigger');
  const v = '#workbench-operations [data-cam-help=vcarve]';
  await by(v).waitFor();
  await capture('05-menu');
  await hit(v);
  await by('#generate').waitFor();
  assert.equal(await page.evaluate(()=>operation),'vcarve');
  assert.equal(await by('#tool').inputValue(),'vbit');
  assert.equal(await by('#depth').inputValue(),'2');
  await capture('06-strategy');
  await hit('#tab-tool');
  await capture('07-tool');
  await hit('#tab-area');
  await capture('08-area');
  await hit('#pick-dxf-profile');
  if(touch) await by('.touch-finish').waitFor();
  await pick(10,10);
  await page.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('furo'));
  assert.deepEqual(await page.evaluate(()=>dxfProfileIds),[]);
  await capture('09-hole');
  await pick(18,10);
  await page.waitForFunction(()=>dxfProfileIds.length===1);
  assert.deepEqual(await page.evaluate(()=>dxfProfileIds),[0]);
  assert.match(await by('#area-summary').textContent(),/Furos preservados · 1/);
  await capture('10-region');
  await hit(touch?'.touch-finish':'#pick-dxf-profile');
  await by('#pick-dxf-profile[aria-pressed=false]').waitFor();
  await capture('11-finish');
  await hit('#generate');
  await page.waitForFunction(()=>!worker&&result?.vcarve?.holes===1,null,{timeout:45000});
  await capture('12-result');
  await hit('#save-operation');
  await page.waitForFunction(()=>entries.length===1);
  await capture('13-added');
 }
 async function photoFlow(){
  const before = await state();
  const ready = ()=>by('#photo-visual[aria-busy=false]').waitFor({timeout:45000});
  await open(portrait);
  await by('#photo-tab').waitFor();
  assert.equal(await by('#relief-tab').getAttribute('aria-selected'),'true');
  await by('#relief-accept:enabled').waitFor({timeout:45000});
  await capture('01-relief');
  await hit('#photo-tab');
  await ready();
  await capture('02-photo');
  await by('#photo-profile').selectOption('classic');
  await ready();
  await by('#photo-depth').fill('11');
  await page.waitForFunction(()=>document.querySelector('#relief-size')?.textContent.includes('corte útil'));
  assert.ok(await by('#relief-accept').isDisabled());
  await capture('03-invalid');
  await hit('#relief-cancel');
  await by('#photo-tab').waitFor({state:'detached'});
  await quiet();
  assert.deepEqual(await state(),before);
  await open(portrait);
  await by('#relief-width').fill('36');
  await hit('#photo-tab');
  await by('#photo-profile').selectOption('classic');
  await by('#photo-spacing').fill('0.7');
  await by('#photo-depth').fill('0.5');
  await ready();
  await by('#relief-accept:enabled').waitFor({timeout:45000});
  await capture('04-classic');
  await hit('#relief-accept');
  await page.waitForFunction(()=>entries.length===1&&!projectIOBusy,null,{timeout:45000});
  await capture('05-added');
  const original = await page.evaluate(()=>entries[0].parameters.photo.original);
  assert.equal(hash(Buffer.from(original,'base64')),report.inputs[portrait]);
  assert.deepEqual(await page.evaluate(()=>[model.triangles.length,projectSource]),[12,null]);
  if(touch && !(await by('.operation-node').isVisible())) await hit('.touch-project');
  await hit('#program-list .operation-node');
  await ready();
  assert.equal(await by('#photo-profile').inputValue(),'classic');
  assert.equal(Number(await by('#photo-depth').inputValue()),.5);
  await capture('06-edit');
  await by('#photo-angle').fill('27');
  await hit('#relief-cancel');
  await quiet();
 }
 try{
  page.setDefaultTimeout(15000);
  page.on('pageerror',()=>trace.errors++);
  await context.route(/^https?:/,route=>{
   trace.remote++;
   return route.abort();
  });
  await page.addInitScript(()=>{
   delete window.showOpenFilePicker;
   delete window.showSaveFilePicker;
  });
  await page.goto(pathToFileURL(join(root,portable)).href);
  await hit('#startup-continue');
  await by('.ribbon').waitFor();
  if(photo) await photoFlow();
  else await dxfFlow();
  const result = await page.evaluate(()=>{
   const {parameters:p,result:r,toolNumber} = entries[0];
   return {
    op:p.operation,tool:p.tool,toolNumber,depth:p.depth,diameter:p.diameter,
    selection:p.dxfProfileIds,holes:r.vcarve?.holes,angle:p.photo?.angle,spacing:p.photo?.spacing,
    modelSize:model.size,paths:r.paths.length,points:r.paths.reduce((n,row)=>n+row.length,0),rows:JSON.stringify(r.paths)
   };
  });
  assert.equal(result.op,photo?'photo':'vcarve');
  assert.ok(result.paths>0);
  if(photo) assert.notEqual(result.angle,27);
  const {rows,...fields} = result;
  trace.result = {...fields,pathsHash:hash(rows)};
  assert.equal(trace.errors,0);
  assert.equal(trace.remote,0);
  report.cases.push(trace);
 }catch(error){
  console.error(key,await page.evaluate(()=>[document.querySelector('#status')?.textContent,
   document.querySelector('#relief-size')?.textContent,document.body.dataset.dock,document.activeElement?.id]));
  throw error;
 }finally{
  await context.close();
 }
}
(async()=>{
 execFileSync('git',['diff','--quiet',baseline,'--','src','scripts/build',drawing,portrait],{cwd:root});
 fs.mkdirSync(output,{recursive:true});
 const browser = await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER,
  args:['--enable-unsafe-swiftshader','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
 try{
  report.browser = browser.version();
  for(const photo of [false,true]){
   for(const [w,h] of [[1440,900],[1024,768],[768,1024]]) await audit(browser,w,h,w!==1440,photo);
   const results = report.cases.filter(c=>c.photo===photo).map(c=>c.result);
   for(const result of results) assert.deepEqual(result,results[0]);
  }
  fs.writeFileSync(join(output,'manifest.json'),JSON.stringify(report,null,2)+'\n');
  console.log('PASS',report.browser,report.cases.map(c=>[c.key,c.shots.length,c.result.paths,c.result.points]));
 }finally{
  await browser.close();
 }
})().catch(error=>{
 console.error(error);
 process.exitCode=1;
});
