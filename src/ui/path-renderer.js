import {PATH_COLORS} from './path-display.js';

// Widths are CSS pixels. Use the same ordered passes on both backends.
const passes=[
 {kind:'travel',width:.85,alpha:.8},
 {kind:'cut',width:.85,alpha:.94},
 {kind:'entry',width:1.25,alpha:.94}
];

export function paintPathSegments(ctx,display,project,W,H,renderer,geometry,opacity=1){
 const backend=renderer?.draw(ctx,display,project,W,H,geometry,null,opacity);
 if(backend==='pending')return backend;
 if(backend){
  ctx.strokeStyle=PATH_COLORS.entry;ctx.lineWidth=1.25;ctx.globalAlpha=1;
  return 'webgl';
 }
 for(const {kind,width,alpha} of passes){
  ctx.strokeStyle=PATH_COLORS[kind];ctx.lineWidth=width;ctx.globalAlpha=alpha*opacity;ctx.beginPath();
  for(const segment of display.segments){
   if(segment.kind!==kind)continue;
   const a=project(segment.a),b=project(segment.b);
   ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
  }
  ctx.stroke();
 }
 ctx.globalAlpha=1;
 return 'canvas2d';
}

// One instanced quad per original fragment. A line strip would bridge gaps
// in the bounded sample. WebGL's native lineWidth often supports only 1.
const vertexSource=`#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec3 startPoint;
layout(location=2) in vec3 endPoint;
uniform vec4 rowX, rowY;
uniform vec2 clipScale;
uniform float width;
uniform vec2 horizon;
uniform bool cylindrical;
centroid out vec2 local;
flat out float span;
vec2 projectPoint(vec3 p){
 return vec2(dot(rowX, vec4(p,1.0)),dot(rowY, vec4(p,1.0)));
}
void main(){
 vec2 a=projectPoint(startPoint), b=projectPoint(endPoint);
 if(cylindrical){
  float h0=dot(horizon,startPoint.yz),h1=dot(horizon,endPoint.yz);
  if(h0<0.0 && h1<0.0){gl_Position=vec4(2,2,0,1);return;}
  if(h0<0.0)a=mix(a,b,h0/(h0-h1));
  else if(h1<0.0)b=mix(a,b,h0/(h0-h1));
 }
 vec2 d=b-a;
 span=length(d);
 vec2 tangent=span>1e-8?d/span:vec2(1,0);
 float extension=cylindrical?(corner.x-0.5)*width:0.0;
 local=vec2(corner.x*span+extension,corner.y*width*0.5);
 vec2 p=mix(a,b,corner.x)+tangent*extension+vec2(-tangent.y,tangent.x)*local.y;
 gl_Position=vec4(p*clipScale+vec2(-1.0,1.0),0.0,1.0);
}`;
const fragmentSource=`#version 300 es
precision highp float;
uniform vec4 color;
uniform bool cylindrical;
uniform float width;
centroid in vec2 local;
flat in float span;
out vec4 outputColor;
void main(){
 if(cylindrical && (local.x<0.0 || local.x>span) &&
    length(vec2(local.x-clamp(local.x,0.0,span),local.y))>width*0.5)discard;
 outputColor=color;
}`;

function createProgramInfo(gl){
 const program=gl.createProgram();
 if(!program)throw Error('program');
 try{
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
   const shader=gl.createShader(type);
   if(!shader)throw Error('shader');
   try{
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('compile');
    gl.attachShader(program,shader);
   }finally{gl.deleteShader(shader);}
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
  const info={program};
  for(const name of ['rowX','rowY','clipScale','width','color','horizon','cylindrical'])info[name]=gl.getUniformLocation(program,name);
  return info;
 }catch(error){gl.deleteProgram(program);throw error;}
}

function pack(display){
 const {coordinates,categories}=display;
 const segments=coordinates?null:display.segments;
 const n=coordinates?categories.length:segments?.length;
 if(!n||n>40000||(!coordinates&&!Array.isArray(segments)))throw Error('sample-size');
 const vertices=new Float32Array(8+6*n);
 vertices.set([0,-1,0,1,1,-1,1,1]);
 let offset=8,maxCoordinate=0;
 const ranges=[];
 for(const {kind} of passes){
  const start=offset;
  if(coordinates){
   const category=passes.findIndex(pass=>pass.kind===kind);
   for(let i=0;i<n;i++){
    if(categories[i]!==category)continue;
    for(let j=i*6;j<i*6+6;j++){
     const value=coordinates[j];
     if(!Number.isFinite(Math.fround(value)))throw Error('coordinate');
     vertices[offset++]=value;
     maxCoordinate=Math.max(maxCoordinate,Math.abs(value));
    }
   }
  }else for(const segment of segments){
   if(segment.kind!==kind)continue;
   for(const point of [segment.a,segment.b]){
    if(point?.length!==3)throw Error('point');
    for(const value of point){
     if(!Number.isFinite(value)||!Number.isFinite(Math.fround(value)))throw Error('coordinate');
     vertices[offset++]=value;maxCoordinate=Math.max(maxCoordinate,Math.abs(value));
    }
   }
  }
  ranges.push({offset:start*4,count:(offset-start)/6});
 }
 if(offset!==vertices.length)throw Error('kind');
 return {vertices,ranges,maxCoordinate};
}

