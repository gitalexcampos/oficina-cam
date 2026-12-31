// F0 only. Disposable offline Edge, built-in example and synthetic PNG and temporary forms only.
// node tests/parity/fields-variants.cjs (or --probe <mode> [scenario], without writing evidence)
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
const folder=resolve('artifacts/131/fields-variants/reference');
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
// 96 x 64 synthetic grayscale, generated in memory without OS file access.
function pattern(){
 const {crc32,deflateSync}=require('node:zlib');
 function chunk(type,data){
  const out=Buffer.alloc(12+data.length);
  out.writeUInt32BE(data.length);out.write(type,4);data.copy(out,8);
  out.writeUInt32BE(crc32(out.subarray(4,-4)),out.length-4);
  return out;
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(96);header.writeUInt32BE(64,4);header[8]=8;
 const raw=Buffer.alloc(97*64);
 for(let y=0;y<64;y++)for(let x=0;x<96;x++){
  const inside=x>8&&x<87&&y>8&&y<55;
  raw[y*97+x+1]=!inside?255:(x-48)**2+(y-32)**2<121?255:Math.floor((x-9)/20)*56;
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const vertices=[[0,0,0],[40,0,0],[0,30,0],[0,0,20]];
const facets=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]].map(ids=>
 ['facet normal 0 0 0','outer loop',...ids.map(i=>'vertex '+vertices[i].join(' ')),'endloop','endfacet'].join('\n'));
const stl=Buffer.from(['solid test',...facets,'endsolid test',''].join('\n'));
const png=pattern();
report.solid={name:'tetra.stl',sha256:hash(stl)};
if(!probe)write(report.solid.name,stl);
report.synthetic={name:'bars.png',width:96,height:64,sha256:hash(png)};
if(!probe)write(report.synthetic.name,png);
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
 page.setDefaultTimeout(17000);
 page.on('pageerror',e=>record.errors.push(e.message.split('\n')[0].slice(0,120)));
 page.on('dialog',d=>{record.errors.push('Unexpected dialog');void d.dismiss();});
 page.on('download',d=>{record.errors.push('Unexpected download');void d.cancel();});
 // Exercise the portable file-input fallback exactly as the main browser tests do.
 if(['assembly','image'].includes(kind))await page.addInitScript(()=>{delete window.showOpenFilePicker;});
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
  assert.doesNotMatch(s,/save|apply|#generate|confirm|adopt|accept|Plunge|#post|export|#code|rotary-output-ack|output|confirmed|precleared|prepared|reversible|positionFeedback|synchronized|machine-a-measured/i);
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
 async function capture(state){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  const name=mode+'-'+kind+'-'+state;
  const data={sha,viewport:[width,height],browser:browser.version(),...await page.evaluate(readState)};
  assert.equal(await page.locator('#rotary-output-confirm,#modalbody pre').count(),0);
  const dialogs=await page.locator('dialog[open]').evaluateAll(els=>els.map(e=>e.id||e.className));
  if(kind==='image'){
   assert.equal(dialogs.length,1);
   assert.equal(await page.locator('dialog[open].relief-import').count(),1);
  }
  else assert.deepEqual(dialogs,kind==='assembly'&&state==='packing'?['asm-pack-dialog']:[]);
  for(const c of data.observed.filter(x=>['drillPrepared','slotPrepared'].includes(x.id)))assert.equal(c.checked,false);
  assert.ok(!data.events.some(e=>['drillPrepared','slotPrepared','rotary-output-ack','rotary-output-ddcs-ack'].includes(e.id)&&['click','change','input'].includes(e.type)));
  if(probe){
   assert.ok(data.offline);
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

 async function open(file,buffer,mimeType){
  if(touch&&!await by('#ribbon-model').isVisible())await hit('.touch-project');
  await by('#ribbon-model:enabled').waitFor();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser',{timeout:18000}),hit('#ribbon-model')]);
  const id=await chooser.element().getAttribute('id');
  actions.push([id?'chooser':'chooser-without-id',id,file.name]);
  await chooser.setFiles({name:file.name,mimeType,buffer});
 }
 async function tree(id){
  if(touch&&!await by('#'+id).isVisible())await hit('.touch-project');
  await hit('#'+id);
 }
 async function operation(name){
  if(touch)await hit('.touch-ops .touch-trigger');
  const s='#workbench-operations [data-cam-help="'+name+'"]';
  if(['screwSeat','thread'].includes(name)&&!await by(s).isVisible())await hit('button[aria-controls="ribbon-holes-menu"]');
  await hit(s);
 }
 async function image(){
  await open(report.synthetic,png,'image/png');
  await by('#vector-tab').waitFor();
  await hit('[data-brush="invert"]');
  await see('#editor-detail');
  await capture('relief');
  await hit('#vector-tab');
  async function ready(){await by('#vector-visual[aria-busy="false"]').waitFor({timeout:15500});}
  await ready();
  await capture('edges');
  await choose('#vector-output','center');
  await choose('#vector-view','both');
  await choose('#vector-center','adjusted');
  await ready();
  await capture('center');
  await hit('#vector-inspection > summary');
  await see('#vector-overlay');
  await ready();
  await capture('inspection');
  await choose('#vector-mode','photo');
  await ready();
  await capture('photo');
  for(const method of ['hatch','tones','local','light']){
   await choose('#vector-method',method);
   await ready();
   await capture(method);
  }
  await hit('#relief-cancel');
  await by('#vector-tab').waitFor({state:'hidden'});
 }
 async function assembly(){
  await open(report.solid,stl,'model/stl');
  await by('#tree-model').filter({hasText:'tetra'}).waitFor({state:'attached'});
  await tree('tree-setup');
  await hit('#tab-stock');
  await see('#assembly-mode');
  await capture('initial');
  await choose('#assembly-mode','fixed');
  await see('#asm-size-0');
  await capture('fixed');
  await see('#asm-min-0');
  await capture('position');
  await see('#asm-rot-2');
  await capture('rotation');
  await hit('#asm-pattern');
  await see('#asm-gap-y');
  await capture('array');
  await hit('#asm-cancel');
  await hit('#asm-fill');
  await by('#asm-pack-dialog[open]').waitFor();
  await capture('packing');
  await hit('#asm-pack-cancel');
  await by('#asm-pack-dialog').waitFor({state:'hidden'});
  await operation('parallel');
  await hit('#tab-area');
  await see('#asm-target-all');
  await capture('targets');
 }
 async function drill(){
  await operation('drill');
  for(const cycle of ['chipBreak','dwell','ream','center']){
   await hit('#tab-strategy');
   await choose('#drillCycle',cycle);
   await capture(cycle);
  }
  await hit('#tab-tool');
  await see('#drillTipDiameter');
  await capture('tip');
 }
 async function profile(){
  await operation('profile2d');
  await hit('#tab-strategy');
  await choose('#profilePassMode','continuous');
  await see('#profileRampFeed');
  await capture('continuous');
  await hit('#tab-area');
  await hit('#profileOffsetEnabled');
  await see('#profileOffset');
  await capture('offset');
  await hit('#profileTabs');
  await see('#profileTabSpacing');
  await capture('distance');
  await choose('#profileTabPosition','count');
  await see('#profileTabCount');
  await capture('count');
 }
 async function trace(){
  await operation('trace');
  await hit('#tab-tool');
  await choose('#tool','dovetail');
  await capture('tip');
  await hit('#tab-strategy');
  await capture('strategy');
  await choose('#jointType','male');
  await choose('#jointRoughing','limited');
  await see('#jointStepover');
  await capture('rough');
 }
 async function slot(){
  await operation('trace');
  await hit('#tab-tool');
  await choose('#tool','keyhole');
  await capture('tip');
  await hit('#tab-strategy');
  await capture('side');
  await choose('#slotMode','hanger');
  await see('#slotReverse');
  await capture('hanger');
 }
 async function tools(){
  await operation('parallel');
  await hit('#tab-tool');
  for(const tool of ['barrel','bull','tapered-ball']){
   await choose('#tool',tool);
   await capture(tool);
  }
  await hit('#tab-strategy');
  await hit('#smoothPath');
  await see('#smoothingTolerance');
  await capture('smooth');
 }
 async function form(){
  await operation('parallel');
  await hit('#tab-tool');
  await choose('#tool','form');
  await hit('#tab-strategy');
  await hit('#form-auto-rough');
  await see('#formRoughAllowance');
  await capture('rough');
 }
 async function pocket(){
  await operation('contours2d');
  await hit('#tab-strategy');
  await choose('#roughing2dStrategy','engagement');
  await capture('engagement');
  await hit('#adaptive2dFinish');
  await see('#adaptive2dReserve');
  await capture('reserve');
  await hit('#tab-area');
  await hit('#pick-cavity');
  if(touch&&!await by('#cavity-height-mode').isVisible())await hit('.touch-restore');
  await see('#cavity-height-mode');
  await capture('cavity');
  await choose('#cavity-height-mode','manual');
  await capture('manual');
 }
 async function rough(){
  await operation('adaptive3d');
  await hit('#tab-strategy');
  await choose('#adaptiveStrategy','engagement');
  await see('#adaptiveMotion');
  await capture('engagement');
  await hit('#tab-area');
  await hit('#pick-curved-boundary');
  if(touch&&!await by('#faceAngle').isVisible())await hit('.touch-restore');
  await see('#faceAngle');
  await capture('faces');
 }
 async function face(){
  await operation('face');
  await hit('#tab-tool');
  await choose('#tool','face-mill');
  await capture('mill');
 }
 async function seat(){
  await operation('screwSeat');
  await hit('#tab-strategy');
  await choose('#seatType','countersink');
  await see('#seatTipOffset');
  await capture('cone');
 }
 async function thread(){
  await operation('thread');
  await hit('#tab-strategy');
  await choose('#threadSide','external');
  await see('#threadMinorDiameter');
  await capture('outside');
 }
 async function reach(){
  if(touch)await hit('.touch-sim>.touch-trigger');
  if(!await by('#ribbon-analyze-reach').isVisible())await hit('button[aria-controls="ribbon-actions-menu"]');
  await hit('#ribbon-analyze-reach');
  await see('#reach-resolution');
  await capture('options');
 }
 const scenarios={image,assembly,drill,profile,trace,slot,tools,form,pocket,rough,face,seat,thread,reach};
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
  const kinds=probe&&process.argv[4]?process.argv.slice(4):["image","assembly","drill","profile","trace","slot","tools","form","pocket","rough","face","seat","thread","reach"];
  for(const mode of modes)for(const kind of kinds)await run(browser,mode,kind);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,240));process.exitCode=1;});
