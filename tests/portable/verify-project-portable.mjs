import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {serializeProject,parseProject} from '../../src/projects/project.js';
import {normalize,rotateModel,generate,gcode} from '../../src/cam/engine.js';
import {defaultLibraryTools} from '../../src/tools/tool-library.js';
import {createProgram,programGcode,requiresToolChange} from '../../src/postprocessors/program.js';
import {motionPlan} from '../../src/simulation/simulation.js';

const html=fs.readFileSync(process.argv[2]??new URL('../../portable-output/Oficina-CAM.html',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];
assert.ok(script,'portable app script exists');new vm.Script(script,{filename:'portable-app.js'});
const marker='const workerURL=URL.createObjectURL(new Blob([',start=script.indexOf(marker),workerStart=start+marker.length,workerEnd=script.indexOf('],{type:"text/javascript"}));',workerStart);
assert.ok(start>0&&workerEnd>workerStart,'embedded calculation worker exists');
const portable=new Function(script.slice(0,start)+'return {serializeProject,parseProject,rotateModel,initWorkspace,createProgram,programGcode,requiresToolChange,motionPlan,gcode,getPostProcessor,renderPostProcessorUI};')();
assert.equal(typeof portable.initWorkspace,'function','workspace module parses beside project serialization without duplicate declarations');
assert.equal(typeof portable.renderPostProcessorUI,'function','post selector module is included in the main bundle');
const model=normalize([[.123456789,.234567891,0,12.345678912,.234567891,4,12.345678912,10.987654321,4],[.123456789,.234567891,0,12.345678912,10.987654321,4,.123456789,10.987654321,0]]);
const p={operation:'parallel',tool:'ball',diameter:4,flute:15,step:1,resolution:.5,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,marginX:0,marginY:0,top:1,bottomMargin:2,direction:'x',originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-bottom',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1};
const state={name:'Projeto portátil',modelName:'Modelo de teste',originalModel:model,rotation:[0,0,90],setup:{marginX:0,marginY:0,top:1,bottomMargin:2,originAxis:'y-',originRef:'stock',originPoint:4,originZ:'stock-bottom'},draft:{name:'Próximo acabamento',toolNumber:null,editingId:null,editingDirty:false,pending:true,parameters:{...p,meshTolerance:null},rotationInputs:[0,null,90],rotationPending:true,needsAreaReview:false},operations:[{id:5,name:'Desbaste',toolNumber:1,parameters:{...p,operation:'rough',tool:'flat'},result:{paths:[[[0,0,0],[1,1,0]]]}},{id:7,name:'Acabamento',toolNumber:2,selected:false,parameters:p}],tools:defaultLibraryTools(),source:{key:'portable-test',name:'modelo.stl',lastModified:1731000000000,size:184},view:{yaw:-.6,pitch:.8,zoom:1.5,panX:20,panY:-4,showPath:true,showLimits:false,simulationQuality:'detail',simulationView:'stock',simulationSpeed:50,lighting:'raking',lightAngle:315,contrast:60,showTool:true}};
const sourceRaw=serializeProject(state),portableRaw=portable.serializeProject(state);
assert.equal(portableRaw,sourceRaw,'browser bundle uses exactly the same project format');
const restored=portable.parseProject(sourceRaw);assert.deepEqual(restored,parseProject(portableRaw),'projects open interchangeably between modular and portable builds');
assert.equal(restored.postProcessor,'mach3','old projects retain the initial Mach3 post');
for(const postProcessor of ['mach3','grbl','linuxcnc']){
 const selected={...state,postProcessor},source=serializeProject(selected),bundled=portable.serializeProject(selected);
 assert.equal(bundled,source,'all post selections serialize identically');
 assert.equal(portable.parseProject(source).postProcessor,postProcessor);
 assert.equal(parseProject(bundled).postProcessor,postProcessor);
}
assert.throws(()=>portable.parseProject(JSON.stringify({...JSON.parse(sourceRaw),postProcessor:'invalid'})),/Pós-processador inválido/);
assert.deepEqual(restored.originalModel,model,'embedded mesh preserves float64 geometry');
assert.deepEqual(portable.rotateModel(restored.originalModel,restored.rotation),rotateModel(model,state.rotation));
assert.ok(restored.operations.every(op=>!Object.hasOwn(op,'result')),'opening never restores cached toolpaths');
assert.equal(restored.draft.pending,true,'portable project preserves pending draft guard');assert.equal(restored.operations[0].selected,true,'legacy omitted selection defaults on');assert.equal(restored.operations[1].selected,false,'portable project preserves unchecked operation');
assert.equal(restored.draft.toolNumber,null);assert.equal(restored.draft.parameters.meshTolerance,null);
assert.throws(()=>portable.parseProject(JSON.stringify({...JSON.parse(sourceRaw),version:999})),/versão/);
let computed,error;const worker={postMessage(message){if(message.error)error=message.error;if(message.result)computed=message.result;}};
const workerCode=JSON.parse(script.slice(workerStart,workerEnd)),workerAPI=new Function('self',workerCode+'\nreturn {gcode,programGcode,createProgram,getPostProcessor};')(worker);
assert.ok(!workerCode.includes('function renderPostProcessorUI('),'worker includes post-processing but no DOM export controls');
const oriented=portable.rotateModel(restored.originalModel,restored.rotation);
const calculated=[];
for(const operation of restored.operations){
 computed=error=null;worker.onmessage({data:{model:oriented,p:operation.parameters}});assert.equal(error,null);
 const expected=generate(oriented,operation.parameters);assert.deepEqual(computed,expected,'restored operation recalculates through the embedded worker');assert.equal(gcode(computed),gcode(expected));
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const options={postProcessor},nc=gcode(expected,options);
  assert.equal(portable.gcode(computed,options),nc,'main bundle emits identical '+postProcessor+' NC');
  assert.equal(workerAPI.gcode(computed,options),nc,'worker includes the complete '+postProcessor+' post');
 }
 calculated.push({...operation,result:computed});
}
// The combined bundle must not resolve a tool by T number. Separate operation
// snapshots can reuse that number and still need a physical change boundary.
const reused=calculated.map(entry=>({...entry,toolNumber:1}));
const sameNumberState={...state,operations:state.operations.map(entry=>({...entry,toolNumber:1}))};
const sameNumberRestored=portable.parseProject(portable.serializeProject(sameNumberState));
assert.deepEqual(sameNumberRestored.operations.map(entry=>[entry.toolNumber,entry.parameters.tool]),[[1,'flat'],[1,'ball']],'portable project keeps distinct tool geometry for repeated T numbers');
const sourceProgram=createProgram(reused),portableProgram=portable.createProgram(reused);
assert.equal(portable.requiresToolChange(reused[0],reused[1]),requiresToolChange(reused[0],reused[1]));
assert.equal(portableProgram.toolChanges,1);
const reusedNC=portable.programGcode(portableProgram);
assert.equal(reusedNC,programGcode(sourceProgram),'portable combined export keeps operation-local tool changes');
assert.equal(reusedNC.split('\n').filter(line=>line==='T1 M6').length,1);
assert.ok(reusedNC.includes('(MESMO NUMERO T1 - FRESA DIFERENTE - TROCA OBRIGATORIA)'));
const portableBoundaries=portable.motionPlan(portableProgram).boundaries.map(boundary=>boundary.toolChange);
assert.deepEqual(portableBoundaries,[false,true]);
assert.deepEqual(portableBoundaries,motionPlan(sourceProgram).boundaries.map(boundary=>boundary.toolChange),'portable simulation uses the same physical-tool boundary as source');
const feedOnly=[reused[0],{...reused[0],name:'Mesmo corpo com outro avanço',result:{...reused[0].result,p:{...reused[0].result.p,feed:1000,plunge:200,rpm:16000}}}];
const feedProgram=portable.createProgram(feedOnly);
assert.equal(feedProgram.toolChanges,0);assert.equal(portable.requiresToolChange(...feedOnly),false);
assert.ok(!/^T\d+ M6$/m.test(portable.programGcode(feedProgram)),'feed/rpm edits do not add a tool replacement');
assert.deepEqual(portable.motionPlan(feedProgram).boundaries.map(boundary=>boundary.toolChange),[false,false]);
for(const postProcessor of ['mach3','grbl','linuxcnc']){
 const options={postProcessor},source=programGcode(createProgram(feedOnly),options);
 assert.equal(portable.programGcode(feedProgram,options),source,'main combined '+postProcessor+' output matches modular source');
 assert.equal(workerAPI.programGcode(workerAPI.createProgram(feedOnly),options),source,'worker combined '+postProcessor+' output matches modular source');
 if(postProcessor!=='mach3'){
  assert.throws(()=>portable.programGcode(portableProgram,options),/exporte uma ferramenta por arquivo/);
  assert.throws(()=>workerAPI.programGcode(workerAPI.createProgram(reused),options),/exporte uma ferramenta por arquivo/);
 }
}
console.log('PASS: portable main/worker syntax, project/source format parity and post roundtrips, exact embedded mesh, orientation, draft blanks, worker recalculation, Mach3/GRBL/LinuxCNC single/combined NC parity, and same-number cutter-change guards/export/simulation parity.');
