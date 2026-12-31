// Audit the built-in face example in fresh offline contexts. No OS clipboard, export or project save.
'use strict';
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app = resolve('portable-output/Oficina-CAM.html');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = digest(fs.readFileSync(app));
const label = process.argv[2] || 'measured';
assert.match(label, /^[A-Za-z0-9_-]+$/);
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const output = resolve('artifacts/131/validity', label);
assert.ok(!fs.existsSync(output), 'Use a fresh label to keep the previous evidence');
fs.mkdirSync(output, {recursive:true});
const modes = {classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const cases = [
 ['fraction','1/4 in'], ['division','1/0'], ['empty',''], ['zero','0'],
 ['arrows','1/4 in'], ['spinner','4'], ['paste','6,5']
];
const write = (name, data) => fs.writeFileSync(join(output, name), data, {flag:'wx'});
const json = (name, data) => write(name+'.json', JSON.stringify(data,null,2)+'\n');

function observeEvents(){
 const events = [];
 Object.defineProperty(window, '__validityEvents131', {value:events});
 const types = [
  'keydown','keyup','paste','beforeinput','input','change','focus','blur','focusin','focusout',
  'pointerdown','pointerup','click','invalid'
 ];
 for(const type of types){
  document.addEventListener(type, event => {
   const el = event.target;
   if(!['flutes','diameter','generate'].includes(el.id) && type!=='focusin')return;
   const raw = el.id==='diameter' ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el) : undefined;
   events.push({
    type, id:el.id, tag:el.localName, className:el.className, focus:document.activeElement?.id,
    key:event.key, inputType:event.inputType, data:event.data, pointer:event.pointerType,
    raw, trusted:event.isTrusted, preventedAtCapture:event.defaultPrevented
   });
  },{capture:true,passive:true});
 }
}

function dimensions(){
 const ids = ['diameter','flutes','flute','reach','shankDiameter','feed','feedPerTooth','plunge','rpm','cuttingSpeed'];
 const box = rect => [rect.x,rect.y,rect.width,rect.height];
 const describe = el => {
  const css = getComputedStyle(el);
  const names = [
   'fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign','color','backgroundColor',
   'display','gap','margin','padding','border','borderRadius','boxSizing','overflowX','overflowY','position'
  ];
  return {
   tag:el.localName, id:el.id, classes:el.className, rect:box(el.getBoundingClientRect()),
   client:[el.clientWidth,el.clientHeight],scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
   css:Object.fromEntries(names.map(key=>[key,css[key]]))
  };
 };
 const fields = ids.map(id=>{
  const el = document.getElementById(id);
  const label = el.closest('label') || el.labels[0];
  const texts = [];
  const walker = document.createTreeWalker(label,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   if(!node.textContent.trim())continue;
   const range = document.createRange();
   range.selectNodeContents(node);
   const rects = [...range.getClientRects()].map(box);
   if(rects.length)texts.push({text:node.textContent,rects,source:describe(node.parentElement)});
  }
  const rect = el.getBoundingClientRect();
  const at = document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
  return {input:describe(el),label:describe(label),row:describe(label.parentElement),texts,atCenter:at&&[at.id,at.className]};
 });
 const ancestors = [];
 for(let el=document.getElementById('diameter').parentElement;el;el=el.parentElement)ancestors.push(describe(el));
 return {fields,ancestors};
}

function state(){
 const byId = id => document.getElementById(id);
 const d = byId('diameter');
 const focus = document.activeElement;
 const rect = d.getBoundingClientRect();
 const style = getComputedStyle(d);
 const hit = document.elementFromPoint(rect.x+rect.width/2, rect.y+rect.height/2);
 const raw = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(d);
 const canonical = d.value;
 const constraints = ['valid','badInput','rangeUnderflow','rangeOverflow','stepMismatch','valueMissing','customError'];
 const actions = ['generate','save-operation','export','code'].map(id => {
  const button = byId(id);
  return [id, {disabled:button.disabled,hidden:button.hidden,ariaDisabled:button.getAttribute('aria-disabled')}];
 });
 return {
  size:[innerWidth,innerHeight],dpr:devicePixelRatio,lang:document.documentElement.lang,layout:document.body.className,
  dock:document.body.dataset.dock,focus:{id:focus.id,tag:focus.localName,className:focus.className},
  field:{
   type:d.type, initial:d.defaultValue, raw, canonical, number:String(d.valueAsNumber), min:d.min, max:d.max,
   step:d.step, required:d.required, readOnly:d.readOnly, disabled:d.disabled, unit:d.dataset.unitField,
   validity:Object.fromEntries(constraints.map(k => [k,d.validity[k]])),message:d.validationMessage,
   label:d.labels?.[0]?.innerText,ariaInvalid:d.getAttribute('aria-invalid'),ariaLabel:d.getAttribute('aria-label'),
   describedBy:d.getAttribute('aria-describedby'), box:[rect.x,rect.y,rect.width,rect.height],hitCenter:hit===d,
   font:style.font,overflow:d.scrollWidth>d.clientWidth+1
  },
  values:Object.fromEntries(['cuttingSpeed','feedPerTooth','flutes','feed','rpm'].map(id => [id,byId(id).value])),
  actions:Object.fromEntries(actions), stats:['passes','points'].map(id => byId(id).textContent),
  status:{kind:byId('calculation-status').dataset.kind,text:byId('status').textContent},
  rows:[...document.querySelectorAll('.program-row')].map(r=>r.dataset.state),
  result:result ? {diameter:result.p?.diameter,paths:result.paths?.length,points:result.paths?.reduce((n,p)=>n+p.length,0)} : null,
  eventCount:window.__validityEvents131.length
 };
}

