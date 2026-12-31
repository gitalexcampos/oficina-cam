// F0 only. Disposable offline Edge, built-in 3+1 sample. No approval or NC export.
// node tests/parity/rotary-refusal.cjs <fresh-label> [inspect]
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
const folder=resolve('artifacts/131/rotary-refusal',label);
assert.ok(!fs.existsSync(folder),'Use a fresh run label.');
const views={classic:[1440,900],tablet:[1024,768],portrait:[768,1024]};
const report={sha,app:hash(fs.readFileSync(app)),node:process.version,script:hash(fs.readFileSync(__filename)),runs:[]};
assert.equal(report.app,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const inspectOnly=process.argv[3]==='inspect';
assert.ok(inspectOnly||process.argv.length===3);
report.inspectOnly=inspectOnly;
const source=fs.readFileSync(__filename,'utf8');
assert.ok(!source.startsWith('\ufeff')&&!source.includes('\r')&&source.endsWith('\n')&&!source.endsWith('\n\n'));
fs.mkdirSync(folder,{recursive:true});
const write=(name,bytes)=>{fs.writeFileSync(join(folder,name),bytes);return hash(bytes);};
const json=(name,data)=>write(name+'.json',JSON.stringify(data,null,2)+'\n');

const warning='⚠ As medidas são de exemplo. A montagem real não foi verificada.';
const header='DDCS 4.1 · 3+1 · Conferir indexação';
function facts(){
 const $=id=>document.getElementById(id);
 const text=id=>$(id)?.textContent.trim();
 const center=id=>{
  const e=$(id),r=e.getBoundingClientRect();
  const node=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return !!node&&(node===e||e.contains(node));
 };
 const visible=id=>{
  const e=$(id),r=e.getBoundingClientRect();
  return !e.hidden&&r.width>0&&r.height>0&&getComputedStyle(e).visibility==='visible';
 };
 const names=['machine-name','machine-holderDiameter','machine-holderLength','rotary-angle','rotary-length','rotary-width',
  'rotary-height','rotary-shape','rotary-side-left','rotary-side-right','rotary-degreesPerMinute',
  'tool','diameter','flute','reach','step','tool-number','post-processor'];
 const gate=$('rotary-output-confirm');
 return {offline:!navigator.onLine,workbench:document.querySelector('.ribbon').dataset.workbench,
  indexed:$('workbench-indexed').getAttribute('aria-pressed'),filename:$('filename').dataset.sourceName,
  name:text('filename'),values:Object.fromEntries(names.map(id=>[id,$(id)?.value])),
  axis:$('machine-rotary').checked,multiple:$('rotary-multiple').checked,
  stockFormAttached:!$('rotary-settings').hidden,rows:document.querySelectorAll('.program-row').length,
  kind:$('calculation-status').dataset.kind,status:text('status'),passes:text('passes'),points:text('points'),
  estimate:text('machining-estimate'),post:$('post-processor').selectedOptions[0]?.text,
  warning:text('rotary-output-warning'),warningVisible:visible('rotary-output-warning'),warningHit:center('rotary-output-warning'),
  code:text('code'),codeEnabled:!$('code').disabled,codeVisible:visible('code'),codeHit:center('code'),
  open:document.querySelectorAll('dialog[open]').length,busy:!!$('export').dataset.busy,
  preview:!!document.querySelector('#modal[open],#modalbody pre'),
  ackCount:document.querySelectorAll('#rotary-output-ddcs-ack,#rotary-output-ack').length,
  gate:gate?{open:gate.open,focus:document.activeElement.id,ariaLabel:gate.getAttribute('aria-labelledby'),
   described:gate.getAttribute('aria-describedby'),title:text('rotary-output-ddcs-title'),
   machineTitle:text('rotary-output-title'),setup:text('rotary-output-missing'),cancel:text('rotary-output-cancel'),
   proceedDisabled:$('rotary-output-proceed').disabled,proceed:text('rotary-output-proceed'),
   ddcsChecked:$('rotary-output-ddcs-ack')?.checked,setupChecked:$('rotary-output-ack')?.checked,
   data:text('rotary-output-ddcs-data'),wait:text('rotary-output-ddcs-wait')}:null};
}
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
async function run(browser,mode){
 const kind='refusal';
 const [width,height]=views[mode],touch=mode!=='classic';
 const record={mode,kind,width,height,touch,errors:[],blocked:0,steps:[],downloads:0};
 report.runs.push(record);
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,hasTouch:touch,
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 await context.route(/^https?:/i,route=>{record.blocked++;return route.abort();});
 const page=await context.newPage();
 page.setDefaultTimeout(5500);
 page.on('pageerror',e=>record.errors.push(e.message.split('\n')[0].slice(0,120)));
 page.on('dialog',d=>{record.errors.push('Unexpected dialog');void d.dismiss();});
 page.on('download',d=>{record.downloads++;record.errors.push('Unexpected download');void d.cancel();});
 await page.addInitScript(()=>{
  window.f0events=[];
  for(const type of ['click','change','input','focusin','invalid','cancel','close','keydown']){
   document.addEventListener(type,e=>{
    const t=e.target;
    if(!t.id||!t.matches?.('input,select,textarea,#code,#export,#export-program,[id^="rotary-output-"]'))return;
    window.f0events.push({id:t.id,type,trusted:e.isTrusted,pointer:e.pointerType,key:e.key});
   },true);
  }
 });
 const by=s=>page.locator(s).first(),actions=[];
 async function hit(s){
  assert.ok(['#startup-continue','#ribbon-four-axis','#workbench-indexed','#rotary-apply',
   '.touch-ops .touch-trigger','#workbench-operations [data-cam-help="face"]','#generate',
   '.ribbon [data-panel="output"]','.touch-project'].includes(s));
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
  const transition=await page.evaluate(facts);
  assert.equal(transition.preview,false);
  const data={sha,transition,viewport:[width,height],browser:browser.version(),...await page.evaluate(readState)};
  const image=await page.screenshot({animations:'disabled'});
  const aria=await page.locator('body').ariaSnapshot();
  const hashes={json:json(name,data),png:write(name+'.png',image),aria:write(name+'.aria.txt',aria)};
  record.steps.push({name,hashes,actions:actions.splice(0)});
  assert.ok(data.offline);
  assert.equal(data.tablet,touch);
  assert.equal(data.dpr,1);
  assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[width,height]);
  console.log(name);
  return data;
 }

 async function prepare(){
  await page.goto(pathToFileURL(app).href);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await hit('#startup-continue');
  await by('#cam-boot').waitFor({state:'detached'});
  if(touch&&!await by('#ribbon-four-axis').isVisible())await hit('.touch-project');
  await hit('#ribbon-four-axis');
  await hit('#workbench-indexed');
  await hit('#rotary-apply');
  await by('#rotary-dock').waitFor({state:'attached'});
  if(touch)await hit('.touch-ops .touch-trigger');
  await hit('#workbench-operations [data-cam-help="face"]');
  await by('#generate:enabled').waitFor();
  await capture('setup');
  await hit('#generate');
  await page.waitForFunction(()=>['success','warning','error'].includes(document.getElementById('calculation-status').dataset.kind)
   &&(document.getElementById('calculation-status').dataset.kind==='error'||Number(document.getElementById('points').textContent)>0));
  const calculation=await capture('calculated');
  if(calculation.transition.kind==='error')throw Error('Calculation refused');
  await hit('.ribbon [data-panel="output"]');
  await choose('#post-processor','ddcs41');
  await see('#code');
  await see('#rotary-output-warning');
  const data=await capture('preflight');
  return data.transition;
 }
 // Locked to the unmodified built-in sample, the fixture status and the exact
 // preflight text. Abort before arming the preview on ANY context change.
 const expected={
   "offline": true,
   "workbench": "indexed",
   "indexed": "true",
   "filename": "Cabo torneado · Exemplo.stl",
   "name": "Cabo torneado · Exemplo.stl",
   "values": {
     "machine-name": "CNC XYZ + A",
     "machine-holderDiameter": "28",
     "machine-holderLength": "35",
     "rotary-angle": "0",
     "rotary-length": "124",
     "rotary-width": "36",
     "rotary-height": "36",
     "rotary-shape": "box",
     "rotary-side-left": "22",
     "rotary-side-right": "22",
     "rotary-degreesPerMinute": "360",
     "tool": "flat",
     "diameter": "4",
     "flute": "15",
     "reach": "40",
     "step": "1",
     "tool-number": "1",
     "post-processor": "ddcs41"
   },
   "axis": true,
   "multiple": false,
   "rows": 0,
   "kind": "success",
   "status": "Percurso calculado: 37 passes e 74 pontos. Use Simular para conferir e adicione à sequência.",
   "passes": "37",
   "points": "74",
   "estimate": "3+1 · 0 h 04 min 05 s",
   "post": "DDCS 4.1",
   "warning": "⚠ As medidas são de exemplo. A montagem real não foi verificada.",
   "warningVisible": true,
   "warningHit": true,
   "code": "Ver código gerado",
   "codeEnabled": true,
   "codeVisible": true,
   "codeHit": true,
   "open": 0,
   "busy": false,
   "preview": false,
   "ackCount": 0,
   "gate": null,
   "stockFormAttached": true
 };
 function healthy(){
  assert.deepEqual(record.errors,[]);
  assert.equal(record.blocked,0);
  assert.equal(record.downloads,0);
  assert.equal(page.url(),pathToFileURL(app).href);
 }
 async function refuse(before){
  assert.deepEqual(before,expected);
  healthy();
  assert.equal(await page.locator('#code').count(),1);
  assert.equal(await page.locator('#rotary-output-warning').count(),1);
  const target=page.locator('#code:visible:enabled').and(page.getByRole('button',{name:'Ver código gerado',exact:true}));
  assert.equal(await target.count(),1);
  // Recheck immediately before the only allowed preview action. The DDCS
  // indexed post AND the factory warning independently require review.
  const instant=await page.evaluate(facts);
  assert.equal(instant.warning,warning);
  assert.deepEqual(instant,expected);
  healthy();
  record.atPreview=instant;
  actions.push([touch?'tap':'click','#code']);
  if(touch)await target.tap({timeout:1800});else await target.click({timeout:1800});
  const gate=page.locator('#rotary-output-confirm[open]');
  await gate.waitFor({state:'visible'});
  const opened=await page.evaluate(facts);
  assert.equal(opened.preview,false);
  assert.equal(opened.ackCount,2);
  assert.equal(opened.open,1);
  assert.equal(opened.gate.title,header);
  assert.equal(opened.gate.machineTitle,'Montagem de exemplo');
  assert.equal(opened.gate.setup,warning.slice(2));
  assert.equal(opened.gate.proceed,'Ver código mesmo assim');
  assert.equal(opened.gate.cancel,'Cancelar');
  assert.equal(opened.gate.focus,'rotary-output-cancel');
  assert.equal(opened.gate.ariaLabel,'rotary-output-ddcs-title');
  assert.equal(opened.gate.proceedDisabled,true);
  assert.equal(opened.gate.ddcsChecked,false);
  assert.equal(opened.gate.setupChecked,false);
  const boxLabels={
   'rotary-output-ack':'Entendo que as medidas são de exemplo e que preciso conferir a montagem real antes de usinar.',
   'rotary-output-ddcs-ack':'Conferi os ajustes do DDCS, o zero, o sentido físico do giro, os limites e as esperas.'
  };
  for(const [id,name] of Object.entries(boxLabels)){
   const field=gate.locator('#'+id).and(gate.getByRole('checkbox',{name,exact:true}));
   assert.equal(await field.count(),1);
   assert.equal(await field.isChecked(),false);
   assert.equal(await field.getAttribute('autocomplete'),'off');
  }
  const waiting=await capture('unconfirmed');
  assert.deepEqual(waiting.transition.gate,opened.gate);
  assert.equal(waiting.transition.open,1);
  assert.ok(waiting.events.some(e=>e.id==='code'&&e.type==='click'&&e.trusted));
  assert.ok(!waiting.events.some(e=>Object.hasOwn(boxLabels,e.id)||e.id==='rotary-output-proceed'));
  healthy();
  // Never click a field, action button, review or download. No acceptance path.
  actions.push(['key','Escape']);
  await page.keyboard.press('Escape');
  await page.locator('#rotary-output-confirm').waitFor({state:'detached'});
  await page.waitForFunction(()=>!document.getElementById('export').dataset.busy);
  const closed=await capture('cancelled');
  assert.deepEqual(closed.transition,before);
  assert.ok(closed.events.some(e=>e.id==='rotary-output-cancel'&&e.type==='keydown'&&e.key==='Escape'&&e.trusted));
  assert.ok(closed.events.some(e=>e.id==='rotary-output-confirm'&&e.type==='cancel'&&e.trusted));
  assert.ok(closed.events.some(e=>e.id==='rotary-output-confirm'&&e.type==='close'));
  assert.ok(!closed.events.some(e=>Object.hasOwn(boxLabels,e.id)||e.id==='rotary-output-proceed'));
  healthy();
 }
 try{
  const before=await prepare();
  healthy();
  assert.deepEqual(before,expected);
  if(!inspectOnly)await refuse(before);
  record.status=inspectOnly?'inspected':'observed';
 }catch(e){
  record.status='stopped';
  record.errors.push(String(e).split('\n')[0].slice(0,160));
  console.error(mode,actions,String(e).slice(0,380));
  process.exitCode=1;
 }finally{await context.close();json('report',report);}
 return !process.exitCode;
}
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 try{
  for(const mode of Object.keys(views))if(!await run(browser,mode))break;
 }finally{await browser.close();}
}
main().catch(e=>{console.error(String(e).slice(0,220));process.exitCode=1;});
