import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {generate,normalize,validate,gcodeLines} from './dist/engine.js';
import {createProgram,snapshotOperationResult,operationNames,toolSignature} from './dist/program.js';
import {selectedCavities} from './dist/cavity.js';
import {updateSetupParameters} from './dist/setup-update.js';

// Exercise the application's actual save, modal decision and strategy handlers.
// The DOM and rendering/scheduling are doubles; geometry validation and saved
// program metadata validation use the production implementations.
const source=fs.readFileSync('dist/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
const plain=value=>JSON.parse(JSON.stringify(value));
const model=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[]};
const calculated=generate(model,base);
function element(){return {value:'0',checked:false,disabled:false,hidden:false,open:false,textContent:'',style:{},dataset:{},classList:{toggle(){}},click(){if(!this.disabled)this.onclick?.();},showModal(){this.open=true;},close(){this.open=false;}};}
function harness(){
 const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel'].map(op=>({...element(),dataset:{op}}));
 const context={model,entries:[],result:structuredClone(calculated),editingId:null,editingDirty:false,nextOperationId:1,selectedOperationId:null,draftPending:true,draftNeedsAreaReview:false,
  operation:'parallel',selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,
  projectDirty:false,projectRestoring:false,projectIOBusy:false,projectDefaultParameters:structuredClone(base),recalculationRun:null,worker:null,cavityWorker:null,rotationPending:false,calculationTimer:0,version:0,
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),setupIds:['originAxis','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  structuredClone,Math,Number,Array,Object,Set,Map,Error,console,validate,createProgram,snapshotOperationResult,operationNames,toolSignature,selectedCavities,updateSetupParameters,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{querySelectorAll(){return strategies;},querySelector(selector){return strategies.find(button=>selector.includes('"'+button.dataset.op+'"'));}},
  status(message,kind){messages.push({message,kind});context.$('status').textContent=message;},
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  renderProgram(){},draw(){},showProgram(){},prepareSimulation(){},clearSimulation(){},clearTimeout(){},
  cancelProgramRecalculation(){},cancelCavityDetection(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},
 };
 for(const [id,value] of Object.entries(base))if(context.ids.includes(id))context.$(id).value=String(value);
 // The optional measurement starts blank in the real form; the generic DOM
 // double's numeric '0' would instead represent an explicitly invalid reach.
 context.$('reach').value='';
 context.$('operation-name').value='Acabamento';context.$('tool-number').value='1';
 vm.createContext(context);
 const functions=['readParameters','captureProjectParameters','captureSharedSetup','operationParameters','selectedEntries','programReady','checkOperationMetadata','saveOperation','confirmOperationLeave','beforePanelChange','resetDraft','startNewOperation','applyParameterInputs','editOperation','invalidate'];
 vm.runInContext(functions.map(appFunction).join('\n'),context);
 const strategyLine=source.split('\n').find(line=>line.startsWith("for(const b of document.querySelectorAll('[data-op]'))b.onclick="));assert.ok(strategyLine);
 vm.runInContext(strategyLine,context);
 let resumes=0;
 const leave=()=>context.beforePanelChange(null,{current:'operation',resume:()=>resumes++});
 return {context,nodes,messages,strategies,leave,resumes:()=>resumes};
}

