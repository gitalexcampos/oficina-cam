import {assemblyWarnings,instanceGeometry} from './assembly.js';
import {modelRendererMesh} from '../ui/model-renderer.js';
import {assemblyKernelPick} from './assembly-kernel.js';
import {projectViewDirection} from '../ui/view-cube.js';

// Keep the camera tied to the stock, even while a part crosses its boundary.
// All pointer coordinates, arrow lengths and pan distances are in CSS pixels.
const axes=[[1,0,0],[0,1,0],[0,0,1]],colors=['#ff6269','#79df8e','#71baff'];
function corners(origin,size){
 return Array.from({length:8},(_,i)=>origin.map((x,j)=>x+((i>>j)&1)*size[j]));
}
function camera(size,w,h,view){
 const {az=view.yaw??-.65,el=view.pitch??.8,roll=0,panX=0,panY=0,zoom=1}=view;
 const rotate=p=>projectViewDirection(p,az,el,roll),basis=axes.map(rotate);
 const extent=i=>basis.reduce((s,v,j)=>s+Math.abs(v[i])*size[j],0);
 const scale=zoom*Math.min(Math.max(1,w-80)/Math.max(.001,extent(0)),Math.max(1,h-65)/Math.max(.001,extent(1)));
 const project=p=>{
  const [x,y,z]=rotate(p.map((n,i)=>n-size[i]/2));
  return [w/2+panX+x*scale,h/2+panY+y*scale,z];
 };
 return {project,rotate,basis,scale,w,h};
}
function scene(a,cam){
 const sources=new Map(a.sources.map(s=>[s.id,s.model])),{outside,overlaps}=assemblyWarnings(a);
 const warnings=new Set([...outside,...overlaps.flat()]);
 return a.instances.map(part=>{
  const {size,matrix:m,offset}=instanceGeometry(a,part),active=a.selectedId===part.id,alert=warnings.has(part.id);
  // Column-major local-to-view rotation for positions and smooth normals.
  const basis=[0,1,2].flatMap(i=>cam.rotate([m[i],m[i+3],m[i+6]]));
  const box=corners(part.position,size).map(cam.project);
  const color=alert?[.96,.38,.32]:active?[.32,.78,.98]:[.76,.80,.85];
  return {part,model:sources.get(part.sourceId),active,alert,box,color,basis,origin:cam.project(offset),size};
 });
}
function floorGrid([w,d]){
 const step=10**Math.floor(Math.log10(Math.max(w,d)/10));
 const pitch=step*(Math.max(w,d)/step>45?5:Math.max(w,d)/step>20?2:1);
 const lines=[];
 for(let x=pitch;x<w;x+=pitch)lines.push(x,0,0,x,d,0);
 for(let y=pitch;y<d;y+=pitch)lines.push(0,y,0,w,y,0);
 return new Float32Array(lines);
}

