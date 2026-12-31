// Directed acceptance of real egui text, Tab, button and output, never NC.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {command}=require('./preview-fixture.cjs');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const live=process.argv.includes('--scene');
const initial=process.argv.includes('--initial');
const saving=process.argv.includes('--save');
const timing=process.argv.includes('--status');
if(saving)assert.ok(timing&&live);
if(initial)assert.ok(timing&&live&&!saving);
const adding=timing||process.argv.includes('--add');
const overlays=adding||process.argv.includes('--overlays');
const guided=overlays||process.argv.includes('--guides');
if(guided)assert.ok(live);
const recovery=process.argv.includes('--recovery');
if(recovery)assert.ok(live,'recovery mode requires integrated scene');
const pristine=process.argv.includes('--default-face');
const typed=process.argv.includes('--typed');
if(typed)assert.ok(pristine);
const frame=process.argv.includes('--frame');
if(frame)assert.ok(pristine||saving);
const ribbon=process.argv.includes("--ribbon");
if(ribbon)assert.ok(pristine&&frame);
if(pristine)assert.ok(timing&&live&&!initial&&!saving&&!recovery);
const abortSave=process.argv.includes("--abort-save");
const control=process.argv.includes("--save-control");
const singleSave=abortSave||control;
if(singleSave)assert.ok(saving&&!recovery&&!(control&&abortSave));
const folder=resolve('artifacts/131',typed?'typed-check':ribbon?'default-ribbon':frame&&saving?'save-frame':frame?'default-frame':pristine?'default-check':abortSave?'save-abort':control?'save-control':initial?'initial-check':saving?'save-dock':timing?'status':adding?'add-checkpoint':overlays?'overlays':guided?'guides':live?'inspector':'command');
const out=file=>join(folder,file);
const modes=singleSave?['classic']:['classic','landscape','portrait'];
const refusal='Não foi possível calcular: Faceamento · Parâmetros devem ser números positivos até 1000000.';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const proof={sha,fixtures:{},runs:[]};
const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;display:block}</style><canvas></canvas></html>';
const origin='http://127.0.0.1:18435';

