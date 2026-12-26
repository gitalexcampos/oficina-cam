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
function fixture(){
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
 const renderer=createPathRenderer({canvas,onChange:()=>calls.push(['refresh'])});
 const paint=(display=sample,project=orthographic,geometry=null)=>paintPathSegments(ctx,display,project,400,200,renderer,geometry);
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
