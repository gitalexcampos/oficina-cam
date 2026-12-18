import assert from 'node:assert/strict';
import {modelRendererMesh,createModelRenderer,modelReachFlags,reachStatusColor} from '../../../src/ui/model-renderer.js';

const model={size:[2,2,1],triangles:[[0,0,0,2,0,0,0,2,0],[2,0,0,2,2,0,0,2,0],[0,0,0,0,0,-1,2,0,0]]};
const original=structuredClone(model),mesh=modelRendererMesh(model);
assert.equal(mesh.vertexCount,9);assert.equal(mesh.triangles,3);
for(let face=0;face<model.triangles.length;face++)for(let corner=0;corner<3;corner++){
 const offset=(face*3+corner)*6;
 assert.deepEqual([...mesh.vertices.slice(offset,offset+3)],model.triangles[face].slice(corner*3,corner*3+3));
 assert.ok(Math.abs(Math.hypot(...mesh.vertices.slice(offset+3,offset+6))-1)<1e-6);
}
assert.deepEqual(model,original,'display smoothing must not edit the machining mesh');
assert.deepEqual([...mesh.vertices.slice(3,6)],[0,0,1],'top stays flat next to a 90-degree side');
assert.deepEqual([...mesh.vertices.slice(39,42)],[0,-1,0],'sharp side stays vertical');

const slope=Math.tan(Math.PI/6),smooth={triangles:[[0,0,0,1,0,0,0,1,0],[0,0,0,0,1,0,-1,0,slope]]};
const smoothed=modelRendererMesh(smooth),n1=[...smoothed.vertices.slice(3,6)],n2=[...smoothed.vertices.slice(21,24)];
assert.ok(n1[0]>0&&n1[2]>.9,'gentle 30-degree transition uses shared normals');assert.deepEqual(n1,n2);
const reversed={triangles:[smooth.triangles[0],smooth.triangles[1].slice(6,9).concat(smooth.triangles[1].slice(3,6),smooth.triangles[1].slice(0,3))]},reverseMesh=modelRendererMesh(reversed);
assert.deepEqual([...reverseMesh.vertices.slice(3,6)],n1,'flipped neighboring triangle must not cancel smoothing');

// Regression for the former stride rendering: every facet survives well above18k.
const dense={triangles:Array.from({length:60000},(_,i)=>{const x=i%300,y=Math.floor(i/300);return [x,y,0,x+1,y,0,x,y+1,0];})},denseMesh=modelRendererMesh(dense);
assert.equal(denseMesh.vertexCount,180000);assert.equal(denseMesh.vertices.length,1080000);assert.deepEqual([...denseMesh.vertices.slice(-6,-3)],[299,200,0]);
const repeated={triangles:Array.from({length:1000},()=>[0,0,0,1,0,0,0,1,0])};assert.equal(modelRendererMesh(repeated).vertexCount,3000,'high valence is bounded without removing any triangles');

