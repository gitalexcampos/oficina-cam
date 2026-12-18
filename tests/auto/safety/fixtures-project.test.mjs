import assert from 'node:assert/strict';
import {serializeProject,parseProject,PROJECT_VERSION} from '../../../src/projects/project.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';

const model={size:[10,10,4],triangles:[[0,0,-4,10,0,0,0,10,0]]};
const parameters={operation:'parallel',tool:'ball',diameter:4,flute:12,feed:1800,plunge:300,rpm:15000,step:.1,meshTolerance:.01};
const state={name:'Fixadores portáteis',modelName:'Peça.stl',originalModel:model,rotation:[0,0,0],setup:{top:0,marginX:0,marginY:0},draft:{parameters,name:'Acabamento',toolNumber:2,editingId:null,pending:false},operations:[{id:1,name:'Acabamento',toolNumber:2,parameters,selected:true,needsAreaReview:false}],tools:[]};
const fixtures=[
 {id:'clamp-1',name:'Grampo esquerdo',type:'box',x:-12,y:5,z:-4,width:8,depth:20,height:7,diameter:10,rotation:35,clearance:2},
 {id:'bolt-2',name:'Parafuso direito',type:'cylinder',x:18,y:7,z:-4,width:10,depth:10,height:12,diameter:6,rotation:0,clearance:1.5}
];
const legacyRaw=serializeProject(state),legacy=parseProject(legacyRaw);
assert.equal(PROJECT_VERSION,2,'fixture-free projects keep their released format');
assert.equal(JSON.parse(legacyRaw).version,2);
assert.deepEqual(legacy.fixtures,[]);
assert.equal(Object.hasOwn(state,'fixtures'),false,'normalizing a legacy project does not mutate its active state');
for(const version of [1,PROJECT_VERSION]){
 const data=JSON.parse(legacyRaw);data.version=version;delete data.fixtures;
 const opened=parseProject(JSON.stringify(data));
 assert.deepEqual(opened.fixtures,[],'old projects open without fixtures');
 assert.deepEqual(opened.operations,legacy.operations,'legacy operation parameters remain equivalent');
 assert.deepEqual(opened.originalModel,legacy.originalModel);
}
const encoded=serializeProject({...state,fixtures}),opened=parseProject(encoded);
assert.equal(JSON.parse(encoded).version,3,'obstacles require a format the old reader will reject');
// This is the version gate of the released v0.86 reader. It must reject the
// new document before its parameter normalization could discard the fixtures.
function releasedReaderHeader(raw){const data=JSON.parse(raw);if(data.format!=='oficina-cam-project'||![1,2].includes(data.version))throw Error('Formato ou versão de projeto não reconhecido.');return data;}
assert.equal(releasedReaderHeader(legacyRaw).version,2);
assert.throws(()=>releasedReaderHeader(encoded),/versão/,'an old installation cannot open and strip the fixture setup');
for(const absent of [undefined,null,[],{},false]){
 const incomplete=JSON.parse(encoded);if(absent===undefined)delete incomplete.fixtures;else incomplete.fixtures=absent;
 assert.throws(()=>parseProject(JSON.stringify(incomplete)),/fixadores inválido/,'a fixture-format document cannot silently load without its obstacle volumes');
}
assert.deepEqual(opened.fixtures,validateFixtures(fixtures));
assert.deepEqual(JSON.parse(encoded).fixtures,validateFixtures(fixtures),'fixtures belong to the portable setup document');
assert.equal(serializeProject(opened),encoded,'saving and opening is deterministic');
assert.deepEqual(opened.operations,legacy.operations,'fixtures are not copied into operation parameters');
assert.deepEqual(opened.setup,legacy.setup,'positions remain independent of origin and margin parameters');
assert.deepEqual(opened.draft,legacy.draft);
const second=parseProject(encoded);
opened.fixtures[0].x=99;opened.fixtures[1].name='Changed';
assert.equal(fixtures[0].x,-12);assert.equal(second.fixtures[0].x,-12);
assert.equal(second.fixtures[1].name,'Parafuso direito','each tab or loaded project owns independent fixture data');
const moved=fixtures.map((fixture,index)=>index?fixture:{...fixture,x:-20,rotation:90});
assert.deepEqual(parseProject(serializeProject({...state,fixtures:moved})).fixtures,validateFixtures(moved));
assert.deepEqual(parseProject(serializeProject({...state,fixtures:[]})).fixtures,[],'deleting every fixture is persistent');
assert.equal(JSON.parse(serializeProject({...state,fixtures:[]})).version,2,'explicitly removing all fixtures allows the legacy format again');

for(const invalid of [null,false,{},'fixtures',[{...fixtures[0],height:0}],[{...fixtures[0],diameter:-1}],[{...fixtures[0],x:'1'}],[{...fixtures[0],clearance:-1}],[{...fixtures[0],type:'mesh'}],[fixtures[0],{...fixtures[0]}]]){
 assert.throws(()=>serializeProject({...state,fixtures:invalid}),'explicit malformed fixtures are rejected while saving');
 const damaged=JSON.parse(encoded);damaged.fixtures=invalid;
 assert.throws(()=>parseProject(JSON.stringify(damaged)),'explicit malformed fixtures cannot silently disappear while opening');
}
console.log('PASS: portable box/cylinder fixtures, v3 old-reader rejection, fail-closed missing volumes, fixture-free v2 compatibility, deterministic roundtrip, independent project snapshots and strict malformed-input rejection.');
