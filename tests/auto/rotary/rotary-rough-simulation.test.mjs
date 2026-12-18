import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {indexedFrame} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation,createCylindricalPreview} from '../../../src/cam/rotary/rotary-trace-simulation.js';

const kit={createRotaryVolume,indexedFrame},engine={cutterProfile};
const config={shape:'cylinder',width:12,height:12,length:24,reverse:false,clearance:3};
const R=config.width/2,rad=Math.PI/180;
const pass=(x,z,back=false)=>[[x,z,back?710:350],[x,z,back?350:710]];
function op(tool,diameter,paths,roughing=true,useRest=false){
 const rotaryFinish={mode:'model',strategy:'circular',roughing,useRest};
 return {result:{p:{operation:'parallel',tool,diameter,flute:7,rotaryFinish},paths}};
}
// Synthetic post blocks use absolute tip heights and unwrapped angles.
// Keep the angular moves long so one block can span hundreds of frames.
function job(operations,reverse=false){
 const moves=[],safeZ=10;
 let duration=0,a=[0,0,safeZ,0];
 for(const [operationIndex,{result:{paths}}] of operations.entries()){
  for(const [pathIndex,path] of paths.entries()){
   function add(kind,b,time=1){
    moves.push({kind,a,b,start:duration,end:duration+=time,rampSeconds:time*.2,operationIndex,pathIndex});
    a=b;
   }
   const point=([x,z,t])=>[x,0,z,reverse?-t:t];
   const [x,,z,t]=point(path[0]);
   add('dwell',a);
   add('rapid',[x,0,safeZ,a[3]]);
   add('index',[x,0,safeZ,t]);
   add('plunge',[x,0,z,t]);
   for(const p of path.slice(1))add('cut',point(p),5);
   add('rapid',[a[0],0,safeZ,a[3]]);
  }
 }
 return {rotaryNC:{operations,moves,duration,safeZ,config:{...config,reverse},rotaryFinish:true}};
}
function make(ops,reverse=false){
 const source=job(ops,reverse);
 return createCylindricalSimulation(source,source.rotaryNC.config,{quality:'finish'},kit,engine);
}
function seek(sim,time=sim.plan.duration,budget=5000){
 let n=0;
 while(!sim.advance(time,budget,500))assert(++n<10000);
 assert(Math.abs(time-sim.time)<1e-7);
 assert(Math.abs(sim.removedByOperation.reduce((sum,v)=>sum+v,0)-sim.stock.removed)<1e-8);
}
const hash=sim=>createHash('sha256').update(sim.stock.cells).digest('hex');
function visit(sim,probe){
 const s=sim.stock;
 let count=0;
 for(let k=0;k<s.nz;k++)for(let j=0;j<s.ny;j++){
  const y=s.y0+(j+.5)*s.dy,z=s.z0+(k+.5)*s.dz,d=Math.hypot(y,z);
  if(d>R)continue;
  for(let i=0;i<s.nx;i++){
   const x=s.x0+(i+.5)*s.dx,inside=!!s.cells[i+s.nx*(j+s.ny*k)];
   if(!inside)count++;
   probe(x,y,z,d,inside);
  }
 }
 assert(Math.abs(count*s.dx*s.dy*s.dz-s.removed)<1e-8);
}

// A ramping flat end reaches its earliest axial contact at the leading
// edge of the full disk. This is distinct from the tangent ball envelope.
const ramp=[[-6,2.05,0],[6,5.15,0]];
const slope=make([op('flat',3,[ramp])]);
seek(slope);
visit(slope,(x,y,z,d,inside)=>{
 const e=Math.sqrt(Math.max(0,2.25-y*y)),u=Math.max(-6,x-e);
 const hit=Math.abs(y)<=1.5&&u<=Math.min(6,x+e)&&z>=2.05+3.1*(u+6)/12;
 if(inside===hit)assert.fail('flat XZ sweep at '+[x,y,z]);
});
const backward=make([op('flat',3,[[...ramp].reverse()])]);
seek(backward);
assert.equal(hash(slope),hash(backward));

