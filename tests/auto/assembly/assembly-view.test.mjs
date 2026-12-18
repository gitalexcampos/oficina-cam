import assert from 'node:assert/strict';
import {createAssembly,duplicateInstance,rotateInstance} from '../../../src/assembly/assembly.js';
import {createAssemblyView} from '../../../src/assembly/assembly-view.js';

const model={size:[20,10,4],triangles:[
 [0,0,0,20,0,0,0,10,0],[0,0,0,0,0,-4,20,0,0],
 [0,0,0,0,10,0,0,0,-4],[0,10,0,20,0,0,0,0,-4]
]};
const a=createAssembly({model,size:[100,60,20]}),top={yaw:0,pitch:Math.PI/2},side={yaw:0,pitch:0};
const snapshot=structuredClone(a);
function makeView(gl=null){
 const listeners={},selected=[],moves=[],labels=[],warnings=[];
 const canvas={clientWidth:580,clientHeight:365,getContext:()=>gl,
  addEventListener(name,fn){listeners[name]=fn;},removeEventListener(name,fn){if(listeners[name]===fn)delete listeners[name];}};
 const overlay={clientWidth:580,clientHeight:365,getContext:()=>ctx};
 const ctx={canvas:overlay,save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},arc(){},strokeText(){},fill(){},
  stroke(){if(this.strokeStyle==='#ff796f')warnings.push(true);},fillText(...args){labels.push(args);},setLineDash(){},setTransform(){},clearRect(){},
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){this.image=img;}};
 const view=createAssemblyView({canvas,overlay,onSelect:id=>selected.push(id),onMove:(...args)=>moves.push(args)});
 const click=(x,y)=>{view.pointerDown(x,y,8);return view.pointerUp(x,y,8);};
 return {ctx,view,labels,moves,selected,warnings,listeners,click};
}
const {ctx,view,labels,moves,selected,click,warnings}=makeView();
assert.ok(view.draw(a,top));
assert.deepEqual(labels.map(l=>l[0]),['X','Y'],'an end-on Z axis cannot be dragged in top view');
assert.ok(ctx.image.data.some(n=>n>0),'non-WebGL preview renders the model');
assert.equal(view.pointerDown(324,182.5,1),true);
assert.equal(view.pointerMove(344,198,2),false,'other pointers cannot take over a drag');
assert.equal(view.pointerMove(344,198,1),true);
assert.deepEqual(moves.at(-1),['i1',[44,25,0],false]);
assert.equal(view.pointerUp(344,198,1,true),true);
assert.deepEqual(moves.at(-1),['i1',[40,25,0],true],'cancel restores position');
view.pointerDown(290,150,2);view.pointerUp(296,130,2);
assert.deepEqual(moves.at(-1),['i1',[40,29,0],true]);
labels.length=0;view.draw(a,side);
assert.deepEqual(labels.map(l=>l[0]),['X','Z']);
view.pointerDown(290,190,3);view.pointerUp(288,180,3);
assert.deepEqual(moves.at(-1),['i1',[40,25,2],true]);
view.draw(a,{...top,zoom:2,panX:30,panY:10});
view.pointerDown(350,192.5,4);view.pointerUp(370,190,4);
assert.deepEqual(moves.at(-1),['i1',[42,25,0],true],'coordinates include pan and zoom');
view.draw(a,top);
assert.equal(click(18,7),false,'background is not a handle');
assert.equal(click(316,165),false,'empty part of the projected wedge box must not select');
assert.equal(click(260,196),true);
assert.deepEqual(selected,['i1']);
assert.equal(view.pointerDown(260,196,5),false,'left drag remains available for orbit');
assert.equal(view.pointerMove(230,206,5),false);
assert.equal(view.pointerUp(260,196,5),false,'orbit ending where it started is not a click');
assert.equal(selected.length,1);
assert.equal(moves.length,5);
const stacked=duplicateInstance(a,'i1');
stacked.instances[1].position=[40,25,8];
stacked.instances.reverse();
view.draw(stacked,top);click(260,196);
assert.equal(selected.at(-1),'i2','nearest triangle wins regardless of instance order');
view.draw(stacked,{yaw:0,pitch:-Math.PI/2});click(260,169);
assert.equal(selected.at(-1),'i1','picking from the opposite side sees the rear model');
assert.equal(warnings.length,4,'both top-occluded parts are flagged in both views');
warnings.length=0;
const rotated=rotateInstance(a,'i1',[0,0,90]);
view.draw(rotated,top);
assert.ok(click(304,210),'rotated CAD model can be picked');
assert.equal(click(273,151),false);
assert.equal(warnings.length,0);
stacked.instances[0].position=[40,25,2];view.draw(stacked,top);
assert.equal(warnings.length,2,'both potentially overlapping boxes are flagged');
stacked.instances[0].position=[8,6,18];view.draw(stacked,top);
assert.equal(warnings.length,3,'stock height overruns are flagged');
view.dispose();assert.equal(click(260,196),false);
assert.ok(view.draw(a,top),'same view can be reopened');
assert.deepEqual(a,snapshot,'rendering does not mutate source geometry');

const live=new Set(),draws=[],uploaded=[];
let clearCount=0;
const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,ARRAY_BUFFER:3,STATIC_DRAW:4,NO_ERROR:0,LINES:5,TRIANGLES:6,
 createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,createProgram:()=>({}),attachShader(){},
 linkProgram(){},getProgramParameter:()=>true,deleteShader(){},deleteProgram(){},getAttribLocation:()=>1,getUniformLocation:()=>1,
 createBuffer(){const b={};live.add(b);return b;},deleteBuffer(b){live.delete(b);},bindBuffer(){},bufferData(_,data){uploaded.push(data.length);},
 getError:()=>0,viewport(){},clearColor(){},clearDepth(){},clear(){clearCount++;},enable(){},disable(){},depthFunc(){},useProgram(){},
 uniform3f(){},uniform4f(){},uniformMatrix3fv(){},enableVertexAttribArray(){},disableVertexAttribArray(){},vertexAttrib3f(){},vertexAttribPointer(){},
 drawArrays(kind,_,count){if(kind===this.TRIANGLES)draws.push(count);}};
const gpu=makeView(gl);
gpu.view.draw(stacked,top);
assert.equal(clearCount,1,'single depth pass for the whole assembly');
assert.deepEqual(draws,[12,12]);
assert.equal(uploaded.length,2,'one grid and one mesh upload for two instances');
gpu.view.draw(rotated,{yaw:-.65,pitch:.8,roll:.2});
assert.equal(uploaded.length,2,'rotation and camera motion reuse the mesh');
gpu.listeners.webglcontextlost({preventDefault(){}});
assert.ok(gpu.ctx.image,'context loss immediately switches to CPU rendering');
live.clear();gpu.listeners.webglcontextrestored();
assert.equal(uploaded.length,4,'restore recreates the buffers once');
gpu.view.dispose();assert.equal(live.size,0);
assert.deepEqual(gpu.listeners,{});
gpu.view.draw(a,top);assert.equal(live.size,2);gpu.view.dispose();
console.log('Assembly camera, visible-surface selection, XYZ handles, warnings, WebGL cache and software fallback passed.');
