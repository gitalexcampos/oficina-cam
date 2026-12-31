// Offline F0 oracle. Observe a browser Worker in a disposable test realm only.
// No patch to application files, no real project, no export and no network.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {demo,generate,generateFace} from '../../src/cam/engine.js';
import {resolveNativeOperation} from '../../src/application/operation-resolution.js';
import {withPreviousPlanarHeight,prepareMachiningContext} from '../../src/postprocessors/program.js';
import {validateFixtures} from '../../src/safety/fixtures.js';
import {simulationTimingSummary} from '../../src/simulation/simulation.js';
import {machineProfileKey} from '../../src/machines/machine-profile.js';
import {preparePathPreview} from '../../src/ui/path-preview.js';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const label=process.argv[2];
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const app=resolve('portable-output/Oficina-CAM.html');
const hash=value=>createHash('sha256').update(value).digest('hex');
const bundle=hash(readFileSync(app));
assert.equal(bundle,'39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json'],{windowsHide:true});
const base=resolve('artifacts/131/face-command');
mkdirSync(base,{recursive:true});
const folder=join(base,label);
mkdirSync(folder);
const json=(name,value)=>writeFileSync(join(folder,name+'.json'),JSON.stringify(value,null,2)+'\n');
const modes={classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const summary={sha,bundle,node:process.version,script:hash(readFileSync(import.meta.filename)),runs:[]};

// Record the trusted click, the arguments at the Worker boundary and the
// response before app.onmessage. All operational calls delegate unchanged.
function monitor(){
 const api=Worker.prototype;
 const post=api.postMessage;
 const capture={calls:[],events:[],errors:[]};
 Object.defineProperty(window,'__faceCommand131',{value:capture});
 const onClick=e=>{
  if(!e.target.closest('#generate'))return;
  try{
   capture.events.push({trusted:e.isTrusted,editor:structuredClone(readParameters()),editingId,
    selectedMachine:structuredClone(selectedMachine),post:selectedPostProcessor,
    auth:{projectIOBusy,rotationPending,draftNeedsAreaReview},
    prior:entries.map(entry=>({id:entry.id,parameters:structuredClone(entry.parameters)}))});
  }catch(err){capture.errors.push(String(err));}
 };
 document.addEventListener('click',onClick,true);
 api.postMessage=function(...args){
  const sent=args[0];
  if(sent?.p?.operation==='face'&&!sent.task){
   try{
    const item={request:structuredClone(sent)};
    capture.calls.push(item);
    this.addEventListener('message',e=>{
     if(e.data?.progress||!e.data?.result&&!e.data?.error)return;
     try{item.reply=structuredClone(e.data);}catch(err){capture.errors.push(String(err));}
    },{capture:true});
   }catch(err){capture.errors.push(String(err));}
  }
  return Reflect.apply(post,this,args);
 };
 capture.stop=()=>{
  api.postMessage=post;
  document.removeEventListener('click',onClick,true);
 };
}

// Preserve values that would be dropped or silently coerced by normal JSON.
function pack(value){
 if(value===undefined)return {$scalar:'undefined'};
 if(typeof value==='number'&&!Number.isFinite(value))return {$scalar:String(value)};
 if(Object.is(value,-0))return {$scalar:'-0'};
 if(ArrayBuffer.isView(value))return {$array:value.constructor.name,values:Array.from(value,pack)};
 if(Array.isArray(value))return value.map(pack);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,pack(value[k])]));
 return value;
}
function unpack(value){
 if(Array.isArray(value))return value.map(unpack);
 if(value&&typeof value==='object'){
  if(value.$scalar)return value.$scalar==='undefined'?undefined:Number(value.$scalar);
  if(value.$array){
   const type={Float64Array,Float32Array,Uint32Array,Uint8Array,Int32Array}[value.$array];
   assert.ok(type);
   return type.from(value.values.map(unpack));
  }
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,unpack(v)]));
 }
 return value;
}
function fingerprint(value){
 return hash(JSON.stringify(pack(value)));
}
function check(name,actual,expected){
 if(fingerprint(actual)!==fingerprint(expected)){
  const a=pack(actual),b=pack(expected);
  const keys=Array.from(new Set([...Object.keys(a??{}),...Object.keys(b??{})]));
  const mismatch=keys.filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k]));
  throw Error(name+' mismatch: '+mismatch.slice(0,12).join(', '));
 }
 assert.deepEqual(pack(actual),pack(expected),name);
}
function compare(data,variant,stage){
 const {click,worker,appResult,ui}=data;
 const reference=resolve('artifacts/131/ref-'+variant);
 const read=name=>JSON.parse(readFileSync(join(reference,name)));
 const project=read('demo.ofcam');
 assert.equal(project.model.encoding,'triangles-f64le-base64');
 const bytes=Buffer.from(project.model.data,'base64');
 assert.equal(bytes.length,project.model.triangleCount*9*8);
 const triangles=Array.from({length:project.model.triangleCount},(_,i)=>
  Array.from({length:9},(_,j)=>bytes.readDoubleLE((i*9+j)*8)));
 const model={size:project.model.size,triangles};
 const {projectIOBusy,rotationPending,draftNeedsAreaReview}=click.auth;
 assert.equal(click.trusted,true);
 assert.equal(click.editor.operation,'face');
 const snapshot=withPreviousPlanarHeight(click.editor,click.prior,click.editingId);
 const resolveEditor=()=>resolveNativeOperation('face',1,{channel:'editor',mode:'xyz',model,snapshot,
  authorize:()=>!projectIOBusy&&!rotationPending&&!draftNeedsAreaReview});
 if(stage==='invalid'){
  assert.equal(worker,null);
  assert.equal(appResult,null);
  assert.equal(ui.status,'error');
  assert.deepEqual(ui.stats,['—','—']);
  assert.equal(ui.codeDisabled&&ui.exportDisabled,true);
  assert.throws(resolveEditor,error=>{
   assert.equal(ui.message,'Não foi possível calcular: Faceamento · '+error.message);
   return true;
  });
  return {rejected:ui.message};
 }
 const {request,reply}=worker;
 const {p,context}=request;
 const resolved=resolveEditor();
 check('request parameters',p,resolved);
 check('F0 model from saved binary64 mesh',request.model,model);
 const regenerated=demo();
 check('demo size',regenerated.size,model.size);
 const demoDiff={changedZ:0,maxDelta:0};
 for(const [i,row] of model.triangles.entries()){
  for(const [j,z] of row.entries()){
   const other=regenerated.triangles[i][j];
   if(Object.is(z,other))continue;
   assert.equal(j%3,2);
   demoDiff.changedZ++;
   demoDiff.maxDelta=Math.max(demoDiff.maxDelta,Math.abs(z-other));
  }
 }
 check('current machine',context.machine,click.selectedMachine);
 const extra=prepareMachiningContext(p,click.prior,click.editingId,model);
 for(const [key,value] of Object.entries(extra))check('machining context '+key,context[key],value);
 const fixtures=validateFixtures(request.fixtures);
 assert.deepEqual(fixtures,[]);
 assert.equal(request.rotaryRetry,undefined);
 const args={...context,fixtures,rotaryRetry:false,rotaryRange:undefined};
 const expected=generate(request.model,p,undefined,args);
 check('worker result',reply.result,expected);
 check('accepted result',appResult,expected);
 assert.equal(ui.status,'success');
 assert.deepEqual(ui.stats,['73','146']);
 assert.equal(expected.p.diameter,stage==='draft'?6.5:6.35);
 assert.equal(expected.paths.length,1);
 assert.equal(expected.paths[0].length,146);
 const sweep=generateFace(request.model,expected.p);
 check('sweep paths',expected.paths,sweep.paths);
 check('sweep metadata',expected.face,sweep.face);
 assert.ok(request.preview&&reply.preview&&reply.estimate);
 if(request.preview){
  check('path preview',reply.preview,preparePathPreview(expected,request.preview));
  const post=request.estimatePost;
  assert.equal(post,click.post);
  const {duration,start,end,timingModel}=simulationTimingSummary({...expected,motionPost:post},context.machine);
  check('timing packet',reply.estimate,{duration,start,end,timingModel,post,safe:expected.p.safe,profile:machineProfileKey(context.machine)});
 }
 if(stage==='draft'){
  check('F0 saved parameters',expected.p,read('before-params.json'));
  check('F0 paths',expected.paths,read('before-path.json'));
  check('F0 machine',context.machine,read('demo.ofcam').machine);
 }
 const changed=Object.keys(expected.p).filter(k=>!Object.is(expected.p[k],p[k])&&fingerprint(expected.p[k])!==fingerprint(p[k]));
 return {mesh:hash(bytes),demoDiff,resolved:fingerprint(resolved),machine:fingerprint(context.machine),fixtures:fingerprint(fixtures),
  result:fingerprint(expected),paths:hash(JSON.stringify(expected.paths)),diameter:expected.p.diameter,
  first:expected.paths[0][0],last:expected.paths[0].at(-1),fields:Object.keys(expected).sort(),changed,
  context:Object.keys(context),preview:!!reply.preview,estimate:reply.estimate?.duration};
}
async function run(browser,variant){
 const [width,height]=modes[variant];
 const touch=variant!=='classic';
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,
  offline:true,serviceWorkers:'block',acceptDownloads:false});
 const run={variant,width,height,errors:[],blocked:0,stages:[]};
 summary.runs.push(run);
 const page=await context.newPage();
 page.setDefaultTimeout(11000);
 await context.route(/^https?:/i,route=>{run.blocked++;return route.abort();});
 page.on('pageerror',e=>run.errors.push(e.message));
 page.on('dialog',dialog=>{run.errors.push('Unexpected dialog');void dialog.dismiss();});
 page.on('download',d=>{run.errors.push('Unexpected download');void d.cancel();});
 const click=async selector=>{
  const el=page.locator(selector).first();
  if(touch)await el.tap();
  else await el.click();
 };
 async function shot(stage){
  await page.evaluate(async()=>{await document.fonts.ready;});
  const basename=variant+'-'+stage;
  const png=await page.screenshot({path:join(folder,basename+'.png'),animations:'disabled'});
  writeFileSync(join(folder,basename+'.aria.txt'),await page.locator('body').ariaSnapshot());
  return hash(png);
 }
 async function calculate(stage,raw){
  await click('#diameter');
  await page.keyboard.press('Control+a');
  await page.keyboard.type(raw);
  await page.keyboard.press('Tab');
  const input=await page.evaluate(()=>{
   const element=document.getElementById('diameter');
   return {focus:document.activeElement.id,value:element.value,stepMismatch:element.validity.stepMismatch,
    enabled:!document.getElementById('generate').disabled,cleared:result===null,editingId,editingDirty,
    old:entries[0]?.parameters.diameter??null};
  });
  assert.equal(input.focus,'flutes');
  assert.ok(input.enabled&&input.cleared);
  assert.equal(input.editingDirty,stage!=='draft');
  assert.equal(input.editingId,stage==='draft'?null:1);
  if(stage!=='draft')assert.equal(input.old,6.5);
  if(stage==='edit')assert.equal(input.stepMismatch,true);
  await click('#generate');
  await page.waitForFunction(()=>!!result||document.getElementById('calculation-status').dataset.kind==='error');
  const png=await shot(stage);
  const packed=await page.evaluate(()=>{
   const capture=window.__faceCommand131;
   const get=id=>document.getElementById(id);
   const click=capture.events.shift();
   const worker=capture.calls.shift()??null;
   const ui={focus:document.activeElement.id,stats:['passes','points'].map(id=>get(id).textContent),
    status:get('calculation-status').dataset.kind,message:get('status').textContent,editingId,editingDirty,
    codeDisabled:get('code').disabled,exportDisabled:get('export').disabled,
    rows:[...document.querySelectorAll('.program-row')].map(el=>el.dataset.state)};
   return window.__packFace131({click,worker,appResult:result,ui,errors:capture.errors});
  });
  json(variant+'-'+stage,{sha,variant,stage,raw,input,png,...packed});
  const data=unpack(packed);
  assert.deepEqual(data.errors,[]);
  const match=compare(data,variant,stage);
  console.log(variant,stage,match);
  run.stages.push({stage,png,...match});
 }
 async function save(stage,wanted){
  await click('#save-operation');
  await page.locator('.program-row[data-state=ready]').first().waitFor({state:'attached'});
  const record=await page.evaluate(()=>window.__packFace131({editingId,editingDirty,id:entries[0].id,
   count:entries.length,parameters:entries[0].parameters,result:entries[0].result,selected:entries[0].selected}));
  const state=unpack(record);
  assert.equal(state.count,1);
  assert.equal(state.id,1);
  assert.equal(state.editingId,null);
  assert.equal(state.editingDirty,false);
  assert.equal(state.selected,true);
  assert.equal(state.parameters.diameter,wanted);
  assert.equal(fingerprint(state.result),run.stages.at(-1).result);
  const png=await shot(stage);
  json(variant+'-'+stage,{sha,variant,stage,png,...record});
  run.stages.push({stage,png,diameter:wanted,id:state.id,result:fingerprint(state.result)});
 }
 try{
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  if(touch)await click('.touch-ops .touch-trigger');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');
  await page.evaluate('window.__packFace131 = ('+pack.toString()+'); void 0');
  await page.evaluate(monitor);
  await calculate('draft','6,5');
  await save('saved',6.5);
  if(touch&&!await page.locator('.project-tree').isVisible())await click('.touch-project');
  await click('.program-row button[aria-label="Editar Faceamento"]');
  await click('#tab-tool');
  await calculate('invalid','1/0');
  await calculate('edit','1/4 in');
  await save('updated',6.35);
  const remaining=await page.evaluate(()=>{
   const c=window.__faceCommand131;
   c.stop();
   return [c.events.length,c.calls.length,c.errors.length];
  });
  assert.deepEqual(remaining,[0,0,0]);
  assert.deepEqual(run.errors,[]);
  assert.equal(run.blocked,0);
 }catch(e){
  console.error(variant,String(e).slice(0,360));
  run.failure=String(e).split('\n')[0].slice(0,190);
  await shot('failure').catch(()=>{});
  process.exitCode=1;
 }finally{
  await context.close();
  json('report',summary);
 }
}
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
summary.browser=browser.version();
try{
 for(const mode of process.argv[3]?[process.argv[3]]:Object.keys(modes))await run(browser,mode);
}finally{await browser.close();}
