import assert from 'node:assert/strict';
import {stockRendererChunks,createStockRenderer,stockMaterialShade} from './dist/stock-renderer.js';

const stock=(nx,ny,fn,dx=1,dy=1)=>({nx,ny,dx,dy,x0:-2,y0:3,bottom:-20,top:12,revision:0,heights:Float64Array.from({length:nx*ny},(_,k)=>fn(k%nx,Math.floor(k/nx)))});
function checkGeometry(s,tileSize=128){
 const original=s.heights.slice(),chunks=[...stockRendererChunks(s,tileSize)];let centers=0,walls=0;
 for(const chunk of chunks){
  const {vertices:v,indices}=chunk;assert.equal(v.length%6,0);assert.equal(indices.length%3,0);walls+=chunk.wallTriangles;
  for(let j=0;j<chunk.th;j++)for(let i=0;i<chunk.tw;i++){
   const vertex=(j*chunk.tw+i)*6,index=(chunk.ty+j)*s.nx+chunk.tx+i;
   assert.equal(v[vertex+2],Math.fround(s.heights[index]),'every sampled height must survive at its exact center');
   assert.equal(v[vertex],Math.fround(s.x0+(chunk.tx+i+.5)*s.dx));assert.equal(v[vertex+1],Math.fround(s.y0+(chunk.ty+j+.5)*s.dy));centers++;
  }
  for(let i=0;i<v.length;i+=6){assert.ok(v.slice(i,i+6).every(Number.isFinite));assert.ok(v[i]>=s.x0-1e-5&&v[i]<=s.x0+s.nx*s.dx+1e-5);assert.ok(v[i+1]>=s.y0-1e-5&&v[i+1]<=s.y0+s.ny*s.dy+1e-5);assert.ok(v[i+2]>=s.bottom-1e-5&&v[i+2]<=Math.max(...s.heights)+1e-5);assert.ok(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-5);}
  for(const i of indices)assert.ok(i<v.length/6);
  for(let i=0;i<indices.length;i+=3){const a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6,u=[v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2]],w=[v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2]],cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];assert.ok(Math.hypot(...cross)>1e-9,'no degenerate/folded triangles');}
 }
 assert.equal(centers,s.nx*s.ny);assert.deepEqual(s.heights,original,'renderer never edits the stock');return {chunks,walls};
}
const flat=checkGeometry(stock(3,2,()=>4));assert.ok(flat.walls>0);
const ramp=stock(8,7,(i,j)=>.4*(i+.5)*.2-.2*(j+.5)*.7,.2,.7),rampMesh=checkGeometry(ramp);
const n=rampMesh.chunks[0].vertices.slice((3*8+3)*6+3,(3*8+3)*6+6),norm=Math.hypot(-.4,.2,1);assert.ok(Math.abs(n[0]+.4/norm)<1e-6&&Math.abs(n[1]-.2/norm)<1e-6,'anisotropic spacing must preserve the true slope normal');
const ledge=stock(6,5,i=>i<3?8:0),ledgeMesh=checkGeometry(ledge,3);assert.ok(ledgeMesh.walls>flat.walls);
const wallAt=ledge.x0+3*ledge.dx;let wallVertices=0;
for(const {vertices:v} of ledgeMesh.chunks)for(let i=0;i<v.length;i+=6)if(Math.abs(v[i]-wallAt)<1e-6&&Math.abs(v[i+3])>.9){assert.ok(v[i+2]===0||v[i+2]===8||v[i+2]===ledge.bottom);wallVertices++;}assert.ok(wallVertices>0,'ledge must have an explicit vertical face');
checkGeometry(stock(5,5,(i,j)=>i===2&&j===2?10:0),2);
checkGeometry(stock(5,5,(i,j)=>i===2&&j===2?-10:0),2);
checkGeometry(stock(7,6,(i,j)=>(i+j)%2?8:0),3);
checkGeometry(stock(2,2,(i,j)=>[[0,4],[4,8]][j][i]),1);
checkGeometry(stock(6,4,(i,j)=>j<2?0:i<3?8:4),2);

