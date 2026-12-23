import assert from 'node:assert/strict';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {generate,gcode,parseSTL} from '../../../src/cam/engine.js';
import {convertCADMesh} from '../../../src/importers/model-import.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {createZContourSections} from '../../../src/cam/3d/z-contour-kernel.js';

const occt=await initializeOCCT();
const bytes=fs.readFileSync(new URL('../../fixtures/z-contour-cone.step',import.meta.url));
const {model:cad,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{
 linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25
}),{cadTessellationToleranceMM:.05});
const wall=cad.cadFaceRanges.find(({first,last})=>{
 const heights=cad.triangles.slice(first,last+1).flatMap(t=>[t[2],t[5],t[8]]);
 return Math.min(...heights)===-8&&Math.max(...heights)===0;
});
const stl=parseSTL(exportBinarySTL(cad));
const [x,y]=translationMM,cavity=detectCavity(stl,{x,y});
const base={operation:'zContour',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,
 feed:800,plunge:150,rpm:15000,safe:4,top:0,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',
 resolution:.25,meshTolerance:.15,meshMode:'adaptive',pathControl:'continuous',allowance:.05,zPrecleared:true,
 limitTopRef:'custom',limitTopOffset:-.75,limitBottomRef:'custom',limitBottomOffset:-7.75};
const Instance=WebAssembly.Instance,counts={parallel_query:0,z_contour_plane:0};
const prior=process.env.OFICINA_Z_CONTOUR_JS,camCoreFlag=process.env.OFICINA_CAM_CORE_JS;
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.z_contour_plane)return instance;
 const api={...instance.exports};
 for(const name of Object.keys(counts))api[name]=(...values)=>{
  if(++counts[name]===4)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 for(const [model,extra] of [
  [cad,{areaMode:'faces',cadFaces:[wall.id],shankDiameter:3,holderDiameter:16,holderLength:18}],
  [stl,{areaMode:'cavity',areaCavities:[cavity]}],
  [stl,{areaMode:'stock',zRegion:[[x-15,y-6],[x+12,y+14]],depth:.37}]
 ]){
  const p={...base,...extra},logs=[[],[]],before={...counts};
  process.env.OFICINA_Z_CONTOUR_JS='1';
  const reference=generate(model,p,event=>logs[0].push(event));
  assert.deepEqual(counts,before,'the reference must not run a Rust surface or section query');
  delete process.env.OFICINA_Z_CONTOUR_JS;
  const actual=generate(model,p,event=>logs[1].push(event));
  for(const key in counts)assert.ok(counts[key]>before[key],key+' must run');
  assert.deepEqual(actual,reference);
  assert.deepEqual(logs[1],logs[0]);
  assert.equal(gcode(actual,{postProcessor:'mach3'}),gcode(reference,{postProcessor:'mach3'}));
 }
 // A vertical wall sliced exactly through a horizontal edge contains
 // collinear clipping points. Both normal directions must be tested.
 const vertices=[[5,0,0],[5,2,0],[5,6,0],[5,6,-4],[5,0,-4]];
 const sections=createZContourSections([],[{index:17,vertices,normal:[1,0,0]}],1,1.1);
 const rows=[...sections(-1)];
 assert.deepEqual(rows.map(r=>[r.facet,r.side,r.centers]),[
  [17,1,[[6.1,0,-1],[6.1,6,-1]]],[17,-1,[[3.9,0,-1],[3.9,6,-1]]]
 ]);
 assert.deepEqual([...sections(-6)],[]);
 assert.deepEqual([...sections(-1)],rows);
 console.log('PASS: Z-level CAD, STL, clipped regions, exact layer and tool-assembly checks, paths and Mach3 output.',counts);
}finally{
 WebAssembly.Instance=Instance;
 if(prior===undefined)delete process.env.OFICINA_Z_CONTOUR_JS;else process.env.OFICINA_Z_CONTOUR_JS=prior;
 if(camCoreFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=camCoreFlag;
}
