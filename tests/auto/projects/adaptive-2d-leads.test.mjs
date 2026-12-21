import test from 'node:test';
import assert from 'node:assert/strict';
import {loadConfigurationState,parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {leadErrors} from '../../../src/cam/leads/options.js';

const {model,p}=fixture(true);
const base={...p,adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2};
const leads={enabled:true,reverse:false,match:false,entry:{mode:'auto'},exit:{mode:'auto'},
 in:{length:1,radius:2,angle:80,vertical:.25,side:'left'},out:{length:.5,radius:.3,angle:45,vertical:.1,side:'right'}};
function job(parameters){
 return {name:'Adaptive leads',originalModel:model,setup:{},tools:[],
  draft:{parameters,toolNumber:1,pending:true},operations:[{id:1,name:'Pocket',toolNumber:1,parameters}]};
}
test('Adaptive 2D · independent approach and exit survive editing, save/reopen and autosaved drafts',()=>{
 for(const adaptive2dStrategy of ['engagement','trochoidal','auto']){
  const state=job({...base,adaptive2dStrategy,leads});
  state.draft.parameters={...state.draft.parameters,leads:{...leads,match:true}};
  const raw=serializeProject(state),file=JSON.parse(raw);
  assert.equal(file.version,40);
  assert.equal(file.leadBaseVersion,20);
  const restored=parseProject(raw);
  const saved=restored.operations[0].parameters;
  assert.equal(saved.adaptive2dStrategy,adaptive2dStrategy);
  assert.equal(saved.adaptive2dMotion,base.adaptive2dMotion);
  assert.equal(saved.adaptive2dRampAngle,base.adaptive2dRampAngle);
  assert.equal(saved.adaptive2dHelixDiameter,base.adaptive2dHelixDiameter);
  assert.deepEqual(saved.leads,leads);
  assert.equal(restored.draft.pending,true);
  assert.deepEqual(restored.draft.parameters.leads,state.draft.parameters.leads);
  assert.equal(serializeProject(restored),raw);
  const draftOnly=serializeProject({...state,operations:[]});
  assert.equal(JSON.parse(draftOnly).version,40);
  assert.deepEqual(parseProject(draftOnly).draft.parameters.leads,state.draft.parameters.leads);
 }
});
test('Adaptive 2D · disabled and legacy jobs preserve their previous project formats and separate setup state',()=>{
 for(const parameters of [p,base]){
  const raw=serializeProject(job(parameters));
  assert.equal(serializeProject(job({...parameters,leads:{enabled:false}})),raw);
  assert.equal(JSON.parse(raw).version,parameters===p?2:20);
  assert.equal(parseProject(raw).operations[0].parameters.leads,undefined);
 }
 const configurations=[base,{...base,leads}].map((parameters,i)=>({
  id:'47c6eb47-3696-4bab-9b2b-3d0113430db'+i,name:'Setup '+i,state:job(parameters)
 }));
 const file=serializeProject({...configurations[0].state,activeConfigurationId:configurations[0].id,configurations});
 const lazy=parseProject(file,{lazyConfigurations:true});
 const copy=parseProject(serializeProject(lazy));
 for(const state of [copy,lazy]){
  assert.deepEqual(state.configurations.map(c=>loadConfigurationState(c.state).operations[0].parameters.leads),[undefined,leads]);
 }
});
test('Adaptive 2D · the version guard also covers jobs containing multiple conventional pocket picks',()=>{
 const state=job({...base,leads});
 const entry={mode:'preferred',x:5,y:6,additional:[{x:8,y:6}]};
 state.draft.parameters=base;
 state.operations.push({id:2,name:'Other pockets',toolNumber:1,parameters:{...p,operation:'contours2d',leads:{enabled:true,entry}}});
 const raw=serializeProject(state),saved=parseProject(raw),file=JSON.parse(raw);
 assert.equal(file.version,40);
 assert.deepEqual(saved.operations[0].parameters.leads,leads);
 assert.equal(saved.operations[1].parameters.leads.entry.additional[0].x,8);
 for(const version of [20,38,39])assert.throws(()=>parseProject(JSON.stringify({...file,version})),/versão/);
 assert.throws(()=>parseProject(JSON.stringify({...file,leadBaseVersion:2})),/versão/);
 assert.throws(()=>parseProject(JSON.stringify({...file,baseVersion:undefined})),/versão/);
 delete file.operations[0].parameters.leads;
 assert.throws(()=>parseProject(JSON.stringify(file)),/versão/);
});
test('Adaptive 2D · no silent downgrade to older adaptive planning, manual points or reversed cutting',()=>{
 const point={mode:'preferred',kind:'point',x:7,y:8};
 for(const params of [{...p,leads},{...base,leads:{...leads,entry:point}},{...base,leads:{...leads,exit:point}},
  {...base,leads:{...leads,reverse:true}}]){
  assert.throws(()=>validateOperationParameters(params,model.triangles.length),{message:leadErrors.unsupported});
  assert.throws(()=>serializeProject(job(params)),{message:leadErrors.unsupported});
 }
 const file=JSON.parse(serializeProject(job({...base,leads})));
 delete file.operations[0].parameters.adaptive2dStrategy;
 assert.throws(()=>parseProject(JSON.stringify(file)),{message:leadErrors.unsupported});
});
