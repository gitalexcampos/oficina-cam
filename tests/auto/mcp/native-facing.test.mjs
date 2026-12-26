import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {nativeOperationDescriptor} from '../../../src/application/operation-registry.js';
import {resolveNativeOperation} from '../../../src/application/operation-resolution.js';
import {createMCPApplication} from '../../../src/desktop/mcp-app.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {defaultPresetForTool,presetProposal} from '../../../src/tools/preset-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {operationNames,prepareMachiningContext,withPreviousPlanarHeight} from '../../../src/postprocessors/program.js';
import {toolpathDisplay} from '../../../src/ui/path-display.js';
import {manualFacing,calculateReference,fingerprint,postReference} from '../../helpers/cam-reference.mjs';
import expected from '../../fixtures/cam-reference.json' with {type:'json'};

const {model,p}=manualFacing(),machine=defaultMachineProfile();
const setup={...Object.fromEntries(['marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originAxis'].map(key=>[key,p[key]])),
 originX:0,originY:0,originZValue:0};
const snapshot={...p,...setup,faceSelectionMode:'curved',faceAngle:20,taperAngle:5,shankDiameter:null};
const workbench={mode:'xyz',channel:'workbench',authorize:()=>true,model,snapshot};
const resolve=(patch,host=workbench)=>resolveNativeOperation('face',1,host,patch);

// Use the real editor reader and generation callback. Only the worker and
// unrelated screen effects are replaced, so the assertion covers its payload.
const source=readFileSync('src/app/app.js','utf8');
function editor(values){
 const nodes=new Map(),jobs=[],errors=[];
 const $=id=>{
  if(!nodes.has(id))nodes.set(id,{value:String(values[id]??''),checked:values[id]===true,scrollIntoView(){}});
  return nodes.get(id);
 };
 const c={calculationJobs:createCalculationJobs(),$,model,operation:'face',selectedFaces:new Set(values.areaFaces),cavitySelections:values.areaCavities,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),resolveNativeOperation,
  operationNames,withPreviousPlanarHeight,prepareMachiningContext,selectedMachine:machine,fixtureManager:null,
  version:0,calculationTimer:0,worker:null,cavityWorker:null,projectIOBusy:false,draftNeedsAreaReview:false,rotationPending:false,
  entries:[],editingId:null,invalidate(){},setAreaPicking(){},setTimeout(){},clearTimeout(){},clearSimulation(){},renderProgram(){},
  status(message,kind){if(kind==='error')errors.push(message);},Worker:class{postMessage(job){jobs.push(structuredClone(job));}}};
 const reader=source.slice(source.indexOf('function readParameters()'),source.indexOf('function currentLimits()'));
 const handler=source.slice(source.indexOf("$('generate').onclick=()=>{"),source.indexOf('function selectedEntries()'));
 vm.runInNewContext(reader+'\n'+handler,c);$('generate').onclick();
 assert.deepEqual(errors,[]);assert.equal(jobs.length,1);
 return jobs[0];
}

function mcp(){
 const tools=defaultLibraryTools(),presets=[defaultPresetForTool(tools[0],'softwood')];
 const state={id:'P7',setupId:'S1',active:true,revision:31,rotation:[0,0,0],model,setup,machine,
  defaults:{...snapshot,operation:'parallel',faceMultiPass:false,faceExtraPasses:1,step:1,depth:1},entries:[],nextOperationId:1};
 const app=createMCPApplication({state:()=>state,busy:()=>null,libraries:()=>({tools,presets}),
  commitOperations(entries){state.entries=entries;state.revision++;}});
 const call=(args,allowChanges=true)=>app.call(state.entries.length?'update_operation':'add_operation',
  {projectId:state.id,expectedRevision:state.revision,...(state.entries.length?{operationId:1}:{operation:'face'}),...args},{allowChanges});
 return {state,tools,presets,call};
}

test('B0 facing through the editor, MCP and workbench has identical physical inputs and local output',async()=>{
 const job=editor(snapshot),h=mcp(),patch={step:p.step,depth:p.depth,faceMultiPass:true,faceExtraPasses:3};
 const reply=await h.call({toolId:p.libraryToolId,parameters:patch});
 assert.equal(reply.isError,undefined);assert.equal(h.state.revision,32);assert.equal(h.state.entries.length,1);
 const entry=h.state.entries[0];assert.equal(entry.toolNumber,1);
 assert.deepEqual(job.context,{machine});assert.deepEqual(job.fixtures,[]);
 const proposed=resolve(patch,{...workbench,snapshot:{...h.state.defaults,operation:'face'}});
 for(const actual of [job.p,entry.parameters,proposed]){
  assert.deepEqual(actual,job.p);
  // B0 stores only the explicitly chosen controls, in its original key order.
  const canonical=Object.fromEntries(Object.keys(p).map(key=>[key,actual[key]]));
  assert.deepEqual(canonical,p);
  const input={model:job.model,p:canonical,context:{}};
  const result=calculateReference({model:job.model,p:actual,context:job.context});
  assert.deepEqual(fingerprint(input,result,postReference(result),toolpathDisplay(result)),expected.face);
 }
});

