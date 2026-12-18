import assert from 'node:assert/strict';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {parallelFrame} from '../../../src/cam/3d/parallel-frame.js';
import {generate,gcode} from '../../../src/cam/engine.js';

// Compare the accelerated oracle to the original fallback in one runtime,
// including ties, row order, optional optimization budgets and witnesses.
function reference(fn){
 const prior=process.env.OFICINA_PARALLEL_JS;
 try{process.env.OFICINA_PARALLEL_JS='1';return fn();}
 finally{if(prior===undefined)delete process.env.OFICINA_PARALLEL_JS;else process.env.OFICINA_PARALLEL_JS=prior;}
}
let state=78521;
const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32);
const point=()=>[random()*32,random()*12,-random()*4];
const triangles=[];
for(let i=0;i<1050;i++){
 const [x,y,z]=point(),a=[x,y,z],b=[x+1,y,z-1];
 const c=i%13===0?[x,y,z-2]:[x+.1,y+random(),z+random()*.4];
 triangles.push([...a,...b,...c]);
}
triangles.push([0,2,-1,30,2,-1,30,2,-4],[0,0,-4,32,0,-4,32,12,-4],
 [0,0,-4,32,12,-4,0,12,-4],[1,3,-2,1,3,-2,1,3,-2],
 [0,4,-1,32,4+1e-10,-2,0,4,-4]);
const model={triangles,size:[34,14,5]};
const base={operation:'parallel',diameter:2,tool:'ball',flute:20,step:1,resolution:.5,
 feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.12,marginX:0,marginY:0,
 top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1};
const tools=['ball','flat','tapered-ball'];
const counts={parallel_row:0,parallel_query:0};
const Instance=WebAssembly.Instance;
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.parallel_query)return instance;
 const api={...instance.exports};
 for(const name of Object.keys(counts))api[name]=(...values)=>{
  counts[name]++;
  if(counts[name]===15)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});
try{
 for(const tool of tools){
  const p={...base,tool,taperAngle:4};
  const logs=[[],[]];
  const a=reference(()=>createSurfaceOracle(model,p,e=>logs[0].push(e)));
  const b=createSurfaceOracle(model,p,e=>logs[1].push(e));
  assert.deepEqual(logs[1],logs[0]);
  function compare(method,...args){
   const expected=a[method](...args),actual=b[method](...args);
   assert.deepEqual(actual,expected,JSON.stringify([tool,method,args]));
   assert.deepEqual(b.stats,a.stats);
  }
  for(const frame of [true,false,parallelFrame({parallelAngle:33}),parallelFrame({parallelAngle:180})]){
   for(const y of [-7,-1,0,1.125,2,3,4,8,15])compare('rowCertificates',frame,y);
  }
  for(let i=0;i<160;i++){
   const start=point(),end=point();
   compare('contact',start[0],start[1]);
   compare('violation',start,i%5?end:start,i%2===0);
  }
  for(const y of [0,1,2,3,4,5,15]){
   compare('contact',0,y);
   compare('violation',[0,y,-1],[30,y+1e-10,-2]);
   compare('violation',[0,y,-2],[30,y,-1],true);
  }
  for(const oracle of [a,b]){
   oracle.beginArcOptimization();
   oracle.stats.facetChecks+=15000000;
   assert.throws(()=>oracle.height(1,2),e=>e.code==='SURFACE_GEOMETRY_LIMIT');
   oracle.endArcOptimization();
  }
  compare('height',1,2);
 }
 const sample={size:[10,7,3],triangles:[[0,0,-3,10,0,0,10,7,0],[0,0,-3,10,7,0,0,7,-3]]};
 for(const tool of tools)for(const angle of [0,90,35]){
  const p={...base,tool,parallelAngle:angle,taperAngle:4,parallelMultiLayer:angle===35};
  const logs=[[],[]];
  const js=reference(()=>generate(sample,p,e=>logs[0].push(e)));
  const rust=generate(sample,p,e=>logs[1].push(e));
  assert.deepEqual(rust,js);assert.deepEqual(logs[1],logs[0]);
  assert.equal(gcode(rust,{postProcessor:'mach3'}),gcode(js,{postProcessor:'mach3'}));
 }
}finally{WebAssembly.Instance=Instance;}
assert.ok(counts.parallel_row>=108&&counts.parallel_query>=960);
console.log('PASS: parallel surface queries, witnesses, row certificates, paths, progress and Mach3',counts);
