import assert from 'node:assert/strict';
import {defaultLibraryTools,validateLibraryTool,serializeToolLibrary,parseToolLibrary} from '../../../src/tools/tool-library.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {normalize,generate,gcodeLines} from '../../../src/cam/engine.js';

const keys=['shankDiameter','holderDiameter','holderLength'],base=defaultLibraryTools()[0];
// These metric reference mills now specify a shank. A holder still belongs to the machine.
for(const tool of defaultLibraryTools()){
 assert.equal(tool.shankDiameter,4);
 for(const key of ['holderDiameter','holderLength'])assert.equal(Object.hasOwn(tool,key),false,'default tools must not invent '+key);
 const legacy={...tool};
 delete legacy.shankDiameter;
 const [restored]=parseToolLibrary(serializeToolLibrary([legacy]));
 for(const key of keys)assert.equal(Object.hasOwn(restored,key),false,'a tool without measurements must not acquire '+key);
}
const geometry={shankDiameter:4,holderDiameter:20,holderLength:30},registered={id:base.id,...validateLibraryTool({...base,...geometry})};
for(const key of keys)assert.equal(registered[key],geometry[key]);
assert.deepEqual(parseToolLibrary(serializeToolLibrary([registered])),[registered]);
for(const unknown of [undefined,null,'']){const tool=validateLibraryTool({...base,...Object.fromEntries(keys.map(key=>[key,unknown]))});for(const key of keys)assert.equal(Object.hasOwn(tool,key),false,'unknown geometry remains absent in the library');}
for(const key of keys)for(const bad of [0,-1,Infinity,NaN,'4',true,2000.1])assert.throws(()=>validateLibraryTool({...base,[key]:bad}),/informe um número/);
for(const key of keys)for(const value of [.001,2000])assert.equal(validateLibraryTool({...base,[key]:value})[key],value);
// Each component can be registered independently. Missing values do not become
// the cutter diameter, zero, a manufacturer's default, or another component.
const partial=validateLibraryTool({...base,shankDiameter:undefined,holderDiameter:3});
assert.equal(partial.holderDiameter,3);
assert.equal(partial.shankDiameter,undefined);
assert.equal(partial.holderLength,undefined);
const model=normalize([[0,0,0,10,0,2,0,10,1]]);
const parameters={operation:'parallel',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,step:1,resolution:1,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x'};
const state={name:'Montagem da ferramenta',modelName:'Modelo.stl',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:{...parameters,shankDiameter:null,holderDiameter:20,holderLength:null},name:'Rascunho',toolNumber:1,editingId:null,pending:true},operations:[{id:1,name:'Medida',toolNumber:1,parameters:{...parameters,...geometry}},{id:2,name:'Desconhecida',toolNumber:1,parameters:{...parameters,shankDiameter:null}},{id:3,name:'Antiga',toolNumber:1,parameters}],tools:[registered]};
const raw=serializeProject(state),opened=parseProject(raw);
assert.equal(serializeProject(opened),raw);for(const key of keys)assert.equal(opened.operations[0].parameters[key],geometry[key]);
assert.equal(opened.operations[1].parameters.shankDiameter,null);assert.equal(opened.draft.parameters.holderLength,null);
assert.equal(opened.operations[2].parameters.shankDiameter,undefined);
assert.equal(opened.operations[2].parameters.holderDiameter,undefined);
assert.deepEqual(opened.tools,[registered]);
for(const key of keys)for(const bad of [0,-1,Infinity,'4',true,2000.1]){const changed=structuredClone(state);changed.operations[0].parameters[key]=bad;assert.throws(()=>serializeProject(changed),/Geometria da montagem|Parâmetro/);}
const original=generate(model,parameters),withAssembly=generate(model,{...parameters,...geometry});
assert.deepEqual(withAssembly.paths,original.paths,'inspection-only assembly fields cannot modify CAM paths');
assert.deepEqual([...gcodeLines(withAssembly)],[...gcodeLines(original)],'inspection-only fields cannot modify Mach3 output');
console.log('PASS: optional assembly geometry validation, unknown defaults, library/project round trips and unchanged CAM/G-code.');
