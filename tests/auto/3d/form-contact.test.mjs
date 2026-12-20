import test from 'node:test';
import assert from 'node:assert/strict';
import {isMillCompatible,validateForm3D} from '../../../src/tools/cutter.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {createParallelSurface} from '../../../src/cam/3d/parallel-kernel.js';
import {createParallelGrid} from '../../../src/cam/3d/parallel-grid.js';
import {createParallelLoop,validatedParallelLoop} from '../../../src/cam/3d/parallel-loops.js';
import {generate,gcodeLines,fromWork} from '../../../src/cam/engine.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const close=(value,expected,tol=1e-7)=>assert.ok(Math.abs(value-expected)<tol,value+' vs '+expected);
const arc=Math.tan(Math.PI/8);
const form=(points,extra={})=>({tool:'form',diameter:2*Math.max(...points.map(p=>p.r)),flute:points.at(-1).z,
 shankDiameter:4,reach:15,operation:'parallel',allowance:.05,formProfile:{points,reference:'max',...extra}});
const ball=form([{r:0,z:0,bulge:arc},{r:2,z:2},{r:2,z:7}]);
const bull=form([{r:1,z:0,bulge:arc},{r:2,z:1},{r:2,z:7}]);
const cone=form([{r:.5,z:0},{r:2,z:3},{r:2,z:7}]);
const flat=form([{r:2,z:0},{r:2,z:7}]);
const plane=k=>({size:[18,12,Math.max(18*k,20)],triangles:[[0,0,-18*k,18,0,0,18,12,0],[0,0,-18*k,18,12,0,0,12,-18*k]]});

test('3D form contact rejects slope reversals, undercuts and unknown mounting dimensions',()=>{
 for(const op of ['parallel','zContour']){
  for(const p of [flat,bull,ball,cone])assert.equal(isMillCompatible(p,op),true);
  for(const p of [
   form([{r:0,z:0},{r:1,z:2},{r:2,z:3}]),
   form([{r:1,z:0,bulge:-arc},{r:2,z:1}]),
   form([{r:1,z:0},{r:1,z:1},{r:2,z:1},{r:2,z:3}]),
   form([{r:2,z:0},{r:1,z:2}],{allowUndercut:true}),
   form(flat.formProfile.points,{neck:{diameter:3,height:2}}),
   form(flat.formProfile.points,{bearing:{position:'upper',diameter:4,height:2}})
  ]){
   assert.equal(isMillCompatible(p,op),false);
   assert.throws(()=>validateForm3D(p),/convexo/);
   assert.equal(isMillCompatible(p,'trace'),true);
  }
  for(const p of [{...ball,reach:0},{...ball,reach:6},{...ball,shankDiameter:undefined},{...bull,diameter:4.1}]){
   assert.equal(isMillCompatible(p,op),false);
   assert.throws(()=>validateForm3D(p));
  }
 }
});

test('3D form contact equals analytic flat, fillet, cone and sphere on STL and STEP planes, including normal stock',()=>{
 for(const [p,support,peak] of [
  [flat,k=>2*k,0],[ball,k=>2*(Math.hypot(1,k)-1),2],[bull,k=>k+Math.hypot(1,k)-1,1],[cone,k=>Math.max(.5*k,2*k-3),3]
 ]){
  for(const shell of [0,.35])for(const k of [0,.03,.65,1.99,2,2.01,4,160]){
   const model=plane(k),expected=-9*k+support(k)+shell*(Math.hypot(1,k)-1)+p.allowance+.004;
   for(const fromCAD of [false,true]){
    const oracle=fromCAD
     ?createSurfaceOracle({...model,triangles:[]},p,undefined,{planarFacets:model.triangles,contacts:[]},shell)
     :createSurfaceOracle(model,p,undefined,undefined,shell);
    close(oracle.profile.radius,2+shell);
    close(oracle.profile.peakHeight,peak+shell);
    close(oracle.height(9,6),expected);
    assert.equal(createParallelSurface(model,p,oracle.profile,null,()=>{}),null);
    assert.equal(createParallelGrid(model,p,.5,{},oracle.profile),null);
   }
  }
 }
});

