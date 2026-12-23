import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {simulationTimingSummary} from '../../../src/simulation/simulation.js';

const model=demoAdaptive3D();
const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,step:1,resolution:.35,
 feed:800,plunge:120,rpm:12000,safe:10,depth:2,allowance:.2,marginX:2,marginY:3,top:1,
 direction:'x',areaMode:'stock',adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,
 originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const saved=process.env.OFICINA_CONVENTIONAL_JS,globalFallback=process.env.OFICINA_CAM_CORE_JS;
const Instance=WebAssembly.Instance,counts={conventional_layer:0,conventional_fronts:0,conventional_cut:0,
 conventional_probe:0,conventional_safe:0,conventional_point:0,parallel_grid_append:0,parallel_query:0};
// Count real calls so a missing portable payload cannot pass via two JS runs.
// Force memory growth between levels and offsets to catch stale views.
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args),api={...instance.exports};
 if(!api.conventional_layer)return instance;
 for(const name in counts)api[name]=(...values)=>{
  counts[name]++;
  if((name==='conventional_layer'||name==='conventional_fronts')&&counts[name]===2)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 for(const changes of [
  {meshMode:'fixed'},
  {meshMode:'adaptive',meshTolerance:.1},
  {meshMode:'adaptive',meshTolerance:.15,areaMode:'faces',areaFaces:model.triangles.map((_,i)=>i),adaptiveFineStep:0,diameter:2,adaptiveHelixDiameter:1},
  {operation:'rough',meshMode:'fixed',tool:'ball',direction:'y'},
  {operation:'rough',meshMode:'adaptive',meshTolerance:.12,tool:'flat'}
 ]){
  const p={...base,...changes},before={...counts},logs=[[],[]];
  process.env.OFICINA_CONVENTIONAL_JS='1';
  const ref=generate(model,p,e=>logs[0].push(e));
  assert.deepEqual(counts,before);
  delete process.env.OFICINA_CONVENTIONAL_JS;
  const result=generate(model,p,e=>logs[1].push(e));
  assert.ok(counts.parallel_grid_append>before.parallel_grid_append);
  if(p.operation==='adaptive3d'){
   for(const name of ['conventional_layer','conventional_fronts','conventional_cut','conventional_probe'])
    assert.ok(counts[name]>before[name],name);
  }
  assert.deepEqual(result,ref);
  assert.deepEqual(logs[0],logs[1]);
  assert.equal(gcode(result,{postProcessor:'mach3'}),gcode(ref,{postProcessor:'mach3'}));
  assert.equal(simulationTimingSummary(result).duration,simulationTimingSummary(ref).duration);
 }
 for(const key in counts)assert.ok(counts[key]>0,key);
 console.log('PASS: conventional 3D levels, selected faces, rough raster, motion, volume, progress and Mach3',counts);
}finally{
 WebAssembly.Instance=Instance;
 if(saved===undefined)delete process.env.OFICINA_CONVENTIONAL_JS;
 else process.env.OFICINA_CONVENTIONAL_JS=saved;
 if(globalFallback!==undefined)process.env.OFICINA_CAM_CORE_JS=globalFallback;
}
