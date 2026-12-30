import assert from 'node:assert/strict';
import {normalize} from '../../../src/cam/engine.js';
import {createAssembly,duplicateInstance} from '../../../src/assembly/assembly.js';
import {createFixture} from '../../../src/safety/fixtures.js';
import {parseProject,serializeProject,PROJECT_VERSION} from '../../../src/projects/project.js';

const model=normalize([[0,0,0,35,0,7,35,23,7],[0,0,0,35,23,7,0,23,0]]);
const rotary={axis:'A',shape:'box',length:48,width:42,height:36,offsetY:2,offsetZ:-1,clearance:6,fixtureRadius:41,degreesPerMinute:4200,reverse:true};
const p={operation:'parallel',tool:'ball',diameter:4,flute:18,step:.75,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:1,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'faces',areaFaces:[1]};
const job={
 originalModel:model,rotation:[0,0,90],postProcessor:'mach3',rotary,setup:{top:0},tools:[],
 draft:{name:'edit',toolNumber:2,editingId:2,editingDirty:true,parameters:{...p,rotaryAngle:-37.125}},
 operations:[0,90,180,270].map((rotaryAngle,i)=>({id:i+1,name:'Side '+i,toolNumber:2,selected:i!==2,parameters:{...p,rotaryAngle},result:{paths:[[[0,0,0],[10,12,-2]]]}}))
};
const raw=serializeProject(job),saved=JSON.parse(raw),opened=parseProject(raw);
assert.equal(saved.version,26);
{
 const legacy=parseProject(raw);
 const target=legacy.operations[0].parameters;
 assert.equal(target.indexedDepth,undefined);
 for(const item of [target,legacy.draft.parameters]){
  Object.assign(item,{indexedDepth:1,limitBottomRef:'custom',limitBottomOffset:-3.5});
 }
 const text=serializeProject(legacy),again=parseProject(text);
 assert.equal(again.operations[0].parameters.indexedDepth,1);
 assert.equal(again.draft.parameters.indexedDepth,1);
 assert.equal(again.operations[1].parameters.indexedDepth,undefined);
 assert.equal(again.operations[0].parameters.limitBottomOffset,-3.5);
 assert.throws(()=>parseProject(text.replace(/"indexedDepth"\s*:\s*1/,'"indexedDepth":2')));
}
const axis={side:'x+',maxFeed:720,acceleration:90,minAngle:-90,maxAngle:270,chuck:{diameter:77,length:30}};
const protectedRaw=serializeProject({...job,machine:{name:'A',rotaryA:axis}});
const v27=JSON.parse(protectedRaw);
assert.equal(v27.version,27);
assert.deepEqual(parseProject(protectedRaw).machine.rotaryA,axis);
assert.equal(serializeProject(parseProject(protectedRaw)),protectedRaw);
// New readers preserve separate draft and operation reserves. A downgrade
// must not silently remove the ends from an older or malformed project.
for(const original of [raw,protectedRaw]){
 const edited=parseProject(original);
 edited.draft.parameters.rotarySides={left:13.5,right:15};
 edited.operations[0].parameters.rotarySides={left:14,right:13};
 const text=serializeProject(edited),file=JSON.parse(text),restored=parseProject(text);
 assert.equal(file.version,32);
 assert.equal(file.rotaryVersion,JSON.parse(original).version);
 assert.deepEqual(restored.draft.parameters.rotarySides,{left:13.5,right:15});
 assert.deepEqual(restored.operations[0].parameters.rotarySides,{left:14,right:13});
 assert.equal(serializeProject(restored),text);
 assert.throws(()=>parseProject(JSON.stringify({...file,version:file.rotaryVersion,rotaryVersion:undefined})));
 assert.throws(()=>parseProject(JSON.stringify({...file,rotaryVersion:32})));
 for(const sides of [{left:10},{left:24,right:24},{left:-1,right:4},{left:1,right:1,foo:2},null]){
  const broken=structuredClone(file);
  broken.operations[0].parameters.rotarySides=sides;
  assert.throws(()=>parseProject(JSON.stringify(broken)));
 }
}
for(const change of [{version:26},{machine:{}},{machine:{rotaryA:{...axis,maxAngle:180}}}]){
 assert.throws(()=>parseProject(JSON.stringify({...v27,...change})),/3\+1/);
}
assert.equal(saved.modelVersion,PROJECT_VERSION);
assert.equal((raw.match(/triangles-f64le-base64/g)??[]).length,1);
assert.ok(!raw.includes('"paths"')&&!raw.includes('"assembly"'));
assert.deepEqual(opened.rotary,rotary);
assert.deepEqual(opened.originalModel,model);
assert.deepEqual(opened.rotation,job.rotation);
assert.equal(opened.draft.parameters.rotaryAngle,-37.125);
assert.equal(opened.draft.editingId,2);
assert.deepEqual(opened.operations.map(op=>op.parameters.rotaryAngle),[0,90,180,270]);
assert.deepEqual(opened.operations.map(op=>op.selected),[true,true,false,true]);
assert.ok(opened.operations.every(op=>op.parameters.areaFaces[0]===1));
assert.equal(serializeProject(opened),raw);
opened.operations[1].parameters.rotaryAngle=opened.draft.parameters.rotaryAngle;
assert.deepEqual(parseProject(serializeProject(opened)).operations.map(op=>op.parameters.rotaryAngle),[0,-37.125,180,270]);

