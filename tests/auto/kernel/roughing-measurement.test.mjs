// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {plane,probe} from '../../../benchmarks/reference/engagement.mjs';
import {measure} from '../../../benchmarks/reference/measure.mjs';
import {referenceCase} from '../../helpers/cam-reference.mjs';
import {grid,sweep} from '../../../benchmarks/reference/geometry.mjs';
import {outline} from '../../../benchmarks/reference/outlines.mjs';
import {significance} from '../../../benchmarks/reference/significance.mjs';
import published from '../../../benchmarks/reference/baseline.json' with {type:'json'};
import limits from '../../../benchmarks/reference/limits.json' with {type:'json'};
import {layerPlan,planesFor,reachableStock,sectionHeight} from '../../../benchmarks/reference/reachable.mjs';
import {compare,strictPolicy} from '../../../benchmarks/reference/rules.mjs';
import {markdown} from '../../../benchmarks/reference/report.mjs';

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);
const box=(x,y,u,v)=>[{x,y},{x:u,y},{x:u,y:v},{x,y:v}];
const line=(a,b)=>({a,b,run:Math.hypot(b[0]-a[0],b[1]-a[1])});

test('a retired wall defect is historical only for the exact published NC and a conforming successor',()=>{
 const id='islands-b',release=published.cases[id],policy=strictPolicy(limits);
 const before={...release,operations:release.operations.map(op=>({...op,nx:1,x0:0,y0:0,field:[0],load:[0]}))};
 const after=structuredClone(before);
 after.operations[0].metrics.filmThickness=.01;
 const check=(a,b)=>compare(id,a,b,policy).operations[0].rows.find(row=>row.key==='filmThickness');
 assert.equal(check(before,after).result,'better');
 assert.equal(check(before,after).beforeViolation,'known defect');
 assert.equal(check({...before,ncHash:'changed'},after).result,'failed');
 assert.equal(check(before,before).result,'failed');
 assert.equal(check(after,before).afterViolation,'unregistered violation');
 const changed=structuredClone(before);
 changed.operations[0].metrics.filmThickness+=.001;
 assert.equal(check(changed,after).result,'failed');
});

test('semicircle contact and projected ae on a straight pass at any orientation',()=>{
 for(const angle of [0,.4,1.7,Math.PI]){
  const point=(u,v)=>[12+u*Math.cos(angle)-v*Math.sin(angle),12+u*Math.sin(angle)+v*Math.cos(angle),-1];
  const tool=plane(24,24,2);
  const move=line(point(-1,0),point(1,0));
  probe(move,2,tool.solid,(_,a,w)=>{
   close(a,180);
   close(w,4);
  });
  tool.add(line(point(-6,-1),point(6,-1)));
  let measured=0;
  probe(move,2,tool.solid,(_,a,w,mm)=>{
   close(a,60);
   close(w,1);
   measured+=mm;
  });
  close(measured,2);
  tool.add(move);
  probe(move,2,tool.solid,(_,a,w)=>{
   close(a,0);
   close(w,0);
  });
 }
});

test('90 degree inside corner and two separated contacts do not fill the gap',()=>{
 const m=line([0,0,-1],[.01,0,-1]);
 // At the end, stock x>=1.01 or y>=1 covers [-60,90] degrees.
 for(const [solid,degrees,width] of [
  [(x,y)=>x>=1.01||y>=1,150,2+Math.sqrt(3)],
  [(x,y)=>Math.abs(y)>=1,120,2]
 ]){
  probe(m,2,solid,([x],a,w)=>{
   if(x!==.01)return;
   close(a,degrees);
   close(w,width);
  });
 }
});

test('reachable corner, narrow neck, open mouth and stepped floor without an NC',()=>{
 const p={top:0,marginX:0,marginY:0,diameter:4,depth:2,allowance:0,operation:'contours2d'};
 const model={size:[24,16,6]};
 const stock=grid(model,p);
 const regions=[{outer:box(0,0,15,10),islands:[],z:-2,open:[3]},
  {outer:box(2,2,12,8),islands:[],z:-5},{outer:box(16,0,19,12),islands:[],z:-5}];
 const values=reachableStock(stock,{model,p,drawing:{regions}});
 const index=(x,y)=>8*x+8*y*stock.nx;
 close(values.reachable[index(0,0)],-2);
 close(values.reachable[index(14,0)],0);
 close(values.reachable[index(7,5)],-5);
 close(values.reachable[index(17,5)],0);
 close(values.nominal[index(17,5)],-5);
 assert.deepEqual(planesFor({...p,operation:'adaptive3d',allowance:.2},-5),[-2,-4,-4.798]);
 const section=[[0,0],[10,10]];
 close(sectionHeight(section,2,false)(5),7);
 close(sectionHeight(section,2,true)(5),3+2*Math.SQRT2);
});

test('layer gaps count omitted cuts, not exact Z matches, and the shelf follows a complete plan',()=>{
 const p={top:0,marginX:0,marginY:0,diameter:2,depth:2,allowance:0,operation:'contours2d'};
 const model={size:[24,16,6]};
 const stock=grid(model,p);
 const moves=zs=>zs.map(z=>line([1,1,z],[2,1,z]));
 const check=zs=>layerPlan(p,-5,moves(zs));
 assert.equal(check([-1.7,-3.4,-5]).missing,0);
 assert.equal(check([-2,-4,-5]).missing,0);
 assert.equal(check([-2,-4]).missing,1);
 assert.equal(check([-2,-4.001,-5]).missing,1);
 assert.equal(check([-4,-5]).missing,1);
 assert.equal(check([]).missing,3);
 const regions=[{outer:box(0,0,22,14),islands:[],z:-2},{outer:box(5,3,15,10),islands:[],z:-5}];
 const sample=zs=>reachableStock(stock,{model,p,drawing:{regions}},moves(zs)).reachable;
 const index=(x,y)=>8*x+8*y*stock.nx;
 close(sample([-1.7,-3.4,-5])[index(2,4)],-1.7);
 close(sample([-1.7,-3.4])[index(9,6)],-5);
});

