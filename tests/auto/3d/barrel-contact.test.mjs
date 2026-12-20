import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultBarrelTools} from '../../../src/tools/tool-library.js';
import {generate,gcodeLines,fromWork,resolveOrigin} from '../../../src/cam/engine.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {createParallelSurface} from '../../../src/cam/3d/parallel-kernel.js';
import {createParallelGrid} from '../../../src/cam/3d/parallel-grid.js';
import {createParallelLoop,validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const p={...defaultBarrelTools()[0],operation:'parallel',zPrecleared:true,step:.8,resolution:.5,allowance:.1,safe:6,
 depth:1,top:0,marginX:0,marginY:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.04,
 originRef:'custom',originX:.1234,originY:-.4321,originZ:'custom',originZValue:.3456,originAxis:'y+'};
const guard=p.allowance+.004;
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
// Independent reference for the two tangent circles of the catalog cutter.
// Their centers, in r,z, are (2,2) and (-45,2+sqrt(95)).
const peak=2+Math.sqrt(95),join=2+2*47/48;
const height=d=>d<=2?0:d<=join?2-Math.sqrt(4-(d-2)**2):peak-Math.sqrt(Math.max(0,2500-(d+45)**2));
const support=k=>k<47/Math.sqrt(95)?2*k+2*Math.hypot(1,k)-2:50*Math.hypot(1,k)-45*k-peak;
const plane=k=>({size:[20,8,Math.max(20*k,20)],triangles:[[0,0,-20*k,20,0,0,20,8,0],[0,0,-20*k,20,8,0,0,8,-20*k]]});

test('Barrel · exact planar support on the flat, tip fillet and side arc, including STEP facets',()=>{
 for(const k of [0,.4,47/Math.sqrt(95),6,12,50]){
  const model=plane(k),oracle=createSurfaceOracle(model,p);
  const step=createSurfaceOracle({...model,triangles:[]},p,undefined,{contacts:[],planarFacets:model.triangles});
  for(const o of [oracle,step]){
   close(o.height(10,4),-10*k+guard+support(k));
   if(k>5)assert.ok(o.contact(10,4).witness[0]>10+join);
   assert.equal(createParallelSurface(model,p,o.profile,null,()=>{}),null);
   assert.equal(createParallelGrid(model,p,.5,{},o.profile),null);
  }
 }
});

test('Barrel · vertical surface and true STEP cylinder and sphere use the full side profile',()=>{
 const wall={size:[20,8,20],triangles:[[10,0,-20,10,8,0,10,0,0],[10,0,-20,10,8,-20,10,8,0]]};
 const facets=createSurfaceOracle(wall,p);
 const step=face=>createSurfaceOracle({...wall,triangles:[]},p,undefined,{contacts:[face],planarFacets:[]});
 const cylinder=step({kind:'cylinder',center:[5,4,0],top:0,radius:5});
 for(const d of [0,1,2,3,join,4,4.6,4.999,5]){
  for(const oracle of [facets,cylinder])close(oracle.height(10+d,4),guard-height(d));
 }
 const sphere=step({kind:'sphere',center:[5,4,-5],radius:5,rim:5});
 for(const d of [3,8,9.95]){
  let max=-Infinity;
  for(let i=0;i<=100000;i++){
   const r=5*i/100000,x=Math.abs(d-r);
   if(x<=5)max=Math.max(max,Math.sqrt(25-r*r)-5-height(x));
  }
  close(sphere.height(5+d,4),max+guard,.00003);
 }
});

test('Barrel · swept ramp catches a narrow peak on either radius in both directions',()=>{
 for(const radial of [2.2,join-.002,4.45,4.999]){
  const y=3+radial,model={size:[24,9,20],triangles:[[12,y,0,12,y,-20,12,y+.1,-20]]};
  const oracle=createSurfaceOracle(model,p),a=[2,3,-16],b=[22,3,-9];
  for(const [x,y,z] of [a,b])assert.ok(oracle.height(x,y)<z);
  let max=-Infinity;
  for(let i=0;i<=200000;i++){
   const t=i/200000,d=Math.hypot(10-20*t,radial);
   if(d<=5)max=Math.max(max,16-7*t-height(d)+guard);
  }
  assert.ok(max>0);
  for(const v of [oracle.violation(a,b),oracle.violation(b,a)]){
   assert.ok(v>=max-1e-7);
   close(v,max,.00001);
  }
 }
});

test('Barrel · oblique Parallel preserves stock to leave on exported Mach3 moves',()=>{
 const k=.35,model=plane(k),result=generate(model,{...p,parallelAngle:27});
 const nc=ncMotionRecords(gcodeLines(result));
 let prev=fromWork(nc.start,result.origin),contact=0;
 for(const [,x,y,z] of nc.moves){
  const next=fromWork([x,y,z],result.origin);
  for(let i=0;i<=10;i++){
   const t=i/10,u=prev[0]+t*(next[0]-prev[0]),v=prev[1]+t*(next[1]-prev[1]),tip=prev[2]+t*(next[2]-prev[2]);
   if(v<0||v>8||u<0||u>20)continue;
   const d=Math.min(2+2*k/Math.hypot(1,k),20-u),floor=k*(u+d-20)-height(d)+p.allowance;
   assert.ok(tip>=floor-1e-6);
   if(tip<floor+p.meshTolerance)contact++;
  }
  prev=next;
 }
 assert.ok(contact>40);
});

test('Barrel · a steep STEP plane finishes on the R50 flank after Mach3 export',()=>{
 const strip=(x0,x1,a,b)=>[[x0,0,a,x1,0,b,x1,8,b],[x0,0,a,x1,8,b,x0,8,a]];
 const model={size:[22,8,14],triangles:strip(0,22,-14,-14)};
 const cad={contacts:[],planarFacets:[...strip(10,12,-14,0),...strip(12,22,0,0)]};
 const params={...p,step:.4,originAxis:'x+',parallelAngle:90};
 const result=generate(model,params,undefined,{parallelCAD:cad});
 const nc=ncMotionRecords(gcodeLines(result));
 let prev=fromWork(nc.start,result.origin),contact=0;
 const oracle=createSurfaceOracle(model,params,undefined,cad);
 for(const [,x,y,z] of nc.moves){
  const next=fromWork([x,y,z],result.origin);
  assert.ok(oracle.violation(prev,next)<=.004001);
  // Between these X values the R50 tangent lies strictly inside the
  // 2 mm-wide incline, above the flat bottom and below the upper rim.
  if(next[0]>6.3&&next[0]<7.45&&next[1]>=0&&next[1]<=8){
   const floor=(next[0]-12)*7+support(7)+p.allowance;
   assert.ok(next[2]>=floor-1e-6);
   if(next[2]<floor+p.meshTolerance)contact++;
  }
  prev=next;
 }
 assert.ok(contact>=2,'the side arc must actually finish the steep wall');
});

test('Barrel · old turn certificates cannot be reused for a different tool profile',()=>{
 const params={...p,parallelAngle:0,originAxis:'x+'};
 const origin=resolveOrigin([20,8,20],params);
 const result={p:params,origin,modelSize:[20,8,20],limits:{enabled:false,stockTop:0,top:0,bottom:-20},
  paths:[[[2,4,-3],[8,4,-3]],[[8,4.8,-3],[2,4.8,-3]]]};
 result.pathSmoothLinks=[null,createParallelLoop(result,1,()=>true)];
 assert.ok(validatedParallelLoop(result,1));
 for(const key of ['cornerRadius','barrelRadius','tipDiameter']){
  assert.equal(validatedParallelLoop({...result,p:{...params,[key]:params[key]-.1}},1),null);
 }
});
