import assert from 'node:assert/strict';
import {createRotaryHardware} from './dist/rotary-hardware.js';
import {rotaryFixtureSolids} from './dist/rotary-collisions.js';
import {indexedFrame} from './dist/rotary-simulation.js';
import {projectViewDirection} from './dist/view-cube.js';

const c={length:80,width:34,height:34,shape:'cylinder'};
const a={side:'x-',chuck:{diameter:60,length:25},jaws:{count:4,phase:0,depth:9,gripDiameter:34,width:9,height:16},
 tailstock:{diameter:38,length:28,tipLength:16,tipDiameter:20}};
const initial=structuredClone(a);
for(const absent of [undefined,{},null])assert.equal(createRotaryHardware(c,absent),null);
const make=(profile=a,part=null,stock=c)=>createRotaryHardware(stock,profile,part,rotaryFixtureSolids);
for(const side of ['x-','x+']){
 const {bounds,registration}=make({...a,side});
 const sign=side==='x-'?1:-1;
 assert.equal(Math.min(...bounds.map(p=>sign*p[0])),-65);
 assert.deepEqual(registration,[-65*sign,0,30*.87]);
 assert.equal(Math.max(...bounds.map(p=>sign*p[0])),84);
 assert.equal(Math.max(...bounds.map(p=>p[1])),Math.hypot(33,4.5));
 assert.equal(Math.min(...bounds.map(p=>p[2])),-Math.hypot(33,4.5));
}
// Exercise the same two canvas passes as the editor and the simulation.
// Keep projected paths and their colours so a hidden jaw drawn in front,
// a missing warning, or a degenerate end-on projection fails a test.
function context(){
 const shapes=[];
 let depth=0,path=[];
 const check=p=>{assert.ok(p.every(Number.isFinite));path.push(p);};
 return {
  shapes,balanced:()=>depth===0,
  save(){depth++;},restore(){depth--;},clip(){},setLineDash(){},beginPath(){path=[];},
  moveTo(...p){check(p);},lineTo(...p){check(p);},ellipse(...p){check(p);assert.ok(p[2]>=0&&p[3]>=0);},
  createLinearGradient(...p){assert.ok(p.every(Number.isFinite));return {stops:[],addColorStop(n,s){this.stops.push([n,s]);}};},
  fill(){const s=this.fillStyle;shapes.push({color:s?.stops?{stops:s.stops}:s,path});},stroke(){},closePath(){},
  roundRect(){},arc(){},fillText(){},measureText(){return {width:30};}
 };
}
function paint(hw,yaw,pitch,roll,rot,front){
 const ctx=context();
 hw.paint(ctx,p=>projectViewDirection(p,yaw,pitch,roll),rot,front);
 assert.ok(ctx.balanced());
 return ctx.shapes;
}
for(const shape of ['box','cylinder'])for(const side of ['x-','x+']){
 const hw=make({...a,side},'jaws',{...c,shape});
 for(const [yaw,pitch,roll] of [[0,0,0],[Math.PI/2,0,0],[-Math.PI/2,0,0],[0,Math.PI/2,0],[-.65,.8,.4]]){
  const frame=rot=>[false,true].flatMap(pass=>paint(hw,yaw,pitch,roll,rot,pass));
  assert.notDeepEqual(frame(-.8),frame(.35));
  assert.deepEqual(frame(0),frame(0));
 }
}
const jaws=make(a,'jaws');
const visible=front=>paint(jaws,0,0,0,0,front);
const redTop=visible(true).filter(s=>s.color==='#fa5e50');
assert.equal(redTop.length,1,'exactly one outer radial jaw face visible head-on');
assert.deepEqual(redTop[0].path.map(p=>p[0]),[-40,-31,-31,-40]);
assert.ok(redTop[0].path.every(p=>Math.abs(Math.abs(p[1])-4.5)<1e-7));
assert.ok(visible(false).some(s=>s.color==='#771c24'),'rear jaw painted behind blank');
for(const part of ['chuck','tailstock','tip']){
 const hw=make(a,part);
 const tinted=front=>paint(hw,-.65,.8,0,-.2,front).some(s=>s.color?.stops?.some(([,c])=>c==='#fc6353'));
 assert.equal(tinted(true),part!=='chuck');
 assert.equal(tinted(false),part==='chuck');
}
const tailOnly=make({side:'x-',tailstock:a.tailstock});
assert.deepEqual(paint(tailOnly,.6,.4,.2,-.9,false),paint(tailOnly,.6,.4,.2,.4,false),'the tailstock stays stationary');
const hw=make();
const view={model:{size:[80,34,34]},angle:0,setup:{originX:40,originY:17,originZValue:-17}};
function draw(rotation,stock,hardware=hw){
 const sim={config:c,result:{origin:{position:[40,17,-17]}},rotation,kind:'index',angle:rotation*180/Math.PI};
 const ctx=context(),calls=[];
 const renderer={draw(){calls.push('stock');}};
 const frame=indexedFrame(sim,view,renderer,{ctx,projectViewDirection,W:900,H:550,yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,stock,
  drawModel(){calls.push('mesh');},hardware:hardware&&{...hardware,paint(ctx,world,rot,pass){
   assert.equal(rot,rotation);
   calls.push(pass);hardware.paint(ctx,world,rot,pass);
  }}});
 assert.deepEqual(calls,hardware?[false,stock?'stock':'mesh',true]:[stock?'stock':'mesh']);
 assert.ok(ctx.balanced());
 return frame;
}
const frame=draw(0,true);
assert.deepEqual(draw(-.7,true),frame);
assert.deepEqual(draw(1.18,false),frame);
assert.ok(frame.scale<draw(0,false,null).scale);
assert.deepEqual(a,initial);
console.log('PASS: shared 3+1 fixture solids, camera bounds, hidden jaw, machine-side reversal, warning colours, fixed tailstock, rotating jaws and both model/stock passes.');