// One depth buffer for the entire scene. A duplicate needs only a transform;
// changing the camera, position or orientation never uploads the mesh again.
function createGPU(canvas){
 const options={alpha:true,antialias:true,depth:true},gl2=canvas.getContext('webgl2',options),gl=gl2||canvas.getContext('webgl',options);
 if(!gl)return null;
 const header=gl2?'#version 300 es\n':'',shader=(type,body)=>{
  const s=gl.createShader(type);
  gl.shaderSource(s,header+body);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(error);}
  return s;
 };
 const program=gl.createProgram(),meshes=new Map();
 let grid=null,vertex,fragment;
 try{
  vertex=shader(gl.VERTEX_SHADER,`precision highp float;
   ${gl2?'in':'attribute'} vec3 position, normal;
   uniform mat3 basis;
   uniform vec3 scale, origin;
   ${gl2?'out':'varying'} vec3 viewNormal;
   void main(){
    gl_Position=vec4(origin+scale*(basis*position),1.);
    viewNormal=basis*normal;
   }`);
  fragment=shader(gl.FRAGMENT_SHADER,`precision mediump float;
   ${gl2?'in':'varying'} vec3 viewNormal;
   uniform vec4 tint;
   ${gl2?'out vec4 outColor;':''}
   void main(){
    vec3 n=normalize(viewNormal);
    if(n.z<0.)n=-n;
    float light=max(0.,dot(n,normalize(vec3(-.45,-.7,.65))));
    float highlight=pow(max(0.,dot(n,normalize(vec3(-.45,-.7,1.65)))),40.);
    vec3 c=tint.rgb*(.45+.67*light)+.18*highlight;
    ${gl2?'outColor':'gl_FragColor'}=tint.a<1.?tint:vec4(c,1.);
   }`);
  gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(error){gl.deleteProgram(program);throw error;}
 finally{if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);}
 const position=gl.getAttribLocation(program,'position'),normal=gl.getAttribLocation(program,'normal');
 const uniform=name=>gl.getUniformLocation(program,name),basis=uniform('basis'),scale=uniform('scale'),origin=uniform('origin'),tint=uniform('tint');
 function upload(data){
  const b=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  if(!b||gl.getError()!==gl.NO_ERROR){gl.deleteBuffer(b);throw Error('WebGL buffer');}
  return b;
 }
 function draw(items,cam,lines){
  const used=new Set(items.map(item=>item.model.triangles));
  for(const [key,mesh] of meshes)if(!used.has(key)){gl.deleteBuffer(mesh.buffer);meshes.delete(key);}
  let span=1;
  for(const item of items)for(const p of item.box)span=Math.max(span,Math.abs(p[2])+1);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.useProgram(program);
  gl.uniform3f(scale,2*cam.scale/cam.w,-2*cam.scale/cam.h,-1/span);
  function transform(rotation,[x,y,z]){
   gl.uniformMatrix3fv(basis,false,rotation);
   gl.uniform3f(origin,2*x/cam.w-1,1-2*y/cam.h,-z/span);
  }
  gl.enableVertexAttribArray(position);
  if(grid?.lines!==lines){if(grid)gl.deleteBuffer(grid.buffer);grid={lines,buffer:upload(lines)};}
  gl.bindBuffer(gl.ARRAY_BUFFER,grid.buffer);gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);
  gl.disableVertexAttribArray(normal);gl.vertexAttrib3f(normal,0,0,1);
  transform(cam.basis.flat(),cam.project([0,0,0]));gl.uniform4f(tint,.10,.15,.17,.55);
  // The floor is a backdrop, including when viewing stock from underneath.
  gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.LINES,0,lines.length/3);gl.enable(gl.DEPTH_TEST);
  gl.enableVertexAttribArray(normal);
  for(const item of items){
   const key=item.model.triangles;
   if(!meshes.has(key)){
    const mesh=modelRendererMesh(item.model);
    meshes.set(key,{buffer:upload(mesh.vertices),count:mesh.vertexCount});
   }
   const mesh=meshes.get(key);
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
   gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
   transform(item.basis,item.origin);gl.uniform4f(tint,...item.color,1);gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }
 }
 function dispose(){
  for(const mesh of meshes.values())gl.deleteBuffer(mesh.buffer);
  meshes.clear();if(grid)gl.deleteBuffer(grid.buffer);gl.deleteProgram(program);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 }
 return {draw,dispose};
}