test('Closed version and permissions, failed proposals do not mutate or poison the next request',async()=>{
 const descriptor=nativeOperationDescriptor('face',1);
 assert.throws(()=>descriptor.parameters.properties.direction.enum.push('z'),TypeError);
 for(const [id,version] of [['Faceamento',1],['face',2],['__proto__',1]])assert.throws(()=>nativeOperationDescriptor(id,version),{code:'UNSUPPORTED_OPERATION'});
 for(const host of [{channel:'plugin'},{mode:'rotary'},{authorize:()=>false},{authorize:undefined}])
  assert.throws(()=>resolve({},{...workbench,...host}),{code:'OPERATION_DENIED'});
 const h=mcp(),before=structuredClone(h.state);
 assert.equal((await h.call({},false)).structuredContent.error.code,'READ_ONLY');
 for(const parameters of [{role:'editor'},{approved:true},{paths:[]},{rotaryAngle:0},{areaMode:'cad-pocket'},{areaFaces:[model.triangles.length]},
  {faceMultiPass:true,faceExtraPasses:10000},{direction:'z'},{facePattern:'other'},{tool:'ball'},{feed:1,feedPerTooth:.1},
  {areaMode:'faces',areaFaces:[]},{areaMode:'cavity'},{safe:.1},JSON.parse('{"__proto__":{}}')]){
  assert.throws(()=>resolve(parameters));
  assert.equal((await h.call({parameters})).isError,true);
 }
 assert.deepEqual(h.state,before);
 const parameters={areaMode:'faces',areaFaces:[1,2],direction:'y',facePattern:'oneway',faceMarginX:4,faceMultiPass:false,faceExtraPasses:3,depth:.5,step:2};
 assert.equal((await h.call({parameters})).isError,undefined);
 const resolved=resolve(parameters);
 assert.deepEqual(h.state.entries[0].parameters,resolved);assert.deepEqual(editor({...snapshot,...parameters}).p,resolved);
 parameters.areaFaces.push(3);assert.deepEqual(resolved.areaFaces,[1,2]);assert.deepEqual(h.state.entries[0].parameters.areaFaces,[1,2]);
});

test('Approved preset changes precede explicit overrides and saved physical snapshots survive library edits',async()=>{
 const h=mcp(),original=structuredClone(h.tools[0]),preset=h.presets[0];
 const changes=presetProposal(preset,{...snapshot,faceMultiPass:false},{tools:h.tools}).changes;
 const response=await h.call({toolId:original.id,presetMaterial:'softwood',parameters:{feed:1234}});
 assert.equal(response.isError,undefined);assert.deepEqual(h.tools[0],original);
 const saved=structuredClone(h.state.entries[0].parameters);
 assert.equal(saved.feed,1234);assert.equal(saved.step,changes.step);assert.equal(saved.rpm,changes.rpm);
 h.tools[0].diameter=8;preset.operations.face.feed=999;
 assert.equal((await h.call({parameters:{feedPerTooth:.05}})).isError,undefined);
 assert.deepEqual(h.state.entries[0].parameters,{...saved,feed:.05*saved.rpm*saved.flutes});
 const before=structuredClone(h.state);
 assert.equal((await h.call({parameters:{limitBottomRef:'custom',limitBottomOffset:100}})).isError,true);
 assert.deepEqual(h.state,before);
});

test('Native face mills keep measured geometry and require stock coverage. Cavities stay host-owned.',async()=>{
 const h=mcp(),mill={...h.tools[0],id:'mill',tool:'face-mill',diameter:32,flutes:4,flute:2,bodyDiameter:35,bodyLength:14,leadAngle:45,reach:28,shankDiameter:12};
 h.tools.push(mill);
 assert.equal((await h.call({toolId:mill.id})).isError,undefined);
 const saved=h.state.entries[0].parameters;
 assert.deepEqual(editor({...snapshot,...saved}).p,saved);
 assert.equal((await h.call({parameters:{areaMode:'silhouette'}})).isError,true);
 assert.equal(h.state.revision,32);
 const cavity={planeZ:0,seed:[5,5],loops:[[[1,1],[10,1],[10,10],[1,10]]],bounds:{min:[1,1],max:[10,10]}};
 const selection={...snapshot,areaMode:'cavity',areaCavities:[cavity],cavityHeightMode:'auto',cavityHeight:0};
 const result=resolve({faceMarginX:6},{...workbench,snapshot:selection});
 assert.deepEqual(result,editor({...selection,faceMarginX:6,'cavity-height-mode':'auto','cavity-height':0}).p);
 assert.notEqual(result.areaCavities[0].loops,cavity.loops);
 assert.throws(()=>resolve({areaCavities:[cavity]}));
 for(const key of ['rotaryAngle','cylinderTrace','assemblyIds','rotaryFinish']){
  assert.throws(()=>resolve({},{...workbench,snapshot:{...snapshot,[key]:key==='rotaryAngle'?0:{}}}),{code:'UNSUPPORTED_OPERATION'});
 }
});
