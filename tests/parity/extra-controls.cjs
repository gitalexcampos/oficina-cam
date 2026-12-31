// F0 only. Disposable offline Edge, built-in examples and synthetic GLB/SVG/STL.
// node tests/parity/extra-controls.cjs <fresh-label> [classic|tablet|portrait] [scenario]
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
const label=process.argv[2];
assert.match(label,/^[A-Za-z0-9_-]+$/);
const folder=resolve('artifacts/131/extra-controls',label);
assert.ok(!fs.existsSync(folder),'Use a fresh run label.');
const views={classic:[1440,900],tablet:[1024,768],portrait:[768,1024]};
const report={sha,app:hash(fs.readFileSync(app)),node:process.version,script:hash(fs.readFileSync(__filename)),fixtures:{},runs:[]};
assert.equal(report.app,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json','tests/helpers/machine-glb.mjs']);
fs.mkdirSync(folder,{recursive:true});
const write=(name,bytes)=>{fs.writeFileSync(join(folder,name),bytes);return hash(bytes);};
const json=(name,data)=>write(name+'.json',JSON.stringify(data,null,2)+'\n');
const file=(name,mimeType,source)=>{
 const buffer=Buffer.from(source);
 report.fixtures[name]=write(name,buffer);
 return {name,mimeType,buffer};
};
const svg=file('Vector131.svg','image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 20"><path d="M0 0 L40 0 L40 20 L0 20 Z"/></svg>');
const vertices=[[0,0,0],[4,0,0],[0,3,0],[0,0,2]];
const facets=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]].map(ids=>
 ['facet normal 0 0 0','outer loop',...ids.map(i=>'vertex '+vertices[i].join(' ')),'endloop','endfacet'].join('\n'));
