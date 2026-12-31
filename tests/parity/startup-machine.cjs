// @ts-check
// Offline reference only. Browser profiles are disposable. No user files.
const fs = require('node:fs');
const {resolve,join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app = resolve('portable-output/Oficina-CAM.html');
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
const label = process.argv[2];
assert.match(label,/^[A-Za-z0-9_-]+$/);
const folder = resolve('artifacts/131/startup-machine',label);
assert.ok(!fs.existsSync(folder),'Use a fresh run label.');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json','tests/helpers/machine-glb.mjs']);
fs.mkdirSync(folder,{recursive:true});
const input = Buffer.from([
 'v 0 0 0','v 4 0 0','v 4 3 0','v 0 3 0','v 0 0 1','v 4 0 1','v 4 3 1','v 0 3 1',
 'f 4 3 2 1','f 5 6 7 8','f 1 2 6 5','f 2 3 7 6','f 3 4 8 7','f 4 1 5 8',''
].join('\n'));
const obj = {name:'Prisma131.obj',mimeType:'text/plain',buffer:input};
const variants = {classic:[1440,900],tablet:[1024,768],portrait:[768,1024]};
const report = {sha,app:hash(fs.readFileSync(app)),node:process.version,fixture:hash(input),runs:[]};
const save = (name,data)=>fs.writeFileSync(join(folder,name+'.json'),JSON.stringify(data,null,2)+'\n');
const message = error=>String(error).split('\n')[0].slice(0,170);
const ids = ['startup-model','startup-model-file','startup-continue','startup-message','obj-source-unit',
 'obj-size-preview','obj-unit-cancel','obj-unit-confirm','dimensions','triangles','status','machine-list',
 'mm-title-section','mm-load','mm-import','mm-info','mm-search','mm-clear','mm-cancel','mm-error','mm-list'];
async function run(browser,variant,glb){
 const [width,height] = variants[variant];
 const touch = variant!=='classic';
 const result = {variant,width,height,touch,errors:[],shots:[],checks:[]};
 report.runs.push(result);
 let page;
 async function start(){
  page = await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,offline:true});
  page.setDefaultTimeout(9000);
  page.on('pageerror',err=>result.errors.push(message(err)));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;});
  await page.goto(pathToFileURL(app).href);
  await page.locator('#startup-model').waitFor();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('tablet')),touch);
 }
 const click = async selector=>{
  const target = page.locator(selector).first();
  if(touch)await target.tap();
  else await target.click();
 };
 async function pick(selector,id,files){
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'),click(selector)]);
  assert.equal(await chooser.element().getAttribute('id'),id);
  await chooser.setFiles(files);
 }
 async function observe(name){
  const base = variant+'-'+name;
  await page.evaluate(async()=>{await document.fonts.ready;});
  const state=await page.evaluate(ids=>{
   const fields={};
   for(const id of ids){
    const el=document.getElementById(id);
    if(!el)continue;
    const {x,y,width,height}=el.getBoundingClientRect();
    const style=getComputedStyle(el);
    fields[id]={type:el.type,disabled:el.disabled,hidden:el.hidden,accept:el.accept,label:el.getAttribute('aria-label'),
     visible:!!(width&&height&&style.visibility==='visible'),box:[x,y,width,height],overflow:el.scrollWidth>el.clientWidth+1,
     font:style.font,color:style.color,background:style.backgroundColor,options:el.options?[...el.options].map(o=>o.value):undefined,
     value:el.type==='file'?undefined:el.value,text:el.textContent?.trim().slice(0,180)};
   }
   const parts=[...document.querySelectorAll('#mm-list [data-node]')].map(el=>({
    title:el.title,hidden:el.hidden,visible:!!el.getClientRects().length,pressed:el.getAttribute('aria-pressed')
   }));
   return {lang:document.documentElement.lang,layout:document.body.className,size:[innerWidth,innerHeight],dpr:devicePixelRatio,
    focus:document.activeElement?.id,offline:!navigator.onLine,fields,parts};
  },ids);
  assert.deepEqual(state.size,[width,height]);
  assert.equal(state.dpr,1);
  const image=await page.screenshot({path:join(folder,base+'.png'),animations:'disabled'});
  const digest=hash(image);
  save(base,{sha,browser:browser.version(),variant,name,digest,...state});
  fs.writeFileSync(join(folder,base+'.aria.txt'),await page.locator('body').ariaSnapshot());
  result.shots.push({name,digest,focus:state.focus});
  console.log(base,state.focus,state.fields['obj-size-preview']?.text,state.fields.dimensions?.text,
   state.fields['mm-info']?.text,state.parts.filter(p=>p.visible).map(p=>p.title));
  return state;
 }
 async function openObj(){
  await pick('#startup-model','startup-model-file',obj);
  await page.locator('#obj-source-unit').waitFor();
  await page.locator('#startup-model').waitFor({state:'hidden'});
  assert.equal(await page.locator('#obj-source-unit').inputValue(),'');
  assert.equal(await page.locator('#obj-unit-confirm').isDisabled(),true);
 }
 async function importer(){
  await start();
  const first=await observe('start');
  assert.ok(first.fields['startup-model-file'].accept.split(',').includes('.obj'));
  assert.equal(first.fields['startup-model-file'].hidden,true);
  await pick('#startup-model','startup-model-file',[]);
  await page.locator('#startup-model:enabled').waitFor();
  await page.locator('#startup-message').waitFor();
  await observe('empty-picker');
  result.checks.push('empty-picker');
  await openObj();
  const opened=await observe('unit-empty');
  assert.equal(opened.focus,'obj-source-unit');
  assert.deepEqual(opened.fields['obj-source-unit'].options,['','mm','cm','m','in','ft']);
  const sample=opened.fields.dimensions.text;
  for(const [key,factor] of Object.entries({mm:1,cm:10,m:1000,in:25.4,ft:304.8})){
   await page.locator('#obj-source-unit').selectOption(key);
   const rec=await observe('unit-'+key);
   assert.equal(rec.fields['obj-unit-confirm'].disabled,key==='m');
   assert.deepEqual(rec.fields['obj-size-preview'].text.match(/\d+(?:\.\d+)?/g).map(Number),
    [4,3,1].map(v=>Number((v*factor).toFixed(6))));
  }
  result.checks.push('five-units');
  await click('#obj-unit-cancel');
  await page.locator('#obj-source-unit').waitFor({state:'detached'});
  assert.equal((await observe('unit-cancel')).fields.dimensions.text,sample);
  result.checks.push('cancel-obj');
  await page.close();
  await start();
  await openObj();
  await page.locator('#obj-source-unit').selectOption('cm');
  await click('#obj-unit-confirm');
  await page.locator('#obj-source-unit').waitFor({state:'detached'});
  await page.waitForFunction(()=>document.querySelector('#dimensions')?.textContent.includes('40.0'));
  const model=await observe('imported');
  assert.deepEqual(model.fields.dimensions.text.match(/\d+(?:\.\d+)?/g).map(Number),[40,30,10]);
  assert.match(model.fields.triangles.text,/\b12\b/);
  result.checks.push('import-obj');
 }
 async function machine(){
  await start();
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await click('.touch-more>.touch-trigger');
  await click(touch?'.ribbon [data-panel="library"]':'.ribbon [data-panel="setup"]');
  await click('#tab-machine');
  await click('#mm-title-section');
  await page.locator('#mm-load:enabled').waitFor();
  await observe('machine');
  await pick('#mm-load','mm-import',glb);
  await page.locator('#mm-search').waitFor();
  const all=await observe('parts');
  assert.equal(all.parts.length,4);
  const field=page.locator('#mm-search');
  await click('#mm-search');
  await page.keyboard.type(' mEsA ');
  const one=await observe('filter-one');
  assert.equal(one.focus,'mm-search');
  const visible=one.parts.filter(p=>p.visible);
  assert.equal(visible.length,1);
  assert.match(visible[0].title,/Mesa/);
  await click('#mm-list [data-node]:visible');
  await click('#mm-search');
  await field.press('Control+a');
  await page.keyboard.type('xyz131');
  const none=await observe('filter-none');
  assert.equal(none.parts.filter(p=>p.visible).length,0);
  assert.equal(none.parts.filter(p=>p.pressed==='true').length,1);
  await field.press('Control+a');
  await field.press('Backspace');
  const clear=await observe('filter-reset');
  assert.equal(clear.parts.filter(p=>p.visible).length,4);
  assert.equal(clear.parts.find(p=>p.pressed==='true').title,visible[0].title);
  await click('#mm-clear');
  assert.equal(await page.locator('#mm-list [aria-pressed=true]').count(),0);
  await click('#mm-cancel');
  await page.locator('#machine-model-editor').waitFor({state:'detached'});
  await observe('machine-return');
  result.checks.push('filter-and-selection');
 }
 for(const [name,scenario] of Object.entries({importer,machine})){
  try{await scenario();}
  catch(error){
   result.errors.push(name+' '+message(error));
   console.error(name,String(error).slice(0,600));
   if(page&&!page.isClosed())await observe(name+'-failure').catch(()=>{});
  }finally{if(page&&!page.isClosed())await page.close();}
 }
 if(result.errors.length)process.exitCode=1;
 save('report',report);
}
async function main(){
 const {routerGLB}=await import('../helpers/machine-glb.mjs');
 const glb={name:'Router131.glb',mimeType:'model/gltf-binary',buffer:Buffer.from(routerGLB())};
 report.machine=hash(glb.buffer);
 for(const f of [obj,glb])fs.writeFileSync(join(folder,f.name),f.buffer);
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  const entries=process.argv[3]?[process.argv[3]]:Object.keys(variants);
  for(const variant of entries)await run(browser,variant,glb);
 }finally{await browser.close();}
}
main().catch(err=>{console.error(message(err));process.exitCode=1;});
