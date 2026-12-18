import assert from 'node:assert/strict';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const model={triangles:[[0,0,-1,10,0,0,0,10,0]],size:[10,10,1]};
const state={name:'Suavização opcional',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'parallel',smoothPath:true,smoothingTolerance:null},name:'Rascunho',toolNumber:2,editingId:null,pending:true},operations:[{id:1,name:'Legado',toolNumber:2,parameters:{operation:'parallel'}},{id:2,name:'Suavizado',toolNumber:2,parameters:{operation:'parallel',smoothPath:true,smoothingTolerance:.02}},{id:3,name:'Desligado',toolNumber:2,parameters:{operation:'parallel',smoothPath:false,smoothingTolerance:.03}}],tools:[]};
const raw=serializeProject(state),opened=parseProject(raw);
assert.equal(opened.draft.parameters.smoothPath,true);assert.equal(opened.draft.parameters.smoothingTolerance,null,'unfinished draft preserves the blank tolerance');
assert.equal(opened.operations[1].parameters.smoothPath,true);assert.equal(opened.operations[1].parameters.smoothingTolerance,.02);
assert.equal(opened.operations[2].parameters.smoothPath,false);assert.equal(opened.operations[2].parameters.smoothingTolerance,.03,'turning smoothing off does not erase its saved tolerance');
assert.equal(Object.hasOwn(opened.operations[0].parameters,'smoothPath'),false);assert.equal(Object.hasOwn(opened.operations[0].parameters,'smoothingTolerance'),false,'legacy absence preserves engine defaults');
assert.equal(serializeProject(opened),raw);
for(const value of ['true','false',0,1,null,{},[]]){
 const malformed=structuredClone(state);malformed.draft.parameters.smoothPath=value;assert.throws(()=>serializeProject(malformed),/Suavizar percurso/);
 const json=JSON.parse(raw);json.operations[1].parameters.smoothPath=value;assert.throws(()=>parseProject(JSON.stringify(json)),/Suavizar percurso/);
}
for(const tolerance of [0,-.01,NaN,Infinity,-Infinity,'0.01',true,null]){
 const malformed=structuredClone(state);malformed.operations[1].parameters.smoothingTolerance=tolerance;
 assert.throws(()=>serializeProject(malformed),/suavização|smoothingTolerance/);
}
for(const tolerance of [.000001,.01,.025,1,1000]){
 const valid=structuredClone(state);valid.operations[1].parameters.smoothingTolerance=tolerance;
 assert.equal(parseProject(serializeProject(valid)).operations[1].parameters.smoothingTolerance,tolerance,'store the requested value; engine computes any effective limit');
}
for(const operation of ['face','rough','adaptive3d','contours2d','profile2d']){
 const unsupported=structuredClone(state);unsupported.operations[1].parameters={operation,smoothPath:true,smoothingTolerance:.01};
 assert.throws(()=>serializeProject(unsupported),/somente no Paralelo 3D/);
}
console.log('Smoothing project: independent flags/tolerances, legacy defaults, blank draft and strict validation passed.');
