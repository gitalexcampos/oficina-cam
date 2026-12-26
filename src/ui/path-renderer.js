import {PATH_COLORS} from './path-display.js';

// Widths are CSS pixels. Use the same ordered passes on both backends.
const passes=[
 {kind:'travel',width:.85,alpha:.8},
 {kind:'cut',width:.85,alpha:.94},
 {kind:'entry',width:1.25,alpha:.94}
];

export function paintPathSegments(ctx,display,project,W,H,renderer,geometry){
 if(renderer?.draw(ctx,display,project,W,H,geometry)){
  ctx.strokeStyle=PATH_COLORS.entry;ctx.lineWidth=1.25;ctx.globalAlpha=1;
  return 'webgl';
 }
 for(const {kind,width,alpha} of passes){
  ctx.strokeStyle=PATH_COLORS[kind];ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.beginPath();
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
vec2 projectPoint(vec3 p){
 return vec2(dot(rowX, vec4(p,1.0)),dot(rowY, vec4(p,1.0)));
}
void main(){
 vec2 a=projectPoint(startPoint), b=projectPoint(endPoint), d=b-a;
 vec2 normal=vec2(-d.y,d.x)/max(length(d),1e-8);
 vec2 p=mix(a,b,corner.x)+normal*(corner.y*width*0.5);
 gl_Position=vec4(p*clipScale+vec2(-1.0,1.0),0.0,1.0);
}`;
const fragmentSource=`#version 300 es
precision highp float;
uniform vec4 color;
out vec4 outputColor;
void main(){outputColor=color;}`;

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
  for(const name of ['rowX','rowY','clipScale','width','color'])info[name]=gl.getUniformLocation(program,name);
  return info;
 }catch(error){gl.deleteProgram(program);throw error;}
}

function pack(display){
 const {segments}=display;
 if(!Array.isArray(segments)||!segments.length||segments.length>40000)throw Error('sample-size');
 const vertices=new Float32Array(8+6*segments.length);
 vertices.set([0,-1,0,1,1,-1,1,1]);
 let offset=8,maxCoordinate=0;
 const ranges=[];
 for(const {kind} of passes){
  const start=offset;
  for(const segment of segments){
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

export function createPathRenderer({canvas,onChange}={}){
 let gl=null,info=null,cache=null,lost=false,disposed=false,unavailable=false;
 const stats={builds:0,draws:0,gpuBytes:0,packMs:0,uploadMs:0,reason:null};
 function release(){
  if(cache&&!lost){gl.deleteVertexArray(cache.vao);gl.deleteBuffer(cache.buffer);}
  cache=null;stats.gpuBytes=0;
 }
 function clear(){
  release();
  if(gl&&!lost&&(canvas.width!==1||canvas.height!==1))canvas.width=canvas.height=1;
 }
 function lose(event){
  event.preventDefault();lost=true;info=null;clear();stats.reason='context-lost';onChange?.();
 }
 function restore(){
  lost=false;unavailable=false;stats.reason=null;onChange?.();
 }
 function initialize(){
  if(info)return;
  if(!gl){
   canvas??=document.createElement('canvas');
   gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:true});
   if(!gl)throw Error('webgl2');
   canvas.addEventListener('webglcontextlost',lose);
   canvas.addEventListener('webglcontextrestored',restore);
  }
  if(gl.isContextLost()||!gl.getParameter(gl.STENCIL_BITS)||gl.getParameter(gl.SAMPLES)<2)throw Error('msaa-stencil');
  info=createProgramInfo(gl);
 }
 function synchronize(display,geometry){
  if(cache&&cache.display===display&&cache.geometry===geometry)return;
  release();
  const start=performance.now(),{vertices,ranges,maxCoordinate}=pack(display);
  const packed=performance.now();
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  cache={display,geometry,vao,buffer,ranges,maxCoordinate,verified:false};
  if(!vao||!buffer)throw Error('allocation');
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
  for(const i of [1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}
  if(gl.getError()!==gl.NO_ERROR)throw Error('upload');
  stats.packMs=packed-start;stats.uploadMs=performance.now()-packed;
  stats.gpuBytes=vertices.byteLength;stats.builds++;
 }
 function draw(ctx,display,project,W,H,geometry){
  if(disposed||lost||unavailable)return false;
  try{
   const {a:ratio,b,c,d,e,f}=ctx.getTransform(),{width,height}=ctx.canvas;
   if(!(ctx.globalAlpha===1&&ctx.lineCap==='butt'&&ctx.globalCompositeOperation==='source-over'&&
     ratio>0&&d===ratio&&b===0&&c===0&&e===0&&f===0&&width>0&&height>0&&width*height<=6000000&&
     Math.round(W*ratio)===width&&Math.round(H*ratio)===height))throw Error('viewport');
   initialize();synchronize(display,geometry);
   const [x,y]=projectionRows(project,cache.maxCoordinate,ratio);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;cache.verified=false;}
   if(gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height)throw Error('size');
   gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clearStencil(0);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.STENCIL_BUFFER_BIT);
   gl.useProgram(info.program);gl.bindVertexArray(cache.vao);gl.bindBuffer(gl.ARRAY_BUFFER,cache.buffer);
   gl.uniform4f(info.rowX,...x);gl.uniform4f(info.rowY,...y);gl.uniform2f(info.clipScale,2*ratio/width,-2*ratio/height);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   // Canvas strokes each color once. Mark covered samples so overlaps of
   // the same kind cannot repeatedly darken the same pixel.
   gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);
   for(const [i,{kind,width,alpha}] of passes.entries()){
    const range=cache.ranges[i];if(!range.count)continue;
    const rgb=parseInt(PATH_COLORS[kind].slice(1),16);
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
   ctx.drawImage(canvas,0,0,width/ratio,height/ratio);
   stats.reason=null;stats.draws++;return true;
  }catch(error){
   clear();stats.reason=error.message;unavailable=!info&&stats.reason!=='viewport';return false;
  }
 }
 function dispose(){
  disposed=true;clear();
  if(info&&!lost){gl.useProgram(null);gl.deleteProgram(info.program);}
  canvas?.removeEventListener('webglcontextlost',lose);
  canvas?.removeEventListener('webglcontextrestored',restore);
  info=null;gl=null;canvas=null;
 }
 return {draw,clear,dispose,getStats:()=>({...stats})};
}
