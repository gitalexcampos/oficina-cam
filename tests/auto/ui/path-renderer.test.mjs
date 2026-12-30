import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPathRenderer,paintPathSegments} from '../../../src/ui/path-renderer.js';

const orthographic=([x,y,z])=>[10+x*2,90-y*2,z];
const sample={count:50000,simplified:true,segments:[
 {kind:'entry',a:[4,5,6],b:[4,5,-1]},
 {kind:'cut',a:[1,1,1],b:[2,2,2]},
 {kind:'travel',a:[-2,0,0],b:[4,5,6]},
 {kind:'cut',a:[9,9,9],b:[10,10,10]}
]};
const original=structuredClone(sample);
function fixture(retain=false,motionScale=1){
 const calls=[],events=new Map(),errors=[];
 const gl=new Proxy({
  SAMPLES:1,STENCIL_BITS:2,NO_ERROR:0,
  getParameter:key=>key===1?4:8,getShaderParameter:()=>true,getProgramParameter:()=>true,
  getUniformLocation:(_,name)=>name,isContextLost:()=>false,getError:()=>errors.shift()??0,
  get drawingBufferWidth(){return canvas.width;},get drawingBufferHeight(){return canvas.height;}
 },{get(object,key){
  if(key in object)return object[key];
  if(key===key.toUpperCase())return key;
  return (...args)=>{calls.push([key,...args]);if(key.startsWith('create'))return {};};
 }});
 const canvas={width:300,height:150,getContext:type=>type==='webgl2'?gl:null,
  addEventListener:(k,f)=>events.set(k,f),removeEventListener:(k,f)=>{assert.equal(events.get(k),f);events.delete(k);}};
 const ctx={canvas:{width:800,height:400},globalAlpha:1,lineCap:'butt',globalCompositeOperation:'source-over',
  getTransform:()=>({a:2,b:0,c:0,d:2,e:0,f:0}),drawImage:(...args)=>calls.push(['drawImage',...args]),
  beginPath(){},stroke(){calls.push(['stroke',this.strokeStyle,this.lineWidth,this.globalAlpha]);},
  moveTo:(...args)=>calls.push(['move',...args]),lineTo:(...args)=>calls.push(['line',...args])};
 const renderer=createPathRenderer({canvas,retain,motionScale,onChange:()=>calls.push(['refresh'])});
 const paint=(display=sample,project=orthographic,geometry=null,height=200)=>
  paintPathSegments(ctx,display,project,400,height,renderer,geometry);
 const get=key=>calls.filter(row=>row[0]===key).map(row=>row.slice(1));
 return {gl,ctx,canvas,errors,events,renderer,paint,get};
}

test('default uses original individual strokes and styles, with no GPU work',()=>{
 const {ctx,get}=fixture();
 assert.equal(paintPathSegments(ctx,sample,orthographic,400,200),'canvas2d');
 assert.deepEqual(get('stroke'),[['#f5d64b',.85,.8],['#35d66f',.85,.94],['#ff5656',1.25,.94]]);
 assert.deepEqual(get('move'),[[6,90],[12,88],[28,72],[18,80]]);
 assert.deepEqual(get('line'),[[18,80],[14,86],[30,70],[18,80]]);
 assert.equal(ctx.globalAlpha,1);assert.equal(get('createBuffer').length,0);
});

test('independent original fragments, premultiplied colors, ordered masks and CSS widths at DPR 2',()=>{
 const {paint,canvas,get}=fixture();
 assert.equal(paint(),'webgl');
 const data=get('bufferData')[0][1];
 assert.deepEqual([...data.slice(8)],[-2,0,0,4,5,6,1,1,1,2,2,2,9,9,9,10,10,10,4,5,6,4,5,-1]);
 assert.deepEqual(get('vertexAttribPointer').slice(1).map(args=>args.at(-1)),[32,44,56,68,104,116]);
 assert.deepEqual(get('drawArraysInstanced'),[1,2,1].map(n=>['TRIANGLE_STRIP',0,4,n]));
 assert.deepEqual(get('stencilFunc'),[1,2,3].map(n=>['NOTEQUAL',n,255]));
 assert.deepEqual(get('uniform1f'),[.85,.85,1.25].map(n=>['width',n]));
 assert.deepEqual(get('uniform4f').filter(args=>args[0]==='color'),[[245,214,75,.8],[53,214,111,.94],[255,86,86,.94]]
  .map(([r,g,b,a])=>['color',r*a/255,g*a/255,b*a/255,a]));
 assert.deepEqual(get('uniform2f'),[['clipScale',4/800,-4/400]]);
 assert.deepEqual(get('drawImage'),[[canvas,0,0,400,200]]);
 assert.equal(get('stroke').length,0);assert.deepEqual(sample,original);
});

