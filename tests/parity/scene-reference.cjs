// Observe the portable app in memory. No edits to the product, forced draws, exports or user profile.
'use strict';
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app = resolve('portable-output/Oficina-CAM.html');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = digest(fs.readFileSync(app));
const label = process.argv[2] || 'reference';
assert.match(label, /^[A-Za-z0-9_-]+$/);
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const output = resolve('artifacts/131/scene-reference', label);
assert.ok(!fs.existsSync(output), 'Use a fresh label to keep the previous evidence');
fs.mkdirSync(output, {recursive:true});
const modes = {classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};
const {dirname} = require('node:path');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const read = path=>JSON.parse(fs.readFileSync(path,'utf8'));
const write = (name,buf)=>{
 fs.writeFileSync(join(output,name),buf,{flag:'wx'});
 return digest(buf);
};
const json=(name,d)=>write(name+'.json',JSON.stringify(d,null,2)+'\n');
const decode=url=>Buffer.from(url.split(',')[1],'base64');
const report={sha,bundle,script:digest(fs.readFileSync(__filename)),node:process.version,runs:[]};

// In the disposable page only. Always pass calls through unchanged. Observe the application buffers
// before WebGL's non-preserved drawing buffer may be discarded by the next presentation.
function observeScene(){
 const state=new WeakMap(),locs=new WeakMap(),bytes=new WeakMap(),failures=[];
 let frame={},serial=0;
 const tap=(proto,name,after)=>{
  if(!proto||!Object.hasOwn(proto,name))return;
  const fn=proto[name];
  proto[name]=function(...args){
   const v=Reflect.apply(fn,this,args);
   try{after(this,args,v);}catch(e){failures.push(name+' '+e.message);}
   return v;
  };
 };
 const current=gl=>{
  if(!state.has(gl.canvas))state.set(gl.canvas,{gl,program:null,uniforms:{},draws:[],arrays:{}});
  return state.get(gl.canvas);
 };
 const uniforms=new WeakMap();
 const names=['uX','uY','uZ','uLight','uView','uHighlightAll','rowX','rowY','clipScale','color','width','horizon','cylindrical'];
 const base64=bin=>{
  const view=new Uint8Array(bin.buffer,bin.byteOffset,bin.byteLength);
  let s='';
  for(let i=0;i<view.length;i+=8192)s+=String.fromCharCode(...view.subarray(i,i+8192));
  return btoa(s);
 };
 for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
  tap(proto,'getUniformLocation',(gl,[program,key],location)=>{
   if(location&&names.includes(key)){
    if(!uniforms.has(program))uniforms.set(program,{});
    locs.set(location,{key,program});
   }
  });
  for(const name of ['uniform4f','uniform3f','uniform2f','uniform1f','uniform1i']){
   tap(proto,name,(gl,[loc,...values])=>{
    const binding=locs.get(loc);
    if(binding)uniforms.get(binding.program)[binding.key]={loc,values};
   });
  }
  tap(proto,'clear',(gl,[mask])=>{
   if(mask & gl.COLOR_BUFFER_BIT)current(gl).draws=[];
  });
  tap(proto,'bufferData',(gl,[target,data])=>{
   if(target!==gl.ARRAY_BUFFER||!(data instanceof Float32Array))return;
   const bound=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
   if(bound)bytes.set(bound,data.slice());
  });
  for(const call of ['drawArrays','drawArraysInstanced']){
   tap(proto,call,(gl,[mode,first,count,instances])=>{
    const program=gl.getParameter(gl.CURRENT_PROGRAM);
    const vars=uniforms.get(program);
    if(!vars?.uX&&!vars?.rowX)return;
    const model=!!vars.uX;
    const layer=current(gl);
    layer.kind=model?'model':'paths';
    const p=key=>gl.getParameter(gl[key]);
    const uniforms32={},args={};
    for(const [key,{loc,values}] of Object.entries(vars)){
     const v=gl.getUniform(program,loc);
     uniforms32[key]=ArrayBuffer.isView(v)?Array.from(v):v;
     args[key]=values.length===1?values[0]:values;
    }
    const attributes={};
    for(const name of model?['aPosition','aNormal','aSelected']:['corner','a','b']){
     const i=model?gl.getAttribLocation(program,name):['corner','a','b'].indexOf(name);
     if(i<0)continue;
     const read=key=>gl.getVertexAttrib(i,gl[key]);
     const buffer=read('VERTEX_ATTRIB_ARRAY_BUFFER_BINDING');
     const key=model?(name==='aSelected'?'selection':'vertices'):'segments';
     const data=bytes.get(buffer);
     if(data)layer.arrays[key]=data;
     attributes[name]={index:i,buffer:key,size:read('VERTEX_ATTRIB_ARRAY_SIZE'),
      stride:read('VERTEX_ATTRIB_ARRAY_STRIDE'),offset:gl.getVertexAttribOffset(i,gl.VERTEX_ATTRIB_ARRAY_POINTER),
      type:read('VERTEX_ATTRIB_ARRAY_TYPE'),normalized:read('VERTEX_ATTRIB_ARRAY_NORMALIZED')};
    }
    layer.draws.push({call,mode,first,count,instances,attributes,uniforms:uniforms32,args,
     viewport:[...p('VIEWPORT')],clearColor:[...p('COLOR_CLEAR_VALUE')],clearDepth:p('DEPTH_CLEAR_VALUE'),
     depth:gl.isEnabled(gl.DEPTH_TEST),depthFunc:p('DEPTH_FUNC'),depthBits:p('DEPTH_BITS'),depthMask:p('DEPTH_WRITEMASK'),
     cull:gl.isEnabled(gl.CULL_FACE),blend:gl.isEnabled(gl.BLEND),blendSrc:p('BLEND_SRC_RGB'),blendDst:p('BLEND_DST_RGB'),
     stencil:gl.isEnabled(gl.STENCIL_TEST),stencilRef:p('STENCIL_REF'),stencilFunc:p('STENCIL_FUNC'),stencilBits:p('STENCIL_BITS'),
     samples:p('SAMPLES'),sampleBuffers:p('SAMPLE_BUFFERS')});
   });
  }
 }
 const proto=CanvasRenderingContext2D.prototype;
 tap(proto,'clearRect',(ctx)=>{
  if(ctx.canvas.id==='view'){serial++;frame={};}
 });
 tap(proto,'drawImage',(ctx,[source,...dest])=>{
  if(ctx.canvas.id!=='view')return;
  const layer=state.get(source);
  if(!layer?.kind||!layer.draws.length)return;
  const gl=layer.gl,t=ctx.getTransform();
  const data=source.toDataURL('image/png');
  frame[layer.kind]={size:[source.width,source.height],drawingBuffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
   context:gl.getParameter(gl.VERSION),options:gl.getContextAttributes(),transform:[t.a,t.b,t.c,t.d,t.e,t.f],
   dest,alpha:ctx.globalAlpha,composite:ctx.globalCompositeOperation,draws:layer.draws.slice(),
   uniforms:layer.draws[0].uniforms,data,arrays:{...layer.arrays}};
 });
 Object.defineProperty(window,'__scene131',{value:()=>{
  const view=document.getElementById('view'),box=view.getBoundingClientRect();
  const out={viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,offline:!navigator.onLine,serial,failures,
   layout:document.body.className,focus:document.activeElement.id,view:{size:[view.width,view.height],
   box:[box.x,box.y,box.width,box.height],data:view.toDataURL('image/png'),renderer:view.dataset.pathRenderer},
   stats:['passes','points'].map(id=>document.getElementById(id)?.textContent)};
  for(const [kind,layer] of Object.entries(frame)){
   out[kind]={...layer,arrays:Object.fromEntries(Object.entries(layer.arrays).map(([key,data])=>[key,base64(data)]))};
  }
  return out;
 }});
}
function pixels(bytes){
 const png=PNG.sync.read(bytes);
 const {width:w,height:h,data}=png;
 let alpha=0,solid=0,minX=w,minY=h,maxX=-1,maxY=-1;
 for(let i=3;i<data.length;i+=4){
  if(!data[i])continue;
  alpha++;
  if(data[i]===255)solid++;
  const x=(i>>2)%w,y=Math.floor((i>>2)/w);
  minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY);
 }
 return {size:[w,h],rgba:digest(data),nonzeroAlpha:alpha,solid,alphaBoundsInclusive:[minX,minY,maxX,maxY]};
}
function compare(image,ref,box){
 const a=PNG.sync.read(image),b=PNG.sync.read(ref);
 assert.deepEqual([a.width,a.height],[b.width,b.height]);
 const [x,y,w,h]=box;
 let changed=0,inside=0,peak=0,total=0;
 const bounds=[a.width,a.height,-1,-1];
 for(let i=0;i<a.data.length;i+=4){
  let diff=0;
  for(let j=i;j<i+4;j++){
   const err=Math.abs(a.data[j]-b.data[j]);total+=err;diff=Math.max(diff,err);
  }
  if(diff===0)continue;
  changed++;peak=Math.max(peak,diff);
  const u=(i>>2)%a.width,v=Math.floor((i>>2)/a.width);
  bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v);
  bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v);
  if(u+.5>=x&&u+.5<x+w&&v+.5>=y&&v+.5<y+h)inside++;
 }
 return {changed,inside,peak,mae:total/a.data.length,bounds:changed?bounds:null,sameFile:digest(image)===digest(ref)};
}
async function run(browser,mode){
 const touch=mode!=='classic',[width,height]=modes[mode];
 const ref='artifacts/131/ref-'+mode+'/';
 const original=read(ref+'report.json');
 assert.equal(original.app,bundle);
 const errors=[];
 const context=await browser.newContext({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,locale:'pt-BR',offline:true});
 const page=await context.newPage();
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(observeScene);
 const click=async selector=>{
  const el=page.locator(selector).first();
  if(touch)await el.tap();else await el.click();
 };
 const grab=async(stage,id)=>{
  const prefix=mode+'-'+stage;
  const d=await page.evaluate(()=>window.__scene131());
  const image=await page.screenshot({animations:'disabled'});
  const base=read(ref+id+'.json'),old=fs.readFileSync(ref+id+'.png');
  assert.equal(base.sha,sha);assert.equal(digest(old),original.shots[id]);
  assert.deepEqual(base.size,d.viewport);assert.equal(base.dpr,d.dpr);
  const box=base.fields.find(f=>f.id==='view').box;
  const data={sha,bundle,mode,stage,browser:browser.version(),...d,errors:[...errors]};
  data.reference={key:'ref-'+mode+'/'+id,hash:digest(old),browser:base.browser,box,focus:base.focus};
  data.screen={png:prefix+'-screen.png',hash:write(prefix+'-screen.png',image),diff:compare(image,old,box)};
  for(const name of ['view','model','paths']){
   const obj=data[name];if(!obj)continue;
   const png=decode(obj.data);delete obj.data;
   obj.png=prefix+'-'+name+'.png';obj.hash=write(obj.png,png);obj.pixels=pixels(png);
   assert.deepEqual(obj.pixels.size,obj.size);
   if(obj.arrays){
    obj.buffers={};
    for(const [key,raw] of Object.entries(obj.arrays)){
     const buf=Buffer.from(raw,'base64'),file=prefix+'-'+key+'.f32';
     obj.buffers[key]={file,bytes:buf.length,hash:write(file,buf)};
    }
    delete obj.arrays;
   }
  }
  const hash=json(prefix,data);
  report.runs.push({mode,stage,file:prefix+'.json',hash,errors:data.errors,failures:d.failures,
   model:data.model?.size,paths:data.paths?.size,diff:data.screen.diff});
  console.log(prefix,JSON.stringify(report.runs.at(-1)));
  assert.deepEqual(d.failures,[]);assert.deepEqual(errors,[]);
  assert.ok(d.offline);assert.deepEqual(d.view.box,box);
  assert.deepEqual(data.model.size,data.model.drawingBuffer);
  assert.ok(data.model.pixels.nonzeroAlpha>0);
  assert.equal(data.model.draws.length,1);
  const vertices=data.model.draws[0].count;
  assert.equal(data.model.buffers.vertices.bytes,24*vertices);
  assert.equal(data.model.buffers.selection.bytes,4*vertices);
  if(stage==='preview'){
   assert.deepEqual(data.stats,['73','146']);
   assert.ok(data.paths?.pixels.nonzeroAlpha>0);
   assert.deepEqual(data.paths.size,data.paths.drawingBuffer);
   assert.equal(data.paths.buffers.segments.bytes,32+24*data.paths.draws.reduce((sum,v)=>sum+v.instances,0));
  }
 };
 try{
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
  await grab('scene','02-scene');
  if(touch)await click('.touch-ops .touch-trigger');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');await click('#diameter');
  const field=page.locator('#diameter');
  for(const text of ['1/0','1/4 in','6.5','6,5']){
   await field.press('Control+a');await page.keyboard.type(text);await field.press('Tab');
  }
  assert.equal(Number(await field.inputValue()),6.5);
  await click('#generate');
  await page.waitForFunction(()=>!!result||document.querySelector('#calculation-status').dataset.kind==='error');
  await page.waitForFunction(()=>document.getElementById('passes').textContent==='73');
  await grab('preview','06-preview');
 }finally{await context.close();}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
 report.browser=browser.version();
 report.failures=[];
 try{
  for(const mode of Object.keys(modes)){
   try{await run(browser,mode);}catch(e){
    report.failures.push({mode,message:e.message.slice(0,240)});
    console.error(e.message.slice(0,300));process.exitCode=1;
   }
  }
 }finally{json('report',report);await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
