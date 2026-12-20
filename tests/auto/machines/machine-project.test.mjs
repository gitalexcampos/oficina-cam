import assert from 'node:assert/strict';
import {serializeProject,parseProject,PROJECT_VERSION} from '../../../src/projects/project.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {saveLibraryMachine,deleteLibraryMachine} from '../../../src/machines/machine-library.js';
const model={size:[4,4,2],triangles:[[0,0,-2,4,0,0,0,4,0]]},parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
const state={name:'Projeto portátil',modelName:'Teste.stl',originalModel:model,rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Acabamento',toolNumber:2,editingId:null,pending:false},operations:[{id:1,name:'Acabamento',toolNumber:2,parameters,selected:true,needsAreaReview:false}],tools:[]};
const defaults=defaultMachineProfile(),legacyRaw=serializeProject(state),legacy=parseProject(legacyRaw);assert.deepEqual(legacy.machine,defaults);assert.equal(Object.hasOwn(state,'machine'),false,'normalization never mutates a live legacy project');
for(const version of [1,PROJECT_VERSION]){const file=JSON.parse(legacyRaw);file.version=version;delete file.machine;const opened=parseProject(JSON.stringify(file));assert.deepEqual(opened.machine,defaults);assert.deepEqual(opened.operations,legacy.operations);assert.deepEqual(opened.originalModel,model);}
const configured={id:'local-cnc',name:'Minha CNC',maxFeed:6000,acceleration:175,rapidFeed:8000,junctionDeviation:.015,toolChangeSeconds:35,axes:{x:{acceleration:250},z:{maxFeed:2200,acceleration:60}}};
const encoded=serializeProject({...state,machine:configured}),saved=JSON.parse(encoded),opened=parseProject(encoded);assert.deepEqual(saved.machine,validateMachineProfile(configured));assert.deepEqual(opened.machine,validateMachineProfile(configured));assert.equal(serializeProject(opened),encoded,'machine snapshots save/open deterministically');
assert.deepEqual(opened.operations,legacy.operations,'machine setup must not rewrite geometry, tool parameters, selection or review flags');assert.deepEqual(opened.draft,legacy.draft);assert.deepEqual(opened.setup,legacy.setup);assert.deepEqual(opened.originalModel,legacy.originalModel);
opened.machine.axes.z.maxFeed=1000;assert.equal(configured.axes.z.maxFeed,2200);assert.equal(parseProject(encoded).machine.axes.z.maxFeed,2200,'each opened file owns its nested machine snapshot');
const changed=parseProject(serializeProject({...state,machine:{...configured,maxFeed:10000,acceleration:300}}));assert.deepEqual(changed.operations,legacy.operations);assert.equal(changed.operations[0].needsAreaReview,false);assert.equal(changed.operations[0].parameters.feed,1800,'machine limits do not replace programmed cutting feeds');
const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)},registered=saveLibraryMachine(storage,configured),portable=serializeProject({...state,machine:registered}),edited=saveLibraryMachine(storage,{...registered,maxFeed:12000},registered);
assert.equal(parseProject(portable).machine.maxFeed,6000,'editing the library cannot silently update an existing project');deleteLibraryMachine(storage,edited);assert.deepEqual(parseProject(portable).machine,validateMachineProfile(registered),'the embedded machine remains available on another PC or after library deletion');
for(const invalid of [null,false,[],{...configured,maxFeed:0},{...configured,acceleration:null},{...configured,rapidFeed:'8000'},{...configured,junctionDeviation:-1},{...configured,axes:{z:{acceleration:0}}}]){
 assert.throws(()=>serializeProject({...state,machine:invalid}));const damaged=JSON.parse(encoded);damaged.machine=invalid;assert.throws(()=>parseProject(JSON.stringify(damaged)),'malformed machine configuration cannot silently become the default');
}
const external={...configured,nativePath:'C:\\private\\machine.json',handle:{name:'do not save'},controllerPassword:'not a profile field'},safe=serializeProject({...state,machine:external});assert.equal(safe.includes('private'),false);assert.equal(safe.includes('controllerPassword'),false);assert.deepEqual(parseProject(safe).machine,validateMachineProfile(configured),'only validated machine fields are portable');
{
 const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:600,overrun:.8};
 const data=serializeProject({...state,machine:{...configured,tapping}}),restored=parseProject(data);
 assert.deepEqual(restored.machine.tapping,tapping);assert.equal(serializeProject(restored),data);
 const damaged=JSON.parse(data);delete damaged.machine.tapping.overrun;
 assert.throws(()=>parseProject(JSON.stringify(damaged)),/G33\.1/);
 assert.equal(legacy.machine.tapping,undefined);
}
console.log('PASS: portable machine snapshot, legacy defaults, strict explicit validation, independent nested state and no geometry/selection/tool invalidation from machine or library edits.');