// CPU picking and the non-WebGL renderer use the same barycentric depth test.
// A projected bounding box is only a rejection test. Holes remain clickable.
function triangles(item,scale,visit){
 const {basis:b,origin:o}=item,p=new Float64Array(9);
 for(const t of item.model.triangles){
  for(let i=0;i<9;i+=3){
   const x=t[i],y=t[i+1],z=t[i+2];
   p[i]=o[0]+scale*(x*b[0]+y*b[3]+z*b[6]);
   p[i+1]=o[1]+scale*(x*b[1]+y*b[4]+z*b[7]);
   p[i+2]=o[2]+x*b[2]+y*b[5]+z*b[8];
  }
  const ux=p[3]-p[0],uy=p[4]-p[1],vx=p[6]-p[0],vy=p[7]-p[1],det=ux*vy-uy*vx;
  if(Math.abs(det)>1e-10)visit(p,ux,uy,vx,vy,det);
 }
}
function depthAt(x,y,p,ux,uy,vx,vy,det){
 const dx=x-p[0],dy=y-p[1],u=(dx*vy-dy*vx)/det,v=(dy*ux-dx*uy)/det;
 if(u< -1e-8||v< -1e-8||u+v>1+1e-8)return -Infinity;
 return p[2]+u*(p[5]-p[2])+v*(p[8]-p[2]);
}
function pick(items,cam,x,y){
 let best=-Infinity,hit=null;
 for(const item of items){
  const box=item.box;
  if(box.every(v=>v[0]>x)||box.every(v=>v[0]<x)||box.every(v=>v[1]>y)||box.every(v=>v[1]<y))continue;
  const hitDepth=assemblyKernelPick(item,cam.scale,x,y);
  if(hitDepth!==null){
   if(hitDepth!==-Infinity&&hitDepth>=best){best=hitDepth;hit=item.part.id;}
   continue;
  }
  triangles(item,cam.scale,(p,ux,uy,vx,vy,det)=>{
   const z=depthAt(x,y,p,ux,uy,vx,vy,det);
   if(z!==-Infinity&&z>=best){best=z;hit=item.part.id;}
  });
 }
 return hit;
}
function drawCPU(ctx,items,cam,lines){
 const {width:w,height:h}=ctx.canvas,sx=w/cam.w,sy=h/cam.h;
 const image=ctx.createImageData(w,h),depth=new Float32Array(w*h).fill(-Infinity);
 for(const item of items)triangles(item,cam.scale,(p,ux,uy,vx,vy,det)=>{
  const x0=Math.max(0,Math.floor(Math.min(p[0],p[3],p[6])*sx)),x1=Math.min(w,Math.ceil(Math.max(p[0],p[3],p[6])*sx));
  const y0=Math.max(0,Math.floor(Math.min(p[1],p[4],p[7])*sy)),y1=Math.min(h,Math.ceil(Math.max(p[1],p[4],p[7])*sy));
  const uz=(p[5]-p[2])*cam.scale,vz=(p[8]-p[2])*cam.scale,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz;
  const light=.45+.63*Math.max(0,(-.45*nx-.7*ny+.65*det)*Math.sign(det)/Math.hypot(nx,ny,det));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const d=depthAt((x+.5)/sx,(y+.5)/sy,p,ux,uy,vx,vy,det),i=y*w+x;
   if(d===-Infinity||d<depth[i])continue;
   depth[i]=d;
   for(let c=0;c<3;c++)image.data[4*i+c]=item.color[c]*light*255;
   image.data[4*i+3]=255;
  }
 });
 ctx.putImageData(image,0,0);ctx.save();ctx.globalCompositeOperation='destination-over';ctx.strokeStyle='#41545a88';ctx.lineWidth=1;
 ctx.beginPath();
 for(let i=0;i<lines.length;i+=6){
  const a=cam.project(lines.slice(i,i+3)),b=cam.project(lines.slice(i+3,i+6));
  ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
 }
 ctx.stroke();ctx.restore();
}
function drawBox(ctx,points,color,width,dash){
 ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
 for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit)){
  const a=points[i],b=points[i|bit];ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
 }
 ctx.stroke();ctx.restore();
}
function drawHandles(ctx,cam,item,activeAxis){
 const center=cam.project(item.part.position.map((x,i)=>x+item.size[i]/2));
 const [x,y]=center,handles=[];
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 cam.basis.forEach(([bx,by],axis)=>{
  const length=Math.hypot(bx,by);
  if(length<.12)return; // No stable drag along a nearly end-on axis.
  const dx=bx/length,dy=by/length,r=Math.min(76,Math.max(42,Math.min(cam.w,cam.h)*.14));
  handles.push({axis,x,y,dx,dy,r,pixelsPerMM:cam.scale*length});
  const color=colors[axis],tx=x+dx*r,ty=y+dy*r,active=activeAxis===axis;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx-dx*8,ty-dy*8);
  ctx.strokeStyle='#10212ddb';ctx.lineWidth=active?8:6;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=active?5:3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-dx*14-dy*6,ty-dy*14+dx*6);
  ctx.lineTo(tx-dx*14+dy*6,ty-dy*14-dx*6);ctx.closePath();
  ctx.lineWidth=3;ctx.strokeStyle='#10212ddb';ctx.stroke();ctx.fillStyle=color;ctx.fill();
  ctx.strokeText('XYZ'[axis],tx+dx*11,ty+dy*11);ctx.fillText('XYZ'[axis],tx+dx*11,ty+dy*11);
 });
 ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle='#edf8ff';ctx.strokeStyle='#162838';ctx.lineWidth=2;ctx.stroke();ctx.fill();ctx.restore();
 return handles;
}
function hitHandle(handles,x,y){
 let found=null,best=10;
 for(const h of handles){
  const along=(x-h.x)*h.dx+(y-h.y)*h.dy;
  if(along<10||along>h.r+18)continue;
  const distance=Math.abs((x-h.x)*h.dy-(y-h.y)*h.dx);
  if(distance<best){best=distance;found=h;}
 }
 return found;
}

