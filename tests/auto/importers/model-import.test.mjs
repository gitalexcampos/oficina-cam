import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {pairs} from '../../helpers/unit-reference.mjs';
import {resolveOutputUnit,setProjectUnit} from '../../../src/ui/units.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {CAD_TOLERANCE_MM,convertCADMesh,convertImportedOBJ,encodeSTEPSource,modelFileFormat,restoreSTEPFaceRanges} from '../../../src/importers/model-import.js';

const require=createRequire(import.meta.url);
const upstream=path.dirname(path.dirname(require.resolve('occt-import-js')));
const fixtures=path.join(upstream,'test','testfiles');
const occt=await require('occt-import-js')();
const options={linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25};
const buffer=value=>Uint8Array.from(value).buffer;
const encoder=new TextEncoder();
const readCAD=(bytes,format)=>(format==='step'?occt.ReadStepFile:occt.ReadIgesFile)(new Uint8Array(bytes),options);
const CAD=(bytes,format)=>convertCADMesh(readCAD(bytes,format),format==='step'?{cadTessellationToleranceMM:CAD_TOLERANCE_MM}:{});

function boxSTEP(unit){
 const file=fs.readFileSync(path.join(fixtures,'cube-units','cube-'+unit+'.step'),'utf8');
 const offset=[12,-8,23].map(value=>unit==='in'?value/25.4:value);
 // Derive 100 mm fixtures from upstream's 1000 mm unit regression boxes.
 return file.replace(/(CARTESIAN_POINT\('[^']*',\s*\()([^)]*)(\)\))/g,(all,start,coords,end)=>{
  const position=coords.split(',').map(Number);
  return start+position.map((value,axis)=>(value/10+(position.length===3?offset[axis]:0)).toExponential(15).toUpperCase()).join(',')+end;
 });
}
const obj='mtllib ignored.mtl\nv 0 0 0\nv 2 0 0\nv 2 1 0\nv 1 0.4 0\nv 0 1 0\nv 0 0 0.5\nv 2 0 0.5\nv 2 1 0.5\nv 1 0.4 0.5\nv 0 1 0.5\nusemtl ignored\nf 5 4 3 2 1\nf -5 -4 -3 -2 -1\nf 1 2 7 6\nf 2 3 8 7\nf 3 4 9 8\nf 4 5 10 9\nf 5 1 6 10\n';
const mm=encoder.encode(boxSTEP('mm')).buffer,inch=encoder.encode(boxSTEP('in')).buffer;
const iges=buffer(fs.readFileSync(path.join(fixtures,'cube-10x10mm','Cube 10x10.igs')));
const objBytes=encoder.encode(obj).buffer;
const near=(actual,expected,tol=1e-7)=>assert.ok(actual.every((v,i)=>Math.abs(v-expected[i])<tol),actual+' ≠ '+expected);
const metric=CAD(mm,'step'),imperial=CAD(inch,'step'),igesPart=CAD(iges,'iges'),objPart=convertImportedOBJ(objBytes,'in');
near(metric.model.size,[100,100,100]);near(imperial.model.size,metric.model.size);
near(metric.translationMM,[-12,8,-123]);near(imperial.translationMM,metric.translationMM);
near(igesPart.model.size,[10,10,10]);near(objPart.model.size,[50.8,25.4,12.7]);
assert.equal(objPart.model.triangles.length,16);
assert.equal(metric.model.cadTessellationToleranceMM,CAD_TOLERANCE_MM);
assert.equal(metric.model.cadFaceRanges.length,6);
assert.equal(igesPart.model.cadFaceRanges,undefined);
assert.equal(objPart.model.cadFaceRanges,undefined);
assert.deepEqual(rotateModel(metric.model,[13,21,37]).cadFaceRanges,metric.model.cadFaceRanges);
assert.deepEqual(rotateModel(metric.model,[0,0,0]).cadFaceRanges,metric.model.cadFaceRanges);

const raw=readCAD(mm,'step'),mesh=raw.meshes[0];
function withMesh(next){return {...raw,meshes:[next],cadTessellationToleranceMM:CAD_TOLERANCE_MM};}
const reordered=Array.from(mesh.index.array);
for(const {first,last} of mesh.brep_faces){
 const replacements=[];
 for(let t=last;t>=first;t--)replacements.push(reordered[t*3+2],reordered[t*3+1],reordered[t*3]);
 reordered.splice(first*3,replacements.length,...replacements);
}
assert.deepEqual(convertCADMesh(withMesh({...mesh,index:{array:reordered}})).model.cadFaceRanges,metric.model.cadFaceRanges);

