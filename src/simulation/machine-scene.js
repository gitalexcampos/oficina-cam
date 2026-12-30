// @ts-check
import {relative,point} from './machine-chain.js';
import {mountingSurface} from './machine-mount.js';
import {placeOnTable,tableFootprint} from './table-placement.js';
import {router,readFrame} from './machine-motion-view.js';
import {routerMesh,stackMesh,rotaryHardwareMesh} from './machine-shapes.js';
import {toolShape} from './simulation-tool-view.js';
import {stockBottom,stockMargins} from '../geometry/stock.js';

export function createMachinePainter(gl) {
 const program=gl.createProgram();
 function shader(type,src) {
  const stage=gl.createShader(type);
  gl.shaderSource(stage,src);
  gl.compileShader(stage);
  gl.attachShader(program,stage);
  gl.deleteShader(stage);
 }
 shader(gl.VERTEX_SHADER,`
  precision highp float;
  attribute vec3 vertex,normal,rgb;
  uniform mat4 part;
  uniform vec4 rowX,rowY,rowZ;
  uniform vec3 tint;
  varying vec3 color;
  void main() {
   vec4 p=part*vec4(vertex,1.);
   gl_Position=vec4(dot(rowX,p),dot(rowY,p),dot(rowZ,p),1.);
   vec3 n=mat3(part)*normal;
   float value=.73+.33*dot(n,normalize(vec3(-.45,-.7,1.)));
   color=(tint.r<0.?rgb:tint)*value;
  }`);
 shader(gl.FRAGMENT_SHADER,`
  precision mediump float;
  varying vec3 color;
  uniform float opacity;
  void main(){gl_FragColor=vec4(color*opacity,opacity);}
 `);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
  gl.deleteProgram(program);
  throw Error('graphics');
 }
 const loc=Object.fromEntries(['part','rowX','rowY','rowZ','opacity','tint'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const attrs=['vertex','normal','rgb'].map(name=>gl.getAttribLocation(program,name));
 const buffers=new Map();
 function draw(mesh,world,style) {
  const fresh=!buffers.has(mesh);
  if(fresh) buffers.set(mesh,gl.createBuffer());
  gl.bindBuffer(gl.ARRAY_BUFFER,buffers.get(mesh));
  if(fresh) gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  attrs.forEach((loc,i)=>{
   gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);
   gl.enableVertexAttribArray(loc);
  });
  for(const {id,part,first,count} of mesh.ranges) {
   if(style.visible&&!style.visible(id))continue;
   gl.uniformMatrix4fv(loc.part,false,world.get(id));
   const hit=part&&(!style.component||style.component===part);
   const tint=hit&&style.level==='collision'?[1,.21,.25]:hit&&style.level==='near'?[1,.67,.16]:[-1,-1,-1];
   gl.uniform3fv(loc.tint,style.tint?.(id)??tint);
   const faded=style.transparent&&part==='holder';
   gl.uniform1f(loc.opacity,faded ? .38 : 1);
   if(faded) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
   }
   gl.drawArrays(gl.TRIANGLES,first,count);
   if(faded) {
    gl.depthMask(true);
    gl.disable(gl.BLEND);
   }
  }
 }
 function paint(scene,project,W,H,middle,span) {
  const {world,frame,tool,style}=scene;
  const basis=world.get('piece');
  const projectWorld=p=>project(relative(basis,p));
  const origin=projectWorld([0,0,0]);
  const axes=[[1,0,0],[0,1,0],[0,0,1]].map(projectWorld);
  const row=(i,k,b)=>[...axes.map(q=>(q[i]-origin[i])*k),origin[i]*k+b];
  gl.useProgram(program);
  gl.uniform4fv(loc.rowX,row(0,2/W,-1));
  gl.uniform4fv(loc.rowY,row(1,-2/H,1));
  gl.uniform4fv(loc.rowZ,row(2,-1/span,middle/span));
  draw(frame,world,style);
  if(frame.machine) draw(frame.machine,world,style);
  if(frame.hardware) draw(frame.hardware,world,style);
  if(tool) draw(tool,world,style);
  for(const loc of attrs) gl.disableVertexAttribArray(loc);
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost()) throw Error('graphics');
 }
 function dispose() {
  for(const b of buffers.values()) gl.deleteBuffer(b);
  gl.deleteProgram(program);
 }
 return {paint,dispose};
}