test('3D form contact sweeps the edge of a narrow wall even with both endpoints clear, in both directions',()=>{
 // Two exact tangent arcs, R1 then R3, with a 45° straight flank in between.
 const q=Math.SQRT1_2,b=Math.tan(Math.PI/16),r0=.5,r1=r0+q,r2=r1+.5,z1=1-q,z2=z1+.5,
  rc=r2-3*q,zc=z2+3*q,r3=rc+3;
 const p=form([{r:r0,z:0,bulge:b},{r:r1,z:z1},{r:r2,z:z2,bulge:b},{r:r3,z:zc},{r:r3,z:7}]);
 const offset=r=>r<=r0?0:r<=r1?1-Math.sqrt(1-(r-r0)**2):r<=r2?z1+(r-r1):zc-Math.sqrt(Math.max(0,9-(r-rc)**2));
 const meridian=validateForm3D(p);
 for(let i=0;i<=100;i++)close(meridian.offset(i*r3/100),offset(i*r3/100));
 for(const k of [.05,.6,1.1,3,40]){
  const r=(k<1?r0:rc)+(k<1?1:3)*k/Math.hypot(1,k);
  close(meridian.supportRadius(k),r);
  close(meridian.contactSlope(r),k);
 }
 for(const gap of [.3,r1-.05,r1+.1,r2-.05,r2+.05,r3-.001]){
  const y=3+gap,model={size:[22,8,20],triangles:[[11,y,0,11,y,-20,11,y+.2,-20]]};
  const oracle=createSurfaceOracle(model,p),a=[1,3,-9],end=[21,3,-4];
  for(const [x,y,z] of [a,end])assert.ok(oracle.height(x,y)<z);
  let peak=-Infinity;
  for(let i=0;i<=100000;i++){
   const t=i/100000,d=Math.hypot(10-20*t,gap);
   if(d<=r3)peak=Math.max(peak,9-5*t-offset(d)+p.allowance+.004);
  }
  assert.ok(peak>0);
  for(const v of [oracle.violation(a,end),oracle.violation(end,a)]){
   assert.ok(v>=peak-1e-7);
   close(v,peak,.00001);
  }
 }
});

test('3D form contact protects the outer footprint of an expanded STEP cylinder and wall',()=>{
 const wall={size:[20,8,15],triangles:[[10,0,0,10,8,0,10,0,-15]]},shell=.4;
 const cad={contacts:[{kind:'cylinder',center:[5,4,0],top:0,radius:5}],planarFacets:[]};
 const full=createSurfaceOracle(wall,bull,undefined,undefined,shell);
 const curved=createSurfaceOracle({...wall,triangles:[]},bull,undefined,cad,shell);
 for(const oracle of [full,curved]){
  const d=2.3;
  close(oracle.height(10+d,4),bull.allowance+.004-(1+shell-Math.sqrt((1+shell)**2-(d-1)**2)));
  assert.ok(oracle.violation([12.3,4,0],[12.3,4,-2])>1);
  assert.ok(oracle.violation([12.41,4,0],[12.41,4,-2])<0);
 }
});

test('3D form contact matches the ball/bull reference on rounded G1 cuts, entries and retracts without turn arcs',()=>{
 const k=.24,model={...plane(k),size:[18,12,18*k]};
 for(const [tool,native] of [[ball,{tool:'ball'}],[bull,{tool:'bull',cornerRadius:1}]]){
  for(const parallelAngle of [0,31]){
   const p={...tool,parallelAngle,zPrecleared:true,step:.8,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,depth:2,
    marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.05,
    originRef:'custom',originX:.1234,originY:-.4321,originZ:'custom',originZValue:.3456,originAxis:'y+'};
   assert.throws(()=>generate(model,{...p,smoothPath:true}),/suaviza/);
   const result=generate(model,p),lines=[...gcodeLines(result)];
   assert.equal(result.pathArcs,undefined);
   assert.ok(!lines.some(s=>/^G0?[23]\s/.test(s)));
   assert.equal(createParallelLoop(result,1,()=>true),null);
   assert.equal(validatedParallelLoop(result,1),null);
   const reference=createSurfaceOracle(model,{...p,...native});
   const nc=ncMotionRecords(lines);
   let prev=fromWork(nc.start,result.origin),closePasses=0;
   for(const [,x,y,z] of nc.moves){
    const point=fromWork([x,y,z],result.origin);
    assert.ok(reference.violation(prev,point)<.00001);
    if(point[2]-reference.height(point[0],point[1])<p.meshTolerance)closePasses++;
    prev=point;
   }
   assert.ok(closePasses>10);
  }
 }
});
