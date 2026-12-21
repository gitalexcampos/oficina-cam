import test from 'node:test';
import assert from 'node:assert/strict';
import {loadConfigurationState,parseProject,serializeProject,validateOperationParameters} from '../../../src/projects/project.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';

const originalModel={size:[48,20,6],triangles:[[0,0,0,48,0,0,48,20,0],[0,0,0,48,20,0,0,20,0],[0,0,-6,48,20,-6,48,0,-6]]};
const opening=x=>({planeZ:0,seed:[x+5,10],loops:[[[x,2],[x+10,2],[x+10,18],[x,18]]]});
const makeJob=parameters=>({
 name:'Pockets',originalModel,setup:{},tools:[],
 draft:{name:'Draft',toolNumber:1,parameters:{...parameters},editingId:1,pending:true},
 operations:[{id:1,name:'Roughing',toolNumber:1,parameters:{...parameters}}]
});

test('3D Roughing · draft and saved operations retain independent order, regions and cutting strategies',()=>{
 for(const options of [{},{restMachining:true},{adaptiveEngagement:true,adaptiveMotion:'hybrid'},
  {adaptiveEngagement:true,adaptiveStrategy:'trochoidal',adaptiveMotion:'continuous'},
  {adaptiveEngagement:true,adaptiveStrategy:'auto',adaptiveMotion:'exact'}]){
  const p={operation:'adaptive3d',areaMode:'cavity',areaCavities:[opening(34),opening(2)],contourOrder:'cavity',depth:4,...options};
  const state=makeJob(p);
  state.draft.parameters.contourOrder='layer';
  const raw=serializeProject(state),restored=parseProject(raw),saved=restored.operations[0].parameters;
  assert.equal(restored.draft.parameters.contourOrder,'layer');
  assert.equal(restored.draft.pending,true);
  assert.equal(saved.contourOrder,'cavity');
  assert.equal(saved.depth,4);
  assert.deepEqual(saved.areaCavities.map(c=>c.seed),[[39,10],[7,10]]);
  for(const [key,value] of Object.entries(options))assert.equal(saved[key],value);
  assert.equal(updateSetupParameters(saved,{top:1,originPoint:3}).contourOrder,'cavity');
  assert.equal(serializeProject(restored),raw);
 }
});

test('3D Roughing · old files keep the absent order and each packed setup keeps its own value',()=>{
 const plain=makeJob({operation:'adaptive3d',areaMode:'stock'});
 const data=JSON.parse(serializeProject(plain));
 for(const version of [1,data.version]){
  const legacy=parseProject(JSON.stringify({...data,version}));
  const saved=parseProject(serializeProject(legacy));
  for(const item of [saved.draft,...saved.operations])assert.ok(!Object.hasOwn(item.parameters,'contourOrder'));
 }
 const configurations=['cavity','layer'].map((contourOrder,i)=>({
  id:'87b1e33e-d98a-4a05-ac42-00000000000'+i,name:'Part '+i,
  state:makeJob({operation:'adaptive3d',areaMode:'faces',areaFaces:[0,1],contourOrder})
 }));
 const raw=serializeProject({...configurations[0].state,activeConfigurationId:configurations[0].id,configurations});
 const loaded=parseProject(raw,{lazyConfigurations:true});
 assert.deepEqual(loaded.configurations.map(c=>loadConfigurationState(c.state).operations[0].parameters.contourOrder),['cavity','layer']);
});

test('3D Roughing · refuse corrupt orders and prevent order leaking into other operations',()=>{
 const state=makeJob({operation:'adaptive3d',contourOrder:'cavity'});
 for(const value of [false,null,1,'','region',[],{}]){
  const raw=JSON.parse(serializeProject(state));
  raw.operations[0].parameters.contourOrder=value;
  assert.throws(()=>parseProject(JSON.stringify(raw)),/contourOrder/);
  assert.throws(()=>serializeProject(makeJob({operation:'adaptive3d',contourOrder:value})),/contourOrder/);
 }
 for(const operation of ['adaptive2d','parallel','profile2d','face','rough']){
  assert.throws(()=>validateOperationParameters({operation,contourOrder:'cavity'},3),/Ordem de usinagem/);
 }
 assert.throws(()=>validateOperationParameters({...state.draft.parameters,contourMultiLayer:true},3),/Múltiplas passadas/);
 assert.equal(validateOperationParameters({operation:'contours2d',contourOrder:'layer'},3).contourOrder,'layer');
});