/** @typedef {{model:object,mapping:{version?:number,table?:object,reference?:{pivot?:number[]}},machineId?:string,revision?:string}} Mounted */
/** @typedef {{machineId:string,revision:string,x:number,y:number,board:number,support?:number}} Placement */
export function createRouterScene({sim,toWork,fixtures,fail,custom=/** @type {Mounted|null} */(null),
 placement=/** @type {Placement|null} */(null)}) {
 const rotary=!!sim.indexed,config=sim.config;
 const noPivot=!!(rotary&&custom&&!custom.mapping.reference?.pivot);
 if(noPivot)custom=null;
 const {origin,modelSize:size,p}=sim.result;
 const bottom=rotary?0:stockBottom(size,p);
 const {holderLength}=sim.safety.tool(sim.currentParameters).mounted;
 const tableXY=custom?.mapping.version===3;
 const tableY=tableXY||custom?.mapping.version===2;
 const bed=custom?mountingSurface(custom.model,custom.mapping.table):null;
 const setup=custom&&!rotary?placeOnTable(bed,tableFootprint({size,p,origin,toWork,fixtures}),
  custom.machineId,custom.revision,placement):null;
 const {x,y,board,support=0}=setup?.value??{x:0,y:0,board:0};
 const {top:highest,radius}=sim.safety.bounds;
 const solids=rotary?sim.machineAttachment():[];
 const half=rotary?Math.max(config.length/2,...solids.flatMap(s=>[Math.abs(s.x0),Math.abs(s.x1)])):0;
 const radial=rotary?Math.max(Math.hypot(config.width,config.height)/2,
  ...solids.map(s=>s.part==='jaws'?Math.hypot(s.outer,s.halfWidth):Math.max(s.r0,s.r1))):0;
 // The illustrative router has an illustrative centre height. Never use it to validate an imported machine.
 const pivot=custom?.mapping.reference?.pivot??[0,0,radial+30];
 const position=router(rotary?{toWork:v=>sim.machinePoint(v),origin:{position:[0,0,0]},size:[0,0,0],bottom:0,
  deck:pivot[2],offset:pivot.slice(0,2),holderLength,tableY,tableXY,rotary:true}:
  {toWork,origin,size,bottom,deck:board+support,offset:[x,y],holderLength,tableY,tableXY});
 const sample=()=>rotary?{tip:toWork(sim.position,sim.result.origin),direction:[0,0,1],reach:sim.currentParameters.reach,
  diameter:sim.currentParameters.diameter,angle:sim.rotation*180/Math.PI}:readFrame(sim);
 const {world,neutral:piece}=position(sample());
 const frame=rotary?{...routerMesh({piece,size:[0,0,0],margins:[half,radial],bottom:-pivot[2],top:radial,
  fixtures:[],highest:Math.max(highest,sim.plan.safeZ+sim.safety.bounds.height),radius,custom,bed,board:0}),
  hardware:rotaryHardwareMesh(solids)}:
  routerMesh({piece,size,margins:stockMargins(p),bottom,top:p.top,fixtures,highest:highest+board+support,radius,custom,bed,board});
 // The viewport works in part coordinates. Re-express a stationary envelope
 // in that frame so the camera stays with the base, including when seeking.
 const envelope=tableY?frame.bounds.map(p=>point(piece,p)):null;
 const boundsAt=pose=>envelope?.map(p=>relative(pose.get('piece'),p))??frame.bounds;
 const contexts=new Map();
 const shapes=new Map();
 function dispose() {
  for(const [gl,ctx] of contexts) {
   gl.canvas.removeEventListener('webglcontextlost',lost);
   if(!gl.isContextLost()) ctx.dispose();
  }
  contexts.clear();
 }
 function lost() {
  dispose();
  fail('graphics');
 }
 function draw(gl,project,W,H,middle,span) {
  try {
   if(!contexts.has(gl)) {
    contexts.set(gl,createMachinePainter(gl));
    gl.canvas.addEventListener('webglcontextlost',lost);
   }
   contexts.get(gl).paint(scene,project,W,H,middle,span);
  } catch {
   dispose();
   fail('graphics');
  }
 }
 function update(show,style) {
  scene.world=position(sample()).world;
  scene.bounds=boundsAt(scene.world);
  const mounted=sim.safety.tool(sim.currentParameters).mounted;
  if(show&&!shapes.has(mounted)){
   const {parts,guide}=toolShape(mounted);
   shapes.set(mounted,stackMesh(parts,guide));
  }
  scene.tool=show?shapes.get(mounted):null;
  scene.style=style;
  return scene;
 }
 const scene={noPivot,unavailable:lost,placementIssue:setup?.issue||(setup?.overhang?'overhang':''),frame,world,bounds:boundsAt(world),draw,update,dispose,style:{},tool:null};
 return scene;
}