// Hidden legacy fields cannot restore exact-stop or fixed-grid operation modes.
// Keep editable tolerance/support resolution, including when editing old data.
{
 const {context:c}=harness();
 c.applyParameterInputs({...base,pathControl:'exact',meshMode:'fixed',meshTolerance:.035,resolution:.25});
 assert.equal(c.$('pathControl').value,'continuous');assert.equal(c.$('meshMode').value,'adaptive');
 assert.equal(c.$('meshTolerance').value,'0.035');assert.equal(c.$('resolution').value,'0.25');
 c.$('pathControl').value='exact';c.$('meshMode').value='fixed';
 for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.equal(p.meshMode,'adaptive');assert.equal(c.captureProjectParameters().meshMode,'adaptive');}
 const saved=c.operationParameters({parameters:{...base,pathControl:'exact',meshMode:'fixed'}});
 assert.equal(saved.pathControl,'continuous');assert.equal(saved.meshMode,'adaptive');
 const calculated=generate(model,c.readParameters()),lines=[...gcodeLines(calculated)];
 assert.equal(calculated.mesh.mode,'adaptive');assert.equal(calculated.mesh.tolerance,.035);assert.ok(lines.includes('G54 G64'));assert.ok(!lines.some(line=>/\bG61\b/.test(line))); 
 const html=fs.readFileSync('dist/index.html','utf8');
 for(const [id,value] of [['pathControl','continuous'],['meshMode','adaptive']]){assert.match(html,new RegExp('<input id="'+id+'" type="hidden" value="'+value+'">'));assert.doesNotMatch(html,new RegExp('<select[^>]*id="'+id+'"'));}
}

// The toolbar creates a separate operation even when editing a saved one.
// Unsaved changes still require a decision, and reopening the current draft
// must not wipe its fields or calculated result.
{
 const h=harness(),c=h.context;let opened=0;const resume=()=>opened++;
 const result=c.result;c.$('feed').value='975';c.startNewOperation('parallel',resume);
 assert.equal(opened,1);assert.equal(c.result,result);assert.equal(c.$('feed').value,'975');assert.equal(c.$('operation-confirm').open,false);
 assert.equal(c.saveOperation(),true);c.editOperation(1);const saved=plain(c.entries[0]);
 c.startNewOperation('face',resume);assert.equal(opened,2);assert.equal(c.editingId,null);assert.equal(c.operation,'face');assert.equal(c.result,null);assert.deepEqual(plain(c.entries[0]),saved);
 c.draftPending=false;c.editOperation(1);c.$('feed').value='1200';c.editingDirty=true;c.result=null;
 c.startNewOperation('rough',resume);assert.equal(opened,2);assert.equal(c.$('operation-confirm').open,true);
 c.$('operation-confirm-cancel').click();assert.equal(c.editingId,1);assert.equal(c.$('feed').value,'1200');assert.equal(c.operation,'parallel');
 c.startNewOperation('rough',resume);c.$('operation-confirm-save').click();assert.equal(opened,3);assert.equal(c.operation,'rough');assert.equal(c.editingId,null);
 assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.feed,1200);
 c.worker={};c.startNewOperation('face',resume);assert.equal(opened,3);assert.equal(c.operation,'rough');
}
{
 const {context:c}=harness();let opened=0;c.startNewOperation('face',()=>opened++);
 assert.equal(c.$('operation-confirm').open,true);assert.equal(opened,0);
 c.$('operation-confirm-discard').click();assert.equal(opened,1);assert.equal(c.operation,'face');assert.equal(c.entries.length,0);
}

// A calculated draft can be added by the close prompt, preserving its result.
{
 const h=harness(),c=h.context;assert.equal(h.leave(),false);assert.equal(c.$('operation-confirm').open,true);
 assert.equal(c.$('operation-confirm-save').textContent,'Adicionar operação');c.$('operation-confirm-save').click();
 assert.equal(h.resumes(),1);assert.equal(c.$('operation-confirm').open,false);assert.equal(c.entries.length,1);
 assert.equal(c.entries[0].name,'Acabamento');assert.equal(c.entries[0].selected,true);assert.deepEqual(plain(c.entries[0].result.paths),plain(calculated.paths));
 assert.equal(c.draftPending,false);assert.equal(c.editingDirty,false);assert.equal(c.nextOperationId,2);
}

// A valid uncalculated draft is retained in the tree as pending calculation.
{
 const h=harness(),c=h.context;c.result=null;c.$('feed').value='1200';assert.equal(h.leave(),false);c.$('operation-confirm-save').click();
 assert.equal(h.resumes(),1);assert.equal(c.entries.length,1);assert.equal(c.entries[0].result,null);
 assert.equal(c.entries[0].parameters.feed,1200);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].selected,true);
 assert.equal(c.programReady(),false);assert.match(h.messages.at(-1).message,/Recalcular/);
}

