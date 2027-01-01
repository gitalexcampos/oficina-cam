// @ts-check
// FRT-09. Read the portable app's own project and worker results. No injection of editor state.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {resolve,join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright-core');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const root = resolve('artifacts/131');
const app = resolve('portable-output/Oficina-CAM.html');
const base = fs.readFileSync(join(root,'face-reopen/reference/report.json'));
assert.equal(hash(base),'988de4032fbc54babbff4a4b68ec4eee085859b38b03df4c627d29e6d9d7616a');
const {runs,bundle,sha,saved,browser:version} = JSON.parse(base);
assert.equal(hash(fs.readFileSync(app)),bundle);
execFileSync('git',['diff','--quiet',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});

async function collect(browser,{mode,width,height,touch}) {
 const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,offline:true,
  acceptDownloads:false,serviceWorkers:'block',locale:'pt-BR'});
 const errors = [], states = [];
 try {
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.name));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await page.goto(pathToFileURL(app).href);
  const hit = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  await hit('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  if(touch) await hit('.touch-project');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'),hit('#ribbon-project-open')]);
  const buffer = fs.readFileSync(join(root,'ref-'+mode,'demo.ofcam'));
  assert.equal(hash(buffer),saved);
  await chooser.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer});
  await page.locator('.program-row').waitFor({state:'attached'});
  await page.waitForFunction(()=>!projectIOBusy && !projectTabsBusy);
  if(touch && !await page.locator('.project-tree').isVisible()) await hit('.touch-project');
  await page.locator('.tree-scroll').hover();
  await page.mouse.wheel(0,1200);
  await page.waitForFunction(()=>document.querySelector('.tree-scroll').scrollTop>0);
  async function sample(stage) {
   const row = await page.evaluate(()=>{
    const q = s=>document.querySelector(s);
    const op = entries[0], checkbox = q('.operation-select'), box = checkbox.getBoundingClientRect();
    const center = [box.x+box.width/2,box.y+box.height/2];
    const raw = serializeProject(captureProjectState());
    return {raw,center,hit:document.elementFromPoint(...center)===checkbox,checked:checkbox.checked,
     revision:projectRevision,dirty:projectDirty,version,editingId,selectedOperationId,state:q('.program-row').dataset.state,
     pressed:q('.operation-node').getAttribute('aria-pressed'),selected:op.selected,paths:op.result?.paths??null,
     summary:q('#program-summary').textContent,estimate:q('#machining-estimate').textContent,
     timing:q('.operation-time').textContent,visibility:!q('#machining-estimate').hidden,
     simulate:!q('#simulate-program').disabled,export:!q('#export-program').disabled,
     recalc:!q('#program-recalculate').hidden && !q('#program-recalculate').disabled};
   });
   const {raw,paths,...values} = row;
   assert.equal(row.selected,row.checked);
   assert.equal(JSON.parse(raw).operations[0].selected,row.checked);
   assert.equal(hash(raw.replace('"selected":false','"selected":true')),saved);
   assert.ok(row.hit,mode+' '+stage);
   const state = {...values,stage,copy:hash(raw),paths:paths && hash(JSON.stringify(paths))};
   states.push(state);
   if(!row.checked && !unchecked) unchecked=raw;
   if(process.argv.includes('--probe')) console.log(mode,stage,JSON.stringify(state));
  }
  async function toggle(stage) {
   await hit('.operation-select');
   await sample(stage);
  }
  await sample('pending');
  await toggle('exclude');
  await toggle('include');
  await toggle('without');
  await hit('#program-recalculate');
  await page.locator('#recalc-dialog[data-state=done]').waitFor();
  await hit('#recalc-dialog-close');
  await page.locator('#recalc-dialog').waitFor({state:'hidden'});
  await sample('computed');
  await toggle('ready');
  await toggle('hide');
  await toggle('show');
  assert.deepEqual(errors,[]);
  assert.deepEqual(states.map(r=>r.checked),[true,false,true,false,false,true,false,true]);
  assert.deepEqual(states.map(r=>r.revision),[0,1,2,3,4,5,6,7]);
  assert.equal(states[4].paths,hash(JSON.stringify(JSON.parse(fs.readFileSync(join(root,'ref-'+mode,'after-path.json'))))));
  assert.ok(states.slice(4).every(r=>r.paths===states[4].paths));
  return {mode,states};
 } finally {await context.close();}
}
let unchecked;
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try {
  assert.equal(browser.version(),version);
  const result = {sha,bundle,saved,version,runs:[]};
  for(const run of runs) result.runs.push(await collect(browser,run));
  if(process.argv.includes('--probe')) return;
  const dir = join(root,'f1-selection');
  fs.mkdirSync(dir);
  fs.writeFileSync(join(dir,'unchecked.ofcam'),unchecked,{flag:'wx'});
  const json = JSON.stringify(result,null,2)+'\n';
  fs.writeFileSync(join(dir,'reference.json'),json,{flag:'wx'});
  console.log(hash(json),hash(unchecked));
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
