// @ts-check
// Start from the actual offline artifact. Only the built-in example is opened.
// Exercise the download fallback as in tests/browser/project-units.cjs, not the OS picker.
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {resolve,join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const app = resolve('portable-output/Oficina-CAM.html');
function ordered(value){
 if(Array.isArray(value))return value.map(ordered);
 if(!value||typeof value!=='object')return value;
 return Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])]));
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const label = process.argv[2] || 'control';
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const {execFileSync}=require('node:child_process');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const folder = resolve('artifacts/131',label);
assert.ok(!fs.existsSync(join(folder,'report.json')),'Use a fresh run label.');
fs.mkdirSync(folder,{recursive:true});
const write = (file,data) => fs.writeFileSync(join(folder,file), JSON.stringify(data,null,2)+'\n');
const variant = process.argv[3] || 'classic';
const touch = variant!=='classic';
const [width,height]=variant==='portrait'?[768,1024]:touch?[1024,768]:[1440,900];
const errors = [];
const snapshots = [];
const shots = {};
let page;
let browser;
async function observe(name,shot=true){
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 const record = await page.evaluate(()=>{
  const css = el => getComputedStyle(el);
  const fields = [...document.querySelectorAll('input,button,textarea,select,[role=button],[role=tab],dialog,canvas,a[href]')];
  const read = element=>{
   const rect = element.getBoundingClientRect();
   const style = css(element);
   const visible = !!(rect.width && rect.height && style.visibility==='visible');
   const tag = element.localName;
   const value = tag==='input' ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(element) : element.value;
   const label = element.getAttribute('aria-label')||element.title||element.labels?.[0]?.innerText||element.innerText;
   return {
    tag,id:element.id,key:element.dataset.camHelp||element.name||element.className,label:label?.trim().slice(0,180),
    type:element.type,visible,disabled:element.disabled,readonly:element.readOnly,hidden:element.hidden,
    checked:element.checked,initial:element.defaultValue,raw:value,canonical:element.value,invalid:element.validationMessage,
    min:element.min,max:element.max,step:element.step,unit:element.dataset.unitField,
    options:tag==='select'?[...element.options].map(o=>[o.value,o.text,o.selected,o.disabled,o.hidden]):undefined,
    box:visible?[rect.x,rect.y,rect.width,rect.height]:undefined,
    style:visible?[style.font,style.color,style.backgroundColor,style.padding,style.borderRadius]:undefined,
    overflow:visible&&element.scrollWidth>element.clientWidth+1
   };
  };
  return {layout:document.body.className,dock:document.body.dataset.dock,lang:document.documentElement.lang,dpr:devicePixelRatio,focus:document.activeElement.id,
   size:[innerWidth,innerHeight],fields:fields.map(read),rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),
   status:document.querySelector('#calculation-status')?.textContent,stats:['passes','points'].map(id=>document.getElementById(id)?.textContent)};
 });
 record.sha=sha;
 record.browser=browser.version();
 record.state=name;
 record.input=touch?'touch-emulated+keyboard':'mouse+keyboard';
 write(name+'.json',record);
 snapshots.push(name);
 if(shot){
  const image=await page.screenshot({path:join(folder,name+'.png'),animations:'disabled'});
  shots[name]=hash(image);
  fs.writeFileSync(join(folder,name+'.aria.txt'),await page.locator('body').ariaSnapshot());
 }
 const d=record.fields.find(f=>f.id==='diameter');
 console.log(name,record.focus,record.rows,record.stats,d?.raw,d?.canonical,record.status?.slice(0,90));
 return record;
}
const click=async selector=>{
 const field=page.locator(selector).first();
 if(touch)await field.tap();
 else await field.click();
};
async function tree(){
 if(touch&&!await page.locator('.project-tree').isVisible())await click('.touch-project');
}
async function start(name){
 page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,offline:true});
 page.setDefaultTimeout(12000);
 page.on('pageerror',err=>errors.push(err.message));
 page.on('dialog',d=>d.type()==='prompt'?d.accept('Controle131'):d.dismiss());
 await page.addInitScript(()=>{
  delete window.showSaveFilePicker;
  delete window.showOpenFilePicker;
 });
 await page.goto(pathToFileURL(app).href);
 await page.locator('#startup-continue').waitFor();
 await observe(name);
 await click('#startup-continue');
 await page.locator('#cam-boot').waitFor({state:'detached'});
}
async function collect(name){
 await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='ready');
 const payload=await page.evaluate(async()=>{
  const item=entries[0];
  const output=await checkedOutputTarget(false);
  return {paths:item.result.paths,params:item.parameters,nc:Array.from(new Uint8Array(await output.blob.arrayBuffer()))};
 });
 const values={
  paths:hash(JSON.stringify(payload.paths)),
  count:payload.paths.length,params:hash(JSON.stringify(ordered(payload.params))),nc:hash(Buffer.from(payload.nc)),bytes:payload.nc.length
 };
 assert.ok(values.count && values.bytes>100);
 assert.equal(payload.params.diameter,6.5);
 write(name+'-path.json',payload.paths);
 write(name+'-params.json',payload.params);
 console.log(name,values);
 return values;
}
async function strategies(){
 await start('adaptive-start');
 if(touch)await click('.touch-ops>.touch-trigger');
 await click('#workbench-operations [data-cam-help="contours2d"]');
 const select=page.locator('#roughing2dStrategy');
 for(const strategy of ['contour','engagement','trochoidal','auto','contour']){
  await select.selectOption(strategy);
  const prefix='adaptive-'+strategy+'-'+snapshots.length;
  const first=await observe(prefix);
  assert.equal(first.fields.find(f=>f.id==='roughing2dStrategy').canonical,strategy);
  for(const tab of ['tool','area','heights','linking','strategy']){
   if(!await page.locator('#tab-'+tab).isVisible())continue;
   await click('#tab-'+tab);
   await observe(prefix+'-'+tab);
  }
 }
}
async function boundaries(){
 await start('boundary-open');
 const cases=[[951,700],[950,700],[949,700],[940,700],[939,700],[600,700],[599,700],[1000,560],[1000,559],
  [800,530],[800,529],[1024,768],[768,1024],[768,370],[1440,900]];
 for(const [w,h] of cases){
  await page.setViewportSize({width:w,height:h});
  const active=touch||w<950||h<560;
  await page.waitForFunction(([w,h,active])=>{
   const b=document.body;
   if(innerWidth!==w||innerHeight!==h||b.classList.contains('tablet')!==active)return false;
   if(!active)return true;
   const editor=w<600?Math.min(w,316):Math.min(316,Math.round(w*.52));
   return b.classList.contains('touch-narrow')===(w<940)&&b.classList.contains('touch-short')===(h<530)
    &&b.style.getPropertyValue('--touch-edit')===editor+'px'&&b.style.getPropertyValue('--touch-height')===h+'px';
  },[w,h,active]);
  await observe('size-'+w+'x'+h);
 }
}
async function gallery(){
 await start('gallery-start');
 if(touch){
  await click('.touch-more>.touch-trigger');
  await observe('preferences-menu');
 }
 await click('#app-settings-button');
 await observe('preferences');
 if(touch){
  await click('.touch-edit-setting');
  await observe('shortcuts');
  await click('.touch-edit-done');
 }
 if(await page.locator('#close-inspector').isVisible())await click('#close-inspector');
 await click('#pick-zero');
 await observe('pick-origin');
 if(touch)await click('.touch-finish');
 else await click('#pick-zero');
 if(touch)await click('.touch-more>.touch-trigger');
 await click('.ribbon [data-panel="library"]');
 await observe('library');
 await click('#close-inspector');
 await click('#ribbon-four-axis');
 await observe('workbenches');
 await page.keyboard.press('Escape');
 if(await page.locator('#workbench-options').isVisible())await click('#ribbon-four-axis');
 for(const op of ['face','contours2d','trace','profile2d','chamfer','adaptive3d','parallel','zContour',
  'scallop','drill','bore','screwSeat','thread','tap','vcarve']){
  if(touch&&!await page.locator('.touch-ops.touch-expanded').count())await click('.touch-ops>.touch-trigger');
  const selector='#workbench-operations [data-cam-help="'+op+'"]';
  const button=page.locator(selector).first();
  if(!await button.isVisible()){
   const group=button.locator('xpath=ancestor::*[contains(@class,"ribbon-split")][last()]');
   const toggle=group.locator('.ribbon-split-toggle').first();
   if(await toggle.isVisible()&&await toggle.isEnabled()){
    if(touch)await toggle.tap();
    else await toggle.click();
    await observe(op+'-menu');
   }
  }
  if(!await button.isVisible()||!await button.isEnabled()){
   await observe(op+'-unavailable');
   await page.keyboard.press('Escape');
   continue;
  }
  await click(selector);
  await observe(op+'-open');
  const tabs=await page.locator('button[id^=tab-]:visible').evaluateAll(nodes=>nodes.map(b=>b.id));
  for(const tab of tabs){
   const b=page.locator('#'+tab);
   if(!await b.isVisible()||!await b.isEnabled())continue;
   await click('#'+tab);
   await observe(op+'-'+tab);
  }
  if(await page.locator('#close-inspector').isVisible())await click('#close-inspector');
 }
}
async function main(){
 browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 if(['gallery','boundaries','strategies'].includes(process.argv[4])){
  if(process.argv[4]==='gallery')await gallery();
  else if(process.argv[4]==='strategies')await strategies();
  else await boundaries();
  write('report.json',{browser:browser.version(),node:process.version,app:hash(fs.readFileSync(app)),snapshots,shots,errors});
  assert.deepEqual(errors,[]);
  return;
 }
 await start('01-start');
 await observe('02-scene');
 if(touch){
  await click('.touch-ops .touch-trigger');
  await observe('02-menu');
 }
 await click('#workbench-operations [data-cam-help="face"]');
 await click('#tab-tool');
 const diameter=page.locator('#diameter');
 await click('#diameter');
 await observe('03-tool');
 for(const [i,text] of ['1/0','1/4 in','6.5','6,5'].entries()){
  await diameter.press('Control+a');
  await page.keyboard.type(text);
  const entered=await observe('04-input-'+i);
  assert.equal(entered.focus,'diameter');
  await diameter.press('Tab');
  const record=await observe('05-tab-'+i);
  const field=record.fields.find(f=>f.id==='diameter');
  assert.equal(record.focus,'flutes');
  assert.equal(field.type,i===0?'text':'number');
  assert.equal(await diameter.evaluate(el=>el.validity.stepMismatch),i===1);
  if(i===0)assert.ok(field.invalid);
  else assert.equal(Number(field.canonical),i===1?6.35:6.5);
 }
 await click('#generate');
 await page.waitForFunction(()=>!!result || document.querySelector('#calculation-status').dataset.kind==='error');
 const preview=await observe('06-preview');
 assert.deepEqual(preview.stats,['73','146']);
 await click('#save-operation');
 await tree();
 await observe('07-committed');
 const before=await collect('before');
 const save=page.waitForEvent('download');
 await click('#ribbon-project-save');
 const download=await save;
 const copy=fs.readFileSync(await download.path());
 fs.writeFileSync(join(folder,'demo.ofcam'),copy);
 const doc=JSON.parse(copy.toString());
 console.log('document',doc.version,copy.length);
 await page.close();
 await start('08-clean');
 await tree();
 const open=page.waitForEvent('filechooser');
 await click('#ribbon-project-open');
 await (await open).setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:copy});
 await page.locator('.program-row').first().waitFor({state:'attached'});
 await tree();
 await page.locator('#program-recalculate').waitFor();
 const restored=await observe('09-reopened');
 assert.equal(restored.rows.length,1);
 assert.notEqual(restored.rows[0],'ready');
 await click('#program-recalculate');
 await page.locator('#recalc-dialog[data-state=done]').waitFor();
 await observe('10-recalculated');
 await click('#recalc-dialog-close');
 await observe('11-return');
 const after=await collect('after');
 write('report.json',{browser:browser.version(),node:process.version,app:hash(fs.readFileSync(app)),
  project:hash(copy),format:doc.version,before,after,snapshots,shots,errors});
 assert.deepEqual(errors,[]);
 const read=k=>JSON.parse(fs.readFileSync(join(folder,k+'.json'),'utf8'));
 assert.deepEqual(read('after-params'),read('before-params'));
 assert.deepEqual(read('after-path'),read('before-path'));
 assert.deepEqual(after,before);
 console.log('PASS offline, edit, calculate, download, reopen, recalculate');
}
main().catch(async e=>{
 console.error(String(e).slice(0,560),errors);
 if(page&&!page.isClosed())await observe('failure').catch(()=>{});
 process.exitCode=1;
}).finally(async()=>browser?.close());