// Only the ordinary affine viewport opts in. Reject distorted or degenerate
// bases and scales at which float32 rounding could visibly shift a line.
function projectionRows(project,maxCoordinate,ratio){
 const o=project([0,0,0]),x=project([1,0,0]),y=project([0,1,0]),z=project([0,0,1]);
 const rows=[0,1].map(i=>[x[i]-o[i],y[i]-o[i],z[i]-o[i],o[i]]);
 const [a,b]=rows,s=Math.hypot(a[0],a[1],a[2]),t=Math.hypot(b[0],b[1],b[2]);
 const check=project([2,-3,5]);
 if(!rows.flat().every(Number.isFinite)||!(s>0)||Math.abs(s-t)>s*1e-6||
    Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])>s*s*1e-6||
    rows.some((r,i)=>!(Math.abs(2*r[0]-3*r[1]+5*r[2]+r[3]-check[i])<1e-5))||
    (maxCoordinate*s+Math.max(Math.abs(o[0]),Math.abs(o[1])))*ratio>200000)throw Error('projection');
 return rows;
}

// Use the same angular tessellation as the Canvas trace. Rotation and clipping
// change every frame, but the cylinder-local endpoints stay immutable.
function packCylinder(sim,budget){
 const {moves}=sim.source.rotaryNC,finish=sim.rotaryFinish;
 const step=(sim.config.reverse?-1:1)*Math.PI/180;
 const visible=m=>m.kind==='cut'&&(!sim.pathIndices||sim.pathIndices.has(m.operationIndex));
 const pieces=m=>Math.max(1,Math.ceil(Math.abs(m.b[3]-m.a[3])/3));
 let count=0;
 for(const m of moves)if(visible(m))count+=pieces(m);
 if(!(count>0&&count<=1000000&&32+24*count<=budget))throw Error('cylinder-size');
 const vertices=new Float32Array(8+6*count);
 vertices.set([0,-1,0,1,1,-1,1,1]);
 let offset=8,maxCoordinate=0;
 function add(a,b,t){
  const angle=(a[3]+(b[3]-a[3])*t)*step,r=finish?a[2]+(b[2]-a[2])*t:sim.config.width/2;
  const x=a[0]+(b[0]-a[0])*t;
  if(!Number.isFinite(x+r+angle))throw Error('coordinate');
  vertices[offset++]=x;vertices[offset++]=r*Math.sin(angle);vertices[offset++]=r*Math.cos(angle);
  maxCoordinate=Math.max(maxCoordinate,Math.abs(x),Math.abs(r));
 }
 for(const m of moves)if(visible(m)){
  const n=pieces(m);
  for(let j=0;j<n;j++){add(m.a,m.b,j/n);add(m.a,m.b,(j+1)/n);}
 }
 return {vertices,maxCoordinate,ranges:[{offset:32,count}]};
}

// A 3840 × 2160 view keeps every device pixel. Scale larger layers down to
// that budget: a dense Canvas fallback costs far more than softer lines.
const pixelLimit=3840*2160;