test('one bounded upload per immutable sample and model, reused across camera changes',()=>{
 const {paint,renderer,get,events,canvas}=fixture();
 const full={segments:Array(40000).fill(sample.segments[0])},model={};
 assert.equal(paint(full,orthographic,model),'webgl');
 assert.equal(renderer.getStats().gpuBytes,960032);
 assert.equal(paint(full,([x,y,z])=>[100-4*y,20+4*x,z],model),'webgl');
 assert.equal(renderer.getStats().builds,1);
 paint(sample,orthographic,model);paint(sample,orthographic,{});
 assert.equal(get('deleteBuffer').length,2);assert.equal(get('deleteVertexArray').length,2);
 renderer.clear();assert.equal(renderer.getStats().gpuBytes,0);assert.equal(canvas.width,1);
 paint();renderer.dispose();renderer.dispose();
 assert.equal(get('deleteBuffer').length,4);assert.equal(get('deleteProgram').length,1);
 assert.equal(events.size,0);assert.equal(paint(),'canvas2d');
});

test('lost contexts redraw immediately on Canvas and rebuild after restoration',()=>{
 const {events,renderer,paint,get}=fixture();
 paint();
 let prevented=false;
 events.get('webglcontextlost')({preventDefault:()=>{prevented=true;}});
 assert.ok(prevented);assert.equal(renderer.getStats().gpuBytes,0);
 assert.equal(paint(),'canvas2d');assert.equal(get('stroke').length,3);
 events.get('webglcontextrestored')();assert.equal(paint(),'webgl');
 assert.equal(get('refresh').length,2);assert.equal(get('createProgram').length,2);
 assert.equal(get('bufferData').length,2);assert.equal(get('deleteBuffer').length,0);
});

test('unsupported projection, viewport, malformed sample and GPU failures cannot publish partial layers',()=>{
 for(const setup of [
  f=>{f.canvas.getContext=()=>null;},f=>{f.gl.getParameter=()=>0;},f=>{f.gl.getShaderParameter=()=>false;},
  f=>{f.gl.createBuffer=()=>null;},f=>{f.errors.push(1);},f=>{f.errors.push(0,1);},
  f=>{f.ctx.canvas.width=10000;},f=>{f.ctx.lineCap='round';}
 ]){
  const f=fixture();setup(f);assert.equal(f.paint(),'canvas2d');
  assert.equal(f.get('drawImage').length,0);assert.equal(f.get('stroke').length,3);assert.equal(f.renderer.getStats().gpuBytes,0);
 }
 const {renderer,ctx,paint,get}=fixture();
 assert.equal(paint(sample,([x,y,z])=>[x*x,y,z]),'canvas2d');
 assert.equal(paint(sample,([x,y,z])=>[x*2,y,z]),'canvas2d');
 for(const segments of [[],Array(40001).fill(sample.segments[0]),[{kind:'unknown'}],
  ...[[Infinity,0,0],[1e100,0,0],[NaN,1,1],[1,2],null].map(a=>[{kind:'cut',a,b:[0,0,0]}])]){
  assert.equal(renderer.draw(ctx,{segments},orthographic,400,200),false);
  assert.equal(renderer.getStats().gpuBytes,0);
 }
 assert.equal(get('drawImage').length,0);assert.equal(paint(),'webgl');
});