function fakeContext(){
 let bound=null,uploads=0;const listeners={},buffers=new Set(),uniforms={},draws=[];
 const gl={ARRAY_BUFFER:1,VERTEX_SHADER:2,FRAGMENT_SHADER:3,COMPILE_STATUS:4,LINK_STATUS:5,FLOAT:6,DYNAMIC_DRAW:7,STATIC_DRAW:8,COLOR_BUFFER_BIT:1,DEPTH_BUFFER_BIT:2,DEPTH_TEST:9,CULL_FACE:10,BLEND:11,LEQUAL:12,TRIANGLES:13,NO_ERROR:0,
  createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,deleteShader(){},createProgram:()=>({}),attachShader(){},linkProgram(){},deleteProgram(){},getProgramParameter:()=>true,getAttribLocation:(_,name)=>({aPosition:0,aNormal:1,aSelected:2})[name],getUniformLocation:(_,name)=>name,
  createBuffer(){const buffer={};buffers.add(buffer);return buffer;},deleteBuffer:b=>buffers.delete(b),bindBuffer(_,b){bound=b;},bufferData(_,data){bound.data=typeof data==='number'?new Float32Array(data/4):data.slice();uploads++;},getError:()=>0,
  viewport(){},clearColor(){},clearDepth(){},clear(){},enable(){},disable(){},depthFunc(){},useProgram(){},enableVertexAttribArray(){},vertexAttribPointer(){},drawArrays:(...args)=>draws.push(args),uniform4f:(key,...value)=>uniforms[key]=value,uniform3f:(key,...value)=>uniforms[key]=value,uniform1f:(key,value)=>uniforms[key]=value};
 const canvas={width:0,height:0,getContext:()=>gl,addEventListener:(name,fn)=>listeners[name]=fn};return {canvas,gl,buffers,listeners,uniforms,draws,get uploads(){return uploads;}};
}
const gpu=fakeContext(),renderer=createModelRenderer({canvas:gpu.canvas}),ctx={canvas:{width:1600,height:1000},drawImage(){}},project=([x,y,z])=>[400+3*x+2*y,300+y-2*z,x-y+z];
assert.equal(renderer.draw(ctx,dense,project,800,500),true);assert.equal(renderer.getStats().triangles,60000);assert.deepEqual(gpu.draws.at(-1),[gpu.gl.TRIANGLES,0,180000]);assert.equal(gpu.canvas.width,1600);assert.equal(gpu.canvas.height,1000);
const uploads=gpu.uploads;assert.equal(renderer.draw(ctx,dense,p=>{const q=project(p);q[0]+=20;return q;},800,500),true);assert.equal(gpu.uploads,uploads,'camera changes reuse full geometry');
assert.equal(renderer.draw(ctx,dense,project,800,500,{areaMode:'faces',selectedFaces:new Set([0,59000])}),true);assert.equal(renderer.getStats().builds,1,'selection only updates selection buffer');
const flags=[...gpu.buffers].find(b=>b.data.length===180000).data;assert.equal(flags.reduce((sum,x)=>sum+x,0),6);assert.ok(flags.slice(59000*3,59000*3+3).every(x=>x===1),'selection uses original facet indices');
const selectionUploads=gpu.uploads;renderer.draw(ctx,dense,project,800,500,{areaMode:'faces',selectedFaces:new Set([59000,0])});assert.equal(gpu.uploads,selectionUploads,'equal selection sets do not upload on every frame');
renderer.draw(ctx,dense,project,800,500,{areaMode:'silhouette'});assert.equal(gpu.uniforms.uHighlightAll,1);
renderer.clear();assert.equal(gpu.buffers.size,0);assert.equal(renderer.getStats().gpuBytes,0);
renderer.draw(ctx,model,project,800,500);gpu.listeners.webglcontextlost({preventDefault(){}});assert.equal(renderer.draw(ctx,model,project,800,500),false);gpu.listeners.webglcontextrestored();assert.equal(renderer.draw(ctx,model,project,800,500),true);renderer.dispose();assert.equal(renderer.draw(ctx,model,project,800,500),false);
assert.equal(createModelRenderer({canvas:{getContext:()=>null}}).draw(ctx,model,project,800,500),false);
const legacy=fakeContext();legacy.canvas.getContext=kind=>kind==='webgl2'?null:legacy.gl;const compatible=createModelRenderer({canvas:legacy.canvas});assert.equal(compatible.draw(ctx,model,project,800,500),true,'WebGL1 has no32-bit-index extension requirement');compatible.dispose();
const exhausted=fakeContext(),fallback=createModelRenderer({canvas:exhausted.canvas});exhausted.gl.getError=()=>1285;assert.equal(fallback.draw(ctx,model,project,800,500),false);assert.equal(exhausted.buffers.size,0,'failed upload releases buffers');const failures=exhausted.uploads;fallback.draw(ctx,model,project,800,500);assert.equal(exhausted.uploads,failures,'failed model is not rebuilt every redraw');fallback.clear();exhausted.gl.getError=()=>0;assert.equal(fallback.draw(ctx,model,project,800,500),true);
const analysisView={triangles:model.triangles,reachStatuses:['reachable','unreachable','unknown']};
assert.deepEqual([...modelReachFlags(analysisView,9,new Set([0,1,2]))],[2,2,2,3,3,3,4,4,4],'analysis colors take priority over unrelated facet selections');
assert.deepEqual([...modelReachFlags({triangles:model.triangles,reachStatuses:['invalid']},9)],[4,4,4,4,4,4,4,4,4],'missing or invalid status never appears reachable');
assert.deepEqual(['reachable','unreachable','unknown'].map(reachStatusColor),['#5ec99b','#ef5c5c','#e6b94c']);
const reachGPU=fakeContext(),reachRenderer=createModelRenderer({canvas:reachGPU.canvas});
assert.equal(reachRenderer.draw(ctx,analysisView,project,800,500),true);
assert.deepEqual([...reachGPU.buffers].find(b=>b.data.length===9).data,new Float32Array([2,2,2,3,3,3,4,4,4]));
const reachUploads=reachGPU.uploads;reachRenderer.draw(ctx,analysisView,project,800,500);assert.equal(reachGPU.uploads,reachUploads);
reachRenderer.draw(ctx,model,project,800,500);assert.deepEqual([...reachGPU.buffers].find(b=>b.data.length===9).data,new Float32Array(9),'hiding analysis restores the original mesh colors');reachRenderer.dispose();
assert.deepEqual(model,original,'reach overlays do not modify CAM geometry');
console.log('PASS: complete dense STL, unmodified positions, crease-preserving/winding-tolerant normals, facet-index selections, GPU caching, DPI, WebGL1/context lifecycle and isolated reach patch colors with unknown fallback.');
