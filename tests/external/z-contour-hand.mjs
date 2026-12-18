import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../src/importers/model-import.js';
import assert from 'node:assert/strict';
import {generate,gcode,rotateModel,resolveMachiningLimits} from '../../src/cam/engine.js';
import {cadFaceSelection} from '../../src/geometry/selection-geometry.js';
import {zContourHighlight} from '../../src/cam/3d/z-contour.js';
import {stepParallelJob} from '../../src/importers/step-profiles.js';
import {simulationMotionSegments,simulationTimingSummary,sweptHeight} from '../../src/simulation/simulation.js';
import {createProgram} from '../../src/postprocessors/program.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {createSurfaceOracle} from '../../src/cam/3d/surface-resolution.js';
import {ncMotionRecords} from '../helpers/nc-test-parser.mjs';

const file=process.argv[2],output=process.argv[3];
if(!file||!output)throw Error('Uso: node tests/external/z-contour-hand.mjs <modelo.step> <saída.json>');
const bytes=Uint8Array.from(fs.readFileSync(file)),occt=await initializeOCCT();
const {model:original,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{
 linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25
}),{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
const model=rotateModel(original,[-90,0,0]),source={step:encodeSTEPSource(bytes.buffer,translationMM)};
const fingerSides=[18,19,23,24,25,27,34,35,36,39,43,45].map(i=>model.cadFaceRanges[i].id);
const details=model.cadFaceRanges.slice(9,46).map(range=>range.id);
const machine=defaultMachineProfile(),p={tool:'ball',diameter:2,flute:16,reach:40,step:.78,depth:.5,meshTolerance:.15,
 resolution:.25,meshMode:'adaptive',pathControl:'continuous',originRef:'model',originZ:'model-top',feed:1200,plunge:300,rpm:15000,
 safe:5,top:0,marginX:0,marginY:0,direction:'x',allowance:0,areaMode:'faces',
 limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:-14.2};
const zParameters={...p,operation:'zContour',zPrecleared:true,cadFaces:fingerSides};
const steep=zContourHighlight(model,zParameters,resolveMachiningLimits(model.size,zParameters));
const areaFaces=cadFaceSelection(model,details).indices.filter(i=>!steep.has(i));
const results={model,steep:[...steep],areaFaces,measures:{}};
const cad=stepParallelJob(source,original,model);
function run(name,parameters,work){
 const start=performance.now(),result=generate(model,parameters,undefined,{machine,...work}),calculation=(performance.now()-start)/1000;
 const timing=simulationTimingSummary(result,machine),n=result.paths.length;
 results.measures[name]={calculation,duration:timing.duration,n,z:result.zContour};
 console.log(name,results.measures[name]);
 return result;
}
const candidates=[0,45,90].map(parallelAngle=>({parallelAngle,result:run('Paralelo '+parallelAngle,
 {...p,operation:'parallel',parallelAngle,cadFaces:details},{parallelCAD:cad})}));
candidates.sort((a,b)=>results.measures['Paralelo '+a.parallelAngle].duration-results.measures['Paralelo '+b.parallelAngle].duration);
const {parallelAngle,result:baseline}=candidates[0];
const contour=run('Contorno Z',zParameters,{});
const nc=gcode(contour,{postProcessor:'mach3'}),records=ncMotionRecords(nc.split('\n'));
const expected=[...simulationMotionSegments(contour)],zero=contour.origin.position;
assert.match(nc,/G54 G64/);
assert.deepEqual(records.moves.map(move=>move.slice(0,4)),expected.map(({kind,b})=>[
 kind==='rapid'?'G0':'G1',...b.map((v,i)=>Number((v-zero[i]).toFixed(3)))
]));
const oracle=createSurfaceOracle(model,{...contour.p,allowance:0});
let last=records.start,minGap=Infinity,samples=0;
for(const [mode,...point] of records.moves){
 const next=point.slice(0,3);
 if(mode==='G1'&&Math.abs(next[2]-last[2])<1e-9){
  const n=Math.max(1,Math.ceil(Math.hypot(next[0]-last[0],next[1]-last[1])/.05));
  for(let i=0;i<=n;i++){
   const [x,y,z]=next.map((v,j)=>zero[j]+last[j]+i/n*(v-last[j]));
   minGap=Math.min(minGap,z-oracle.contact(x,y).height);samples++;
  }
 }
 last=next;
}
assert.ok(samples>0&&minGap>=-1e-7);
results.audit={samples,minGap,ncBlocks:records.moves.length};
console.log('Replay Mach3',results.audit);
const raster=run('Paralelo na palma e nas curvas',{...p,operation:'parallel',parallelAngle,areaFaces},{parallelCAD:cad});
const combined=createProgram([{id:1,toolNumber:2,result:contour},{id:2,toolNumber:2,result:raster}]);
results.measures.Combinado={duration:simulationTimingSummary(combined,machine).duration};
results.baselineAngle=parallelAngle;
results.paths={baseline:baseline.paths,z:contour.paths,parallel:raster.paths};
// Compare the envelope swept by the spherical tip, sampled at model facets
// visible to a vertical cutter. Distance is to each complete tool segment.
// It measures simulated leftover at that site, independently of the picture.
function residual(result){
 const pitch=3,bins=new Map(),key=(x,y)=>x+65536*y,r=p.diameter/2;
 for(const {a,b,kind} of simulationMotionSegments(result)){
  if(kind!=='cut'&&kind!=='plunge')continue;
  for(let x=Math.floor((Math.min(a[0],b[0])-r)/pitch);x<=Math.floor((Math.max(a[0],b[0])+r)/pitch);x++){
   for(let y=Math.floor((Math.min(a[1],b[1])-r)/pitch);y<=Math.floor((Math.max(a[1],b[1])+r)/pitch);y++){
    const at=key(x,y),list=bins.get(at)??[];if(!list.length)bins.set(at,list);list.push({a,b});
   }
  }
 }
 const zones={steep:[],palma:[],transicao:[]},sampled=[];
 const detailIndices=cadFaceSelection(model,details).indices;
 for(const i of detailIndices){
  const t=model.triangles[i],v=[0,1,2].map(axis=>(t[axis]+t[axis+3]+t[axis+6])/3);
  const [x,y,z]=v;
  const list=bins.get(key(Math.floor(x/pitch),Math.floor(y/pitch)))??[];
  let dz=Infinity;
  for(const {a,b} of list)dz=Math.min(dz,sweptHeight(x,y,a,b,r,true)-z);
  const u=t.slice(3,6).map((n,j)=>n-t[j]),w=t.slice(6,9).map((n,j)=>n-t[j]);
  const deg=Math.atan2(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2]),Math.abs(u[0]*w[1]-u[1]*w[0]))*180/Math.PI;
  const zone=deg>=38&&deg<=52?'transicao':steep.has(i)?'steep':'palma';
  zones[zone].push(dz);sampled.push([i,...v,Number.isFinite(dz)?dz:null]);
 }
 const n=zone=>{const vals=zone.filter(Number.isFinite).sort((a,b)=>a-b);return {
  samples:zone.length,withoutSweep:zone.length-vals.length,beyondTolerance:vals.filter(v=>v>.15).length,
  p50:vals[Math.floor(vals.length*.5)],p90:vals[Math.floor(vals.length*.9)]
 };};
 return {zones:Object.fromEntries(Object.entries(zones).map(([name,samples])=>[name,n(samples)])),sampled};
}
results.residual={baseline:residual(baseline),combined:residual(combined)};
fs.writeFileSync(output,JSON.stringify(results));
console.log('Residual amostrado',results.residual.baseline.zones,results.residual.combined.zones);