export function createAssemblyView({canvas,overlay,onSelect,onMove}){
 const ctx=overlay.getContext('2d');
 let gpu=null,software=false,lost=false,listening=false,frame=null,gesture=null,grid=null;
 function lose(event){event.preventDefault();lost=true;gpu=null;redraw();}
 function restore(){lost=false;software=false;redraw();}
 function redraw(){if(frame)draw(frame.a,frame.view);}
 function draw(a,view={}){
  const w=overlay.clientWidth||canvas.clientWidth,h=overlay.clientHeight||canvas.clientHeight;
  if(!ctx||!(w>0&&h>0)||!a)return false;
  if(!listening){
   canvas.addEventListener?.('webglcontextlost',lose);canvas.addEventListener?.('webglcontextrestored',restore);listening=true;
  }
  if(!gpu&&!software&&!lost){
   try{gpu=createGPU(canvas);}catch{gpu=null;}
   software=!gpu;
  }
  const ratio=Math.min(gpu?2:1,globalThis.devicePixelRatio||1,Math.sqrt((gpu?6000000:2000000)/(w*h)));
  for(const c of [canvas,overlay]){
   const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
   if(c.width!==width)c.width=width;
   if(c.height!==height)c.height=height;
  }
  ctx.setTransform(overlay.width/w,0,0,overlay.height/h,0,0);ctx.clearRect(0,0,w,h);
  const cam=camera(a.size,w,h,view),items=scene(a,cam),active=items.find(i=>i.active);
  const key=a.size.join(',');
  if(grid?.key!==key)grid={key,lines:floorGrid(a.size)};
  if(gpu)try{gpu.draw(items,cam,grid.lines);}catch{gpu.dispose();gpu=null;software=true;}
  if(!gpu)drawCPU(ctx,items,cam,grid.lines);
  drawBox(ctx,corners([0,0,0],a.size).map(cam.project),'#8bddf4df',1.4,[8,4]);
  for(const item of items)if(item.active||item.alert)drawBox(ctx,item.box,item.alert?'#ff796f':'#bce9ff',item.active?1.6:1,[4,3]);
  const handles=active?drawHandles(ctx,cam,active,gesture?.handle?.axis):[];
  frame={a,view,cam,items,active,handles};
  return true;
 }
 function pointerDown(x,y,id){
  if(!frame||gesture?.handle)return false;
  const handle=hitHandle(frame.handles,x,y),part=frame.active?.part;
  gesture={id,x,y,handle,partId:part?.id,start:part?.position.slice(),moved:false};
  return !!handle;
 }
 function move(g,x,y,final){
  const {axis,dx,dy,pixelsPerMM}=g.handle,pos=g.start.slice();
  const mm=((x-g.x)*dx+(y-g.y)*dy)/pixelsPerMM;
  if(Math.abs(mm)>1e-9)pos[axis]=Math.round((pos[axis]+mm)*1000)/1000;
  onMove?.(g.partId,pos,final);
 }
 function pointerMove(x,y,id){
  if(!gesture||gesture.id!==id)return false;
  if(Math.hypot(x-gesture.x,y-gesture.y)>=4)gesture.moved=true;
  if(!gesture.handle)return false;
  move(gesture,x,y,false);return true;
 }
 function pointerUp(x,y,id,cancel=false){
  if(!gesture||gesture.id!==id)return false;
  const g=gesture;gesture=null;
  if(g.handle){
   if(cancel)onMove?.(g.partId,g.start,true);else move(g,x,y,true);
   return true;
  }
  if(cancel||g.moved||Math.hypot(x-g.x,y-g.y)>=4||!frame)return false;
  const hit=pick(frame.items,frame.cam,x,y);
  if(hit==null)return false;
  onSelect?.(hit);return true;
 }
 function dispose(){
  if(listening){canvas.removeEventListener?.('webglcontextlost',lose);canvas.removeEventListener?.('webglcontextrestored',restore);}
  gpu?.dispose();gpu=gesture=frame=grid=null;software=lost=listening=false;
  ctx?.setTransform(1,0,0,1,0,0);ctx?.clearRect(0,0,overlay.width,overlay.height);
 }
 return {draw,pointerDown,pointerMove,pointerUp,dispose};
}
