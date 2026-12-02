import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {serializeProject,parseProject} from './dist/project.js';
import {normalize,rotateModel,generate,gcode} from './dist/engine.js';
import {defaultLibraryTools} from './dist/tool-library.js';

const html=fs.readFileSync(process.argv[2]??'site/index.html','utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];
assert.ok(script,'portable app script exists');new vm.Script(script,{filename:'portable-app.js'});
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker),workerStart=start+marker.length,workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart,'embedded calculation worker exists');
const portable=new Function(script.slice(0,start)+'return {serializeProject,parseProject,rotateModel,initWorkspace};')();
assert.equal(typeof portable.initWorkspace,'function','workspace module parses beside project serialization without duplicate declarations');
const model=normalize([[.123456789,.234567891,0,12.345678912,.234567891,4,12.345678912,10.987654321,4],[.123456789,.234567891,0,12.345678912,10.987654321,4,.123456789,10.987654321,0]]);
const p={operation:'parallel',tool:'ball',diameter:4,flute:15,step:1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,marginX:0,marginY:0,top:1,bottomMargin:2,direction:'x',originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-bottom',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1};
const state={name:'Projeto portátil',modelName:'Modelo de teste',originalModel:model,rotation:[0,0,90],setup:{marginX:0,marginY:0,top:1,bottomMargin:2,originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-bottom'},draft:{name:'Próximo acabamento',toolNumber:null,editingId:null,editingDirty:false,pending:true,parameters:{...p,meshTolerance:null},rotationInputs:[0,null,90],rotationPending:true,needsAreaReview:false},operations:[{id:5,name:'Desbaste',toolNumber:1,parameters:{...p,operation:'rough',tool:'flat'},result:{paths:[[[0,0,0],[1,1,0]]]}},{id:7,name:'Acabamento',toolNumber:2,selected:false,parameters:p}],tools:defaultLibraryTools(),source:{key:'portable-test',name:'modelo.stl',lastModified:1731000000000,size:184},view:{yaw:-.6,pitch:.8,zoom:1.5,panX:20,panY:-4,showPath:true,showLimits:false,simulationQuality:'detail',simulationView:'stock',simulationSpeed:50,lighting:'raking',lightAngle:315,contrast:60,showTool:true}};
const sourceRaw=serializeProject(state),portableRaw=portable.serializeProject(state);
assert.equal(portableRaw,sourceRaw,'browser bundle uses exactly the same project format');
const restored=portable.parseProject(sourceRaw);assert.deepEqual(restored,parseProject(portableRaw),'projects open interchangeably between modular and portable builds');
assert.deepEqual(restored.originalModel,model,'embedded mesh preserves float64 geometry');
assert.deepEqual(portable.rotateModel(restored.originalModel,restored.rotation),rotateModel(model,state.rotation));
assert.ok(restored.operations.every(op=>!Object.hasOwn(op,'result')),'opening never restores cached toolpaths');
assert.equal(restored.draft.pending,true,'portable project preserves pending draft guard');assert.equal(restored.operations[0].selected,true,'legacy omitted selection defaults on');assert.equal(restored.operations[1].selected,false,'portable project preserves unchecked operation');
assert.equal(restored.draft.toolNumber,null);assert.equal(restored.draft.parameters.meshTolerance,null);
assert.throws(()=>portable.parseProject(JSON.stringify({...JSON.parse(sourceRaw),version:999})),/versão/);
let computed,error;const worker={postMessage(message){if(message.error)error=message.error;if(message.result)computed=message.result;}};
new Function('self',JSON.parse(script.slice(workerStart,workerEnd)))(worker);
const oriented=portable.rotateModel(restored.originalModel,restored.rotation);
for(const operation of restored.operations){
 computed=error=null;worker.onmessage({data:{model:oriented,p:operation.parameters}});assert.equal(error,null);
 const expected=generate(oriented,operation.parameters);assert.deepEqual(computed,expected,'restored operation recalculates through the embedded worker');assert.equal(gcode(computed),gcode(expected));
}
console.log('PASS: portable app syntax, project/source format parity, exact embedded mesh, orientation, draft blanks, two ordered tools/operations and worker recalculation/full NC parity.');