// Cancel keeps the exact draft and returns to editing; discard closes without
// adding it. These are separate decisions and neither silently saves a draft.
{
 const h=harness(),c=h.context,original=plain(c.result);assert.equal(h.leave(),false);c.$('operation-confirm-cancel').click();
 assert.equal(h.resumes(),0);assert.equal(c.$('operation-confirm').open,false);assert.equal(c.draftPending,true);assert.equal(c.entries.length,0);assert.deepEqual(plain(c.result),original);
 assert.equal(h.leave(),false);c.$('operation-confirm-discard').click();assert.equal(h.resumes(),1);
 assert.equal(c.entries.length,0);assert.equal(c.result,null);assert.equal(c.draftPending,false);assert.equal(c.$('operation-confirm').open,false);
}

// A failed save must keep the prompt and pending work, and must not execute the
// navigation callback. The user can correct the metadata and retry.
{
 const h=harness(),c=h.context;c.$('tool-number').value='0';assert.equal(h.leave(),false);c.$('operation-confirm-save').click();
 assert.equal(h.resumes(),0);assert.equal(c.$('operation-confirm').open,true);assert.equal(c.entries.length,0);assert.equal(c.nextOperationId,1);assert.equal(c.draftPending,true);
 assert.match(c.$('operation-confirm-message').textContent,/Número da ferramenta/);
 c.$('tool-number').value='1';c.$('operation-confirm-save').click();assert.equal(h.resumes(),1);assert.equal(c.entries.length,1);
}
{
 const h=harness(),c=h.context;c.result=null;c.$('step').value='20';assert.equal(h.leave(),false);c.$('operation-confirm-save').click();
 assert.equal(c.$('operation-confirm').open,true);assert.equal(h.resumes(),0);assert.equal(c.entries.length,0);assert.match(c.$('operation-confirm-message').textContent,/Passo lateral/);
}

// Updating a saved operation preserves its identity, strategy, position and
// unchecked state. Both calculated and pending changes are supported.
{
 const h=harness(),c=h.context;assert.equal(c.saveOperation(),true);c.entries[0].selected=false;c.editOperation(1);c.editingDirty=true;
 c.result=generate(model,{...base,feed:1100});c.$('operation-name').value='Acabamento revisado';assert.equal(h.leave(),false);
 assert.equal(c.$('operation-confirm-save').textContent,'Atualizar operação');c.$('operation-confirm-save').click();
 assert.equal(h.resumes(),1);assert.equal(c.entries.length,1);assert.equal(c.entries[0].id,1);assert.equal(c.entries[0].selected,false);
 assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.feed,1100);assert.equal(c.entries[0].name,'Acabamento revisado');assert.equal(c.nextOperationId,2);
 c.editOperation(1);c.editingDirty=true;c.result=null;c.$('feed').value='1250';assert.equal(c.saveOperation({allowPending:true}),true);
 assert.equal(c.entries[0].id,1);assert.equal(c.entries[0].selected,false);assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.feed,1250);assert.equal(c.entries[0].result,null);
}

// Discarding an edit reloads the saved parameters and result without changing
// the checked state or creating a second operation.
{
 const h=harness(),c=h.context;assert.equal(c.saveOperation(),true);c.entries[0].selected=false;c.editOperation(1);const saved=plain(c.entries[0]);
 c.$('feed').value='1200';c.editingDirty=true;c.result=null;assert.equal(h.leave(),false);c.$('operation-confirm-discard').click();
 assert.equal(h.resumes(),1);assert.equal(c.editingId,1);assert.equal(c.editingDirty,false);assert.equal(c.$('feed').value,'800');assert.deepEqual(plain(c.entries[0]),saved);assert.deepEqual(plain(c.result.paths),plain(calculated.paths));
}