test('dimensional significance scales with closed edges, islands, depth and reachable area',()=>{
 const input={model:{size:[10,8,6]},p:{top:0},
  drawing:{regions:[{outer:box(0,0,10,8),open:[1,3],islands:[box(2,2,4,4),{x:7,y:4,r:1}]}]}};
 const thresholds=significance(input,-5,60);
 close(thresholds.height,.01);
 close(thresholds.filmThickness,.01);
 close(thresholds.area,(28+2*Math.PI)*.01);
 close(thresholds.volume,thresholds.area*5);
 close(thresholds.coverage,100*thresholds.area/60);
});

test('one significance budget against the previous path and the published release, never for safety or allowance',async()=>{
 const id='through-a',policy=strictPolicy(limits),input=await referenceCase(id);
 const original=published.cases[id].operations[0].metrics;
 const thresholds=significance(input,-2.8,original.reachableArea);
 const run=(patch={},width=.11)=>({operations:[{operation:'adaptive2d',thresholds,locations:{},field:[0],load:[0],
  profile:[[3,6.2,width,-2.8]],nx:1,x0:0,y0:0,metrics:{...original,...patch}}]});
 const check=(a,b)=>compare(id,a,b,policy);
 const failure=(a,b,key)=>{
  const result=check(a,b);
  assert.equal(result.result,'failed');
  assert.ok(result.operations[0].rows.some(r=>r.key===key&&r.result==='failed'),key);
 };
 for(const [key,value] of Object.entries(thresholds)){
  const delta=(key==='coverage'?-1:1)*value;
  const path=n=>run({[key]:original[key]+n*delta});
  assert.equal(check(path(0),path(1)).result,'same',key);
  failure(path(.6),path(1.2),key);
 }
 assert.equal(check(run(),run({},.119)).result,'same');
 failure(run(),run({},.121),'local residual');
 failure(run({},0),run({},.101),'local residual');
 failure(run(),run({allowanceLoss:.101}),'allowanceLoss');
 failure(run(),run({wall:.000001}),'wall');
 failure(run(),run({overload:.001}),'overload');
});

test('helical wall and round island extrema between endpoints',()=>{
 const wall=outline({outer:box(0,0,16,12),islands:[{x:8,y:6,r:1}]});
 const arc={a:[4,4,0],b:[12,4,-2],run:4*Math.PI,start:Math.PI,center:[8,4],sign:1,sweep:Math.PI,radius:4};
 close(wall.closest(arc).d,0);
 close(wall.closest(line([4,4,-1],[12,4,-1])).d,1);
 close(sweep(arc,{tool:'flat'},1)(8,0),-1-4*Math.asin(.125)/Math.PI);
 assert.throws(()=>sweep(arc,{tool:'ball'},2),/ball helix/);
});

test('a stay-down transfer through fresh stock is a safety violation even at cutting feed',async()=>{
 for(const id of ['through-a','blind-a']){
  const input=await referenceCase(id);
  const nc='G21 G17 G90 G94 G40 G49 G80\nG0 X-3 Y10 Z10\nG1 Z-1 F300\nX12 F1200\nG0 Z10\nM30';
  function* stream(){
   yield {a:[-3,10,10],b:[-3,10,-1],kind:'plunge',feed:300};
   yield {a:[-3,10,-1],b:[12,10,-1],kind:'cut',feed:1200,link:true};
   yield {a:[12,10,-1],b:[12,10,10],kind:'rapid',feed:3000};
  }
  const rules={height:.1,operations:[{}]};
  const measured={operations:measure(id,input,nc,rules,stream())};
  const policy=strictPolicy({warnPercent:1,timePercent:5,cases:{[id]:rules}});
  const report=compare(id,measured,measured,policy);
  const row=report.operations[0].rows.find(r=>r.key==='linkContact');
  assert.equal(row.group,'safety');
  assert.equal(row.result,'failed');
  close(row.after,1);
  assert.deepEqual(row.location,[.0625,8.0625,-1]);
 }
});

test('new limits, absolute safety, and a single half-degree bin versus a real overload',()=>{
 const op={contactMax:60,noise:{contactMax:.5},known:{height:.3}};
 const policy=strictPolicy({warnPercent:1,timePercent:5,cases:{trial:{quick:true,height:.1,operations:[op]}}},
  {warnPercent:1,timePercent:5,cases:{}});
 const run=(peak,wall=0)=>({operations:[{operation:'adaptive2d',metrics:{contactMax:peak,wall,height:.3},
  field:[.3],locations:{},nx:1,x0:0,y0:0}]});
 const check=(peak,wall=0)=>compare('trial',run(60),run(peak,wall),policy);
 assert.equal(check(60.5).result,'same');
 assert.equal(check(61).result,'failed');
 assert.equal(check(60,.000001).result,'failed');
 assert.match(markdown({mode:'quick',cases:[check(60)]}),/NEW .*no base limits.*height/);
});