// Machine three layers, re-rough with a narrower tool, switch to a ball,
// then repeat the finishing pass. A duplicate cut must remove zero volume.
const layers=[5.2,4.7,4.1].flatMap(z=>[pass(-1.5,z),pass(1.5,z,true)]);
const rough=op('flat',3,layers);
const rest=op('flat',1.5,[pass(0,3.3)],true,true);
const finish=op('ball',3,[pass(0,2.8,true)],false,true);
const ops=[rough,rest,finish,finish];
const sim=make(ops),totals=sim.removedByOperation;
assert(Array.isArray(totals));
assert.deepEqual(totals,[0,0,0,0]);
const boundary=sim.plan.groups.map(g=>g.end);
seek(sim,sim.groupTime(0));assert.equal(sim.stock.removed,0);
let last=0;
for(const m of sim.source.rotaryNC.moves){
 if(m.kind!=='cut'||m.operationIndex!==0)continue;
 seek(sim,m.end);
 assert(totals[0]>last);last=totals[0];
}
seek(sim,sim.groupTime(1));
assert.equal(totals[0],sim.stock.removed);
assert.equal(totals[1],0);
const afterRough=hash(sim);
const allowance=sim.stock.effectiveSpacing/8;
visit(sim,(x,y,z,d,inside)=>{
 if(Math.abs(x)>3)return assert(inside);
 if(Math.abs(d-4.1)>allowance)assert.equal(inside,d<4.1);
});
assert(Math.abs(totals[0]-Math.PI*(R*R-4.1**2)*6)<3);
seek(sim,boundary[1]);
assert(totals[1]>0&&totals[0]===last&&totals[2]===0);
const afterRest=hash(sim);
seek(sim,boundary[2]);
assert(totals[2]>0);
const final=hash(sim);
seek(sim);
assert.equal(hash(sim),final);
assert.equal(totals[3],0);
const expected=totals.slice();
visit(sim,(x,y,z,d,inside)=>{
 const a=Math.abs(x);
 let height=a<3?4.1:R;
 if(a<.75)height=Math.min(height,3.3);
 if(a<1.5)height=Math.min(height,2.8+1.5-Math.sqrt(2.25-a*a));
 if(Math.abs(d-height)>allowance)assert.equal(inside,d<height);
});
seek(sim,boundary[1],1);assert.equal(hash(sim),afterRest);
seek(sim,boundary[0],1);assert.equal(hash(sim),afterRough);
sim.reset();
assert.deepEqual(totals,[0,0,0,0]);
assert.equal(sim.stock.removed,0);
for(let t=0;t<sim.plan.duration;t+=.1171)seek(sim,t,2);
seek(sim);
assert.equal(hash(sim),final);
assert.deepEqual(totals,expected);
const mirrored=make(ops,true);
seek(mirrored);
assert.equal(hash(mirrored),final);
assert.deepEqual(mirrored.removedByOperation,expected);

// A rotating flat tool with simultaneous X, Z and A: verify arbitrary
// voxel centres against dense independent stations along the actual helix.
const path=[[-6,5.5,-20],[6,3.1,740]];
const spiral=make([op('flat',3,[path])]);
seek(spiral);
const stations=Array.from({length:4801},(_,i)=>{
 const t=i/4800,a=(-20+760*t)*rad;
 return [-6+12*t,5.5-2.4*t,Math.cos(a),Math.sin(a)];
});
let seed=1837,checked=0,removed=0;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
const s=spiral.stock;
for(let i=0;i<2200;i++){
 const ix=Math.floor(random()*s.nx),iy=Math.floor(random()*s.ny),iz=Math.floor(random()*s.nz);
 const x=s.x0+(ix+.5)*s.dx,y=s.y0+(iy+.5)*s.dy,z=s.z0+(iz+.5)*s.dz;
 if(Math.hypot(y,z)>R)continue;
 let best=Infinity;
 for(const [X,Z,c,sn] of stations){
  const gap=Math.max(Math.sqrt((x-X)**2+(y*c-z*sn)**2)-1.5,Z-y*sn-z*c);
  best=Math.min(best,gap);
 }
 if(Math.abs(best)<allowance+.011)continue;
 const inside=!!s.cells[ix+s.nx*(iy+s.ny*iz)];
 assert.equal(inside,best>0,'flat spiral at '+[x,y,z]);
 checked++;if(!inside)removed++;
}
assert(checked>1500&&removed>70);

// The cumulative preview must still show the flat shoulder outside the
// ball groove. A new operation never reconstitutes previously cut stock.
const model=createCylindricalPreview(job(ops),config,kit,engine).view.model;
function at(mesh,x){
 let error=Infinity,h;
 for(const triangle of mesh.triangles){
  for(let j=0;j<9;j+=3){
   const [u,v,w]=triangle.slice(j,j+3);
   if(Math.abs(v)>1e-7||w<=0||Math.abs(u-x)>=error)continue;
   h=w;error=Math.abs(u-x);
  }
 }
 return h;
}
assert(Math.abs(at(model,0)-2.8)<.04);
assert(Math.abs(at(model,2.45)-4.1)<.04);
assert.equal(at(model,4.5),R);

// The stock accounting is also shared with the existing Trace sweeper.
// This synthetic final cut lies on a separate full-diameter band.
const v={operation:'trace',tool:'vbit',vAngle:90,diameter:5,tipDiameter:.2,flute:7,cylinderTrace:{diameter:12,length:24}};
const trace={result:{p:v,paths:[[[6,5,0],[10,5,0]]]}};
const mixed=make([...ops,trace]);
seek(mixed);
assert.deepEqual(mixed.removedByOperation.slice(0,4),expected);
assert(mixed.removedByOperation[4]>3);
assert(Math.abs(at(mixed.view.model,8)-5)<.03);
seek(mixed,boundary[3]);assert.equal(hash(mixed),final);
assert.equal(mixed.removedByOperation[4],0);
console.log('PASS: accumulated rotary stock, flat ramp, '+checked+' XZA helix probes, replay, mirrored drive, mixed tool preview, per-operation mm³ '+expected.join(', '));
