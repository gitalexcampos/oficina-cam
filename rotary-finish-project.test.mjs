import assert from 'node:assert/strict';
import {serializeProject,parseProject,hasRotaryFinish,PROJECT_VERSION} from './dist/project.js';
import {defaultMachineProfile,validateMachineProfile} from './dist/machine-profile.js';
import {assertThreeAxisExport,gcodeLines,postOperationLines} from './dist/engine.js';
import {programGcodeLines,requiresToolChange,invalidateMachiningDependencies} from './dist/program.js';
import {createFixtureCollisionQuery} from './dist/fixtures.js';
import {reliefMesh} from './dist/heightmap.js';
import {createReliefSession,reliefDimensions} from './dist/relief-session.js';
import {reliefRecord,reopenRelief} from './dist/relief-project.js';
import {rotarySurfacePaths} from './dist/rotary-surface.js';
import {createCylindricalProgram} from './dist/rotary-trace-plan.js';
import {sweptRadius} from './dist/rotary-geometry.js';
import * as guards from './dist/rotary-guards.js';
import * as collisions from './dist/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius},engine={requiresToolChange,createFixtureCollisionQuery};
const axis={side:'x-',minAngle:-180,maxAngle:180,maxFeed:650,acceleration:90,continuous:true};
const machine={...defaultMachineProfile(),name:'A continuous',rotaryA:axis};
const settings={widthMM:6,baseMM:4,reliefMM:1,samples:65,invert:false};
const source={key:'ridge',name:'ridge.png',format:'image',relief:settings,lastModified:0,size:90};
// The same closed mesh can be a physical model or the top of an image
// rolled around A. The source and mode must disambiguate the two jobs.
const raster={width:3,height:3,tones:Uint8Array.of(0,80,0,0,255,0,0,80,0),alpha:new Uint8Array(9).fill(255)};
const originalModel=reliefMesh(raster,1,settings);
const setup={diameter:14,length:34,offsetX:1.25,angle:-16.25,reverse:true,clearance:3.5,
 step:1,scallop:.2,tolerance:.1,depth:1,prepared:true};
const p={operation:'parallel',areaMode:'stock',tool:'ball',diameter:2,flute:12,reach:16,shankDiameter:2,
 feed:540,plunge:75,rpm:13000,top:0,safe:5,direction:'x',step:.6,resolution:.2,depth:1,allowance:0};
