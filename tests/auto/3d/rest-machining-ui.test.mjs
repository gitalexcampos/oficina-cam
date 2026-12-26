import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {selectedOperationsLabel} from '../../../src/i18n/i18n.js';
import {defaultMachineProfile,validateMachineProfile,isBuiltInMachineName} from '../../../src/machines/machine-profile.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as program from '../../../src/postprocessors/program.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';

// Exercise actual application handlers and dependency helpers. Geometry is a
// small deterministic predecessor snapshot; workers and DOM are controlled.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function element(){return {get value(){return this._value??'';},set value(v){this._value=String(v);},hidden:false,checked:false,disabled:false,style:{},dataset:{},textContent:'',classList:{toggle(){}},listeners:{},addEventListener(type,fn){this.listeners[type]=fn;},dispatch(type){this.listeners[type]?.();},scrollIntoView(){},click(){if(!this.disabled)this.onclick?.();}};}
const base={operation:'adaptive3d',restMachining:false,direction:'x',tool:'flat',diameter:4,flute:15,flutes:2,reach:40,depth:2,step:1,feed:1800,plunge:300,rpm:15000,areaMode:'stock',top:0,bottomMargin:0,marginX:0,marginY:0,originAxis:'x+',originRef:'stock',originPoint:0,originZ:'stock-top',originX:0,originY:0,originZValue:0};
const model={size:[20,20,4],triangles:[]};
const previousResult=(p=base)=>({p:{...p},modelSize:model.size,origin:resolveOrigin(model.size,p),paths:[[[3,3,-1],[10,3,-1]]],orientation:[0,0,0]});
const entry=(id,name,parameters={},selected=true)=>({id,name,toolNumber:1,selected,parameters:{...base,...parameters},result:previousResult({...base,...parameters})});
function harness(){
 const nodes=new Map(),workers=[],messages=[],strategies=['parallel','face','rough','adaptive3d','contours2d','profile2d'].map(op=>({...element(),dataset:{op}}));
 const c={calculationJobs:createCalculationJobs(),fixtureManager:null,...program,operation:'adaptive3d',editingId:null,editingDirty:false,draftPending:false,projectDefaultParameters:{...base,restMachining:true},selectedFaces:new Set(),cavitySelections:[],profileTabPoints:[],projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,draftNeedsAreaReview:false,version:0,calculationTimer:0,recalculationProgress:null,entries:[],model,simulationPanelOpen:false,sim:null,selectedOperationId:null,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),structuredClone,Set,selectedCavities,Promise,Error,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{querySelectorAll(){return strategies;},querySelector(selector){return strategies.find(b=>selector.includes('"'+b.dataset.op+'"'));}},
  status(message,kind){messages.push({message,kind});},projectMessage(message,kind){messages.push({message,kind});},
  invalidate(){c.invalidations++;c.version++;c.result=null;if(c.editingId!==null)c.editingDirty=true;},invalidations:0,
  setTimeout(){return 1;},clearTimeout(){},validate(){},setAreaPicking(){},clearSimulation(){},prepareSimulation(){},renderProgram(){},draw(){},markProjectChanged(){},programReady(){return false;},showProgram(){},updateRecalculationProgress(){},updateSimulationDetail(){},
  Worker:class{constructor(){this.sent=[];workers.push(this);}postMessage(value){this.sent.push(value);}terminate(){this.terminated=true;}}
 };
 for(const id of c.ids)c.$(id).value=Object.hasOwn(base,id)?base[id]:0;
 Object.assign(c,{machineHolderResultMatches,selectedOperationsLabel,defaultMachineProfile,validateMachineProfile,isBuiltInMachineName,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(c);
 vm.runInContext(['readParameters','captureProjectParameters','applyParameterInputs','resetDraft','applyMaterialPreset','calculateProjectOperation','moveOperation','removeOperation','setOperationSelected','describeSimulation'].map(appFunction).join('\n'),c);
 vm.runInContext(source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick=")),c);
 vm.runInContext(source.split('\n').find(line=>line.startsWith("$('restMachining').addEventListener")),c);
 const start=source.indexOf("$('generate').onclick=()=>{"),end=source.indexOf('\nfunction exportTarget()',start);assert.ok(start>=0&&end>start);vm.runInContext(source.slice(start,end),c);
 return {c,workers,messages,strategies};
}
const html=fs.readFileSync('src/index.html','utf8');
const adaptiveFields=html.slice(html.indexOf('<div id="adaptive3d-fields"'),html.indexOf('<div id="face-fields"'));
assert.match(adaptiveFields,/<input id="restMachining" type="checkbox"> Usar estoque das operações anteriores/);
assert.doesNotMatch(adaptiveFields.match(/<input id="restMachining"[^>]*>/)[0],/\bchecked\b/);
{
 const {c,strategies}=harness();assert.equal(c.readParameters().restMachining,false);
 c.$('restMachining').checked=true;c.$('restMachining').dispatch('change');assert.equal(c.invalidations,1);assert.equal(c.readParameters().restMachining,true);
 for(const b of strategies){b.click();assert.equal(c.$('adaptive3d-fields').hidden,b.dataset.op!=='adaptive3d');assert.equal(Object.hasOwn(c.readParameters(),'restMachining'),b.dataset.op==='adaptive3d');}
 c.applyParameterInputs({...base,restMachining:true});assert.equal(c.$('restMachining').checked,true);
 c.applyMaterialPreset({feed:2000,plunge:333,rpm:18000,adaptiveLoad:1});assert.equal(c.$('restMachining').checked,true,'presets cannot change stock inheritance');
 c.applyParameterInputs({...base,restMachining:undefined});assert.equal(c.$('restMachining').checked,false,'legacy absence does not inherit a checked default or previous edit');
 c.applyParameterInputs({...base,restMachining:true});c.resetDraft();assert.equal(c.$('restMachining').checked,false,'a new operation starts from its own block');
 c.applyParameterInputs({...base,operation:'parallel',restMachining:true});assert.equal(c.$('restMachining').checked,false);assert.equal(Object.hasOwn(c.readParameters(),'restMachining'),false);
}
// Draft calculation sends every predecessor, including unchecked ones. Editing
// an existing operation stops at its tree position, never includes successors.
{
 const {c,workers}=harness(),first=entry(1,'Desbaste inicial',{},false),second=entry(2,'Outra região');
 c.entries=[first,second];c.$('restMachining').checked=true;c.$('generate').click();
 assert.equal(workers.length,1);assert.deepEqual(Array.from(workers[0].sent[0].context.previousOperations,e=>e.id),[1,2]);
 assert.equal(workers[0].sent[0].context.previousOperations[0].result,first.result);
 assert.equal(Object.hasOwn(workers[0].sent[0].p,'previousOperations'),false,'stock context is separate from operation parameters');
 const edit=harness();edit.c.entries=[first,entry(2,'REST',{restMachining:true}),entry(3,'Posterior')];edit.c.editingId=2;edit.c.$('restMachining').checked=true;edit.c.$('generate').click();
 assert.deepEqual(Array.from(edit.workers[0].sent[0].context.previousOperations,e=>e.id),[1]);
}
for(const invalid of ['pending','review','missing']){
 const {c,workers,messages}=harness();c.entries=invalid==='missing'?[]:[{...entry(1,'Parede pendente',{},false),...(invalid==='pending'?{result:null}:{needsAreaReview:true})}];c.$('restMachining').checked=true;c.$('generate').click();
 assert.equal(workers.length,0,'invalid predecessors are rejected before starting a worker');
 assert.match(messages.at(-1).message,invalid==='missing'?/operação anterior/:/Parede pendente/);
 c.$('restMachining').checked=false;c.$('generate').click();assert.equal(workers.length,1,'disabled REST retains independent operation calculation');assert.deepEqual(Object.keys(workers[0].sent[0].context),['machine']);assert.deepEqual(workers[0].sent[0].context.machine,c.selectedMachine,'even independent calculations receive the setup holder');
}
// Batch entry uses its own ID even if the editor currently shows another item.
{
 const {c,workers}=harness();c.entries=[entry(1,'Primeira',{},false),entry(2,'REST',{restMachining:true}),entry(3,'Posterior')];c.editingId=3;
 const run={currentId:2,cancelled:false,label:'REST'},pending=c.calculateProjectOperation({...base,restMachining:true},run);
 assert.equal(workers.length,1);assert.deepEqual(Array.from(workers[0].sent[0].context.previousOperations,e=>e.id),[1]);
 const completed=previousResult({...base,restMachining:true});workers[0].onmessage({data:{result:completed}});assert.equal(await pending,completed);
}
// Changing visibility keeps ready results. Reordering/removal invalidates both
// the dependent saved result and a currently displayed REST draft result.
{
 const {c}=harness();c.entries=[entry(1,'Primeira'),entry(2,'REST',{restMachining:true})];c.$('restMachining').checked=true;const ready=c.entries[1].result;c.result=ready;
 c.setOperationSelected(1,false);assert.equal(c.entries[1].result,ready);assert.equal(c.result,ready);
 c.moveOperation(0,1);assert.equal(c.entries.find(e=>e.id===2).result,null);assert.equal(c.result,null);
 const other=harness();other.c.entries=[entry(1,'Primeira'),entry(2,'REST',{restMachining:true})];other.c.$('restMachining').checked=true;other.c.result=other.c.entries[1].result;other.c.removeOperation(1);assert.equal(other.c.entries[0].result,null);assert.equal(other.c.result,null);
}
{
 const {c}=harness(),rest={...previousResult(),restStock:{heights:[-1]},restMachining:{enabled:true,sources:[{id:1,name:'Inicial'}]}};
 for(const result of [rest,{...previousResult(),operations:[{result:rest}]}]){c.sim={result,stock:{top:0}};c.describeSimulation();assert.match(c.$('sim-note').textContent,/Estoque previsto das operações anteriores/);assert.match(c.$('sim-note').textContent,/pressupõe que as predecessoras foram executadas/);assert.doesNotMatch(c.$('sim-note').textContent,/desde o bloco completo/);}
 c.sim={result:{...previousResult(),operations:[{result:previousResult()},{result:rest}]},stock:{top:0}};c.describeSimulation();assert.match(c.$('sim-note').textContent,/desde o bloco completo/,'a later REST operation cannot reset the accumulated stock');
}
console.log('Rest machining UI: opt-in lifecycle, transient worker context, unchecked predecessors, named blocking errors, dependency invalidation and simulation scope passed.');