export function createPathRenderer({canvas,onChange,diagnostics,retain=!!diagnostics&&diagnostics.get('viewportLayers')!=='0',
 motionScale=diagnostics&&diagnostics.get('motionDetail')!=='0' ? .75 : 1}={}){
 let gl=null,info=null,lost=false,disposed=false,unavailable=false,frame=null;
 const buffers=new Map();
 let painted=null;
 let rejected=new WeakSet();
 const stats={builds:0,draws:0,gpuBytes:0,packMs:0,uploadMs:0,reason:null};
 function release(key){
  const record=buffers.get(key);
  if(!record)return;
  if(record===painted?.cache)painted=null;
  if(record.wait)cancelAnimationFrame(record.wait);
  if(!lost){
   if(record.fence)gl.deleteSync(record.fence);
   gl.deleteVertexArray(record.vao);
   gl.deleteBuffer(record.buffer);
  }
  stats.gpuBytes-=record.bytes;buffers.delete(key);
 }
 let moving=false,restoreTimer=null,movedAt=-Infinity;
 function cancelRestore(){
  if(restoreTimer!==null)clearTimeout(restoreTimer);
  restoreTimer=null;
 }
 function beginFrame(camera=false){
  moving=camera;
  if(!moving)cancelRestore();
  frame=new Set();
 }
 function endFrame(){
  if(!frame)return;
  for(const key of buffers.keys())if(!frame.has(key))release(key);
  moving=false;
  frame=null;
  if(!buffers.size)clear();
 }
 function clear(){
  moving=false;
  cancelRestore();
  for(const key of buffers.keys())release(key);
  frame=null;
  if(gl&&!lost&&(canvas.width!==1||canvas.height!==1))canvas.width=canvas.height=1;
 }
 function lose(event){
  event.preventDefault();lost=true;info=null;clear();stats.reason='context-lost';onChange?.();
 }
 function restore(){
  rejected=new WeakSet();
  lost=false;unavailable=false;stats.reason=null;onChange?.();
 }
 function initialize(){
  if(info)return;
  if(!gl){
   canvas??=document.createElement('canvas');
   gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:true,preserveDrawingBuffer:retain});
   if(!gl)throw Error('webgl2');
   canvas.addEventListener('webglcontextlost',lose);
   canvas.addEventListener('webglcontextrestored',restore);
  }
  if(gl.isContextLost()||!gl.getParameter(gl.STENCIL_BITS)||gl.getParameter(gl.SAMPLES)<2)throw Error('msaa-stencil');
  info=createProgramInfo(gl);
 }
 // Checking a large allocation synchronously can stall the renderer for
 // hundreds of milliseconds. Wait for that upload without blocking input.
 function deferCheck(display,cache){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return false;
  const started=performance.now();
  cache.fence=fence;
  gl.flush();
  function poll(){
   if(lost||disposed||buffers.get(display)!==cache)return;
   try{
    const status=gl.clientWaitSync(fence,0,0);
    if(status===gl.TIMEOUT_EXPIRED&&performance.now()-started<1500){
     cache.wait=requestAnimationFrame(poll);
     return;
    }
    cache.failed=!(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED)||gl.getError()!==gl.NO_ERROR;
    gl.deleteSync(fence);
   }catch{cache.failed=true;}
   cache.wait=null;
   cache.fence=null;
   onChange();
  }
  cache.wait=requestAnimationFrame(poll);
  return true;
 }
 function synchronize(display,geometry,sim,project,ratio){
  if(frame)frame.add(display);
  else for(const key of buffers.keys())if(key!==display)release(key);
  const existing=buffers.get(display);
  if(existing&&existing.geometry===geometry)return existing;
  release(display);
  const budget=32*1024*1024-stats.gpuBytes;
  if(!sim&&32+24*(display.categories?.length??display.segments?.length)>budget)throw Error('cache-budget');
  const start=performance.now(),{vertices,ranges,maxCoordinate}=sim?packCylinder(sim,budget):pack(display);
  const packed=performance.now();
  if(display.categories?.length>=4096)projectionRows(project,maxCoordinate,ratio);
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  const cache={geometry,vao,buffer,ranges,maxCoordinate,verified:false,bytes:vertices.byteLength};
  buffers.set(display,cache);stats.gpuBytes+=cache.bytes;
  if(!vao||!buffer)throw Error('allocation');
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
  for(const i of [1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
  const deferred=display.categories?.length>=4096&&onChange&&typeof requestAnimationFrame==='function'&&
   typeof gl.fenceSync==='function'&&deferCheck(display,cache);
  if(!deferred&&gl.getError()!==gl.NO_ERROR)throw Error('upload');
  stats.packMs=packed-start;stats.uploadMs=performance.now()-packed;
  stats.builds++;
  return cache;
 }
 function cylinder(ctx,sim,project,W,H){
  const theta=sim.angle*(sim.config.reverse?-1:1)*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
  const rotated=([x,y,z])=>project([x,y*c-z*s,z*c+y*s]);
  const id=[sim.config.width,sim.config.reverse,sim.rotaryFinish,sim.pathIndices?[...sim.pathIndices].join(','):'*'].join('/');
  const used=draw(ctx,sim.source.rotaryNC.moves,rotated,W,H,id,sim);
  if(ctx.canvas.dataset)ctx.canvas.dataset.pathRenderer=used?'webgl':'canvas2d';
  return used;
 }
 function draw(ctx,display,project,W,H,geometry,sim=null,opacity=1){
  if(disposed||lost||unavailable||rejected.has(display))return false;
  try{
   const {a:ratio,b,c,d,e,f}=ctx.getTransform();
   let {width,height}=ctx.canvas;
   if(!(ctx.globalAlpha===1&&ctx.lineCap==='butt'&&ctx.globalCompositeOperation==='source-over'&&
     ratio>0&&d===ratio&&b===0&&c===0&&e===0&&f===0&&width>0&&height>0&&
     Math.round(W*ratio)===width&&Math.round(H*ratio)===height))throw Error('viewport');
   initialize();
   const cache=synchronize(display,geometry,sim,project,ratio);
   if(cache.failed)throw Error('upload');
   const [x,y]=projectionRows(project,cache.maxCoordinate,ratio);
   if(cache.fence)return 'pending';
   const outputWidth=width/ratio,outputHeight=height/ratio;
   // Reduce pixel fill only. Leave every path fragment, projection and
   // color intact, including tiny entries and disconnected rapid moves.
   const reduced=moving&&onChange&&motionScale>0&&motionScale<1&&cache.bytes>=32+24*16000;
   const layerScale=Math.min(1,Math.sqrt(pixelLimit/(width*height)))*(reduced?motionScale:1);
   if(layerScale<1){
    width=Math.max(1,Math.floor(width*layerScale));
    height=Math.max(1,Math.floor(height*layerScale));
   }
   if(reduced){
    cancelRestore();
    // Slow frames must not restore full detail in the middle of a motion.
    const now=performance.now();
    const gap=now-movedAt;
    const pause=gap<400?Math.max(64,Math.min(400,2*gap)):64;
    movedAt=now;
    restoreTimer=setTimeout(()=>{
     restoreTimer=null;
     if(!lost&&!disposed&&buffers.get(display)===cache)onChange();
    },pause);
   }
   stats.reduced=!!reduced;
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;cache.verified=false;}
   if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error('size');
   // A stationary XYZ projection can be composited over a new stock frame.
   // Its source buffer, exact transform, backing size and DPR must all match.
   const key=retain&&!sim?[...x,...y,width,height,ratio,outputWidth,outputHeight]:null;
   if(key&&painted?.cache===cache&&key.every((v,i)=>v===painted.key[i])&&!gl.isContextLost()){
    ctx.globalAlpha=opacity;
    try{ctx.drawImage(canvas,0,0,outputWidth,outputHeight);}
    finally{ctx.globalAlpha=1;}
    stats.reused=(stats.reused??0)+1;
    return true;
   }
   painted=null;
   gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clearStencil(0);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
   gl.useProgram(info.program);gl.bindVertexArray(cache.vao);gl.bindBuffer(gl.ARRAY_BUFFER,cache.buffer);
   gl.uniform1i(info.cylindrical,sim?1:0);
   if(sim){
    const zero=project([0,0,0])[2],dy=project([0,1,0])[2]-zero,dz=project([0,0,1])[2]-zero;
    if(!Number.isFinite(dy+dz))throw Error('horizon');
    gl.uniform2f(info.horizon,dy,dz);
   }
   gl.uniform4f(info.rowX,...x);gl.uniform4f(info.rowY,...y);gl.uniform2f(info.clipScale,2/outputWidth,-2/outputHeight);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   // Canvas strokes each color once. Mark covered samples so overlaps of
   // the same kind cannot repeatedly darken the same pixel.
   gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
   const styles=sim?[sim.rotaryFinish?{width:.85,alpha:184/255,rgb:0x3bb697}:{width:1.9,alpha:1,rgb:0x5ff6c5}]:passes;
   for(const [i,{kind,width,alpha,rgb:traceColor}] of styles.entries()){
    const range=cache.ranges[i];if(!range.count)continue;
    const rgb=traceColor??parseInt(PATH_COLORS[kind].slice(1),16);
    gl.stencilFunc(gl.NOTEQUAL,i+1,255);gl.uniform1f(info.width,width);
    gl.uniform4f(info.color,(rgb>>16)*alpha/255,((rgb>>8)&255)*alpha/255,(rgb&255)*alpha/255,alpha);
    gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,range.offset);
    gl.vertexAttribPointer(2,3,gl.FLOAT,false,24,range.offset+12);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,range.count);
   }
   // Validate each new allocation and layout. Camera-only changes reuse
   // the same draw calls without a synchronous driver query per frame.
   if(gl.isContextLost()||(!cache.verified&&gl.getError()!==gl.NO_ERROR))throw Error('draw');
   cache.verified=true;
   if(key)painted={cache,key};
   ctx.globalAlpha=opacity;
    try{ctx.drawImage(canvas,0,0,outputWidth,outputHeight);}
    finally{ctx.globalAlpha=1;}
   stats.reason=null;stats.draws++;return true;
  }catch(error){
   if(buffers.get(display)?.failed)rejected.add(display);
   if(frame&&!gl?.isContextLost())release(display);else clear();
   stats.reason=error.message;unavailable=!info&&stats.reason!=='viewport';return false;
  }
 }
 function dispose(){
  disposed=true;clear();
  if(info&&!lost){gl.useProgram(null);gl.deleteProgram(info.program);}
  canvas?.removeEventListener('webglcontextlost',lose);
  canvas?.removeEventListener('webglcontextrestored',restore);
  info=null;gl=null;canvas=null;
 }
 return {draw,cylinder,beginFrame,endFrame,clear,dispose,getStats:()=>({...stats})};
}
