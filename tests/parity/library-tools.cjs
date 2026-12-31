// F0 #131. Synthetic files only. Save and re-read a two-setup copy of the built-in demo offline.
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
const output = resolve('artifacts/131/tools', label);
assert.ok(!fs.existsSync(output), 'Use a fresh label to keep the previous evidence');
fs.mkdirSync(output, {recursive:true});
const modes = {classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const report = {sha,bundle,script:digest(fs.readFileSync(__filename)),runs:[]};
const write = (name,data) => {
 fs.writeFileSync(join(output,name),data,{flag:'wx'});
 return digest(data);
};
const json = (name,obj) => write(name+'.json',JSON.stringify(obj,null,2)+'\n');
function readState(prefix){
 const focus = document.activeElement;
 const fields = [...document.querySelectorAll('[id^="'+prefix+'"],.configuration-more,.configuration-select,#configuration-menu button,#configuration-import-list input,label.preset-library-import')];
 const observed = fields.filter(el=>el.matches('input,select,button,dialog,label,p,[role="status"]')).map(el=>{
  const b = el.getBoundingClientRect(), css = getComputedStyle(el);
  const box = !!(b.width && b.height && css.visibility==='visible');
  const center = document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  const label = el.labels?.[0];
  const nativeValue = el.localName==='input' ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(el) : undefined;
  return {
   id:el.id,tag:el.localName,cls:el.className,action:el.dataset.action,kind:el.dataset.kind,
   type:el.type,box,rect:[b.x,b.y,b.width,b.height],opacity:css.opacity,
   hit:box && !!center && (center===el || el.contains(center)),hidden:el.hidden,disabled:el.disabled,
   focus:el===focus,readOnly:el.readOnly,required:el.required,
   value:el.value,raw:nativeValue,min:el.min,max:el.max,step:el.step,maxLength:el.maxLength,
   checked:el.checked,indeterminate:el.indeterminate,accept:el.accept,willValidate:el.willValidate,
   validity:el.validity && Object.fromEntries(['valid','rangeOverflow','rangeUnderflow','valueMissing','badInput','stepMismatch','customError'].map(k=>[k,el.validity[k]])),
   validationMessage:el.validationMessage,invalid:el.getAttribute('aria-invalid'),aria:el.getAttribute('aria-label'),
   label:label?.cloneNode(true).textContent.trim().slice(0,180),title:el.title,
   text:el.matches('button,p,label')?el.textContent.trim():undefined,
   options:el.options && [...el.options].map(o=>({value:o.value,text:o.text,hidden:o.hidden,disabled:o.disabled,selected:o.selected}))
  };
 });
 return {focus:[focus.id,focus.className,focus.localName],layout:document.body.className,lang:document.documentElement.lang,
  dpr:devicePixelRatio,offline:!navigator.onLine,observed,events:window.f0events.splice(0)};
}
async function route(browser,mode,kind){
 const touch = mode!=='classic', [width,height] = modes[mode];
 const context = await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,locale:'pt-BR',offline:true});
 const page = await context.newPage();
 const run = {mode,width,height,touch,kind,errors:[],steps:[],actions:[]};
 report.runs.push(run);
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>run.errors.push(e.message));
 page.on('dialog',d=>d.type()==='prompt'?d.accept('TesteF0'):d.dismiss());
 await page.addInitScript(()=>{
  delete window.showSaveFilePicker;
  delete window.showOpenFilePicker;
  window.f0events=[];
  for(const type of ['click','input','change','invalid','focusin','cancel','submit']){
   document.addEventListener(type,e=>{
    const t = e.target;
    if(!t.closest?.('[id^="configuration-"],[id^="preset-library-"],label.preset-library-import'))return;
    window.f0events.push({type,id:t.id,cls:t.className,action:t.dataset.action,trusted:e.isTrusted,pointer:e.pointerType});
   },true);
  }
 });
 const by = s=>page.locator(s).first();
 const hit = async s=>{
  run.actions.push([touch?'tap':'click',s]);
  if(touch)await by(s).tap();else await by(s).click();
 };
 const choose = async (s,option)=>{
  run.actions.push(['selectOption',s,option]);
  await by(s).selectOption(option);
 };
 const fill = async (s,t)=>{run.actions.push(['fill',s,t]);await by(s).fill(t);};
 async function capture(state){
  const name = mode+'-'+kind+'-'+state;
  const data = await page.evaluate(readState,kind==='presets'?'preset-library-':'configuration-');
  data.sha = sha;
  data.browser = browser.version();
  data.viewport = [width,height];
  const image = await page.screenshot({animations:'disabled'});
  const aria = await page.locator('body').ariaSnapshot();
  const hashes = {json:json(name,data),png:write(name+'.png',image),aria:write(name+'.aria.txt',aria)};
  run.steps.push({name,hashes,actions:run.actions.splice(0)});
  assert.ok(data.offline);
  return id=>data.observed.find(x=>x.id===id);
 }
 const tree = async()=>{if(touch && !await by('.project-tree').isVisible())await hit('.touch-project');};
 async function upload(selector,id,file){
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'),hit(selector)]);
  const actual = await chooser.element().getAttribute('id');
  assert.equal(actual,id);
  run.actions.push(['chooser',actual,file.name,digest(file.buffer)]);
  await chooser.setFiles(file);
 }
 async function presets(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit('.ribbon [data-panel="library"]');
  await hit('#tab-presetlibrary');
  const s = key=>'#preset-library-'+key;
  const start = await capture('open');
  const options = start('preset-library-tool').options;
  for(const n of [1,4,8,21]){
   const opt = options.find(o=>o.text.startsWith('T'+n+' '));
   assert.ok(opt,'T'+n+' option');
   await choose(s('tool'),{label:opt.text});
   if(n===1 && await page.locator(s('list')+' option').count()>1){
    await choose(s('list'),{index:1});
    const before = await capture('material');
    const next = before('preset-library-operation').options.find(o=>!o.hidden&&!o.selected&&!o.disabled);
    if(next){
     await choose(s('operation'),next.value);
     await capture('operation');
    }
   }
   await hit(s('new'));
   const draft = await capture('T'+n);
   assert.ok(draft('preset-library-name').box);
   if(n===4)assert.ok(draft('preset-library-drillPeck').box);
   if(n===21)assert.ok(draft('preset-library-feed').readOnly && draft('preset-library-rpm').min==='1');
   await fill(s('name'),'F0 T'+n);
   if(n===1){
    await fill(s('stepPercent'),'81');
    const invalid = await capture('overflow');
    assert.equal(invalid('preset-library-stepPercent').validity.rangeOverflow,true);
    await hit(s('save'));
    const refused = await capture('invalid');
    assert.ok(refused('preset-library-stepPercent').validity.rangeOverflow);
    assert.ok(refused('preset-library-stepPercent').focus);
   }
   await hit(s('reload'));
   if(n===1){
    await capture('guard');
    await hit(s('confirm-no'));
    assert.equal(await by(s('name')).inputValue(),'F0 T1');
    await capture('keep');
    await hit(s('reload'));
   }
   await hit(s('confirm-yes'));
   await by(s('form')).waitFor({state:'hidden'});
   if(n===1)await capture('discard');
  }
  await upload('label.preset-library-import','preset-library-import',{name:'F0.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await by(s('message')+'[data-kind="error"]').waitFor();
  await capture('bad-json');
 }
 async function setup(){
  await tree();
  const plus = '#configuration-new', field = '#configuration-name', confirm = '#configuration-confirm';
  const name = await by('.configuration-label').innerText();
  await hit(plus);
  await capture('new');
  for(const [key,text] of [['empty','   '],['duplicate',name]]){
   await fill(field,text);
   await hit(confirm);
   const rejected = await capture(key);
   assert.equal(rejected('configuration-name').invalid,'true');
  }
  await page.keyboard.press('Escape');
  run.actions.push(['key','Escape']);
  const escaped = await capture('escape');
  assert.ok(escaped('configuration-new').focus);
  await hit('.configuration-more');
  await capture('menu');
  await hit('#configuration-menu [data-action="duplicate"]');
  await capture('copy');
  await fill(field,'F0 B');
  await hit(confirm);
  await page.waitForFunction(()=>document.querySelectorAll('.configuration-row').length===2);
  await tree();
  await capture('two');
  const [download] = await Promise.all([page.waitForEvent('download'),hit('#ribbon-project-save')]);
  const copy = fs.readFileSync(await download.path());
  run.sample = {version:JSON.parse(copy.toString()).version,hash:write(mode+'-demo.ofcam',copy)};
  await tree();
  await upload('#configuration-import','configuration-import-file',{name:'Origem.ofcam',mimeType:'application/json',buffer:copy});
  const all = '#configuration-import-all';
  await by(all).waitFor();
  const opened = await capture('import');
  assert.equal(opened('configuration-import-all').indeterminate,true);
  for(const i of [1,2]){
   await hit(all);
   const after = await capture('toggle'+i);
   assert.equal(after('configuration-confirm').disabled,!after('configuration-import-all').checked);
  }
  await hit('#configuration-cancel');
  assert.equal(await page.locator('.configuration-row').count(),2);
  await capture('cancel');
  await tree();
  await hit('#tree-origin');
  const stock = '#configuration-stock-from';
  await by(stock).waitFor();
  const second = await capture('stock');
  assert.equal(second('configuration-stock-from').disabled,false);
  assert.equal(second('configuration-stock-from').options.length,2);
  await choose(stock,{index:1});
  // The synthetic source has zero calculated operations (configuration-work.js, stockRecalculate).
  const rejected = await capture('stock-rejected');
  assert.equal(rejected('configuration-stock-from').value,'');
  assert.ok(rejected('configuration-machining-error').box);
  assert.match(rejected('configuration-machining-error').text,/recalcule as operações desta configuração/);
 }
 async function origin(){
  await tree();
  await hit('#tree-origin');
  const offset = '#configuration-work-offset';
  await by(offset).waitFor();
  const initial = await by(offset).inputValue();
  const first = await capture('first');
  assert.equal(first('configuration-stock-from').disabled,true);
  assert.equal(initial,'G54');
  await choose(offset,'G55');
  await page.waitForFunction(()=>document.querySelector('#configuration-work-offset').value==='G55');
  await capture('G55');
  await choose(offset,initial);
  const restored = await capture('return');
  assert.equal(restored('configuration-work-offset').value,initial);
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  await ({presets,setup,origin})[kind]();
  assert.deepEqual(run.errors,[]);
  run.status='observed';
 }catch(e){
  run.status='partial';
  run.failure=e.message.slice(0,450);
  await capture('blocked').catch(()=>{});
  process.exitCode=1;
 }finally{
  console.log(mode,kind,run.steps.length,run.status,run.failure||'');
  await context.close();
 }
}
(async()=>{
 const browser = await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  for(const mode of Object.keys(modes))for(const kind of ['presets','setup','origin'])await route(browser,mode,kind);
 }finally{
  json('report',report);
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