const stl=file('Solid131.stl','model/stl',['solid test',...facets,'endsolid test',''].join('\n'));
function readState(){
 const controls=[...document.querySelectorAll('input[id],select[id],textarea[id]')].filter(el=>el.id);
 const observed=controls.map(el=>{
  const b=el.getBoundingClientRect(),css=getComputedStyle(el);
  const box=!!(b.width&&b.height&&css.visibility==='visible');
  const center=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  return {id:el.id,tag:el.tagName.toLowerCase(),type:el.type,box,rect:[b.x,b.y,b.width,b.height],
   hit:box&&!!center&&(center===el||el.contains(center)),hidden:el.hidden,disabled:el.disabled,opacity:css.opacity,
   value:el.type==='file'?undefined:el.value,checked:el.checked,min:el.min,max:el.max,step:el.step,
   options:el.options&&[...el.options].map(o=>({value:o.value,text:o.text,selected:o.selected,disabled:o.disabled,hidden:o.hidden}))};
 });
 return {observed,offline:!navigator.onLine,dpr:devicePixelRatio,focus:document.activeElement.id,
  events:window.f0events.splice(0),tablet:document.body.classList.contains('tablet')};
}
async function run(browser,mode,kind,glb){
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
  delete window.showOpenFilePicker;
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
 async function pick(s,f){
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit(s)]);
  const id=await chooser.element().getAttribute('id');
  actions.push(['chooser',id,f.name]);
  await chooser.setFiles(f);
 }
 async function capture(state){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  const name=mode+'-'+kind+'-'+state;
  const data={sha,viewport:[width,height],browser:browser.version(),...await page.evaluate(readState)};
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
 async function workbench(target){
  if(touch&&!await by('#ribbon-four-axis').isVisible())await hit('.touch-project');
  await hit('#ribbon-four-axis');
  await hit('#workbench-'+target);
 }
 async function indexed(){
  await workbench('indexed');
  await by('#rotary-settings').waitFor();
  assert.equal(await by('#rotary-shape').inputValue(),'box');
  await capture('box');
  await choose('#rotary-shape','cylinder');
  await capture('cylinder');
  await choose('#rotary-shape','box');
  const before=await by('#rotary-reverse').isChecked();
  await hit('#rotary-reverse');
  assert.notEqual(await by('#rotary-reverse').isChecked(),before);
  await capture('reverse');
  await hit('#rotary-reverse');
  await hit('#rotary-cancel');
  await by('#rotary-settings').waitFor({state:'hidden'});
  await capture('cancelled');
 }
 async function continuous(){
  await workbench('continuous');
  await by('#wrap-dialog').waitFor({state:'attached'});
  if(touch&&!await by('#ribbon-active-trace').isVisible())await hit('.touch-ops .touch-trigger');
  await hit('#ribbon-active-trace');
  await by('#wrap-dialog').waitFor();
  await type('#wrap-string','CAM');
  await type('#wrap-height','8');
  await capture('trace');
  await hit('#wrap-cancel');
  if(touch&&!await by('#ribbon-active-model').isVisible())await hit('.touch-ops .touch-trigger');
  await hit('#ribbon-active-model');
  await by('#finish-current').waitFor();
  await capture('source');
  await hit('#finish-current');
  await by('#finish-strategy').waitFor();
  await choose('#finish-strategy','spiral');
  await capture('spiral');
  await hit('#tab-area');
  await choose('#rr-mode','regions');
  await choose('#rr-shape','sector');
  await capture('sector');
  await choose('#rr-mode','whole');
  await by('#rr-editor').waitFor({state:'hidden'});
  await capture('whole');
 }
 async function batch(){
  await workbench('indexed');
  await hit('#rotary-apply');
  await by('#rotary-dock').waitFor({state:'attached'});
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await hit('#tab-area');
  await see('#rotary-angle');
  await capture('single');
  await hit('#rotary-multiple');
  await type('#rotary-extra-angle','90');
  await capture('extra');
  await hit('#rotary-add-angle');
  assert.equal(await by('#rotary-extra-angle').inputValue(),'');
  await capture('angles');
  await hit('#tab-heights');
  await see('#rotary-side-left');
  await capture('heights');
 }
 async function rough(){
  await workbench('continuous');
  if(touch&&!await by('#ribbon-active-rough').isVisible())await hit('.touch-ops .touch-trigger');
  await hit('#ribbon-active-rough');
  await hit('#finish-current');
  await by('#finish-stepDown').waitFor();
  await capture('strategy');
  await hit('#tab-heights');
  await see('#finish-clearance');
  await capture('heights');
 }
 async function wrap(){
  await workbench('continuous');
  if(touch&&!await by('#ribbon-active-trace').isVisible())await hit('.touch-ops .touch-trigger');
  await hit('#ribbon-active-trace');
  await type('#wrap-string','CAM');
  await hit('#wrap-create');
  await by('#finish-continue').waitFor();
  await capture('stock');
  await hit('#finish-continue');
  await by('#wrap-fields').waitFor();
  await capture('fields');
  const before=await by('#wrap-reverse').isChecked();
  await hit('#wrap-reverse');
  assert.notEqual(await by('#wrap-reverse').isChecked(),before);
  await capture('reverse');
  await hit('#tab-heights');
  await see('#wrap-clearance');
  await capture('heights');
 }
 async function machine(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit(touch?'.ribbon [data-panel="library"]':'.ribbon [data-panel="setup"]');
  await hit('#tab-machine');
  await see('#machine-rotary');
  await by('#machine-a-orientation').waitFor();
  await capture('hardware');
  await choose('#machine-a-orientation','B');
  await choose('#machine-a-outputAxis','A');
  await capture('axis');
  await choose('#machine-a-orientation','A');
  await choose('#machine-a-outputAxis','auto');
  await see('#machine-a-side');
  await capture('side');
  await see('#machine-a-safetyMargin');
  await capture('guard');
  await hit('#mm-title-section');
  await pick('#mm-load',glb);
  await by('#mm-axis').waitFor();
  await capture('gantry');
  await choose('#mm-y','tableXY');
  await choose('#mm-axis','head');
  // Touching a range thumb does not necessarily move keyboard focus.
  // Follow the real tab order from the dialog instead of forcing focus.
  for(let i=0;i<6&&await page.evaluate(()=>document.activeElement.id!=='mm-slide');i++){
   actions.push(['key','Tab']);
   await page.keyboard.press('Tab');
  }
  assert.equal(await page.evaluate(()=>document.activeElement.id),'mm-slide');
  actions.push(['key','Home'],['key','ArrowRight']);
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  assert.equal(await by('#mm-slide').inputValue(),'-99');
  await capture('travel');
  await hit('#mm-home');
  assert.equal(await by('#mm-slide').inputValue(),'0');
  await capture('home');
  await hit('#mm-cancel');
  await by('#machine-model-editor').waitFor({state:'detached'});
 }
 async function openModel(f){
  if(touch&&!await by('#ribbon-model').isVisible())await hit('.touch-project');
  await pick('#ribbon-model',f);
 }
 async function vector(){
  await openModel(svg);
  await by('#svg-length').waitFor();
  assert.ok(await by('#svg-accept').isDisabled());
  await capture('ambiguous');
  await type('#svg-length','60');
  await type('#svg-thickness','4');
  assert.ok(await by('#svg-accept').isDisabled());
  await hit('#svg-confirm');
  assert.ok(await by('#svg-accept').isEnabled());
  assert.match(await by('#svg-size').textContent(),/60 × 30 mm/);
  await capture('dimensions');
  await hit('#svg-cancel');
  await by('#svg-length').waitFor({state:'detached'});
 }
 async function units(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit('#app-settings-button');
  if(!await by('#ask-stl-unit').isChecked())await hit('#ask-stl-unit');
  await page.keyboard.press('Escape');
  await openModel(stl);
  await by('#stl-source-unit').waitFor();
  await capture('metric');
  await choose('#stl-source-unit','in');
  assert.match(await by('.obj-import-dialog p').textContent(),/101\.6 × 76\.2 × 50\.8 mm/);
  await capture('inches');
  await hit('.obj-import-dialog button[type="button"]');
  await by('#stl-source-unit').waitFor({state:'detached'});
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  await ({indexed,continuous,machine,vector,units,batch,rough,wrap})[kind]();
  assert.deepEqual(record.errors,[]);
  assert.equal(record.blocked,0);
  record.status='observed';
 }catch(e){
  record.status='failed';
  record.errors.push(String(e).split('\n')[0].slice(0,160));
  console.error(mode,kind,actions,String(e).slice(0,490));
  await capture('failure').catch(()=>{});
  process.exitCode=1;
 }finally{await context.close();json('report',report);}
}
async function main(){
 const {routerGLB}=await import('../helpers/machine-glb.mjs');
 const glb=file('Router131.glb','model/gltf-binary',routerGLB());
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  const modes=process.argv[3]?[process.argv[3]]:Object.keys(views);
  const cases=process.argv[4]?[process.argv[4]]:['machine','units','batch','rough','wrap','indexed','continuous','vector'];
  for(const mode of modes)for(const kind of cases)await run(browser,mode,kind,glb);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,250));process.exitCode=1;});

