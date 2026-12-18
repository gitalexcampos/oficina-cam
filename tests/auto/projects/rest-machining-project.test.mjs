import assert from 'node:assert/strict';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const model={triangles:[[0,0,-1,10,0,0,0,10,0]],size:[10,10,1]};
const state={name:'Desbaste do restante',modelName:'Exemplo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{operation:'adaptive3d',restMachining:true},name:'Rascunho',toolNumber:1,editingId:null,pending:true},operations:[{id:1,name:'Inicial',toolNumber:1,selected:false,parameters:{operation:'adaptive3d'}},{id:2,name:'Restante',toolNumber:2,selected:true,parameters:{operation:'adaptive3d',restMachining:true}},{id:3,name:'Bloco completo',toolNumber:1,parameters:{operation:'adaptive3d',restMachining:false}}],tools:[]};
const raw=serializeProject(state),opened=parseProject(raw);
assert.equal(opened.draft.parameters.restMachining,true);
assert.equal(opened.operations[1].parameters.restMachining,true);
assert.equal(opened.operations[2].parameters.restMachining,false);
assert.equal(Object.hasOwn(opened.operations[0].parameters,'restMachining'),false,'legacy absence stays disabled without rewriting other parameters');
assert.equal(opened.operations[0].selected,false,'hidden predecessors remain in the sequence');
assert.equal(serializeProject(opened),raw,'save/open/save is deterministic');
for(const value of ['true','false',0,1,null,{},[]]){
 const malformed=structuredClone(state);malformed.draft.parameters.restMachining=value;
 assert.throws(()=>serializeProject(malformed),/estoque das operações anteriores/i);
 const encoded=JSON.parse(raw);encoded.operations[1].parameters.restMachining=value;
 assert.throws(()=>parseProject(JSON.stringify(encoded)),/estoque das operações anteriores/i);
}
for(const operation of ['face','rough','parallel','contours2d','profile2d']){
 const unsupported=structuredClone(state);unsupported.operations[1].parameters={operation,restMachining:true};
 assert.throws(()=>serializeProject(unsupported),/somente no Desbaste 3D/);
}
const transient=structuredClone(state);transient.draft.parameters.previousOperations=[{id:1,name:'Contexto temporário',result:{paths:[[[0,0,0],[10,0,0]]]}}];transient.context={previousOperations:transient.draft.parameters.previousOperations};
assert.equal(serializeProject(transient),raw,'runtime stock and predecessor paths are never duplicated in the portable project');
const legacy=structuredClone(state);delete legacy.draft.parameters.restMachining;legacy.operations=[legacy.operations[0]];
const old=parseProject(serializeProject(legacy));assert.equal(old.draft.parameters.restMachining,undefined);assert.equal(old.operations[0].parameters.restMachining,undefined);
console.log('Rest machining project: opt-in flags, legacy absence, per-operation isolation, strict booleans and transient-context exclusion passed.');
