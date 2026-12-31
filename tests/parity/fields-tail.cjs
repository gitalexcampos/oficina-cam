// F0 only. Disposable offline Edge, built-in example, synthetic meshes, PNG and the main DXF fixture.
// node tests/parity/fields-tail.cjs (or --probe <mode> [scenario], without writing evidence)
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
const folder=resolve('artifacts/131/fields-tail/reference');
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
const drawing=fs.readFileSync('tests/fixtures/vcarve/Letra-O.dxf');
report.dxf={name:'Letra-O.dxf',sha256:hash(drawing)};
assert.equal(report.dxf.sha256,'1b5bd9ed265530465d870cc89f53ab5650be77e061bac03595f5eafc32c013b1');
if(!probe)write(report.dxf.name,drawing);
const target=["asm-new-auto","asm-auto","finish-view","wrap-show","wrap-view","rotary-group","relief-samples","file","optimizeAdaptiveLinks","contourDepthMode","contourDepth","trace-segments","chamferLineSide","chamfer-edge","chamfer-side","sim-region","estlcam-inch-confirm","post-retract-measure","post-retract-zero","post-retract-confirmed","post-estlcam-change","post-estlcam-output","post-estlcam-rpm","post-separate-tools","post-controller-tools","post-coolant","post-masso-cycles","step-drill-tip","machine-a-jaws-gripDiameter","finish-depth","finish-restLimit","finish-useRest","finish-prepasses","finish-preview","finish-lines","rotary-count","rotary-pitch","table-left","table-right","table-front","table-back","table-board","table-support"];
function readState(ids){
 const controls=[...document.querySelectorAll('input[id],select[id],textarea[id]')].filter(el=>el.id);
 const observed=controls.map(el=>{
  const b=el.getBoundingClientRect(),css=getComputedStyle(el);
  const box=!!(b.width&&b.height&&css.visibility==='visible');
  const center=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
  const ancestors=[];
  if(ids.includes(el.id))for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){
   const style=getComputedStyle(p);
   ancestors.push({tag:p.localName,id:p.id,classes:p.className,hidden:p.hidden,
    display:style.display,visibility:style.visibility,open:p.open});
  }
  return {id:el.id,ancestors:ancestors.length?ancestors:undefined,tag:el.tagName.toLowerCase(),type:el.type,box,rect:[b.x,b.y,b.width,b.height],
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
 if(['assembly','image','pocket','trace','bevel'].includes(kind))await page.addInitScript(()=>{delete window.showOpenFilePicker;});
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
  if(!['#dxf-accept','.ribbon [data-panel="output"]'].includes(s))
   assert.doesNotMatch(s,/save|apply|confirm|adopt|accept|Plunge|#post|export|#code|output|precleared|prepared|reversible|positionFeedback|synchronized|measured|retract|controller|proceed/i);
  assert.notEqual(s,'#generate');
  actions.push([touch?'tap':'click',s]);
  if(touch)await by(s).tap();else await by(s).click();
 }
 async function see(s){
  actions.push(['scroll',s]);
  await by(s).scrollIntoViewIfNeeded();
 }
 async function choose(s,v){
  if(s.startsWith('#post'))assert.ok(kind==='posts'&&s==='#post-processor'&&['estlcam','masso','mach3'].includes(v));
  await see(s);
  actions.push(['selectOption',s,v]);
  await by(s).selectOption(v);
  assert.equal(await by(s).inputValue(),v);
 }
 async function capture(state){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));});
  const name=mode+'-'+kind+'-'+state;
  const data={sha,viewport:[width,height],browser:browser.version(),...await page.evaluate(readState,target)};
  assert.equal(await page.locator('#rotary-output-confirm,#modalbody pre').count(),0);
  const dialogs=await page.locator('dialog[open]').evaluateAll(els=>els.map(e=>e.id||e.className));
  if(kind==='image'){
   assert.equal(dialogs.length,1);
   assert.equal(await page.locator('dialog[open].relief-import').count(),1);
  }
  else assert.deepEqual(dialogs,[]);
  for(const c of data.observed.filter(x=>['drillPrepared','slotPrepared'].includes(x.id)))assert.equal(c.checked,false);
  assert.ok(!data.events.some(e=>['drillPrepared','slotPrepared','rotary-output-ack','rotary-output-ddcs-ack'].includes(e.id)&&['click','change','input'].includes(e.type)));
  assert.ok(!data.events.some(e=>target.includes(e.id)&&['click','change','input'].includes(e.type)));
  if(probe){
   console.log(name,data.observed.filter(x=>target.includes(x.id)&&x.box).map(x=>x.id).join(','));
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
  if(name==='chamfer'&&!await by(s).isVisible())await hit('button[aria-controls="ribbon-contours-menu"]');
  if(name==='trace'&&!await by(s).isVisible())await hit('button[aria-controls="ribbon-engraving-menu"]');
  await hit(s);
 }
 async function loadDrawing(){
  await open(report.dxf,drawing,'application/dxf');
  await by('#dxf-accept:enabled').waitFor();
  assert.equal(await by('#dxf-unit').inputValue(),'mm');
  assert.ok(await by('#dxf-unit').isDisabled());
  assert.equal(await by('#dxf-thickness').inputValue(),'3');
  await hit('#dxf-accept');
  await by('#tab-stock[aria-selected=true]').waitFor();
 }
 async function posts(){
  assert.equal(await by('#program-list').locator('li').count(),0);
  assert.equal(await by('#project-unit').inputValue(),'mm');
  assert.equal(await by('#output-unit').inputValue(),'project');
  await hit('.ribbon [data-panel="output"]');
  assert.equal(await by('#post-processor').inputValue(),'mach3');
  await see('#post-separate-tools');
  await capture('mach3');
  for(const k of ['estlcam','masso']){
   await choose('#post-processor',k);
   await see(k==='estlcam'?'#post-estlcam-output':'#post-masso-cycles');
   const observed=await capture(k);
   for(const id of ['post-masso-cycles','post-controller-tools','post-estlcam-rpm','post-retract-confirmed','post-retract-measure','estlcam-inch-confirm']){
    assert.equal(observed.find(x=>x.id===id).checked,false);
   }
   for(const id of ['post-estlcam-change','post-estlcam-output','post-coolant']){
    assert.equal(observed.find(x=>x.id===id).value,'off');
   }
  }
 }
 async function pocket(){
  await loadDrawing();
  await operation('contours2d');
  await hit('#tab-strategy');
  await see('#contourDepthMode');
  await capture('depth');
 }
 async function trace(){
  await loadDrawing();
  await operation('trace');
  await hit('#tab-area');
  await see('#trace-segments');
  await capture('segments');
 }
 async function bevel(){
  await loadDrawing();
  await operation('chamfer');
  await hit('#tab-area');
  await see('#chamferLineSide');
  await capture('side');
 }
 async function model(){
  await tree('tree-model');
  const state=await capture('source');
  const input=state.find(x=>x.id==='file');
  assert.ok(!input.box&&input.ancestors.some(a=>a.tag==='label'&&a.hidden));
 }
 async function image(){
  await open(report.synthetic,png,'image/png');
  await by('#vector-tab').waitFor();
  const a=await capture('relief');
  const samples=a.find(x=>x.id==='relief-samples');
  assert.ok(!samples.box&&samples.ancestors.some(e=>e.classes.includes('image-import-body')&&e.hidden));
  await hit('#relief-cancel');
  await by('#vector-tab').waitFor({state:'hidden'});
 }
 async function machine(){
  if(touch)await hit('.touch-more>.touch-trigger');
  await hit(touch?'.ribbon [data-panel="library"]':'.ribbon [data-panel="setup"]');
  await hit('#tab-machine');
  await see('#machine-rotary');
  await by('#machine-a-orientation').waitFor();
  await see('#machine-a-safetyMargin');
  await capture('sample');
 }
 async function assembly(){
  await open(report.solid,stl,'model/stl');
  await by('#tree-model').filter({hasText:'tetra'}).waitFor({state:'attached'});
  await tree('tree-setup');
  await hit('#tab-stock');
  await capture('stock');
  await choose('#assembly-mode','fixed');
  await see('#asm-name');
  await capture('fixed');
 }
 async function silhouette(){
  await operation('chamfer');
  await hit('#tab-area');
  await hit('#pick-silhouette');
  await by('#chamfer-review:visible').waitFor({timeout:8000});
  await see('#chamfer-edge');
  await capture('review');
 }
 const scenarios={posts,pocket,trace,bevel,model,image,machine,assembly,silhouette};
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
  const kinds=probe&&process.argv[4]?process.argv.slice(4):["posts","pocket","trace","bevel","model","image","machine","assembly","silhouette"];
  for(const mode of modes)for(const kind of kinds)await run(browser,mode,kind);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,240));process.exitCode=1;});