function job(mode){
 const image=mode==='relief';
 const f={...setup,mode,offsetY:image?0:.25,offsetZ:image?0:-.125};
 const operations=['longitudinal','spiral'].map((strategy,i)=>({
  id:i+1,name:strategy,toolNumber:2,selected:i===0,parameters:{...p,rotaryFinish:{...f,strategy,step:1-i*.125}},
  result:{paths:[[[0,0,0],[1,1,1]]]}
 }));
 return {name:'Rotary finishing',originalModel,machine,postProcessor:'mach3',rotation:[0,0,0],setup:{top:0},tools:[],
  ...(image?{source,modelName:source.name}:{modelName:'ridge.stl'}),operations,
  draft:{name:'Spiral',toolNumber:2,editingId:2,editingDirty:true,parameters:structuredClone(operations[1].parameters)}};
}
function calculate(state){
 const entries=state.operations.map(e=>{
  const p=e.parameters,model=state.originalModel;
  return {...e,result:{p,modelSize:model.size,paths:rotarySurfacePaths(model,p).paths}};
 });
 const plan=createCylindricalProgram(entries,state.machine,kit,engine);
 return {entries,nc:[...plan.lines()],duration:plan.duration};
}
function corrupt(file,mutate){
 const data=structuredClone(file);
 mutate(data);
 assert.throws(()=>parseProject(JSON.stringify(data)),String(mutate));
}
for(const mode of ['model','relief']){
 const doc=job(mode),raw=serializeProject(doc),file=JSON.parse(raw),opened=parseProject(raw);
 assert.deepEqual([file.version,file.modelVersion],[29,mode==='model'?PROJECT_VERSION:17]);
 assert(hasRotaryFinish(opened));
 assert(!raw.includes('"paths"')&&!raw.includes('"moves"'));
 assert.equal(serializeProject(opened),raw);
 assert.deepEqual(opened.originalModel.triangles,originalModel.triangles);
 if(mode==='relief')assert.deepEqual(opened.source,source);
 assert.deepEqual(opened.machine,machine);
 assert.deepEqual(opened.operations.map(e=>e.selected),[true,false]);
 assert.deepEqual(opened.operations.map(e=>e.parameters.rotaryFinish),doc.operations.map(e=>e.parameters.rotaryFinish));
 assert.deepEqual(opened.draft.parameters.rotaryFinish,doc.draft.parameters.rotaryFinish);
 assert.equal(opened.draft.editingId,2);assert(opened.draft.editingDirty);
 const before=calculate(doc),after=calculate(opened);
 assert.deepEqual(after.entries.map(e=>e.result.paths),before.entries.map(e=>e.result.paths));
 assert.deepEqual(after.nc,before.nc);assert.equal(after.duration,before.duration);
 assert(after.nc.includes('G93'));
 const edit=structuredClone(opened);
 edit.operations[1].parameters.rotaryFinish.strategy='circular';
 edit.operations[1].parameters.rotaryFinish.step=.9;
 edit.operations[1].selected=true;
 const revised=parseProject(serializeProject(edit));
 assert.deepEqual(revised.operations,edit.operations);
 assert.notDeepEqual(calculate(revised).nc,after.nc);

 // No legacy writer may stream a header, even when only the second
 // operation is rotary or an old caller provides parameters without paths.
 const {result}=after.entries[1],multi={operations:[{parameters:p,result:{p}},after.entries[1]]};
 assert.doesNotThrow(()=>assertThreeAxisExport({p}));
 for(const target of [result,multi,opened,{operations:[{parameters:p},opened.operations[1]]}])
  assert.throws(()=>assertThreeAxisExport(target),/X\/Z\/A/);
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const options={postProcessor};
  assert.throws(()=>gcodeLines(result,options).next(),/X\/Z\/A/);
  assert.throws(()=>postOperationLines(result,options).next(),/X\/Z\/A/);
  assert.throws(()=>programGcodeLines(multi,options).next(),/X\/Z\/A/);
 }
 for(const key of Object.keys(setup).concat('mode','strategy','offsetY','offsetZ'))
  corrupt(file,d=>delete d.operations[0].parameters.rotaryFinish[key]);
 for(const [key,value] of [['strategy','diagonal'],['prepared',1],['reverse','false'],['step',0],['scallop',null],
  ['tolerance',.0001],['depth',0],['offsetX',10001],['angle',-361],['diameter',-1],['length','34'],['clearance',.05]])
  corrupt(file,d=>d.draft.parameters.rotaryFinish[key]=value);
 for(const field of ['diameter','length','reverse','clearance','offsetX','offsetY','offsetZ','angle','depth']){
  corrupt(file,d=>{const f=d.operations[1].parameters.rotaryFinish;f[field]=field==='reverse'?!f[field]:f[field]+1;});
 }
 for(const patch of [{version:file.modelVersion},{version:28},{modelVersion:29},{modelVersion:1},{modelVersion:24},
  {assembly:{}},{rotary:{}},{drawing:{}},{fixtures:[{}]},{postProcessor:'grbl'},{postProcessor:'linuxcnc'}])
  corrupt(file,d=>Object.assign(d,patch));
 for(const patch of [{tool:'flat'},{operation:'rough'},{areaMode:'faces'},{areaFaces:[0]},{rotaryAngle:0},
  {cylinderTrace:setup},{assemblyIds:['1']},{restMachining:true}])
  corrupt(file,d=>Object.assign(d.operations[0].parameters,patch));
 corrupt(file,d=>delete d.operations[1].parameters.rotaryFinish);
 corrupt(file,d=>{for(const e of [d.draft,...d.operations])delete e.parameters.rotaryFinish;});
 corrupt(file,d=>{for(const e of [d.draft,...d.operations])Object.assign(e.parameters.rotaryFinish,
  {mode:mode==='model'?'relief':'model',offsetY:0,offsetZ:0});});
 if(mode==='relief'){
  corrupt(file,d=>d.rotation=[0,0,45]);
  for(const patch of [{offsetY:1},{offsetZ:-1},{depth:setup.diameter/2}])
   corrupt(file,d=>Object.assign(d.draft.parameters.rotaryFinish,patch));
 }
 const draftOnly={...doc,operations:[],draft:{...doc.draft,editingId:null}};
 assert.equal(JSON.parse(serializeProject(draftOnly)).version,29);
 assert(hasRotaryFinish(parseProject(serializeProject(draftOnly))));
}

// The current editor stores a full-resolution field and original PNG, not
// just a baked height mesh. Keep both nested inside the v29 document.
const crop={x:0,y:0,w:3,h:3},dimensions=reliefDimensions(6,1,4,crop);
const session=createReliefSession({width:3,height:3,tones:Float32Array.from(raster.tones,n=>n/255),
 reference:new Uint8ClampedArray(36).fill(255),crop,invert:false,exact:true});
const generated=session.model(dimensions,'ridge.png'),image=session.png();
const reliefEditor=reliefRecord(session,dimensions,raster,image.buffer,'ridge.png');
const editable={...job('relief'),originalModel:generated.model,modelName:generated.name,
 source:{key:'ridge-stl',name:generated.name,lastModified:0,size:generated.buffer.byteLength,reliefEditor}};