// A discarded degenerate triangle must not shift the selection to a neighbor.
const firstIndex=mesh.index.array[0],degenerate=[firstIndex,firstIndex,firstIndex,...mesh.index.array];
const offsetRanges=mesh.brep_faces.map(({first,last},i)=>({first:i===0?first:first+1,last:last+1}));
assert.deepEqual(convertCADMesh(withMesh({...mesh,index:{array:degenerate},brep_faces:offsetRanges})).model,metric.model);
const emptyFaceRanges=[...offsetRanges,{first:3,last:2}];
assert.deepEqual(convertCADMesh(withMesh({...mesh,index:{array:degenerate},brep_faces:emptyFaceRanges})).model,metric.model);
const misorderedRanges=[...offsetRanges,{first:0,last:1}];
assert.equal(convertCADMesh(withMesh({...mesh,index:{array:degenerate},brep_faces:misorderedRanges})).model.cadFaceRanges,undefined);

const {cadFaceRanges:ignoredRanges,cadTessellationToleranceMM:ignoredTolerance,...oldModel}=metric.model;
const embeddedStep=encodeSTEPSource(mm,metric.translationMM),previousWorker=globalThis.Worker;
globalThis.Worker=class{
 postMessage(message){
  assert.equal(message.format,'step');
  assert.equal(message.tolerance,CAD_TOLERANCE_MM);
  assert.deepEqual(new Uint8Array(message.buffer),new Uint8Array(mm));
  queueMicrotask(()=>this.onmessage({data:{mesh:withMesh(mesh)}}));
 }
 terminate(){}
};
try{
 const document={baseURI:'http://local.test/',getElementById:()=>null};
 assert.deepEqual(await restoreSTEPFaceRanges(oldModel,embeddedStep,document),metric.model);
 // The same triangles in a different saved order must never inherit the old indices.
 const mismatch={...oldModel,triangles:oldModel.triangles.slice().reverse()};
 assert.equal(await restoreSTEPFaceRanges(mismatch,embeddedStep,document),mismatch);
}finally{
 if(previousWorker===undefined)delete globalThis.Worker;else globalThis.Worker=previousWorker;
}
near(convertImportedOBJ(objBytes,'mm').model.size,[2,1,.5]);
const area=objPart.model.triangles.filter(t=>t[2]===0&&t[5]===0&&t[8]===0).reduce((sum,t)=>sum+Math.abs((t[3]-t[0])*(t[7]-t[1])-(t[4]-t[1])*(t[6]-t[0]))/2,0);
assert.ok(Math.abs(area-1.4*25.4**2)<1e-7,'concave cap is triangulated without filling its notch');

