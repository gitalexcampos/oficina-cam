// @ts-check
// Exercise the two isolated GPU layers with the exact F0 camera and geometry.
// Only captured parameters and source geometry reach Rust. Reference PNGs stay in the comparator.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {join, dirname, resolve} = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const fromCommand = process.argv.includes('--from-command');
const folder = resolve('artifacts/131', fromCommand ? 'gpu-command':'gpu-layers');
const fixtures = require('./preview-fixture.cjs');
const source = resolve('artifacts/131/scene-reference/reference');
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
const floats = xs=>Buffer.from(Float32Array.from(xs).buffer);
const read = file=>JSON.parse(fs.readFileSync(file,'utf8'));
const cases = [];
function checked(file,digest){
 const bytes=fs.readFileSync(join(source,file));
 assert.equal(hash(bytes),digest);
 return bytes;
}
function add(mode,step,kind,layer,body){
 const key=mode+'-'+step+'-'+kind;
 const [w,h]=layer.size;
 const ref=PNG.sync.read(checked(layer.png,layer.hash));
 assert.deepEqual([ref.width,ref.height],[w,h]);
 const path=join(folder,key+'.in');
 const input=Buffer.concat([floats([kind==='model'?0:fromCommand?3:1,w,h]), ...body]);
 fs.writeFileSync(path,input);
 cases.push({key,path,input,ref,w,h});
}
function prepare(mode,step){
 const frame=read(join(source,mode+'-'+step+'.json'));
 assert.equal(frame.sha,sha);
 assert.equal(frame.dpr,1);
 const doc=read('artifacts/131/ref-'+mode+'/demo.ofcam');
 const triangles=Buffer.from(doc.model.data,'base64');
 assert.equal(hash(triangles),'3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5');
 const {model,paths}=frame;
 const m=model.uniforms;
 const constants=floats([...m.uX,...m.uY,...m.uZ,...m.uLight,...m.uView,m.uHighlightAll]);
 const selection=model.buffers.selection;
 add(mode,step,'model',model,[constants,triangles,checked(selection.file,selection.hash)]);
 if(step==='preview'){
  const headers=[paths.draws.length];
  for(const draw of paths.draws){
   const u=draw.uniforms;
   assert.equal(u.cylindrical,false);
   headers.push(...u.rowX,...u.rowY,...u.clipScale,u.width,...u.color,
    draw.attributes.a.offset,draw.instances,draw.stencilRef);
  }
  const segments=paths.buffers.segments;
  const expected=checked(segments.file,segments.hash);
  let payload=expected;
  if(fromCommand){
   for(const state of ['draft','edit']){
    const key=mode+'-'+state+'-fragments';
    const {line,oracle}=fixtures.command(mode,state,sha);
    const path=join(folder,key+'.in');
    const input=Buffer.concat([floats([2,1,1]),line]);
    fs.writeFileSync(path,input);
    cases.push({key,path,input,oracle});
    if(state==='draft'){
     assert.deepEqual(oracle.subarray(-expected.length),expected);
     payload=line;
    }
   }
  }
  add(mode,step,'paths',paths,[floats(headers),payload]);
 }
}
function compare(test,host,out){
 const {key,w,h,ref}=test;
 if(test.oracle){
  const mismatch=test.oracle.findIndex((v,i)=>v!==out[i]);
  assert.equal(out.length,test.oracle.length,key+' transfer length');
  assert.equal(mismatch,-1,key+' first differing byte');
  return {key,fragments:out.readUInt32LE(0),motions:out.readUInt32LE(4),sha256:hash(out)};
 }
 assert.equal(out.length,w*h*4);
 const png=new PNG({width:w,height:h});
 let different=0,over16=0,max=0,coverage=0,miss=0,extra=0;
 // Raw GPU surfaces use premultiplied alpha. The PNG container uses straight alpha.
 for(let i=0;i<out.length;i+=4){
  const a=out[i+3],b=ref.data[i+3];
  if(a)coverage++;
  if(a && !b)extra++;
  if(b && !a)miss++;
  let delta=Math.abs(a-b);
  png.data[i+3]=a;
  for(let c=0;c<3;c++){
   delta=Math.max(delta,Math.abs(out[i+c]-Math.round(ref.data[i+c]*b/255)));
   png.data[i+c]=a?Math.min(255,Math.round(out[i+c]*255/a)):0;
  }
  if(delta)different++;
  if(delta>16)over16++;
  max=Math.max(max,delta);
 }
 const image=PNG.sync.write(png);
 fs.writeFileSync(join(folder,host+'-'+key+'.png'),image);
 assert.ok(coverage>0,'empty layer '+host+' '+key);
 return {key,w,h,coverage,different,over16,max,miss,extra,sha256:hash(image)};
}
const report={sha,inputs:{},runs:[]};
async function web(browser,route){
 const origin='http://127.0.0.1:18432';
 const context=await browser.newContext({serviceWorkers:'block'});
 const page=await context.newPage();
 const run={route,images:[],errors:[]};
 report.runs.push(run);
 const rendered=new Map();
 page.on('pageerror',e=>run.errors.push(String(e).slice(0,250)));
 await context.route('**/*',req=>{
  const url=new URL(req.request().url());
  if(url.origin!==origin)return req.abort();
  const item=url.pathname.slice(1);
  if(!item)return req.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'});
  if(item==='scene_web.js'||item==='scene_web_bg.wasm'){
   return req.fulfill({contentType:item.endsWith('.js')?'text/javascript':'application/wasm',path:join(folder,item)});
  }
  const fixture=cases.find(test=>test.key===item);
  if(!fixture)return req.abort();
  if(req.request().method()==='POST'){
   rendered.set(item,req.request().postDataBuffer());
   return req.fulfill({status:204});
  }
  return req.fulfill({body:fixture.input,contentType:'application/octet-stream'});
 });
 try{
  await page.goto(origin);
  const start=await page.evaluate(async route=>{
   if(route==='absent')Object.defineProperty(navigator,'gpu',{value:undefined});
   if(route==='null')Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>null}});
   if(route==='device')GPUAdapter.prototype.requestDevice=async()=>{throw new Error('injected refusal')};
   const {default:init,Gpu}=await import('/scene_web.js');
   await init();
   let failure='';
   let canvas=document.querySelector('canvas');
   try{window.layerGpu=await Gpu.start(canvas,false);}
   catch(e){
    failure=String(e).split('\n')[0].slice(0,160);
    const fresh=document.createElement('canvas');
    canvas.replaceWith(fresh);
    window.layerGpu=await Gpu.start(fresh,true);
   }
   return {backend:window.layerGpu.backend(),failure};
  },route);
  Object.assign(run,start);
  if(route==='auto' && fromCommand)assert.ok(run.backend.startsWith('BrowserWebGpu/'),run.backend);
  if(route!=='auto')assert.ok(run.backend.startsWith('Gl/'),run.backend);
  if(route==='device')assert.match(run.failure,/injected refusal/);
  for(const test of cases){
   await page.evaluate(async key=>{
    const bytes=new Uint8Array(await (await fetch('/'+key)).arrayBuffer());
    // WebGL maps use wgpu-core. Poll on later browser frames so the fence can signal.
    let frame=0;
    const poll=()=>{
     window.layerGpu.poll();
     frame=requestAnimationFrame(poll);
    };
    frame=requestAnimationFrame(poll);
    let output;
    try{
     output=await Promise.race([window.layerGpu.draw(bytes),
      new Promise((_,reject)=>setTimeout(()=>reject(new Error('draw timeout')),12000))]);
    }finally{cancelAnimationFrame(frame);}
    await fetch('/'+key,{method:'POST',body:output});
   },test.key);
   const result=compare(test,route,rendered.get(test.key));
   if(result.fragments)(run.geometry??=[]).push(result);
   else run.images.push(result);
   rendered.delete(test.key);
  }
 }catch(e){
  run.errors.push(String(e).slice(0,490));
 }finally{
  console.log(route,run.backend,run.images.length,run.errors.slice(0,2));
  await context.close();
 }
}
async function main(){
 execFileSync('git',['diff','--exit-code',sha,'--','src/ui/model-renderer.js','src/ui/path-renderer.js'],{windowsHide:true});
 for(const mode of ['classic','landscape','portrait']){
  prepare(mode,'scene');
  prepare(mode,'preview');
 }
 for(const c of cases)report.inputs[c.key]=hash(c.input);
 if(!process.argv.includes('--web-only')){
  const exe=resolve('native/ui/target/debug/examples/scene'+(process.platform==='win32'?'.exe':''));
  const backend=execFileSync(exe,cases.map(c=>c.path),{windowsHide:true,encoding:'utf8',timeout:60000}).trim();
  const results=cases.map(c=>compare(c,'windows',fs.readFileSync(c.path+'.rgba')));
  const images=results.filter(i=>!i.fragments);
  report.runs.push({route:'windows',backend,images,errors:[]});
  if(fromCommand)report.runs.at(-1).geometry=results.filter(i=>i.fragments);
  console.log(backend,images.map(i=>[i.key,i.different,i.over16,i.miss,i.extra]));
 }
 if(!process.argv.includes('--native-only')){
  const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
  report.browser=browser.version();
  try{
   for(const route of ['auto','absent','null','device'])await web(browser,route);
  }finally{await browser.close();}
 }
 fs.writeFileSync(join(folder,'report.json'),JSON.stringify(report,null,2)+'\n');
 assert.ok(report.runs.every(r=>r.images.length===9 && r.errors.length===0),'incomplete layer probes');
 if(fromCommand){
  assert.ok(report.runs.every(r=>r.geometry?.length===6),'incomplete motion comparisons');
  const replay=read('artifacts/131/gpu-layers/report.json');
  for(const run of report.runs){
   const previous=replay.runs.find(r=>r.route===run.route);
   assert.equal(run.backend,previous.backend);
   assert.deepEqual(run.images,previous.images,'Rust command changed pixels compared with layer replay');
  }
  console.log('Exact Worker comparisons:',report.runs.length*6,'and identical pixels to replay');
 }
 const delta=report.runs.reduce((sum,r)=>sum+r.images.reduce((n,i)=>n+i.different,0),0);
 console.log('Differing pixels across probes:',delta);
 if(delta && !process.argv.includes('--measure')){
  throw Error('visual gate still open; use --measure for diagnostic runs only');
 }
}
main().catch(e=>{console.error(String(e).slice(0,750));process.exitCode=1;});