function fakeContext(){
 let boundArray=null,boundIndex=null,next=0,uploads=0;const listeners={},buffers=new Set(),uniforms={};
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,VERTEX_SHADER:3,FRAGMENT_SHADER:4,COMPILE_STATUS:5,LINK_STATUS:6,FLOAT:7,UNSIGNED_INT:8,UNSIGNED_SHORT:9,DYNAMIC_DRAW:10,COLOR_BUFFER_BIT:1,DEPTH_BUFFER_BIT:2,DEPTH_TEST:11,CULL_FACE:12,BLEND:13,LEQUAL:14,TRIANGLES:15,NO_ERROR:0,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},deleteProgram(){},getProgramParameter:()=>true,getAttribLocation:(_,name)=>name==='aPosition'?0:1,getUniformLocation:(_,name)=>name,
  createBuffer(){const b={id:next++};buffers.add(b);return b;},deleteBuffer:b=>buffers.delete(b),bindBuffer(kind,b){if(kind===1)boundArray=b;else boundIndex=b;},bufferData(kind,data){(kind===1?boundArray:boundIndex).data=data.slice();uploads++;},getError:()=>0,
  viewport(){},clearColor(){},clearDepth(){},clear(){},enable(){},disable(){},depthFunc(){},useProgram(){},enableVertexAttribArray(){},vertexAttribPointer(){},drawElements(){},uniform4f:(key,...value)=>uniforms[key]=value,uniform3f:(key,...value)=>uniforms[key]=value,uniform1f:(key,value)=>uniforms[key]=value};
 const canvas={width:0,height:0,getContext:()=>gl,addEventListener:(name,fn)=>listeners[name]=fn};return {canvas,gl,buffers,listeners,uniforms,get uploads(){return uploads;}};
}
const gpu=fakeContext(),renderer=createStockRenderer({canvas:gpu.canvas}),ctx={canvas:{width:1600,height:1000},drawImage(){}},project=([x,y,z])=>[400+3*x+2*y,300+y-2*z,x-y+z],s=stock(260,40,(i,j)=>.01*Math.sin(i/3)+.01*Math.cos(j/4));
assert.equal(renderer.draw(ctx,s,project,800,500),true);const first=renderer.getStats(),uploads=gpu.uploads;assert.equal(first.lastDirtyTiles,3);assert.equal(gpu.canvas.width,1600);assert.equal(gpu.canvas.height,1000);
assert.equal(renderer.draw(ctx,s,p=>{const q=project(p);q[0]+=20;return q;},800,500,{lightAngle:1.2,lighting:'raking'}),true);assert.equal(gpu.uploads,uploads,'camera/light changes must not rebuild geometry');
const beforeMaterials=s.heights.slice(),beforeMaterialGeometry=[...gpu.buffers].map(b=>b.data.slice()),materialBuilds=renderer.getStats().tileBuilds;
for(const [material,index] of [['wood',1],['graphite',2],['aluminum',3],['default',0],['unknown',0],[undefined,0]]){
 assert.equal(renderer.draw(ctx,s,project,800,500,{material}),true);assert.equal(gpu.uniforms.uMaterial,index);
 assert.equal(gpu.uploads,uploads,'appearance changes reuse all existing vertex/index buffers');assert.equal(renderer.getStats().tileBuilds,materialBuilds);
}
assert.deepEqual(s.heights,beforeMaterials,'changing appearance must not edit simulated heights');assert.deepEqual([...gpu.buffers].map(b=>b.data),beforeMaterialGeometry,'changing appearance must not edit geometry');
const surface=[[0,0,0],[3,0,0],[3,3,0]],surfaceCopy=structuredClone(surface),oldShade='#a6b3bd';
for(const material of ['default','unknown',undefined,null,'constructor'])assert.equal(stockMaterialShade(material,surface,{defaultColor:oldShade}),oldShade,'default and invalid materials preserve Canvas appearance exactly');
const rgb=css=>css.match(/\d+/g).map(Number),luminance=css=>rgb(css).reduce((sum,v)=>sum+v,0)/3;
const colors=Object.fromEntries(['wood','graphite','aluminum'].map(material=>[material,stockMaterialShade(material,surface)]));
assert.equal(new Set(Object.values(colors)).size,3,'all material appearances are distinct');
for(const color of Object.values(colors)){assert.match(color,/^rgb\(\d+,\d+,\d+\)$/);assert.ok(rgb(color).every(v=>v>=0&&v<=255));}
assert.ok(rgb(colors.wood)[0]>rgb(colors.wood)[1]&&rgb(colors.wood)[1]>rgb(colors.wood)[2],'wood is warm');
assert.ok(luminance(colors.graphite)>20&&luminance(colors.graphite)<100,'graphite stays dark but readable');
assert.ok(luminance(colors.aluminum)>luminance(colors.graphite)+80,'aluminum is visibly lighter');
assert.equal(stockMaterialShade('wood',surface),colors.wood,'wood texture is deterministic in model space');
assert.notEqual(stockMaterialShade('wood',surface.map(p=>[p[0],p[1]+2,p[2]])),colors.wood,'wood grain varies across the stock');
assert.notEqual(stockMaterialShade('graphite',surface,{lighting:'raking',lightAngle:Math.PI,contrast:.6}),colors.graphite,'matte material still reveals the lighting and surface relief');
assert.ok(luminance(stockMaterialShade('graphite',surface,{lighting:'raking',lightAngle:Math.PI,contrast:.6}))>=40,'graphite remains readable against the dark viewport under grazing light');
assert.deepEqual(surface,surfaceCopy,'fallback shading never changes polygon geometry');
assert.equal(stockMaterialShade('wood',[[NaN,0,0]],{defaultColor:oldShade}),oldShade,'invalid fallback samples remain bounded');
s.heights[20*s.nx+100]-=.001;s.revision++;assert.equal(renderer.draw(ctx,s,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,1,'one local cut updates one tile');
// A boundary change updates both neighbors, including normal/ledge halos.
s.heights[20*s.nx+127]-=3;s.revision++;assert.equal(renderer.draw(ctx,s,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,2);
const expected=[...stockRendererChunks(s)],actual=[...gpu.buffers].filter(b=>b.data instanceof Float32Array);assert.equal(actual.length,expected.length);for(let i=0;i<actual.length;i++)assert.deepEqual(actual[i].data,expected[i].vertices,'incremental tile geometry must equal a clean rebuild');
const replacement={...s,heights:s.heights.slice()};assert.equal(renderer.draw(ctx,replacement,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,3,'same revision on a new stock must rebuild');
renderer.clear();assert.equal(gpu.buffers.size,0);assert.equal(renderer.getStats().gpuBytes,0);
assert.equal(renderer.draw(ctx,replacement,project,800,500),true);gpu.listeners.webglcontextlost({preventDefault(){}});assert.equal(renderer.draw(ctx,replacement,project,800,500),false);gpu.listeners.webglcontextrestored();assert.equal(renderer.draw(ctx,replacement,project,800,500),true);renderer.dispose();assert.equal(renderer.draw(ctx,replacement,project,800,500),false);
const unsupported=createStockRenderer({canvas:{getContext:()=>null}});assert.equal(unsupported.draw(ctx,s,project,800,500),false);
const exhausted=fakeContext(),limited=createStockRenderer({canvas:exhausted.canvas});exhausted.gl.getError=()=>1285;
assert.equal(limited.draw(ctx,s,project,800,500),false);assert.equal(exhausted.buffers.size,0,'failed first upload must release its newly allocated buffers');const failedUploads=exhausted.uploads;
s.revision++;assert.equal(limited.draw(ctx,s,project,800,500),false);assert.equal(exhausted.uploads,failedUploads,'GPU failure must not rebuild the same stock on every frame');
exhausted.gl.getError=()=>0;limited.clear();assert.equal(limited.draw(ctx,s,project,800,500),true);limited.dispose();
const oldGpu=fakeContext();let extensions=0;oldGpu.canvas.getContext=kind=>kind==='webgl2'?null:oldGpu.gl;oldGpu.gl.getExtension=()=>{extensions++;return {};};const compatible=createStockRenderer({canvas:oldGpu.canvas});
assert.equal(compatible.draw(ctx,s,project,800,500),true);const enabledExtensions=extensions;oldGpu.listeners.webglcontextlost({preventDefault(){}});oldGpu.listeners.webglcontextrestored();assert.equal(compatible.draw(ctx,s,project,800,500),true);assert.ok(extensions>enabledExtensions,'WebGL1 extensions must be re-enabled after context restoration');compatible.dispose();
console.log('PASS: exact sample heights, ledges/pits/saddles, consistent tiled normals, true stock boundaries, dirty-tile caching, projection/DPI and WebGL fallback/lifecycle.');
console.log('PASS: stock material appearances preserve geometry and GPU caches, retain default rendering, and provide deterministic model-space wood and shaded Canvas fallbacks.');
