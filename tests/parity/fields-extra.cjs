// F0 only. Disposable offline Edge, built-in example and temporary forms only.
// node tests/parity/fields-extra.cjs (or --probe <mode> [scenario], without writing evidence)
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=data=>createHash('sha256').update(data).digest('hex');
const app=resolve('portable-output/Oficina-CAM.html');
const probe=process.argv[2]==='--probe';
assert.ok(probe||process.argv.length===2);
const folder=resolve('artifacts/131/fields-extra/reference');
if(!probe)assert.ok(!fs.existsSync(folder),'Do not replace recorded fixtures.');
const views={classic:[1440,900],tablet:[1024,768],portrait:[768,1024]};
const report={sha,app:hash(fs.readFileSync(app)),node:process.version,script:hash(fs.readFileSync(__filename)),runs:[]};
assert.equal(report.app,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const source=fs.readFileSync(__filename,'utf8');
assert.ok(!source.includes('\r')&&!source.startsWith('\ufeff')&&source.endsWith('\n')&&!source.endsWith('\n\n'));
if(!probe)fs.mkdirSync(folder,{recursive:true});
const write=(name,bytes)=>{fs.writeFileSync(join(folder,name),bytes);return hash(bytes);};
const json=(name,data)=>write(name+'.json',JSON.stringify(data,null,2)+'\n');
function readState(){
 const controls=[...document.querySelectorAll('input[id],select[id],textarea[id]')].filter(el=>el.id);
 const observed=controls.map(el=>{
  const b=el.getBoundingClientRect(),css=getComputedStyle(el);
  const box=!!(b.width&&b.height&&css.visibility==='visible');
  const center=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  return {id:el.id,tag:el.tagName.toLowerCase(),type:el.type,box,rect:[b.x,b.y,b.width,b.height],
   hit:box&&!!center&&(center===el||el.contains(center)),hidden:el.hidden,disabled:el.disabled,opacity:css.opacity,
   value:el.type==='file'?undefined:el.value,checked:el.checked,min:el.min,max:el.max,step:el.step,
   aria:el.getAttribute('aria-label'),labels:[...(el.labels??[])].map(l=>l.querySelector('select')?l.firstChild.textContent.trim():l.innerText.trim()),
   required:el.required,readOnly:el.readOnly,enabled:!el.matches(':disabled'),
   options:el.options&&[...el.options].map(o=>({value:o.value,text:o.text,selected:o.selected,disabled:o.disabled,hidden:o.hidden}))};
 });
 return {observed,offline:!navigator.onLine,dpr:devicePixelRatio,focus:document.activeElement.id,
  events:window.f0events.splice(0),tablet:document.body.classList.contains('tablet')};
}
async function run(browser,mode,kind){
 const [width,height]=views[mode],touch=mode!=='classic';
 const record={mode,kind,width,height,touch,errors:[],blocked:0,steps:[]};
 report.runs.push(record);
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,hasTouch:touch,
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 await context.route(/^https?:/i,route=>{record.blocked++;return route.abort();});
 const page=await context.newPage();
 page.setDefaultTimeout(5500);
 page.on('pageerror',e=>record.errors.push(e.message.split('\n')[0].slice(0,120)));
 page.on('dialog',d=>{record.errors.push('Unexpected dialog');void d.dismiss();});
 page.on('download',d=>{record.errors.push('Unexpected download');void d.cancel();});
 await page.addInitScript(()=>{
  window.f0events=[];
  for(const type of ['click','change','input','focusin','invalid']){
   document.addEventListener(type,e=>{
    const t=e.target;
    if(!t.id||!t.matches?.('input,select,textarea'))return;
    window.f0events.push({id:t.id,type,trusted:e.isTrusted,pointer:e.pointerType});
   },true);
  }
 });
 const by=s=>page.locator(s).first(),actions=[];
 async function hit(s){
  assert.doesNotMatch(s,/save|apply|export|#code|ack-|output|confirmed|precleared|prepared|reversible|positionFeedback|synchronized|machine-a-measured/i);
  actions.push([touch?'tap':'click',s]);
  if(touch)await by(s).tap();else await by(s).click();
 }
 async function see(s){
  actions.push(['scroll',s]);
  await by(s).scrollIntoViewIfNeeded();
 }
 async function choose(s,v){
  await see(s);
  actions.push(['selectOption',s,v]);
  await by(s).selectOption(v);
  assert.equal(await by(s).inputValue(),v);
 }
 async function type(s,v){
  await hit(s);
  actions.push(['keyboard',s,v]);
  await page.keyboard.press('Control+a');
  await page.keyboard.type(v);
  await page.keyboard.press('Tab');
  assert.equal(await by(s).inputValue(),v);
 }
 async function capture(state){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  const name=mode+'-'+kind+'-'+state;
  const data={sha,viewport:[width,height],browser:browser.version(),...await page.evaluate(readState)};
  assert.equal(await page.locator('dialog[open],#rotary-output-confirm,#modalbody pre').count(),0);
  if(probe){
   assert.equal(data.tablet,touch);
   actions.length=0;
   return data.observed;
  }
  const image=await page.screenshot({animations:'disabled'});
  const aria=await page.locator('body').ariaSnapshot();
  const hashes={json:json(name,data),png:write(name+'.png',image),aria:write(name+'.aria.txt',aria)};
  record.steps.push({name,hashes,actions:actions.splice(0)});
  assert.ok(data.offline);
  assert.equal(data.tablet,touch);
  assert.equal(data.dpr,1);
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[width,height]);
  console.log(name);
  return data.observed;
 }

 async function tree(id){
  if(touch&&!await by('#'+id).isVisible())await hit('.touch-project');
  await hit('#'+id);
 }
 async function operation(name){
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="'+name+'"]');
 }
 async function library(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit('.ribbon [data-panel="library"]');
 }
 async function machine(){
  if(touch)await library();else await hit('.ribbon [data-panel="setup"]');
  await hit('#tab-machine');
  await see('#machine-retract');
  assert.ok(!await by('#machine-retract').isChecked());
  assert.ok(!await by('#machine-tapping').isChecked());
  await capture('initial');
  await hit('#machine-retract');
  await see('#machine-retract-storedZ');
  await capture('z');
  await hit('#machine-retract-xy');
  await see('#machine-retract-y');
  await capture('xy');
  await hit('#machine-retract-xy');
  await hit('#machine-retract');
  await hit('#machine-tapping');
  await see('#machine-tapping-overrun');
  const open=await capture('tapping');
  for(const id of ['synchronized','reversible','positionFeedback']){
   const box=open.find(x=>x.id==='machine-tapping-'+id);
   assert.ok(box.box&&!box.checked);
  }
  await hit('#machine-tapping');
  assert.ok(!await by('#machine-tapping-controller').isVisible());
  assert.ok(!await by('#machine-retract-y').isVisible());
  await capture('closed');
 }
 async function cutters(){
  await library();
  await hit('#library-new');
  for(const [family,prop] of [
   ['tap','tapLeadLength'],['threadMill','threadAngle'],['barrel','barrelRadius'],['face-mill','leadAngle'],
   ['dovetail','neckLength'],['keyhole','neckCutting'],['vbit','vAngle'],['tapered-ball','taperAngle'],['drill','drillAngle']
  ]){
   await choose('#library-tool',family);
   await see('#library-'+prop);
   await capture(family);
  }
  await choose('#library-drillKind','center');
  await see('#library-drillPilotLength');
  await capture('pilot');
  await choose('#library-drillKind','boring');
  await capture('boring');
  await choose('#library-tool','flat');
  await capture('flat');
 }
 async function fixture(){
  await tree('tree-fixtures');
  await hit('details:has(#fixture-device) > summary');
  await see('#fixture-device-opening');
  await capture('vise');
  await choose('#fixture-device','clamp');
  assert.ok(!await by('#fixture-device-opening').isVisible());
  await capture('clamp');
  await hit('#fixture-add-box');
  await by('#fixture-name').waitFor();
  await see('#fixture-width');
  await capture('box');
  await see('#fixture-z');
  await capture('position');
  await hit('#fixture-add-cylinder');
  await by('#fixture-diameter').waitFor();
  await capture('cylinder');
 }
 async function setup(){
  await tree('tree-origin');
  await capture('g54');
  await choose('#originRef','custom');
  await choose('#originZ','custom');
  await type('#originX','3');
  await type('#originY','4');
  await type('#originZValue','2');
  await capture('custom');
  await hit('#tab-orientation');
  await see('#rotate-z');
  await capture('rotation');
 }
 async function parallel(){
  await operation('parallel');
  await hit('#tab-linking');
  await hit('#lead-enabled');
  await capture('enabled');
  await choose('#lead-entry-mode','preferred');
  await see('#lead-entry-y');
  await capture('entry');
  await choose('#lead-exit-mode','preferred');
  await see('#lead-exit-y');
  await capture('exit');
  await hit('#lead-match');
  await see('#lead-out-angle');
  await capture('separate');
  await see('#lead-in-angle');
  await capture('approach');
 }
 async function profile(){
  await operation('profile2d');
  await hit('#tab-linking');
  await hit('#lead-enabled');
  await capture('enabled');
  await choose('#lead-entry-kind','point');
  await choose('#lead-exit-kind','point');
  await capture('coordinates');
  await hit('#lead-match');
  await see('#lead-in-angle');
  await capture('approach');
  await see('#lead-out-angle');
  await capture('separate');
  await hit('#tab-strategy');
  await capture('strategy');
  await hit('#tab-area');
  await capture('area');
 }
 async function face(){
  await operation('face');
  await hit('#tab-strategy');
  await hit('#faceMultiPass');
  await see('#faceExtraPasses');
  await capture('multi');
  await hit('#faceMultiPass');
  await capture('single');
  await hit('#generate');
  await page.waitForFunction(()=>document.getElementById('calculation-status').dataset.kind==='success');
  if(touch&&!await by('.ribbon [data-panel="simulation"]').isVisible())await hit('.touch-sim>.touch-trigger');
  if(!await by('.ribbon [data-panel="simulation"]').isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit('.ribbon [data-panel="simulation"]');
  await by('#sim-speed').waitFor();
  await capture('sim');
 }
 const scenarios={machine,cutters,fixture,setup,parallel,profile,face};
 try{
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  assert.ok(await page.evaluate(()=>!navigator.onLine));
  await scenarios[kind]();
  assert.deepEqual(record.errors,[]);
  assert.equal(record.blocked,0);
  record.status='observed';if(probe) console.log(mode,kind,'ok');
 }catch(e){
  record.status='stopped';record.errors.push(String(e).split('\n')[0].slice(0,170));
  console.error(mode,kind,actions,String(e).slice(0,350));
  process.exitCode=1;
 }finally{await context.close();if(!probe)json('report',report);}
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  const modes=probe?[process.argv[3]]:Object.keys(views);
  const kinds=probe&&process.argv[4]?process.argv.slice(4):['machine','cutters','fixture','setup','parallel','profile','face'];
  for(const mode of modes)for(const kind of kinds)await run(browser,mode,kind);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,240));process.exitCode=1;});
