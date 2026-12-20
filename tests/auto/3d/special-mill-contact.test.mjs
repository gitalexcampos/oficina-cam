import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,fromWork,gcodeLines,resolveOrigin} from '../../../src/cam/engine.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {createParallelGrid} from '../../../src/cam/3d/parallel-grid.js';
import {createParallelSurface} from '../../../src/cam/3d/parallel-kernel.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const base={operation:'parallel',flute:8,reach:20,step:.8,resolution:.5,feed:900,plunge:180,rpm:12000,
 safe:10,depth:2,allowance:.1,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',
 meshTolerance:.05,originRef:'custom',originX:.1234,originY:-.4321,originZ:'custom',originZValue:.3456,originAxis:'y+'};
const close=(actual,expected,error=1e-7)=>assert.ok(Math.abs(actual-expected)<=error,actual+' vs '+expected);
const slope=Math.tan(10*Math.PI/180);
// Independent cross-sections for mathematical reference and NC replay.
const tools=[
 {params:{...base,tool:'bull',diameter:4,cornerRadius:.6},core:1.4,radius:2,
  offset:d=>.6-Math.sqrt(Math.max(0,.36-Math.max(d-1.4,0)**2)),
  support:k=>1.4*k+.6*(Math.hypot(1,k)-1)},
 {params:{...base,tool:'tapered-flat',diameter:2,taperAngle:10},core:1,radius:1+8*slope,
  offset:d=>Math.max(0,d-1)/slope,
  support:k=>Math.max(k,k*(1+8*slope)-8)}
];
function plane(k){
 const z=-20*k;
 return {size:[20,8,Math.max(-z,10)],triangles:[[0,0,z,20,0,0,20,8,0],[0,0,z,20,8,0,0,8,z]]};
}
const wall={size:[20,8,10],triangles:[[10,0,-10,10,8,0,10,0,0],[10,0,-10,10,8,-10,10,8,0]]};

test('mixed stock replay includes cutting inserts but excludes the face-mill body',()=>{
 const model=plane(.3),grid={x0:0,y0:0,h:.1,nx:200,ny:80};
 const setup={...base,originX:0,originY:0,originZValue:0};
 const source=(tool,row)=>({result:{p:{...setup,...tool},origin:resolveOrigin(model.size,setup),modelSize:model.size,paths:[row]}});
 const flat=source({tool:'flat',diameter:2},[[1,.5,-1],[19,.5,-1]]);
 const inserts=source({operation:'face',tool:'face-mill',diameter:4,leadAngle:45,flute:2,
  bodyDiameter:12,bodyLength:4,shankDiameter:4},[[1,4,-.5],[19,4,-.5]]);
 const {heights}=createRestStock(model,setup,[flat,inserts],grid);
 close(heights[5*200+100],-1);
 close(heights[40*200+100],-.5);
 close(heights[62*200+100],-.5+.25+.1*Math.SQRT2/2+.004);
 close(heights[72*200+100],0);
});

for(const {params:p,core,radius,offset,support} of tools){
 test(p.tool+' · contact on slopes, vertical walls and STEP spherical caps',()=>{
  const oracle=createSurfaceOracle(wall,p),guard=p.allowance+.004;
  assert.equal(createParallelGrid(wall,p,.5,{},oracle.profile),null);
  assert.equal(createParallelSurface(wall,p,oracle.profile,null,()=>{}),null);
  for(const d of [0,core-.2,core,core+.2,radius]){
   close(oracle.height(10+d,4),guard-offset(d));
  }
  for(const k of [.2,1,7])close(createSurfaceOracle(plane(k),p).height(10,4),-10*k+guard+support(k));
  const cad={planarFacets:[],contacts:[{kind:'sphere',center:[10,4,-5],radius:5,rim:5}]};
  const cap=createSurfaceOracle(plane(1),p,undefined,cad);
  let expected=-Infinity;
  for(let i=0;i<=100000;i++){
   const r=5*i/100000,d=Math.abs(3-r);
   if(d<=radius)expected=Math.max(expected,Math.sqrt(25-r*r)-5-offset(d));
  }
  close(cap.height(13,4),guard+expected,.00003);
 });

 test(p.tool+' · continuous sweep catches narrow peaks between clear endpoints in both directions',()=>{
  const y=4+core+.1,model={size:[20,8,10],triangles:[[9,y,0,9,y,-10,9,y+.1,-10]]};
  const oracle=createSurfaceOracle(model,p),a=[1,4,-4],b=[19,4,-1];
  for(const [x,y,z] of [a,b])assert.ok(oracle.height(x,y)<z);
  let peak=-Infinity;
  for(let i=0;i<=200000;i++){
   const t=i/200000,d=Math.hypot(8-18*t,core+.1);
   if(d<=radius)peak=Math.max(peak,4-3*t-offset(d)+p.allowance+.004);
  }
  assert.ok(peak>1);
  for(const violation of [oracle.violation(a,b),oracle.violation(b,a)]){
   assert.ok(violation>=peak-1e-7);
   close(violation,peak,.00001);
  }
 });

 test(p.tool+' · angled 3D Parallel protects the slope after Mach3 coordinate rounding',()=>{
  const k=.25,model=plane(k),params={...p,parallelAngle:27},result=generate(model,params);
  const nc=ncMotionRecords(gcodeLines(result));
  let prev=fromWork(nc.start,result.origin),closeCuts=0;
  for(const [,x,y,z] of nc.moves){
   const next=fromWork([x,y,z],result.origin);
   for(let i=0;i<=10;i++){
    const t=i/10,u=prev[0]+t*(next[0]-prev[0]),v=prev[1]+t*(next[1]-prev[1]),tip=prev[2]+t*(next[2]-prev[2]);
    if(v<0||v>8||u<0||u>20)continue;
    const reach=p.tool==='bull'?core+.6*k/Math.hypot(1,k):core,d=Math.min(reach,20-u);
    const floor=k*(u+d-20)+p.allowance-offset(d);
    assert.ok(tip>=floor-1e-6,'the cutter must leave the requested allowance');
    if(tip<floor+p.meshTolerance)closeCuts++;
   }
   prev=next;
  }
  assert.ok(closeCuts>40,'the exported passes actually contact the slope');
 });

 test(p.tool+' · rest machining uses the physical flank, not a tip cylinder',()=>{
  const model=plane(.3),grid={x0:0,y0:0,h:.1,nx:200,ny:80};
  const params={...p,originX:0,originY:0,originZValue:0};
  const result={p:params,modelSize:model.size,origin:resolveOrigin(model.size,params),paths:[[[1,4,-2],[19,4,-2]]]};
  const stock=createRestStock(model,params,[{result}],grid);
  for(let j=40;j<72;j++){
   const d=(j+.5)*.1-4+.1*Math.SQRT2/2+.004;
   close(stock.heights[j*grid.nx+100],d>radius?0:Math.min(0,offset(d)-2));
  }
 });
}