// Locking is enforced in the real strategy handler, even if invoked directly;
// save also rejects an inconsistent strategy introduced outside the UI.
{
 const h=harness(),c=h.context;assert.equal(c.saveOperation(),true);c.editOperation(1);const oldResult=c.result,oldVersion=c.version;
 for(const button of h.strategies)button.onclick();assert.equal(c.operation,'parallel');assert.equal(c.result,oldResult);assert.equal(c.version,oldVersion);assert.equal(c.editingDirty,false);
 c.result={...structuredClone(calculated),p:{...calculated.p,operation:'rough'}};c.editingDirty=true;assert.equal(c.saveOperation(),false);
 assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.editingId,1);assert.equal(c.editingDirty,true);assert.match(h.messages.at(-1).message,/tipo da operação salva/);
 c.editingId=null;c.editingDirty=false;h.strategies.find(button=>button.dataset.op==='rough').onclick();assert.equal(c.operation,'rough');assert.equal(c.result,null);assert.equal(c.draftPending,true);
}

// The library is part of the current operation's editing workflow. Visiting it
// and returning must not save/clear the editing ID or turn an update into a new
// operation; only leaving that workflow asks what to do with the pending work.
for(const editing of [false,true]){
 const h=harness(),c=h.context;
 if(editing){assert.equal(c.saveOperation(),true);c.editOperation(1);c.$('feed').value='1100';c.invalidate();}
 const before={id:c.editingId,dirty:c.editingDirty,pending:c.draftPending,parameters:plain(c.captureProjectParameters()),entries:plain(c.entries),result:c.result};
 for(const [current,next] of [['operation','library'],['library','operation']]){
  assert.equal(c.beforePanelChange(next,{current,resume(){throw Error('Auxiliary navigation must not require a deferred save');}}),true,current+' → '+next+' stays in the same operation edit');
  assert.equal(c.$('operation-confirm').open,false);assert.equal(c.editingId,before.id);assert.equal(c.editingDirty,before.dirty);assert.equal(c.draftPending,before.pending);
  assert.deepEqual(plain(c.captureProjectParameters()),before.parameters);assert.deepEqual(plain(c.entries),before.entries);assert.equal(c.result,before.result);
 }
 let resumed=0;
 assert.equal(c.beforePanelChange(null,{current:'library',resume:()=>resumed++}),false,'closing the library retains the unsaved-operation guard');
 assert.equal(c.$('operation-confirm').open,true);assert.equal(c.$('operation-confirm-save').textContent,editing?'Atualizar operação':'Adicionar operação');
 c.$('operation-confirm-cancel').click();assert.equal(resumed,0);assert.equal(c.editingId,before.id);assert.equal(c.editingDirty,before.dirty);assert.equal(c.draftPending,before.pending);
 assert.equal(c.beforePanelChange('project',{current:'library',resume:()=>resumed++}),false,'leaving the library for the project panel asks before losing operation work');
 c.$('operation-confirm-save').click();assert.equal(resumed,1);assert.equal(c.entries.length,1);assert.equal(c.entries[0].id,1);assert.equal(c.editingId,null);assert.equal(c.draftPending,false);
 assert.equal(c.entries[0].parameters.feed,editing?1100:800);
}

// Clean editing and project restoration do not produce spurious prompts.
{
 const h=harness(),c=h.context;c.draftPending=false;assert.equal(h.leave(),true);assert.equal(c.$('operation-confirm').open,false);
 c.draftPending=true;c.projectRestoring=true;assert.equal(h.leave(),true);c.projectRestoring=false;
 assert.equal(c.beforePanelChange('project',{current:'simulation',resume(){throw Error('Unexpected navigation');}}),true);
 c.worker={};assert.equal(h.leave(),false);assert.equal(c.$('operation-confirm-save').disabled,true);c.$('operation-confirm-save').click();assert.equal(c.entries.length,0);assert.equal(h.resumes(),0);
}
console.log('Operation editing: add/discard/cancel, pending drafts, failed saves, stable updates and immutable saved strategies OK.');