test('multi-operation frames share allocations and discard hidden results and replaced models',()=>{
 const {get,paint,renderer}=fixture(),second={...sample},third={...sample};
 const render=(...items)=>{
  renderer.beginFrame();
  for(const item of items)assert.equal(paint(item),'webgl');
  renderer.endFrame();
 };
 render(sample,second);render(second,sample);
 assert.equal(renderer.getStats().builds,2);
 render(second,third);
 assert.equal(get('deleteBuffer').length,1);
 assert.equal(renderer.getStats().builds,3);
 render();assert.equal(renderer.getStats().gpuBytes,0);
 assert.equal(get('deleteBuffer').length,3);
});

test('rotary trace splits at three degrees, filters hidden operations and reuses the upload during rotation',()=>{
 const {get,ctx,renderer}=fixture();
 const moves=[{kind:'rapid'},{kind:'cut',operationIndex:1,a:[2,0,8,0],b:[3,0,9,10]},
  {kind:'cut',operationIndex:2,a:[3,0,9,10],b:[4,0,7,11]}];
 const sim={source:{rotaryNC:{moves}},angle:0,config:{width:30},pathIndices:new Set([1])};
 const draw=()=>renderer.cylinder(ctx,sim,([x,y,z])=>[2*x,2*y,z],400,200);
 assert.equal(draw(),true);
 const data=get('bufferData')[0][1];
 assert.equal(data.length,8+4*6);
 assert.deepEqual([...data.slice(8,11)],[2,0,15]);
 sim.angle=90;
 assert.equal(draw(),true);assert.equal(get('bufferData').length,1);
 sim.pathIndices=new Set([2]);sim.rotaryFinish=true;
 assert.equal(draw(),true);assert.equal(get('bufferData')[1][1].length,14);
 assert.deepEqual(get('uniform1f').filter(([name])=>name==='width').map(a=>a[1]),[1.9,1.9,.85]);
 assert.equal(get('deleteBuffer').length,1);
});

test('one ineligible layer cannot evict other visible results',()=>{
 const {renderer,paint}=fixture();
 for(let i=0;i<3;i++){
  renderer.beginFrame();
  assert.equal(paint(),'webgl');
  assert.equal(paint({segments:[] }),'canvas2d');
  renderer.endFrame();
 }
 assert.equal(renderer.getStats().builds,1);
});

test('transferred XYZ fragments use the same vertices without materializing Canvas objects',()=>{
 const a=fixture(),b=fixture();
 const display={
  get segments(){throw Error('Eager conversion');},
  coordinates:Float64Array.from(sample.segments.flatMap(s=>[...s.a,...s.b])),
  categories:Uint8Array.of(2,1,0,1)
 };
 assert.equal(a.paint(display),'webgl');
 assert.equal(b.paint(),'webgl');
 assert.deepEqual(a.get('bufferData')[0][1],b.get('bufferData')[0][1]);
 assert.deepEqual(a.get('drawArraysInstanced'),b.get('drawArraysInstanced'));
});

test('large worker uploads never draw before validation, drop stale fences, and recover on Canvas',t=>{
 const frames=new Map();
 let serial=0;
 globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial;};
 globalThis.cancelAnimationFrame=id=>frames.delete(id);
 t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;});
 for(const outcome of ['ready','error','disposed','lost']){
  const {paint,renderer,gl,events,get,errors}=fixture();
  const display={coordinates:new Float64Array(6*4096),categories:new Uint8Array(4096),segments:sample.segments};
  gl.fenceSync=()=>({});
  const distorted=([x,y,z])=>[x*2,y,z];
  for(let k=0;k<2;k++)assert.equal(paint(display,distorted),'canvas2d');
  assert.equal(get('bufferData').length,0);
  gl.clientWaitSync=()=>gl.TIMEOUT_EXPIRED;
  assert.equal(paint(display),'pending');
  assert.equal(get('drawImage').length,0);
  frames.get(serial)();
  const late=frames.get(serial);
  if(outcome==='disposed'||outcome==='lost'){
   if(outcome==='disposed')renderer.dispose();
   else events.get('webglcontextlost')({preventDefault(){}});
   const n=get('refresh').length;
   late();
   assert.equal(get('refresh').length,n);
   assert.equal(renderer.getStats().gpuBytes,0);
   continue;
  }
  if(outcome==='error')errors.push(1);
  gl.clientWaitSync=()=>gl.CONDITION_SATISFIED;
  late();
  assert.equal(get('refresh').length,1);
  assert.equal(get('deleteSync').length,1);
  assert.equal(paint(display),outcome==='ready'?'webgl':'canvas2d');
  assert.equal(paint(display),outcome==='ready'?'webgl':'canvas2d');
  assert.equal(get('bufferData').length,1);
 }
});