async function capture(page, run, stage){
 await page.evaluate(() => document.fonts.ready.then(() => true));
 const value = await page.evaluate(state);
 if(stage==='focus'&&run.name==='fraction')value.geometry = await page.evaluate(dimensions);
 const prefix = run.id+'-'+stage;
 const aria = await page.locator('body').ariaSnapshot();
 const image = await page.screenshot({animations:'disabled'});
 write(prefix+'.aria.txt',aria);
 write(prefix+'.png',image);
 value.image = digest(image);
 value.aria = digest(aria);
 run.steps[stage] = value;
 return value;
}

async function check(browser, mode, [name, text]){
 const [width,height] = modes[mode];
 const touch = mode!=='classic';
 const run = {
  id:mode+'-'+name,sha,bundle,mode,name,text,viewport:[width,height],browser:browser.version(),
  input:touch?'emulated touch + keyboard':'mouse + keyboard',simulatedPaste:name==='paste',
  steps:{},events:[],errors:[],dialogs:[],downloads:0
 };
 const context = await browser.newContext({
  viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,offline:true,acceptDownloads:false
 });
 const page = await context.newPage();
 page.setDefaultTimeout(12000);
 page.on('pageerror',err=>run.errors.push(err.message));
 page.on('dialog',async dialog=>{
  run.dialogs.push([dialog.type(),dialog.message()]);
  await dialog.dismiss();
 });
 page.on('download',async item=>{run.downloads++;await item.cancel();});
 const activate = async selector => {
  const node = page.locator(selector).first();
  if(touch)await node.tap();
  else await node.click();
 };
 try {
  await page.goto(pathToFileURL(app).href);
  await activate('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch)await activate('.touch-ops .touch-trigger');
  await activate('#workbench-operations [data-cam-help="face"]');
  await activate('#tab-tool');
  await page.evaluate(observeEvents);
  await activate('#diameter');
  const start = await capture(page,run,'focus');
  assert.equal(start.focus.id,'diameter');
  assert.equal(start.field.raw,'4');
  assert.equal(start.result,null);
  assert.equal(start.layout.split(' ').includes('tablet'),touch);
  await page.keyboard.press('Control+a');
  if(name==='paste'){
   // Untrusted DOM paste dispatches the product listener. CDP inserts text in place of the OS default action.
   const accepted = await page.locator('#diameter').evaluate((field, value) => {
    const transfer = new DataTransfer();
    transfer.setData('text/plain',value);
    const event = new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:transfer});
    return field.dispatchEvent(event);
   },text);
   assert.equal(accepted,true);
   await page.keyboard.insertText(text);
  }else if(text===''){
   await page.keyboard.press('Backspace');
  }else{
   await page.keyboard.type(text);
  }
  if(name==='arrows'||name==='spinner'){
   await capture(page,run,'typed');
   await page.keyboard.press('ArrowUp');
   await capture(page,run,'up');
   await page.keyboard.press('ArrowDown');
  }
  const entry = await capture(page,run,'entry');
  assert.equal(entry.focus.id,'diameter');
  await page.keyboard.press('Tab');
  const tab = await capture(page,run,'tab');
  assert.equal(tab.focus.id,'flutes');
  assert.equal(tab.result,null);
  assert.equal(tab.actions.generate.disabled,false);
  await activate('#generate');
  await page.waitForFunction(() => !!result || document.getElementById('calculation-status').dataset.kind==='error',null,{timeout:8000});
  const outcome = await capture(page,run,'click');
  if(['division','zero','empty'].includes(name)){
   assert.equal(outcome.status.kind,'error');
   assert.equal(outcome.result,null);
   assert.deepEqual(outcome.stats,['—','—']);
  }else{
   assert.equal(outcome.status.kind,'success');
   assert.ok(outcome.result?.points>0);
   assert.equal(outcome.result.diameter,Number(tab.field.canonical));
  }
  assert.deepEqual(run.errors,[]);
  assert.deepEqual(run.dialogs,[]);
  assert.equal(run.downloads,0);
 }catch(err){
  run.failure = String(err).split('\n')[0].slice(0,180);
  if(!page.isClosed())await capture(page,run,'diagnostic').catch(()=>{});
 }finally{
  if(!page.isClosed())run.events = await page.evaluate(()=>window.__validityEvents131||[]).catch(()=>[]);
  if(!run.events.some(e=>e.id==='generate'&&e.type==='click'&&e.trusted))run.failure ||= 'Missing trusted click';
  await context.close();
 }
 json(run.id,run);
 const last = run.steps.click || run.steps.diagnostic;
 console.log(run.id,run.steps.tab?.field.canonical,run.steps.tab?.field.message,
  last?.status?.kind,last?.status?.text?.slice(0,100),last?.result,run.failure||'observed');
 return run;
}

async function main(){
 const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 const report = {
  sha,bundle,script:digest(fs.readFileSync(__filename)),browser:browser.version(),
  node:process.version,platform:process.platform,arch:process.arch,runs:[]
 };
 try{
  for(const item of cases){
   for(const mode of Object.keys(modes)){
    const run = await check(browser,mode,item);
    report.runs.push({
     id:run.id,record:digest(fs.readFileSync(join(output,run.id+'.json'))),
     stages:Object.keys(run.steps),failure:run.failure||null
    });
   }
  }
  json('report',report);
  const failed = report.runs.filter(x=>x.failure);
  assert.deepEqual(failed,[]);
  console.log('Observed',report.runs.length,'isolated entries. No parity acceptance implied.');
 }finally{
  await browser.close();
 }
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
