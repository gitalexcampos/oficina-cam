import assert from 'node:assert/strict';
import {stockRendererChunks,createStockRenderer,stockMaterialShade} from '../../../src/simulation/stock-renderer.js';
import {stockContact,stockSurfaceSample,stockMaterialId} from '../../../src/simulation/stock-materials.js';
import {removeSweep} from '../../../src/simulation/simulation.js';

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
 let boundArray=null,boundIndex=null,next=0,uploads=0;const listeners={},buffers=new Set(),uniforms={},textures=new Set(),updates=[];
 const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,VERTEX_SHADER:3,FRAGMENT_SHADER:4,COMPILE_STATUS:5,LINK_STATUS:6,FLOAT:7,UNSIGNED_INT:8,UNSIGNED_SHORT:9,DYNAMIC_DRAW:10,COLOR_BUFFER_BIT:1,DEPTH_BUFFER_BIT:2,DEPTH_TEST:11,CULL_FACE:12,BLEND:13,LEQUAL:14,TRIANGLES:15,NO_ERROR:0,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},deleteProgram(){},getProgramParameter:()=>true,getAttribLocation:(_,name)=>name==='aPosition'?0:1,getUniformLocation:(_,name)=>name,
  createBuffer(){const b={id:next++};buffers.add(b);return b;},deleteBuffer:b=>buffers.delete(b),bindBuffer(kind,b){if(kind===1)boundArray=b;else boundIndex=b;},bufferData(kind,data){(kind===1?boundArray:boundIndex).data=data.slice();uploads++;},getError:()=>0,
  viewport(){},clearColor(){},clearDepth(){},clear(){},enable(){},disable(){},depthFunc(){},useProgram(){},enableVertexAttribArray(){},vertexAttribPointer(){},drawElements(){},uniform4f:(key,...value)=>uniforms[key]=value,uniform3f:(key,...value)=>uniforms[key]=value,uniform1f:(key,value)=>uniforms[key]=value};
 Object.assign(gl,{
  createTexture(){const texture={};textures.add(texture);return texture;},
  activeTexture(){},bindTexture(){},texParameteri(){},uniform1i(key,value){uniforms[key]=value;},
  texImage2D(target,level,fmt,w,h,edge,format,type,data){updates.push({x:0,y:0,w,h,data:data.slice()});},
  texSubImage2D(target,level,x,y,w,h,format,type,data){updates.push({x,y,w,h,data:data.slice()});},
  deleteTexture(texture){textures.delete(texture);}
 });
 const canvas={width:0,height:0,getContext:()=>gl,addEventListener:(name,fn)=>listeners[name]=fn};return {canvas,gl,buffers,listeners,uniforms,textures,updates,get uploads(){return uploads;}};
}
const gpu=fakeContext(),renderer=createStockRenderer({canvas:gpu.canvas}),ctx={canvas:{width:1600,height:1000},drawImage(){}},project=([x,y,z])=>[400+3*x+2*y,300+y-2*z,x-y+z],s=stock(260,40,(i,j)=>.01*Math.sin(i/3)+.01*Math.cos(j/4));
{
 // A head entering from outside removes only a hidden strip. The top of
 // every column stays exactly the same and must not mask this tile change.
 const blank=stock(260,40,()=>0,.1,.1),suspect=blank.heights.slice();
 Object.assign(blank,{removed:0,top:0,undercut:true});
 const gpu=fakeContext(),renderer=createStockRenderer({canvas:gpu.canvas});
 assert.ok(renderer.draw(ctx,blank,project,800,500));
 const before=renderer.getStats();
 removeSweep(blank,[.5,-1.5,-4],[4,-1.5,-4],{tool:'dovetail',diameter:10,dovetailAngle:14,
  neckDiameter:5,neckLength:3,flute:6,reach:23,shankDiameter:8});
 assert.deepEqual(blank.heights,suspect);
 assert.ok(blank.formVoids.size>0);
 assert.ok(renderer.draw(ctx,blank,project,800,500));
 const after=renderer.getStats();
 assert.equal(after.tileBuilds,before.tileBuilds+1);
 assert.ok(after.triangles>before.triangles);
 assert.ok(renderer.draw(ctx,blank,project,800,500));
 assert.equal(renderer.getStats().tileBuilds,after.tileBuilds);
 renderer.dispose();
}
assert.equal(renderer.draw(ctx,s,project,800,500),true);const first=renderer.getStats(),uploads=gpu.uploads;assert.equal(first.lastDirtyTiles,3);assert.equal(gpu.canvas.width,1600);assert.equal(gpu.canvas.height,1000);
assert.equal(renderer.draw(ctx,s,p=>{const q=project(p);q[0]+=20;return q;},800,500,{lightAngle:1.2,lighting:'raking'}),true);assert.equal(gpu.uploads,uploads,'camera/light changes must not rebuild geometry');
const beforeMaterials=s.heights.slice(),beforeMaterialGeometry=[...gpu.buffers].map(b=>b.data.slice()),materialBuilds=renderer.getStats().tileBuilds;
assert.equal(gpu.textures.size,0,'neutral shading does not need surface textures');
const materials=['walnut','graphite','aluminum','oak','pine','ipe','peroba','mdf','plywood','steel'];
for(const [material,index] of [['wood',1],...materials.map((name,i)=>[name,i+1]),['default',0],['unknown',0],[undefined,0]]){
 assert.equal(renderer.draw(ctx,s,project,800,500,{material}),true);assert.equal(gpu.uniforms.uMaterial,index);
 assert.equal(gpu.uploads,uploads,'appearance changes reuse all existing vertex/index buffers');assert.equal(renderer.getStats().tileBuilds,materialBuilds);
}
assert.equal(gpu.textures.size,2);
assert.equal(gpu.updates.length,2,'unchanged stock reuses both texture uploads across materials');
assert.equal(gpu.uniforms.uGrain,0);assert.equal(gpu.uniforms.uSurface,1);
assert.equal(renderer.draw(ctx,s,project,800,500,{material:'oak',preview:true}),true);
assert.equal(gpu.uniforms.uPreview,1);
assert.ok(gpu.canvas.width*gpu.canvas.height<530000,'playback caps shading work');
assert.equal(renderer.draw(ctx,s,project,800,500,{material:'oak',lighting:'raking',lightAngle:.7}),true);
assert.equal(gpu.uniforms.uPreview,0);assert.equal(gpu.canvas.width,1600);assert.equal(gpu.canvas.height,1000);
assert.equal(gpu.updates.length,2,'pausing or changing the light does not rebuild the stock maps');
assert.equal(gpu.uploads,uploads);
assert.deepEqual(s.heights,beforeMaterials,'changing appearance must not edit simulated heights');assert.deepEqual([...gpu.buffers].map(b=>b.data),beforeMaterialGeometry,'changing appearance must not edit geometry');
const surface=[[0,0,0],[3,0,0],[3,3,0]],surfaceCopy=structuredClone(surface),oldShade='#a6b3bd';
for(const material of ['default','unknown',undefined,null,'constructor'])assert.equal(stockMaterialShade(material,surface,{defaultColor:oldShade}),oldShade,'default and invalid materials preserve Canvas appearance exactly');
const rgb=css=>css.match(/\d+/g).map(Number),luminance=css=>rgb(css).reduce((sum,v)=>sum+v,0)/3;
const colors=Object.fromEntries(materials.map(material=>[material,stockMaterialShade(material,surface)]));
assert.equal(new Set(Object.values(colors)).size,materials.length,'all material appearances are distinct');
for(const color of Object.values(colors)){assert.match(color,/^rgb\(\d+,\d+,\d+\)$/);assert.ok(rgb(color).every(v=>v>=0&&v<=255));}
assert.ok(rgb(colors.walnut)[0]>rgb(colors.walnut)[1]&&rgb(colors.walnut)[1]>rgb(colors.walnut)[2],'wood is warm');
assert.ok(luminance(colors.graphite)>20&&luminance(colors.graphite)<100,'graphite stays dark but readable');
assert.ok(luminance(colors.aluminum)>luminance(colors.graphite)+80,'aluminum is visibly lighter');
assert.equal(stockMaterialShade('wood',surface),colors.walnut,'legacy wood matches walnut');
assert.notEqual(stockMaterialShade('walnut',surface.map(p=>[p[0],p[1]+2,p[2]])),colors.walnut,'wood grain varies across the stock');
assert.ok(luminance(colors.steel)>luminance(colors.graphite)&&luminance(colors.steel)<luminance(colors.aluminum));
for(const name of materials){
 const at=z=>stockSurfaceSample(stockMaterialId(name),[4,13,z],0,s).base;
 assert.notDeepEqual(at(0),at(-3),'cutting deeper reveals a different slice');
 assert.deepEqual(at(-3),at(-3),'same point, same grain');
}
const panel={...s,bottom:-18,top:0},pitch=18/13;
const shadeAt=(material,z)=>stockSurfaceSample(stockMaterialId(material),[7,4,z],0,panel).base[0];
assert.ok(shadeAt('mdf',0)>shadeAt('mdf',-5),'MDF pressed face is lighter than its core');
assert.ok(shadeAt('plywood',-pitch)<shadeAt('plywood',-1.5*pitch),'bond line is darker than the veneer');
assert.ok(shadeAt('plywood',-.5*pitch)>shadeAt('plywood',-1.5*pitch),'neighbouring veneers alternate');
assert.ok(shadeAt('plywood',0)>shadeAt('plywood',-pitch),'no bond line on the stock top');
assert.ok(shadeAt('plywood',-18)>shadeAt('plywood',-pitch),'no bond line on the bottom');
const pocket=stock(10,10,(i,j)=>i<4?5:0);
assert.equal(stockContact(pocket,[5,8,0],[0,0,1]),1,'open floor');
assert.ok(stockContact(pocket,[2.5,8,0],[0,0,1])<1,'contact under a nearby wall');
assert.equal(stockContact(pocket,[1.5,8,5],[0,0,1]),1,'unoccluded wall top');
assert.equal(stockContact(pocket,[-2,8,0],[-1,0,0]),1,'no occluder beyond the edge of the blank');
assert.notEqual(stockMaterialShade('graphite',surface,{lighting:'raking',lightAngle:Math.PI,contrast:.6}),colors.graphite,'matte material still reveals the lighting and surface relief');
assert.ok(luminance(stockMaterialShade('graphite',surface,{lighting:'raking',lightAngle:Math.PI,contrast:.6}))>=40,'graphite remains readable against the dark viewport under grazing light');
assert.deepEqual(surface,surfaceCopy,'fallback shading never changes polygon geometry');
assert.equal(stockMaterialShade('wood',[[NaN,0,0]],{defaultColor:oldShade}),oldShade,'invalid fallback samples remain bounded');
s.heights[20*s.nx+100]-=.001;s.revision++;assert.equal(renderer.draw(ctx,s,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,1,'one local cut updates one tile');
assert.equal(gpu.updates.length,2,'height upload is deferred in neutral view');
assert.equal(renderer.draw(ctx,s,project,800,500,{material:'pine'}),true);
assert.equal(gpu.updates.length,3);
const changed=gpu.updates.at(-1);
assert.deepEqual([changed.x,changed.y,changed.w,changed.h],[0,0,128,40],'update just the cut tile');
const offset=4*(20*changed.w+100),decoded=gpu.uniforms.uGrid[2]+(256*changed.data[offset]+changed.data[offset+1])*gpu.uniforms.uGrid[3]/65535;
assert.ok(Math.abs(decoded-s.heights[20*s.nx+100])<=gpu.uniforms.uGrid[3]/65535,'shadow texture tracks the simulated removal');
// A boundary change updates both neighbors, including normal/ledge halos.
s.heights[20*s.nx+127]-=3;s.revision++;assert.equal(renderer.draw(ctx,s,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,2);
const expected=[...stockRendererChunks(s)],actual=[...gpu.buffers].filter(b=>b.data instanceof Float32Array);assert.equal(actual.length,expected.length);for(let i=0;i<actual.length;i++)assert.deepEqual(actual[i].data,expected[i].vertices,'incremental tile geometry must equal a clean rebuild');
const replacement={...s,heights:s.heights.slice()};assert.equal(renderer.draw(ctx,replacement,project,800,500),true);assert.equal(renderer.getStats().lastDirtyTiles,3,'same revision on a new stock must rebuild');
assert.equal(gpu.textures.size,0,'new project releases stock maps');
renderer.clear();assert.equal(gpu.buffers.size,0);assert.equal(renderer.getStats().gpuBytes,0);
assert.equal(renderer.draw(ctx,replacement,project,800,500),true);gpu.listeners.webglcontextlost({preventDefault(){}});assert.equal(renderer.draw(ctx,replacement,project,800,500),false);gpu.listeners.webglcontextrestored();assert.equal(renderer.draw(ctx,replacement,project,800,500),true);renderer.dispose();assert.equal(renderer.draw(ctx,replacement,project,800,500),false);
const unsupported=createStockRenderer({canvas:{getContext:()=>null}});assert.equal(unsupported.draw(ctx,s,project,800,500),false);
const noTexture=fakeContext(),noTextureRenderer=createStockRenderer({canvas:noTexture.canvas});
noTexture.gl.createTexture=()=>null;
assert.equal(noTextureRenderer.draw(ctx,s,project,800,500,{material:'oak'}),false);
assert.equal(noTextureRenderer.draw(ctx,s,project,800,500,{material:'default'}),true,'failure of a material texture does not disable the ordinary shader');
noTextureRenderer.dispose();
const exhausted=fakeContext(),limited=createStockRenderer({canvas:exhausted.canvas});exhausted.gl.getError=()=>1285;
assert.equal(limited.draw(ctx,s,project,800,500),false);assert.equal(exhausted.buffers.size,0,'failed first upload must release its newly allocated buffers');const failedUploads=exhausted.uploads;
s.revision++;assert.equal(limited.draw(ctx,s,project,800,500),false);assert.equal(exhausted.uploads,failedUploads,'GPU failure must not rebuild the same stock on every frame');
exhausted.gl.getError=()=>0;limited.clear();assert.equal(limited.draw(ctx,s,project,800,500),true);limited.dispose();
const oldGpu=fakeContext();let extensions=0;oldGpu.canvas.getContext=kind=>kind==='webgl2'?null:oldGpu.gl;oldGpu.gl.getExtension=()=>{extensions++;return {};};const compatible=createStockRenderer({canvas:oldGpu.canvas});
assert.equal(compatible.draw(ctx,s,project,800,500),true);const enabledExtensions=extensions;oldGpu.listeners.webglcontextlost({preventDefault(){}});oldGpu.listeners.webglcontextrestored();assert.equal(compatible.draw(ctx,s,project,800,500),true);assert.ok(extensions>enabledExtensions,'WebGL1 extensions must be re-enabled after context restoration');compatible.dispose();
console.log('PASS: exact sample heights, ledges/pits/saddles, consistent tiled normals, true stock boundaries, dirty-tile caching, projection/DPI and WebGL fallback/lifecycle.');
console.log('PASS: ten materials preserve geometry and GPU caches; default, legacy wood, MDF core, plywood layers, metals and Canvas fallbacks.');