// Indexed programs still preserve the inner document's adaptive strategy,
// tool snapshots, face IDs, and editable per-operation angle on reload.
const adaptive=structuredClone(job);
adaptive.rotary={...rotary,shape:'cylinder',height:42,reverse:false};
Object.assign(adaptive.operations[1].parameters,{operation:'adaptive3d',tool:'flat',adaptiveEngagement:true,adaptiveStrategy:'auto',adaptiveMotion:'hybrid',rotaryAngle:-360});
const nested=JSON.parse(serializeProject(adaptive));
assert.deepEqual([nested.version,nested.modelVersion,nested.baseVersion],[26,19,PROJECT_VERSION]);
assert.deepEqual(JSON.parse(serializeProject(parseProject(JSON.stringify(nested)))),nested);
const old={originalModel:model,draft:{toolNumber:2,parameters:p},operations:[],tools:[]},oldRaw=serializeProject(old);
assert.equal(JSON.parse(oldRaw).version,PROJECT_VERSION);
assert.equal(serializeProject({...old,rotary:null}),oldRaw);
assert.equal(parseProject(oldRaw).rotary,undefined);
assert.equal(parseProject(oldRaw).workbench,undefined);
assert.equal(parseProject(oldRaw).rotaryStock,undefined);
assert.throws(()=>serializeProject({...job,rotary:null}),/3\+1/);

// Before the first cut, only the workbench and optional blank distinguish
// an imported STL in the simultaneous workspace from an ordinary XYZ job.
const imported={...old,source:{name:'handle.stl',key:'handle',size:184,lastModified:0}};
const continuous={...imported,workbench:'continuous'},blank={diameter:40.75,length:98.125};
for(const rotaryStock of [undefined,blank,{diameter:.001,length:10000}]){
 const text=serializeProject({...continuous,rotaryStock}),file=JSON.parse(text),restored=parseProject(text);
 assert.equal(file.version,PROJECT_VERSION);
 assert.equal(file.workbench,'continuous');
 assert.equal(Object.hasOwn(file,'rotaryStock'),rotaryStock!==undefined);
 assert.equal(restored.workbench,'continuous');
 assert.deepEqual(restored.rotaryStock,rotaryStock);
 assert.deepEqual(restored.source,imported.source);
 assert.deepEqual(restored.operations,[]);
 assert.equal(restored.draft.parameters.rotaryFinish,undefined);
 assert.equal(serializeProject(restored),text);
}
function rejectWorkbench(state,patch){
 const file=JSON.parse(serializeProject(state));
 assert.throws(()=>serializeProject({...state,...patch}),/machining mode/);
 assert.throws(()=>parseProject(JSON.stringify({...file,...patch})),/machining mode/);
}
for(const workbench of [null,false,{},'indexed','xyz','other'])rejectWorkbench(imported,{workbench});
rejectWorkbench(imported,{rotaryStock:blank});
for(const rotaryStock of [null,false,[],{},[40,98],{diameter:40},{length:98},{...blank,offsetX:1}])
 rejectWorkbench(continuous,{rotaryStock});
for(const key of ['diameter','length'])for(const value of [null,false,'40',NaN,Infinity,-1,0,10000.001])
 rejectWorkbench(continuous,{rotaryStock:{...blank,[key]:value}});
rejectWorkbench(job,{workbench:'continuous'});
rejectWorkbench({...old,operations:[{id:1,name:'XYZ',toolNumber:2,parameters:p,selected:false}]},{workbench:'continuous'});

function corrupt(change,expected=/3\+1/){
 const copy=structuredClone(saved);
 change(copy);
 assert.throws(()=>parseProject(JSON.stringify(copy)),expected);
}
for(const value of [null,'90',360.001,-360.001,0.0001,undefined,true]){
 corrupt(data=>data.draft.parameters.rotaryAngle=value);
 corrupt(data=>data.operations[0].parameters.rotaryAngle=value);
}
for(const key of Object.keys(rotary))corrupt(data=>delete data.rotary[key]);
for(const patch of [
 {axis:'B'},{shape:'cone'},{shape:'cylinder'},{reverse:1},{length:0},{height:10001},{width:-1},
 {offsetY:10001},{offsetZ:-10001},{clearance:.01},{fixtureRadius:-1},{degreesPerMinute:0},
 {degreesPerMinute:360001},{extraModel:model}
])corrupt(data=>Object.assign(data.rotary,patch));
for(const patch of [
 {assembly:{}},{modelVersion:25},{modelVersion:26},{modelVersion:undefined},{version:2},
 {rotary:null},{rotary:undefined},{postProcessor:'estlcam'},{postProcessor:'grbl'},{postProcessor:undefined},
 {fixtures:[createFixture('box')]},{drawing:{}}
])corrupt(data=>Object.assign(data,patch));
corrupt(data=>data.operations[1].parameters.assemblyIds=['i1'],/montagem/);
corrupt(data=>data.setup.rotaryAngle=10);
corrupt(data=>{delete data.rotary;delete data.modelVersion;data.version=PROJECT_VERSION;});
for(const patch of [
 {operation:'adaptive3d',restMachining:true},{operation:'contours2d',contourHeight:'previous'},
 {operation:'contours2d'},{operation:'trace'},{operation:'vcarve'},{areaMode:'dxf-profile'}
])corrupt(data=>Object.assign(data.operations[2].parameters,patch));
const assembly=createAssembly({model,size:[150,80,40]});
for(const layout of [assembly,duplicateInstance(assembly,assembly.selectedId)]){
 assert.equal(layout.sources.length,1);
 assert.throws(()=>serializeProject({...job,assembly:layout}),/3\+1/);
 rejectWorkbench({...old,assembly:layout},{workbench:'continuous'});
}
console.log('PASS: one 3+1 mesh, indexed edits, nested strategy version, legacy and incompatible project guards.');
