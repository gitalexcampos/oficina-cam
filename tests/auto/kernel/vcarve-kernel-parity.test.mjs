import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,gcode} from '../../../src/cam/engine.js';
import {vcarveTopology,vcarveRegions,estimateVCarveWork} from '../../../src/cam/2d/vector-vcarve.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {simulationTimingSummary} from '../../../src/simulation/simulation.js';

const keys=['OFICINA_VCARVE_JS','OFICINA_CAM_CORE_JS'],original=keys.map(key=>process.env[key]);
const Instance=WebAssembly.Instance;
const counts={vcarve_load:0,vcarve_topology:0,vcarve_near:0,vcarve_sample:0,
 vcarve_safe:0,vcarve_begin_map:0,vcarve_paint:0,vcarve_spans:0,vcarve_output:0};
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.vcarve_sample)return instance;
 const api={...instance.exports};
 for(const key in counts)api[key]=(...values)=>{
  // Force a detached sample or span view part-way through a calculation.
  if(++counts[key]===3)api.memory.grow(1);
  return instance.exports[key](...values);
 };
 return {exports:api};
}});
function compare(run){
 const before={...counts};
 process.env.OFICINA_VCARVE_JS='1';
 const expected=run();
 assert.deepEqual(counts,before);
 delete process.env.OFICINA_VCARVE_JS;
 const actual=run();
 assert.deepEqual(actual,expected);
 assert(counts.vcarve_topology>before.vcarve_topology);
 return actual;
}
const p={operation:'vcarve',tool:'vbit',vAngle:60,tipDiameter:0,diameter:8,flute:8,
 feed:850,plunge:130,rpm:15500,dxfProfileIds:[0],areaMode:'dxf-profile',direction:'x',
 top:.3,marginX:0,marginY:0,bottomMargin:0,resolution:.1,meshTolerance:.083,
 originRef:'custom',originAxis:'y-',originX:1.2345,originY:-.2134,originZ:'custom',originZValue:.187,
 depth:4,step:1,safe:7,allowance:0,limitTopRef:'stock-top',limitBottomRef:'stock-bottom'};
const polygon=(points,first=0)=>points.map((a,i)=>({a,b:points[(i+1)%points.length],ring:first}));
const box=(a,b,first=0)=>polygon([[a,a],[b,a],[b,b],[a,b]],first);
function evaluate(drawing,params){
 const model=dxfStockModel(structuredClone(drawing));
 const work=estimateVCarveWork(model.dxf,params,params.depth);
 const r=generate(model,params);
 return {work,r,time:simulationTimingSummary(r).duration,nc:gcode(r,{postProcessor:'mach3'})};
}
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 for(const name of ['Letra-O','Cunha','Logo','Duas-regioes']){
  const raw=fs.readFileSync(new URL('../../fixtures/vcarve/'+name+'.dxf',import.meta.url),'utf8');
  const drawing=prepareDXFDrawing(readDXF(raw),{name:name+'.dxf',unit:'mm',thickness:8});
  const dxfProfileIds=name==='Duas-regioes'?[0,4]:[0];
  for(const [tipDiameter,vAngle,depth] of [[0,60,4],[.8,43,3.6],[.2,120,.3]]){
   const result=compare(()=>evaluate(drawing,{...p,tipDiameter,vAngle,depth,dxfProfileIds}));
   assert(result.r.paths.length&&result.work.fits);
   assert(result.r.vcarve.peakDepth<=depth+1e-8);
  }
 }
 const nested={segments:[...box(0,21),...box(3,18,4),...box(5,16,8)],thickness:8};
 const {r}=compare(()=>evaluate(nested,{...p,dxfProfileIds:[0,8],tipDiameter:.3}));
 assert.equal(r.vcarve.holes,1);
 assert.equal(r.vcarve.maps.length,2);
 // A nonzero fill rule removes same-winding boundaries, but still rejects
 // invalid geometry even if the paint at either side would otherwise match.
 for(const rule of ['evenodd','nonzero']){
  const drawing={...nested,vectorPaths:[0,4,8].map(first=>({first,count:4,closed:true,group:1,rule}))};
  const rings=compare(()=>vcarveTopology(structuredClone(drawing)));
  assert.equal(rings.length,rule==='evenodd'?3:1);
 }
 for(const segments of [polygon([[0,0],[8,8],[0,8],[8,0]]),[...box(0,5),...box(5,10,4)],[...box(0,8),...box(5,10,4)]]){
  compare(()=>assert.throws(()=>vcarveRegions({segments},[0]),/ambíguos/));
 }
 const tiny={segments:box(0,.5),thickness:8};
 compare(()=>assert.throws(()=>evaluate(tiny,{...p,tipDiameter:1}),/ponta/));
 const huge={segments:box(0,1800),thickness:8};
 compare(()=>{
  const model=dxfStockModel(structuredClone(huge));
  const params={...p,meshTolerance:.03};
  assert.equal(estimateVCarveWork(model.dxf,params,p.depth).fits,false);
  assert.throws(()=>generate(model,params),/limite de cálculo/);
 });
 assert(Object.values(counts).every(n=>n>0));
 console.log('PASS V-carve topology, budget, variable-depth sweeps, residual maps, roundoff, material limits and NC equivalence.',counts);
}finally{
 WebAssembly.Instance=Instance;
 keys.forEach((key,i)=>{if(original[i]===undefined)delete process.env[key];else process.env[key]=original[i];});
}
