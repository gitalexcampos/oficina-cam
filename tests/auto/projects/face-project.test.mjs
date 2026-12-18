import assert from 'node:assert/strict';
import {normalize,generate} from '../../../src/cam/engine.js';
import {serializeProject,parseProject,PROJECT_VERSION} from '../../../src/projects/project.js';

const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
const face={operation:'face',tool:'flat',diameter:4,flute:15,step:1.6,resolution:.5,feed:800,plunge:150,rpm:12000,safe:12,depth:1,allowance:.7,marginX:1,marginY:1,top:3,bottomMargin:0,direction:'x',meshMode:'fixed',faceZ:-.5,faceExtension:1,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top',originAxis:'x+',areaMode:'stock'};
const state={name:'Faceamento portátil',modelName:'Peça de teste',originalModel:model,rotation:[0,0,0],setup:{top:3,marginX:1,marginY:1},draft:{name:'Faceamento atual',toolNumber:1,parameters:face,editingId:null,editingDirty:false},operations:[{id:1,name:'Faceamento salvo',toolNumber:1,parameters:face},{id:2,name:'Acabamento',toolNumber:2,parameters:{...face,operation:'parallel',tool:'ball'}}],tools:[]};
const raw=serializeProject(state),fresh=JSON.parse(raw),modern=parseProject(raw);
assert.equal(PROJECT_VERSION,2);
assert.equal(fresh.version,2);
function checkTop(item){
 const p=item.parameters;
 assert.equal(p.faceZ,0);
 assert.equal(p.allowance,0);
 assert.equal(p.faceZRef,'stock-top');
 assert.equal(p.faceMultiPass,false);
 assert.equal(p.faceExtraPasses,1);
 assert.equal(p.faceMarginX,0);
 assert.equal(p.faceMarginY,0);
 const result=generate(model,p);
 assert.equal(result.face.target,p.top,'facing only passes over the block top');
 assert.ok(result.paths.every(row=>row.every(point=>point[2]===p.top)),'no programmed facing point removes block thickness');
}
for(const item of [modern.draft,modern.operations[0]])checkTop(item);
assert.equal(modern.faceTopMigration,undefined,'new documents do not display a legacy warning');
assert.equal(face.faceZ,-.5,'serialization does not mutate live parameters');
assert.equal(face.allowance,.7);
assert.deepEqual(modern.operations[1].parameters,{...state.operations[1].parameters,pathControl:'continuous',meshMode:'adaptive',flutes:2},'unrelated operations retain allowance and other parameters');
assert.equal(serializeProject(modern),raw,'new format round-trip is stable');

function oldFile(patches={}){
 const data=JSON.parse(raw);data.version=1;
 for(const item of [data.draft,data.operations[0]]){delete item.parameters.faceZRef;Object.assign(item.parameters,{faceZ:-2,allowance:.2,top:3},patches);}
 return data;
}
const legacy=oldFile(),converted=parseProject(JSON.stringify(legacy));
assert.equal(converted.faceTopMigration,true,'opening an old facing document signals its changed behavior to the UI');
for(const item of [converted.draft,converted.operations[0]])checkTop(item);
assert.deepEqual(converted.originalModel,model);
assert.deepEqual(converted.setup,state.setup);
assert.deepEqual(converted.operations[1].parameters,{...state.operations[1].parameters,pathControl:'continuous',meshMode:'adaptive',flutes:2});
const upgraded=serializeProject(converted);
assert.equal(JSON.parse(upgraded).version,2);
assert.ok(!upgraded.includes('faceTopMigration'),'one-time UI migration notice is not saved as project data');
assert.equal(parseProject(upgraded).faceTopMigration,undefined);
assert.equal(serializeProject(parseProject(upgraded)),upgraded);
assert.equal(legacy.draft.parameters.faceZ,-2,'input JSON object remains unchanged');

const fallback=oldFile();
for(const item of [fallback.draft,fallback.operations[0]])delete item.parameters.top;
const fallbackOpened=parseProject(JSON.stringify(fallback));
for(const item of [fallbackOpened.draft,fallbackOpened.operations[0]]){assert.equal(item.parameters.top,3);checkTop(item);}
const sharedOpened=parseProject(JSON.stringify(oldFile({top:5})));
assert.equal(sharedOpened.draft.parameters.top,3,'draft restoration uses the shared setup top');
assert.equal(sharedOpened.operations[0].parameters.top,5,'saved operations retain their own stock parameters');
for(const item of [sharedOpened.draft,sharedOpened.operations[0]])checkTop(item);
for(const patches of [{faceZ:null},{allowance:null},{faceZ:99,allowance:20},{faceZ:-99,faceZRef:'stock-top'}]){
 const imported=parseProject(JSON.stringify(oldFile(patches)));
 for(const item of [imported.draft,imported.operations[0]])checkTop(item);
}
const incomplete=parseProject(JSON.stringify(oldFile({top:null,feed:null})));
assert.equal(incomplete.draft.parameters.top,null,'unfinished stock top stays blank');
assert.equal(incomplete.draft.parameters.feed,null,'unrelated unfinished machining fields stay blank');
assert.throws(()=>generate(model,incomplete.draft.parameters));
const noFace=oldFile();noFace.draft.parameters.operation='parallel';noFace.operations=noFace.operations.filter(item=>item.parameters.operation!=='face');
assert.equal(parseProject(JSON.stringify(noFace)).faceTopMigration,undefined,'old projects without facing do not produce a facing warning');
const manualV2=JSON.parse(raw);manualV2.draft.parameters.faceZ=-10;manualV2.draft.parameters.allowance=3;
checkTop(parseProject(JSON.stringify(manualV2)).draft);
const invalidMarker=JSON.parse(raw);invalidMarker.draft.parameters.faceZRef='model-top';
assert.throws(()=>parseProject(JSON.stringify(invalidMarker)),/faceZRef/);
const future=JSON.parse(raw);future.version=999;assert.throws(()=>parseProject(JSON.stringify(future)),/versão/);

// Every operation owns its coverage margins and pass count. Saving carries the
// configured values, never a preset, and never changes the shared stock size.
const configured=structuredClone(state);
configured.draft.parameters={...face,faceMarginX:.5,faceMarginY:1.75,faceMultiPass:true,faceExtraPasses:2,depth:.3};
configured.operations[0].parameters={...face,faceMarginX:2,faceMarginY:4,faceMultiPass:true,faceExtraPasses:3,depth:.8};
configured.operations.push({id:3,name:'Outro faceamento',toolNumber:1,parameters:{...face,faceMarginX:3,faceMarginY:.25,faceMultiPass:false,faceExtraPasses:7,depth:1.1}});
const configuredRaw=serializeProject(configured),configuredOpened=parseProject(configuredRaw);
for(const [saved,source] of [[configuredOpened.draft,configured.draft],[configuredOpened.operations[0],configured.operations[0]],[configuredOpened.operations[2],configured.operations[2]]]){
 for(const key of ['faceMarginX','faceMarginY','faceMultiPass','faceExtraPasses','depth'])assert.equal(saved.parameters[key],source.parameters[key],key+' survives the project snapshot');
 assert.equal(saved.parameters.allowance,0);assert.equal(saved.parameters.faceZ,0);assert.equal(saved.parameters.faceZRef,'stock-top');
}
assert.deepEqual(configuredOpened.setup,state.setup,'coverage margins do not enlarge or persist into the shared stock');
assert.deepEqual(configuredOpened.operations[1].parameters,modern.operations[1].parameters,'other strategies are not seeded with facing settings');
assert.equal(serializeProject(configuredOpened),configuredRaw,'multiple-pass facing has a stable portable round-trip');
configuredOpened.operations[0].parameters.faceMarginX=99;
assert.equal(configuredOpened.draft.parameters.faceMarginX,.5);assert.equal(configuredOpened.operations[2].parameters.faceMarginX,3);
assert.equal(configured.operations[0].parameters.faceMarginX,2,'imported parameter objects do not share state with live operations');

for(const version of [1,PROJECT_VERSION]){
 const beforeOptions=JSON.parse(raw);beforeOptions.version=version;
 for(const item of [beforeOptions.draft,beforeOptions.operations[0]])for(const key of ['faceMarginX','faceMarginY','faceMultiPass','faceExtraPasses'])delete item.parameters[key];
 const migrated=parseProject(JSON.stringify(beforeOptions));
 for(const item of [migrated.draft,migrated.operations[0]])checkTop(item);
}
for(const key of ['faceMarginX','faceMarginY','faceExtraPasses']){
 const unfinished=structuredClone(configured);unfinished.draft.parameters[key]=null;
 const draftRaw=serializeProject(unfinished),draftOpened=parseProject(draftRaw);
 assert.equal(draftOpened.draft.parameters[key],null,'autosave preserves the unfinished '+key+' field');
 assert.deepEqual(draftOpened.operations,parseProject(configuredRaw).operations,'an unfinished draft does not alter saved operations');
 assert.equal(serializeProject(draftOpened),draftRaw);
}
for(const [key,values] of Object.entries({faceMultiPass:[null,0,1,'true',{},[]],faceMarginX:[null,-.1,10001,'2',true],faceMarginY:[null,-1,10001,'0',false],faceExtraPasses:[null,0,-1,1.5,100001,'2',true]}))for(const value of values){
 const malformed=JSON.parse(configuredRaw);malformed.operations[0].parameters[key]=value;
 assert.throws(()=>parseProject(JSON.stringify(malformed)),/inválido/,'malformed committed '+key+' cannot import');
 const invalidLive=structuredClone(configured);invalidLive.operations[0].parameters[key]=value;
 assert.throws(()=>serializeProject(invalidLive),/inválido/,'malformed committed '+key+' cannot save');
}
const pollutedSetup=structuredClone(configured);Object.assign(pollutedSetup.setup,{faceMarginX:100,faceMarginY:100,faceMultiPass:true,faceExtraPasses:99});
assert.deepEqual(parseProject(serializeProject(pollutedSetup)).setup,state.setup,'operation-only fields are discarded from shared setup');
console.log('PASS: version-2 top-only facing, legacy depth/allowance neutralized, one-time migration notice, shared stock fallback, unfinished required fields and unrelated operations preserved; independent facing margins and multiple passes roundtrip with strict committed values and unfinished draft recovery.');