function prepare(mode){
 if(initial){
  const start=read('artifacts/131/ref-'+mode+'/03-tool.json');
  assert.equal(start.sha,sha);
  const add=start.fields.find(f=>f.id==='save-operation');
  assert.ok(add.disabled&&add.visible);
  fs.writeFileSync(out(mode+'-initial.box'),Buffer.from(Float32Array.from(add.box).buffer));
  fs.writeFileSync(out(mode+'-initial.status'),start.status);
 }
 if(saving){
  if(mode!=='classic'){
   const {opened,settled}=require('./dock-check.cjs').reference(mode);
   for(const [field,box] of [['settled',settled.view],['collapse',opened.collapse]]){
    fs.writeFileSync(out(mode+'-'+field+'.box'),Buffer.from(Float32Array.from(box).buffer));
   }
  }
  const ref=read('artifacts/131/ref-'+mode+'/07-committed.json');
  assert.equal(ref.sha,sha);
  const fitted=ref.fields.find(f=>f.id==='view').box.map(Math.round);
  fs.writeFileSync(out(mode+'-fitted.box'),Buffer.from(Float32Array.from(fitted).buffer));
  for(const {target,rect} of require('./save-diff.cjs').references().filter(f=>f.mode===mode)){
   fs.writeFileSync(out(mode+'-'+target+'.box'),Buffer.from(Float32Array.from(rect).buffer));
  }
 }
 if(adding){
  const input=fs.readFileSync('artifacts/131/project-oracle/sample/'+mode+'-before.ofcam');
  assert.equal(hash(input),'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08');
  for(const scenario of ['ready','pending','invalid']){
   const {before}=require('./add-check.cjs').references(mode,scenario);
   fs.writeFileSync(out(mode+'-'+scenario+'.box'),Buffer.from(Float32Array.from(before.data.button.box).buffer));
  }
 }
 const {line,oracle}=command(mode,'draft',sha);
 const edit=command(mode,'edit',sha);
 const invalid=read('artifacts/131/face-command/reference/'+mode+'-invalid.json');
 assert.equal(invalid.raw,'1/0');
 assert.equal(invalid.ui.message,refusal);
 // Remove the reference diameter before the probe receives the request.
 // A successful output must depend on the user's actual edition.
 const fixture=Buffer.from(line.toString().replace(/\bdiameter=[0-9a-f]{16}/,'diameter=4010000000000000'));
 assert.notDeepEqual(fixture,line);
 assert.equal(edit.line.toString().replace(/\bdiameter=[0-9a-f]{16}/,'diameter=4010000000000000'),fixture.toString());
 fs.writeFileSync(out(mode+'.request'),fixture);
 fs.writeFileSync(out(mode+'-draft.oracle'),oracle);
 fs.writeFileSync(out(mode+'-edit.oracle'),edit.oracle);
 if(live){
  const data=read('artifacts/131/scene-reference/reference/'+mode+'-preview.json');
  assert.equal(data.sha,sha);
  const previous=read('artifacts/131/gpu-command/report.json');
  assert.equal(previous.sha,sha);
  const get=kind=>{
   const name=mode+'-preview-'+kind;
   const b=fs.readFileSync('artifacts/131/gpu-command/'+name+'.in');
   assert.equal(hash(b),previous.inputs[name]);
   assert.equal(b.readFloatLE(0),kind==='model'?0:3);
   assert.deepEqual([b.readFloatLE(4),b.readFloatLE(8)],data.model.size);
   return b.subarray(12);
  };
  const model=get('model');
  const path=get('paths');
  const headers=path.subarray(0,4+18*4*path.readFloatLE(0));
  assert.deepEqual(path.subarray(headers.length),line);
  const pos=data.view.box.slice(0,2).map(Math.round);
  const parts=[Buffer.from(Float32Array.from([...pos,...data.model.size,model.length]).buffer),model,headers];
  if(guided) {
   const ref=read('artifacts/131/grid-reference/reference/'+mode+'-preview.json');
   assert.equal(ref.sha,sha);
   assert.deepEqual(ref.view.box,data.view.box);
   assert.deepEqual(ref.origin.position,[0,0,0]);
   const {form,projection:p,modelSize,limits}=ref;
   assert.ok(form.showlimits && form.safe===ref.safeZ && limits.enabled);
   const [,,w,h]=ref.view.box;
   // No expected lines, edited diameter or XY projection supplied to the UI.
   model.fill(0,0,32);
   for(let i=0;i<headers.readFloatLE(0);i++)headers.fill(0,4+72*i,36+72*i);
   const setup=[w,h,p.yaw,p.pitch,p.roll,p.panX,p.panY,p.zoom,...modelSize,
    form.mx,form.my,form.top,form.bottomMargin,form.faceExtension,ref.safeZ,limits.bottom,limits.top];
   assert.ok(setup.length===19 && setup.every(Number.isFinite));
   if(overlays)setup.push(...ref.origin.position);
   parts.push(Buffer.from(Float64Array.from(setup).buffer));
  }
  const view=Buffer.concat(parts);
  fs.writeFileSync(out(mode+'.view'),view);
 }
 const base=read('artifacts/131/ref-'+mode+'/05-tab-3.json');
 assert.equal(base.sha,sha);
 assert.equal(base.dpr,1);
 const field=id=>base.fields.find(f=>f.id===id);
 const button=field('generate');
 assert.ok(button.visible&&!button.disabled);
 assert.equal(button.label,'Calcular percurso →');
 proof.fixtures[mode]={size:base.size,button:button.box,editor:field('diameter').box,
  request:hash(fixture),draft:hash(oracle),edit:hash(edit.oracle)};
 if(typed)require('./typed-check.cjs').prepare(mode,folder);
 if(pristine)proof.fixtures[mode].pristine=require('./default-check.cjs').prepare(mode,folder);
}
function middle([x,y,w,h]){return [x+w/2,y+h/2]}
async function run(browser,assets,mode,route,scenario){
 if(adding)assets['/project']=['application/octet-stream',fs.readFileSync('artifacts/131/project-oracle/sample/'+mode+'-before.ofcam')];
 const f=proof.fixtures[mode];
 const [width,height]=f.size;
 const touch=mode!=='classic';
 const context=await browser.newContext({viewport:{width,height},locale:'pt-BR',deviceScaleFactor:1,
  hasTouch:touch,serviceWorkers:'block'});
 const row={mode,route,scenario,errors:[],traces:[],passed:false};
 proof.runs.push(row);
 if(saving)await context.addInitScript(()=>{Object.defineProperty(window,'showSaveFilePicker',{value:undefined})});
 const page=await context.newPage();
 page.on('pageerror',e=>row.errors.push(String(e).slice(0,180)));
 await context.route('**/*',req=>{
  const url=new URL(req.request().url());
  const asset=live&&url.pathname==='/view'?['application/octet-stream',fs.readFileSync(out(mode+'.view'))]:
   url.pathname==='/request'?['application/octet-stream',fs.readFileSync(out(mode+'.request'))]:assets[url.pathname];
  return url.origin===origin&&asset?req.fulfill({contentType:asset[0],body:asset[1]}):req.abort();
 });
 const state=()=>page.evaluate(()=>window.command131.state());
 const click=async rect=>touch?page.touchscreen.tap(...middle(rect)):page.mouse.click(...middle(rect));
 const wait=async suffix=>page.waitForFunction(v=>window.command131.state().endsWith(v),suffix,{timeout:5500});
 try {
  await page.goto(origin);
  row.start=await page.evaluate(async ({touch,route,live,overlays,adding,saving})=>{
   if(route==='absent')Object.defineProperty(navigator,'gpu',{value:undefined});
   if(route==='null')Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>null}});
   let refused=false;
   if(route==='device')GPUAdapter.prototype.requestDevice=async()=>{refused=true;throw new Error('forced requestDevice refusal')};
   const {default:init,BrowserCommand}=await import('/command_web.js');
   await init();
   let probe=window.command131=new BrowserCommand();
   const load=async path=>new Uint8Array(await (await fetch(path)).arrayBuffer());
   const [regular,bold,fixture,view]=await Promise.all([load('/normal'),load('/bold'),load('/request'),live?load('/view'):new Uint8Array()]);
   const labels=overlays?await load('/labels'):undefined;
   const project=adding?await load('/project'):undefined;
   const semibold=adding?await load('/semibold'):undefined;
   const start=(canvas,gl)=>probe.start(canvas,regular,bold,fixture,touch,gl,view,labels,project,semibold);
   const original=document.querySelector('canvas');
   let retry=false;
   try{await start(original,false);}catch(error){
    if(!refused||!String(error).includes('forced requestDevice refusal'))throw error;
    probe.stop();
    const fresh=document.createElement('canvas');
    original.replaceWith(fresh);
    probe=window.command131=new BrowserCommand();
    retry=true;
    await start(fresh,true);
   }
   if(saving)(await import('/save-host.js')).startSaveHost(probe);
   return {refused,retry};
  },{touch,route,live,overlays,adding,saving});
  assert.equal(row.start.refused,route==='device');
  assert.equal(row.start.retry,route==='device');
  await wait('4|2|None|idle');
  if(adding)await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  row.backend=(await state()).split('|')[0];
  assert.equal(row.backend,route==='auto'?'BrowserWebGpu':'Gl');
  if(initial){
   const start=read('artifacts/131/ref-'+mode+'/03-tool.json');
   const add=start.fields.find(f=>f.id==='save-operation');
   assert.equal(await page.evaluate(()=>window.command131.statusText()),start.status);
   const image=await page.screenshot({path:out(route+'-'+mode+'-initial.png')});
   const ref=fs.readFileSync('artifacts/131/ref-'+mode+'/03-tool.png');
   row.initial={hash:hash(image),reference:hash(ref),diff:require('./add-check.cjs').compare(ref,image,add.box)};
   await click(add.box);
   await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   assert.equal(await page.evaluate(()=>window.command131.addState()),'');
   assert.equal(await page.evaluate(()=>window.command131.documentBytes().length),0);
   await wait('4|2|None|idle');
  }
  if(pristine){
   const input=typed?require('./typed-check.cjs').hook({page,mode,kind:scenario,click,folder,route,wait}):undefined;
   if(input)row.edited={manifest:input.manifest,kind:scenario,samples:input.samples};
   row.pristine=await require('./default-check.cjs').checkDefault({page,mode,folder,click,route:typed?route+'-'+scenario:route,typed:input});
   assert.deepEqual(row.errors,[]);
   row.passed=true;
   return;
  }
  for(const [raw,n,expected] of [['6,5','6.5','draft'],['1/4 in','6.35','edit'],['1/0','NaN',null]]){
   if(adding&&raw!==(scenario==='invalid'?'1/0':'6,5'))continue;
   await click(f.editor);
   await page.waitForFunction(()=>window.command131.state().includes('|Some(0)|'),null,{timeout:5500});
   await page.keyboard.press('Control+a');
   await page.keyboard.type(raw,{delay:42});
   await page.keyboard.press('Tab');
   await wait('|'+n+'|2|Some(1)|idle');
   const trace={raw,before:await state()};
   row.traces.push(trace);
   assert.equal(await page.evaluate(()=>window.command131.output().length),0);
   const checkAdd=()=>require('./add-check.cjs').checkAdd({page,mode,scenario,click,outputDir:folder,backend:route,previewHash:f.draft});
   if(adding&&scenario!=='ready'){row.added=await checkAdd();continue;}
   if(expected==='draft'){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    trace.image=hash(await page.screenshot({path:out(route+'-'+mode+'.png')}));
   }
   if(guided){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    trace.preClick=hash(await page.screenshot({path:out(route+'-'+mode+'-'+(expected||'invalid')+'-before.png')}));
   }
   await click(f.button);
   await wait(expected?'|ok':'|'+refusal);
   trace.after=await state();
   if(guided){
    const lines=Buffer.from(await page.evaluate(()=>Array.from(window.command131.guides())));
    if(overlays)assert.ok(lines.length>54*38);else assert.equal(lines.length,54*38);
    trace.lines=hash(lines);
    fs.writeFileSync(out(route+'-'+mode+'-'+(expected||'invalid')+'.lines'),lines);
   }
   if(live){
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    trace.afterImage=hash(await page.screenshot({path:out(route+'-'+mode+'-'+(expected||'invalid')+'.png')}));
   }
   const bytes=Buffer.from(await page.evaluate(()=>Array.from(window.command131.output())));
   trace.bytes=bytes.length;
   trace.output=hash(bytes);
   if(expected)assert.equal(trace.output,f[expected]);else assert.equal(bytes.length,0);
   if(adding)row.added=await checkAdd();
   if(saving)row.saved=await require('./save-check.cjs').checkSave({page,mode,click,folder,route,origin});
  }
  assert.deepEqual(row.errors,[]);
  row.passed=true;
 }catch(e){
  row.error=String(e).slice(0,300);
  row.last=await state().catch(()=>null);
 }finally{
  console.log(route,mode,row.passed,row.traces.length,row.last||'',row.error||'');
  await context.close();
 }
}
async function main(){
 fs.mkdirSync(folder,{recursive:true});
 for(const mode of modes)prepare(mode);
 if(process.argv.includes('--prepare')){console.log(proof.fixtures.classic);return;}
 const font=name=>['font/ttf',fs.readFileSync(join(process.env.WINDIR,'Fonts',name+'.ttf'))];
 const assets={'/':['text/html',html],'/normal':font('segoeui'),'/bold':font('segoeuib'),
  '/command_web.js':['text/javascript',fs.readFileSync(out('command_web.js'))],
  '/command_web_bg.wasm':['application/wasm',fs.readFileSync(out('command_web_bg.wasm'))]};
 if(overlays)assets['/labels']=font('arialbd');
 if(adding)assets['/semibold']=font('seguisb');
 if(saving){
  assets['/save-host.js']=['text/javascript',fs.readFileSync('tests/parity/save-host.js')];
  for(const path of ['projects/project-writer','projects/project-persistence','projects/recovery-index',
     'projects/project-compression','desktop/desktop','i18n/browser-language']){
    const url='/src/'+path+'.js';
    assets[url]=['text/javascript',fs.readFileSync(url.slice(1))];
  }
 }
 proof.assets=Object.fromEntries(Object.entries(assets).map(([path,[,body]])=>[path,hash(body)]));
 const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
 try{
  proof.browser=browser.version();
  for(const route of singleSave?['auto']:recovery?['null','device']:['auto','absent'])for(const mode of modes){
   for(const scenario of typed?['same','return']:saving||initial||pristine?['ready']:adding?['ready','pending','invalid']:[undefined]){
    await run(browser,assets,mode,route,scenario);
   }
   if(!proof.runs.at(-1).passed)break;
  }
 }finally{await browser.close(); fs.writeFileSync(out(recovery?'recovery.json':'report.json'),JSON.stringify(proof,null,2)+'\n');}
 assert.ok(proof.runs.length===(typed?12:singleSave?1:adding&&!saving&&!initial&&!pristine?18:6)&&proof.runs.every(r=>r.passed),'incomplete command evidence');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