test('only an identical XYZ projection with a retained backing store reuses its pixels',()=>{
 const {get,paint,renderer,events}=fixture(true);
 paint();paint();
 assert.equal(get('drawArraysInstanced').length,3);
 assert.equal(get('drawImage').length,2);
 assert.equal(renderer.getStats().reused,1);
 paint(sample,([x,y,z])=>[x+1,y,z]);
 paint(sample,orthographic,{});
 assert.equal(get('drawArraysInstanced').length,9);
 events.get('webglcontextlost')({preventDefault(){}});
 assert.equal(paint(),'canvas2d');
 events.get('webglcontextrestored')();
 paint();
 assert.equal(get('drawArraysInstanced').length,12);
});

test('camera motion lowers pixel fill, retains every segment and schedules exactly one full redraw',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {get,canvas,renderer,paint}=fixture(true,.75);
 const dense={segments:Array(16000).fill(sample.segments[0])};
 function frame(moving,display=dense){
  renderer.beginFrame(moving);
  assert.equal(paint(display),'webgl');
  renderer.endFrame();
 }
 frame(true,sample);
 assert.equal(canvas.width,800);
 frame(true);
 assert.equal(canvas.width,600);
 assert.equal(get('drawArraysInstanced').at(-1)[3],16000);
 t.mock.timers.tick(40);
 frame(true);
 t.mock.timers.tick(40);
 assert.equal(get('refresh').length,0);
 t.mock.timers.tick(24);
 assert.equal(get('refresh').length,1);
 frame(false);
 assert.equal(canvas.width,800);
 assert.equal(canvas.height,400);
 frame(true);
 renderer.clear();
 t.mock.timers.tick(500);
 assert.equal(get('refresh').length,1);
});

test('a view larger than 4K stays on WebGL within a pixel budget, without losing any segment',()=>{
 for(const [width,height,layer] of [[3200,1900],[3840,2160],[7680,4320,[3840,2160]],[5120,2880,[3840,2160]]]){
  const {ctx,canvas,get,paint}=fixture();
  Object.assign(ctx.canvas,{width,height});
  ctx.getTransform=()=>({a:width/400,b:0,c:0,d:width/400,e:0,f:0});
  const cssHeight=height*400/width;
  assert.equal(paint(sample,orthographic,null,cssHeight),'webgl');
  const [w,h]=layer??[width,height];
  assert.ok(Math.abs(canvas.width-w)<=1&&Math.abs(canvas.height-h)<=1,canvas.width+' x '+canvas.height);
  assert.ok(canvas.width*canvas.height<=3840*2160);
  assert.deepEqual(get('drawArraysInstanced').map(args=>args[3]),[1,2,1]);
  assert.deepEqual(get('drawImage'),[[canvas,0,0,400,cssHeight]]);
 }
});

test('slow frames keep the reduced detail until the camera rests',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let now=1000;
 t.mock.method(performance,'now',()=>now);
 const {get,paint,renderer}=fixture(true,.75);
 const dense={segments:Array(16000).fill(sample.segments[0])};
 function wait(ms){
  now+=ms;
  t.mock.timers.tick(ms);
 }
 for(let i=0;i<6;i++){
  renderer.beginFrame(true);
  assert.equal(paint(dense),'webgl');
  renderer.endFrame();
  if(i===0)wait(50);
  else if(i<5)wait(90);
 }
 assert.equal(get('refresh').length,0);
 wait(179);
 assert.equal(get('refresh').length,0);
 wait(1);
 assert.equal(get('refresh').length,1);
});