const params={operation:'parallel',tool:'ball',diameter:4,flute:12,reach:40,step:2,resolution:1,feed:1000,plunge:300,rpm:15000,safe:5,depth:1,allowance:0,top:1,marginX:0,marginY:0,direction:'x',meshMode:'adaptive',meshTolerance:.1,limitTopRef:'stock-top',limitBottomRef:'model-top',limitBottomOffset:-1};
const stepExports=new Map();
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'oficina-import-'));
try{
 for(const [name,sourceBytes,imported,format,unit] of [
  ['metric.step',mm,metric,'step'],['imperial.ste',inch,imperial,'step'],
  ['representative.igs',iges,igesPart,'iges'],['concave.obj',objBytes,objPart,'obj','in']
 ]){
  const original=path.join(temp,name),file=original+'.ofcam',rotation=[0,0,90];
  fs.writeFileSync(original,Buffer.from(sourceBytes));
  const source={key:format,name,lastModified:0,size:sourceBytes.byteLength,format,...(unit?{objUnit:unit}:{}),...(format==='step'?{step:encodeSTEPSource(sourceBytes,imported.translationMM)}:{})};
  const state={name,modelName:name,originalModel:imported.model,rotation,setup:{top:1},draft:{parameters:params,toolNumber:1},operations:[{id:1,name:'Parallel',toolNumber:1,parameters:params}],tools:[],source};
  fs.writeFileSync(file,serializeProject(state));
  fs.renameSync(original,original+'.moved');
  assert.equal(fs.existsSync(original),false);
  const reopened=parseProject(fs.readFileSync(file,'utf8'));
  assert.deepEqual(reopened.originalModel,imported.model);
  assert.deepEqual(reopened.rotation,rotation);
  assert.deepEqual(reopened.source,source);
  if(format==='step'){
   const malformed=JSON.parse(serializeProject(state));
   malformed.model.cadFaceRanges[1].first=malformed.model.cadFaceRanges[0].first;
   assert.throws(()=>parseProject(JSON.stringify(malformed)),/triângulo da face CAD/);
   delete malformed.model.cadFaceRanges;
   delete malformed.model.cadTessellationToleranceMM;
   assert.equal(parseProject(JSON.stringify(malformed)).originalModel.cadFaceRanges,undefined);
   assert.deepEqual(Buffer.from(reopened.source.step.data,'base64'),Buffer.from(sourceBytes));
   assert.deepEqual(reopened.source.step.translationMM,imported.translationMM);
  }
  const previous=rotateModel(imported.model,rotation),placed=rotateModel(reopened.originalModel,reopened.rotation);
  assert.deepEqual(placed,previous);
  const pathResult=generate(placed,reopened.operations[0].parameters);
  assert(pathResult.paths.length>0);
  // Source coordinate units must not leak into either of the project settings.
  // The original source file is already unavailable at this point.
  const expected=new Map();
  for(const [display,output] of pairs){
   try{
    setProjectUnit(display);
    const part=parseProject(serializeProject({...reopened,units:{display,output}}));
    assert.deepEqual(part.source,reopened.source);
    const next=generate(rotateModel(part.originalModel,part.rotation),part.operations[0].parameters);
    assert.deepEqual(next.paths,pathResult.paths);
    const lines=Array.from(gcodeLines(next,{outputUnit:resolveOutputUnit(part.units),language:'en'}));
    assert.ok(lines.some(l=>l.startsWith(output==='mm'?'G21 ':'G20 ')));
    if(expected.has(output))assert.deepEqual(lines,expected.get(output));
    else expected.set(output,lines);
    if(format==='step'){
     // Physically identical cubes authored in different units give the
     // same final machine positions, not just the same displayed bounds.
     const motion=ncMotionRecords(lines);
     assert.ok(motion.moves.length);
     if(stepExports.has(output))assert.deepEqual(motion,stepExports.get(output));
     else stepExports.set(output,motion);
    }
   }finally{setProjectUnit('mm');}
  }
  const simulation=motionPlan(pathResult),stock=createStock(pathResult);
  assert(simulation.duration>0&&simulation.segments.length>0);
  for(const move of simulation.segments)if(!move.rapid)removeSweep(stock,move.a,move.b,pathResult.p);
  assert(stock.heights.some(z=>z<params.top-1e-4),'simulation removes stock');
  console.log(name,placed.size.map(v=>+v.toFixed(8)).join(' × '),'mm,',placed.triangles.length,'triangles,',pathResult.paths.length,'passes,',simulation.segments.length,'simulated moves');
  if(process.env.OFCAM_IMPORT_FIXTURES){const dir=process.env.OFCAM_IMPORT_FIXTURES;fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(original+'.moved',path.join(dir,name));fs.copyFileSync(file,path.join(dir,name+'.ofcam'));}
 }
}finally{fs.rmSync(temp,{recursive:true,force:true});}

for(const file of ['model.STEP','model.stp','model.ste'])assert.equal(modelFileFormat(file),'step');
assert.equal(modelFileFormat('model.IGES'),'iges');assert.equal(modelFileFormat('part.OBJ'),'obj');assert.equal(modelFileFormat('part.stl'),'stl');
assert.throws(()=>modelFileFormat('profile.dxf'),/não suportado/);
assert.throws(()=>CAD(encoder.encode('invalid').buffer,'step'),/inválido/);
assert.throws(()=>CAD(encoder.encode('invalid').buffer,'iges'),/inválido/);
assert.throws(()=>convertImportedOBJ(encoder.encode('v 0 0 0\nf 1 2 3').buffer,'mm'),/vértice inexistente/);
assert.throws(()=>convertImportedOBJ(objBytes,''),/unidade/);
assert.throws(()=>convertCADMesh({success:true,root:{children:[{meshes:[0]},{meshes:[1]}]},meshes:[{},{}]}),/Montagens/);
console.log('PASS: unit conversion, original STEP triangle membership, legacy alignment, rotation, model portability and malformed range rejection.');
