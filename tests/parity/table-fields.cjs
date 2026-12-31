// F0 AUD-MAP-508AF78C7C7A. Only inspect the example stock on the synthetic table.
// Discard the private context and its library. No edits to position, no CAM or NC.
'use strict';
const fs=require('node:fs');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=b=>createHash('sha256').update(b).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const bundle=hash(fs.readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--quiet',sha,'--','src','tests/helpers/machine-glb.mjs','tests/helpers/machine-program.mjs','scripts/build'],{windowsHide:true});
const probe=process.argv.includes('--probe');
const dest=resolve('artifacts/131/table-fields/reference');
const report={sha,bundle,script:hash(fs.readFileSync(__filename)),runs:[]};
const modes={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};

const ids=['left','right','front','back','board','support'].map(x=>'table-'+x);
async function makeExample(){
 const {routerGLB}=await import('../helpers/machine-glb.mjs');
 const {machine}=await import('../helpers/machine-program.mjs');
 const {readMachineGLB}=await import('../../src/machines/machine-glb.js');
 const {machineGroups,machineBinding,calibrateMount}=await import('../../src/simulation/machine-mount.js');
 const {packMachine,unpackMachine}=await import('../../src/machines/machine-exchange.js');
 const bytes=routerGLB(),model=await readMachineGLB(bytes);
 const groups=new Map(machineGroups.map((name,i)=>[i,name]));
 const mapping=calibrateMount(machineBinding(model,groups,{id:0,tri:2},{id:3,tri:2}),
  {zero:[-5,5,-120],low:[-500,-500,-250],high:[500,500,120],pivot:[0,5,77]});
 const packed=await packMachine({...machine,id:'controller'},{bytes,mapping,name:'Example.glb',revision:'abc-123'});
 const copy=await unpackMachine(packed);
 assert.deepEqual(copy.record.bytes,bytes);
 return Buffer.from(packed);
}

function snapshot(ids){
 const $=id=>document.getElementById(id);
 const fields=ids.map(id=>{
  const e=$(id),r=e.getBoundingClientRect();
  return {id,box:[r.x,r.y,r.width,r.height],type:e.type,value:e.value,inputMode:e.inputMode,
   disabled:e.disabled,min:e.min,max:e.max,required:e.required,label:e.labels[0].textContent.trim(),
   hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e};
 });
 return {fields,offline:!navigator.onLine,worker:!!worker,hasResult:!!result,rows:entries.length,
  dpr:devicePixelRatio,dims:$('table-dims').textContent,warning:$('table-warning').textContent,
  active:$('tab-stock')?.getAttribute('aria-selected'),open:$('table-placement').open,
  transform:$('table-parts').getAttribute('transform'),focus:document.activeElement.id};
}

async function run(browser,mode){
 const [width,height]=modes[mode],touch=mode!=='classic';
 const input=await makeExample();
 const ctx=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,hasTouch:touch,
  offline:true,acceptDownloads:false,serviceWorkers:'block'});
 const page=await ctx.newPage();
 const run={mode,width,height,touch,input:hash(input),bytes:input.length,errors:[],network:0,states:[]};
 report.runs.push(run);
 await ctx.route(/^https?:/i,r=>{run.network++;return r.abort()});
 page.on('pageerror',e=>run.errors.push(String(e)));
 page.on('download',d=>{run.errors.push('download');void d.cancel()});
 page.on('dialog',d=>{run.errors.push('dialog');void d.dismiss()});
 await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker});
 page.setDefaultTimeout(6000);
 const click=q=>touch?page.locator(q).first().tap():page.locator(q).first().click();
 const by=q=>page.locator(q).first();
 async function record(stage){
  const s=await page.evaluate(snapshot,ids);
  if(probe)console.log(stage,s.dims,s.warning,s.active,s.open,s.fields.map(f=>[f.value,f.hit]));
  assert.deepEqual([s.dpr,s.offline,s.worker,s.hasResult,s.rows],[1,true,false,false,0]);
  if(stage==='before'){
   assert.ok(s.fields.every(f=>!f.box[2]&&!f.hit));
  }else{
   assert.deepEqual([s.active,s.open,s.dims,s.warning],['true',true,'258 × 240 mm','']);
   assert.deepEqual(s.fields.map(f=>f.value),['93','93','84','84','0','0']);
   for(const f of s.fields)assert.deepEqual([f.type,f.inputMode,f.disabled,f.min,f.max],['text','decimal',false,'','']);
  }
  const name=mode+'-'+stage+'.png';
  const png=await page.screenshot(probe?{}:{path:join(dest,name)});
  run.states.push({stage,...s,name,png:hash(png)});
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  await record('before');
  if(touch)await click('.touch-more>.touch-trigger');
  await click(touch?'.ribbon [data-panel="library"]':'.ribbon [data-panel="setup"]');
  await click('#tab-machine');
  if(!await by('#mm-unpack').isVisible())await click('#mm-title-section');
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('#mm-unpack')]);
  assert.equal(await chooser.element().getAttribute('id'),'mm-package');
  await chooser.setFiles({name:'Example.ofmachine',mimeType:'application/octet-stream',buffer:input});
  await page.waitForFunction(()=>document.getElementById('machine-list').value==='controller');
  await click('#machine-apply');
  if(probe)console.log(await by('#machine-message').textContent(),await by('#tab-stock').isVisible());
  run.message=await by('#machine-message').textContent();
  if(touch){
   if(!await by('#tree-setup').isVisible())await click('.touch-project');
   await click('#tree-setup');
  }
  await click('#tab-stock');
  await click('#table-placement > summary');
  await by('#table-left').waitFor();
  for(const id of ['table-left','table-support']){
   await by('#'+id).scrollIntoViewIfNeeded();
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   await record(id);
  }
  for(const id of ids)assert.ok(run.states.some(s=>s.fields.find(f=>f.id===id).hit),id);
  assert.equal(run.network,0);
  assert.deepEqual(run.errors,[]);
  run.passed=true;
  console.log(mode,run.states.length);
 } finally {await ctx.close();}
}
(async()=>{
 if(!probe) {
   fs.mkdirSync(resolve(dest,'..'),{recursive:true});
   fs.mkdirSync(dest);
 }
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  for(const mode of probe?[process.argv[3]||'classic']:Object.keys(modes)){
   await run(browser,mode);
  }
 }finally{
   await browser.close();
   if(!probe)fs.writeFileSync(join(dest,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