const editableRaw=serializeProject(editable),envelope=JSON.parse(editableRaw),restored=parseProject(editableRaw);
assert.deepEqual([envelope.version,envelope.modelVersion],[29,21]);
assert.equal(serializeProject(restored),editableRaw);
const resume=reopenRelief(restored.originalModel,restored.source);
assert.deepEqual(resume.heights,session.heights);
assert.deepEqual(new Uint8Array(resume.buffer),image);
assert.deepEqual(calculate(restored).nc,calculate(editable).nc);
corrupt(envelope,d=>d.source.reliefEditor.field='');
corrupt(envelope,d=>delete d.source.reliefEditor);
corrupt(envelope,d=>d.modelVersion=17);

const doc=job('model'),file=JSON.parse(serializeProject(doc));
for(const continuous of [1,0,'true',null,{},[]]){
 assert.throws(()=>validateMachineProfile({...machine,rotaryA:{...axis,continuous}}),/A-axis/);
 corrupt(file,d=>d.machine.rotaryA.continuous=continuous);
}
// Missing and explicit false both mean bounded travel. The project can
// still be opened for editing, but cannot authorize a helical program.
for(const continuous of [undefined,false]){
 const edit=structuredClone(doc);edit.machine.rotaryA.continuous=continuous;
 const restored=parseProject(serializeProject(edit));
 assert.equal(restored.machine.rotaryA.continuous,undefined);
 assert.throws(()=>calculate(restored),/continuous A/);
}
const pending=structuredClone(doc);
pending.operations[1].parameters.rotaryFinish.prepared=false;
assert.throws(()=>calculate(parseProject(serializeProject(pending))),/roughed/);
const planar=structuredClone(doc);
for(const e of [planar.draft,...planar.operations])delete e.parameters.rotaryFinish;
const xyz=serializeProject(planar),reopened=parseProject(xyz);
assert.equal(JSON.parse(xyz).version,PROJECT_VERSION);
assert.equal(reopened.machine.rotaryA.continuous,true);
assert(!hasRotaryFinish(reopened));
assert.doesNotThrow(()=>assertThreeAxisExport(reopened));
// v30 protects radial roughing from being opened as standalone finishing.
const stock=job('model'),[rough,rest]=stock.operations;
Object.assign(rough.parameters,{tool:'flat',diameter:3,shankDiameter:3});
Object.assign(rough.parameters.rotaryFinish,{roughing:true,useRest:false,prepared:false,stepDown:1.5,allowance:.6});
Object.assign(rest.parameters.rotaryFinish,{roughing:true,useRest:true,prepared:false,stepDown:.8,allowance:.20});
const final=structuredClone(rest);final.id=3;
const finish=final.parameters.rotaryFinish;delete finish.roughing;delete finish.stepDown;delete finish.allowance;finish.restLimit=1.5;
stock.operations.push(final);stock.draft.parameters=structuredClone(rest.parameters);
const stockText=serializeProject(stock),stockFile=JSON.parse(stockText),copy=parseProject(stockText);
assert.equal(stockFile.version,30);
assert.equal(serializeProject(copy),stockText);
assert.equal(copy.operations[0].parameters.tool,'flat');
assert.equal(copy.operations[1].parameters.rotaryFinish.allowance,.2);
assert.equal(copy.operations[2].parameters.rotaryFinish.restLimit,1.5);
corrupt(stockFile,d=>d.version=29);
corrupt(file,d=>d.version=30);
for(const [i,k,v] of [[0,'stepDown',0],[0,'roughing','true'],[1,'allowance',-1],[1,'useRest',1],[2,'prepared',true],[2,'restLimit',-1]])
 corrupt(stockFile,d=>d.operations[i].parameters.rotaryFinish[k]=v);
corrupt(stockFile,d=>d.operations[2].parameters.tool='flat');
const changed=(rows,ids=[])=>invalidateMachiningDependencies(rows,stock.operations,ids).map(e=>!!e.result);
assert.deepEqual(changed([rough,rest,final]),[true,true,true]);
assert.deepEqual(changed([rough,rest,final],[rough.id]),[true,false,false]);
assert.deepEqual(changed([rough,rest,final],[rest.id]),[true,true,false]);
assert.deepEqual(changed([rest,rough,final]),[false,true,false]);
assert.deepEqual(changed([rough,final]),[true,false]);
console.log('PASS: v30 rotary stock, reload, malformed projects, order and dependency invalidation.');
console.log('PASS: v29 model and relief persistence, XZA paths and NC after edits, continuous A, malformed packages, XYZ export guards.');
