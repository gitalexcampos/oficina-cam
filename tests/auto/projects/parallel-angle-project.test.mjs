import assert from 'node:assert/strict';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const model={triangles:[[0,0,-1,10,0,0,0,10,0]],size:[10,10,1]},angles=[-1e8,-450,-37.5,0,45,90,450,1e8];
const state={name:'Passadas oblíquas',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'parallel',parallelAngle:null,direction:'y'},name:'Rascunho',toolNumber:2,editingId:null,pending:true},operations:angles.map((parallelAngle,index)=>({id:index+1,name:'Ângulo '+parallelAngle,toolNumber:2,parameters:{operation:'parallel',parallelAngle,direction:'y'}})),tools:[]};
const raw=serializeProject(state),opened=parseProject(raw);
assert.deepEqual(opened.operations.map(e=>e.parameters.parallelAngle),angles,'persist the signed user value, not its engine-normalized equivalent');
assert.equal(opened.draft.parameters.parallelAngle,null,'blank draft survives autosave');
assert.equal(serializeProject(opened),raw,'opening and saving is deterministic');
for(const direction of ['x','y']){
 const legacy=structuredClone(state);legacy.draft.parameters={operation:'parallel',direction};legacy.operations[0].parameters={operation:'parallel',direction};
 const restored=parseProject(serializeProject(legacy));
 assert.equal(restored.operations[0].parameters.direction,direction);assert.equal(Object.hasOwn(restored.operations[0].parameters,'parallelAngle'),false,'legacy fallback remains available to engine and UI');
 assert.equal(Object.hasOwn(restored.draft.parameters,'parallelAngle'),false);
 assert.deepEqual(restored.operations.slice(1),opened.operations.slice(1),'other operation snapshots do not inherit direction');
}
for(const parallelAngle of ['45',true,NaN,Infinity,-Infinity,100000001,-100000001]){
 const malformed=structuredClone(state);malformed.operations[0].parameters.parallelAngle=parallelAngle;
 assert.throws(()=>serializeProject(malformed),/parallelAngle/);
 if(Number.isFinite(parallelAngle)||typeof parallelAngle!=='number'){
  const parsed=JSON.parse(raw);parsed.operations[0].parameters.parallelAngle=parallelAngle;assert.throws(()=>parseProject(JSON.stringify(parsed)),/parallelAngle/);
 }
}
console.log('Parallel angle project: operation isolation, signed round-trips, legacy/blank preservation and validation passed.');
