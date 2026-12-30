import {createOperationDraft} from '../../../src/ui/operation-draft-state.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {appFunction,appParameterIds,strategyBinding,controlBinding} from '../../helpers/app-source.mjs';
import * as planarContext from '../../../src/postprocessors/program.js';
import {generate,normalize,validate,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,snapshotOperationResult,operationNames,toolSignature} from '../../../src/postprocessors/program.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {defaultLibraryTools,defaultToolForOperation} from '../../../src/tools/tool-library.js';

// Exercise the application's actual save, modal decision and strategy handlers.
// The DOM and rendering/scheduling are doubles; geometry validation and saved
// program metadata validation use the production implementations.
const plain=value=>JSON.parse(JSON.stringify(value));
const model=normalize([[0,0,0,12,0,3,12,10,3],[0,0,0,12,10,3,0,10,0]]);
const base={operation:'parallel',pathControl:'continuous',tool:'ball',diameter:4,flute:15,taperAngle:4.18,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:12,depth:2,allowance:.2,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',meshMode:'fixed',meshTolerance:.1,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[]};
const calculated=generate(model,base);
function element(){return {value:'0',get valueAsNumber(){return this.value===''?NaN:Number(this.value);},checked:false,disabled:false,hidden:false,open:false,textContent:'',style:{},dataset:{},classList:{toggle(){}},click(){if(!this.disabled)this.onclick?.();},showModal(){this.open=true;},close(){this.open=false;}};}
function harness(){
 const nodes=new Map(),messages=[],strategies=['face','rough','adaptive3d','contours2d','parallel','zContour','scallop'].map(op=>({...element(),dataset:{op}}));
 const context={fixtureManager:null,model,entries:[],result:structuredClone(calculated),editingId:null,editingDirty:false,nextOperationId:1,selectedOperationId:null,draftPending:true,draftNeedsAreaReview:false,
  operation:'parallel',selectedFaces:new Set(),cavitySelections:[],pickingArea:false,pickingZero:false,
  projectDirty:false,projectRestoring:false,projectIOBusy:false,projectDefaultParameters:structuredClone(base),recalculationRun:null,worker:null,cavityWorker:null,rotationPending:false,calculationTimer:0,version:0,
  ids:appParameterIds(),setupIds:['originAxis','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  ...planarContext,structuredClone,Math,Number,Array,Object,Set,Map,Error,console,validate,createProgram,snapshotOperationResult,operationNames,toolSignature,selectedCavities,updateSetupParameters,
  $(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);},
  document:{querySelectorAll(){return strategies;},querySelector(selector){return strategies.find(button=>selector.includes('"'+button.dataset.op+'"'));}},
  status(message,kind){messages.push({message,kind});context.$('status').textContent=message;},
  markProjectChanged(){if(!context.projectRestoring)context.projectDirty=true;},
  renderProgram(){},draw(){},showProgram(){},prepareSimulation(){},clearSimulation(){},clearTimeout(){},
  cancelProgramRecalculation(){},cancelCavityDetection(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},
  toolLibrary:{getDefaultForOperation:op=>defaultToolForOperation(defaultLibraryTools(),op)},
 };
 for(const [id,value] of Object.entries(base))if(context.ids.includes(id))context.$(id).value=String(value);
 context.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter'])context.$(key).value=''; // Optional assembly geometry starts unknown.
 // The optional measurement starts blank in the real form; the generic DOM
 // double's numeric '0' would instead represent an explicitly invalid reach.
 context.$('reach').value='';
 // The operation form starts with two cutting edges. Keep the legacy saved
 // fixture without this field while matching the live input's actual default.
 context.$('flutes').value='2';
 context.$('operation-name').value='Acabamento';context.$('tool-number').value='1';
 Object.assign(context,{machineHolderResultMatches,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(context);
 const functions=['readParameters','captureProjectParameters','captureSharedSetup','setupChanged','operationParameters','selectedEntries','programReady','checkOperationMetadata','saveOperation','confirmOperationLeave','beforePanelChange','resetDraft','startNewOperation','applyNewOperationTool','calculateSavedOperations','applyParameterInputs','editOperation','invalidate'];
 vm.runInContext(functions.map(appFunction).join('\n'),context);
 vm.runInContext(strategyBinding()+'\n'+controlBinding('discard-edit','onclick'),context);
 context.$.operationDraft=createOperationDraft({read:context.readParameters,get:context.$,dirty:()=>context.projectDirty,
  revision:()=>0,setDirty:value=>{context.projectDirty=value;}});
 let resumes=0;
 const leave=()=>context.beforePanelChange(null,{current:'operation',resume:()=>resumes++});
 return {context,nodes,messages,strategies,leave,resumes:()=>resumes};
}

// A rejected draft shares DOM controls with the next operation. In particular,
// Z contour defaults to 0.4 mm, less than the 0.5 mm roughing fine step.
{
 const {context:c,leave}=harness(),html=fs.readFileSync('src/index.html','utf8');
 for(const match of html.matchAll(/<input id="([^"]+)" type="number"([^>]*)>/g)){
  const [,id,attrs]=match,field=c.$(id);
  field.defaultValue=attrs.match(/\bvalue="([^"]*)"/)?.[1]??'';
  const value=Number(field.defaultValue),min=Number(attrs.match(/\bmin="([^"]*)"/)?.[1]);
  const step=Number(attrs.match(/\bstep="([^"]*)"/)?.[1]??1);
  if(field.defaultValue!==''&&Number.isFinite(min)&&Number.isFinite(step)){
   const n=(value-min)/step;
   assert.ok(Math.abs(n-Math.round(n))<1e-8,id+' starts on a valid native numeric step');
  }
 }
 c.draftPending=false;c.result=null;
 c.startNewOperation('zContour',()=>{});
 assert.equal(c.$('depth').value,'0.4');
 assert.equal(c.$('meshTolerance').value,'0.15');
 c.$('meshTolerance').value='0.1875';
 c.$('resolution').value='';c.invalidate();
 c.startNewOperation('zContour',()=>{});
 assert.equal(c.$('meshTolerance').value,'0.1875','reopening the active draft must not reset numeric inputs');
 leave();c.$('operation-confirm-discard').click();
 c.startNewOperation('adaptive3d',()=>{});
 assert.equal(c.readParameters().meshTolerance,.1);
 assert.equal(c.readParameters().depth,1);
 assert.equal(c.readParameters().adaptiveFineStep,.5);
 assert.equal(c.readParameters().resolution,.5);
 assert.doesNotThrow(()=>validate(c.readParameters(),model));
 c.startNewOperation('scallop',()=>{});c.$('operation-confirm-discard').click();
 assert.equal(c.$('scallopHeight').value,'0.05');
 assert.equal(c.$('scallopRefine').checked,false);
 assert.ok(!Object.hasOwn(c.readParameters(),'scallopRefine'));
 c.$('scallopRefine').checked=true;
 assert.equal(c.readParameters().scallopRefine,true);
 assert.equal(c.$('meshTolerance').value,'0.15');
 leave();c.$('operation-confirm-discard').click();
 c.startNewOperation('parallel',()=>{});
 assert.ok(!Object.hasOwn(c.readParameters(),'scallopRefine'));
 assert.equal(c.readParameters().meshTolerance,.1);
 assert.equal(c.readParameters().depth,1);
 assert.equal(c.entries.length,0);
 assert.doesNotThrow(()=>validate(c.readParameters(),model));
}
{
 const {context:c}=harness();
 c.applyParameterInputs({...base,operation:'scallop',scallopHeight:.037,scallopRefine:true,zPrecleared:true,zSlopeMin:3,zSlopeMax:48,zRegion:[[1,1],[9,8]]});
 c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);
 c.editOperation(1);
 assert.equal(Number(c.$('scallopHeight').value),.037);
 assert.equal(c.$('scallopRefine').checked,true);
 c.$('scallopRefine').checked=false;
 assert.equal(c.$('zPrecleared').checked,true);
 c.$('scallopHeight').value='.062';c.invalidate();
 assert.equal(c.saveOperation({allowPending:true}),true);
 assert.equal(c.entries[0].parameters.scallopHeight,.062);
 assert.ok(!Object.hasOwn(c.entries[0].parameters,'scallopRefine'));
 assert.equal(c.entries[0].parameters.zSlopeMax,48);
 assert.deepEqual(plain(c.entries[0].parameters.zRegion),[[1,1],[9,8]]);
}

// Optional smoothing retains each saved operation's own setting and tolerance.
{
 const {context:c}=harness();
 c.applyParameterInputs({...base,smoothPath:true,smoothingTolerance:.02});c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.smoothPath,true);assert.equal(c.entries[0].parameters.smoothingTolerance,.02);
 assert.equal(c.$('smoothPath').checked,false);assert.equal(c.$('smoothingTolerance').value,'0.01','adding resets defaults only for the next draft');
 c.applyParameterInputs({...base,smoothPath:false,smoothingTolerance:.035});c.$('operation-name').value='Sem suavização';c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);
 c.editOperation(1);assert.equal(c.$('smoothPath').checked,true);assert.equal(c.$('smoothingTolerance').value,'0.02');
 c.editOperation(2);assert.equal(c.$('smoothPath').checked,false);assert.equal(c.$('smoothingTolerance').value,'0.035');assert.equal(c.entries[0].parameters.smoothingTolerance,.02);
}
// Rest machining belongs to the saved operation, never the next draft or tool.
{
 const {context:c}=harness();
 c.applyParameterInputs({...base,operation:'adaptive3d',tool:'flat',restMachining:true,adaptiveLoad:1,adaptiveFineStep:.5,adaptiveHelixDiameter:2,adaptiveRampAngle:2});c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.restMachining,true);assert.equal(c.$('restMachining').checked,false,'adding clears the choice for the next operation');
 c.applyParameterInputs({...base,operation:'adaptive3d',tool:'flat',adaptiveLoad:1,adaptiveFineStep:.5,adaptiveHelixDiameter:2,adaptiveRampAngle:2});c.$('operation-name').value='Bloco completo';c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[1].parameters.restMachining,false);
 c.editOperation(1);assert.equal(c.$('restMachining').checked,true);
 c.editOperation(2);assert.equal(c.$('restMachining').checked,false);assert.equal(c.entries[0].parameters.restMachining,true);
}
// Saved operations keep independent angles when reopened from the tree.
{
 const {context:c}=harness();
 c.applyParameterInputs({...base,parallelAngle:45});c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[0].parameters.parallelAngle,45);
 c.resetDraft();c.applyParameterInputs({...base,parallelAngle:-22.5});c.$('operation-name').value='Diagonal oposta';c.result=null;
 assert.equal(c.saveOperation({allowPending:true}),true);assert.equal(c.entries[1].parameters.parallelAngle,-22.5);
 c.editOperation(1);assert.equal(c.$('parallelAngle').value,'45');
 c.editOperation(2);assert.equal(c.$('parallelAngle').value,'-22.5');
 assert.equal(c.entries[0].parameters.parallelAngle,45,'editing another operation never overwrites the saved angle');
}

// A label edit shares the accepted sweep even though the editor copied metadata.
{
 const {context:c}=harness();
 assert.equal(c.saveOperation(),true);
 const before=c.entries[0];
 c.editOperation(before.id);c.$('operation-name').value='Renamed';c.editingDirty=true;
 assert.equal(c.saveOperation(),true);
 assert.equal(c.entries[0].name,'Renamed');
 assert.equal(c.entries[0].result,before.result);assert.equal(c.entries[0].parameters,before.parameters);
}

// The edit action opens the panel only after the saved operation is loaded.
{
 const {context:c}=harness(),opened=[];
 c.camWorkspace={open(panel){opened.push([panel,c.editingId,c.$('operation-name').value]);}};
 assert.equal(c.saveOperation(),true);
 c.startNewOperation('face',()=>{});
 assert.equal(c.draftPending,false);
 c.$('feed').value='975';c.invalidate();
 c.editOperation(1);
 assert.equal(c.$('operation-confirm').open,true);
 assert.deepEqual(opened,[]);
 c.$('operation-confirm-cancel').click();
 assert.equal(c.editingId,null);
 assert.deepEqual(opened,[]);
 c.editOperation(1);
 c.$('operation-confirm-discard').click();
 assert.deepEqual(opened,[['operation',1,'Acabamento']]);
 c.editOperation(1);
 assert.deepEqual(opened.at(-1),['operation',1,'Acabamento']);
 assert.equal(opened.length,2);
}
// Hidden legacy fields cannot restore exact-stop or fixed-grid operation modes.
// Keep editable tolerance/support resolution, including when editing old data.
{
 const {context:c}=harness();
 c.$('contourHeight').value='lower';c.resetDraft();assert.equal(c.$('contourHeight').value,'previous','new operations reset height to the preceding operation');
 c.applyParameterInputs({...base,pathControl:'exact',meshMode:'fixed',meshTolerance:.035,resolution:.25});
 assert.equal(c.$('pathControl').value,'continuous');assert.equal(c.$('meshMode').value,'adaptive');
 assert.equal(c.$('meshTolerance').value,'0.035');assert.equal(c.$('resolution').value,'0.25');
 c.$('pathControl').value='exact';c.$('meshMode').value='fixed';
 for(const op of ['face','rough','adaptive3d','contours2d','parallel']){c.operation=op;const p=c.readParameters();assert.equal(p.pathControl,'continuous');assert.equal(p.meshMode,'adaptive');assert.equal(c.captureProjectParameters().meshMode,'adaptive');}
 const saved=c.operationParameters({parameters:{...base,pathControl:'exact',meshMode:'fixed'}});
 assert.equal(saved.pathControl,'continuous');assert.equal(saved.meshMode,'adaptive');
 const calculated=generate(model,c.readParameters()),lines=[...gcodeLines(calculated)];
 assert.equal(calculated.mesh.mode,'adaptive');assert.equal(calculated.mesh.tolerance,.035);assert.ok(lines.includes('G54 G64'));assert.ok(!lines.some(line=>/\bG61\b/.test(line))); 
 const html=fs.readFileSync('src/index.html','utf8');
 for(const [id,value] of [['pathControl','continuous'],['meshMode','adaptive']]){assert.match(html,new RegExp('<input id="'+id+'" type="hidden" value="'+value+'">'));assert.doesNotMatch(html,new RegExp('<select[^>]*id="'+id+'"'));}
}

// Opening a first operation directly from shared setup does not offer to save
// a phantom operation. Once a real draft exists, switching strategies still
// protects it, even after shared setup is edited again.
for(const op of ['face','adaptive3d','contours2d','parallel']){
 const {context:c}=harness();c.draftPending=false;c.result=null;let opened=0;
 c.$('marginY').value='3';c.setupChanged();
 c.startNewOperation(op,()=>opened++);
 assert.equal(opened,1,op+' opens directly after setup');assert.equal(c.$('operation-confirm').open,false);
 assert.equal(c.readParameters().allowance,['parallel','contours2d','face'].includes(op)?0:.4,op+' starts with its own allowance default');
 assert.equal(c.operation,op);assert.equal(c.draftPending,false);assert.equal(c.entries.length,0);assert.equal(c.$('marginY').value,'3');
 c.$('feed').value='975';c.invalidate();c.$('top').value='1';c.setupChanged();
 const next=op==='face'?'parallel':'face';c.startNewOperation(next,()=>opened++);
 assert.equal(opened,1,'a genuine draft still blocks a strategy switch');assert.equal(c.$('operation-confirm').open,true);
 c.$('operation-confirm-cancel').click();assert.equal(c.operation,op);assert.equal(c.$('feed').value,'975');assert.equal(c.draftPending,true);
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
 c.startNewOperation('adaptive3d',resume);assert.equal(opened,2);assert.equal(c.$('operation-confirm').open,true);
 c.$('operation-confirm-cancel').click();assert.equal(c.editingId,1);assert.equal(c.$('feed').value,'1200');assert.equal(c.operation,'parallel');
 c.startNewOperation('adaptive3d',resume);c.$('operation-confirm-save').click();assert.equal(opened,3);assert.equal(c.operation,'adaptive3d');assert.equal(c.editingId,null);
 assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.entries[0].parameters.feed,1200);
 c.worker={};c.startNewOperation('face',resume);assert.equal(opened,3);assert.equal(c.operation,'adaptive3d');
}

// Toolbar navigation opens the operation panel with force:true. Protect an
// unsaved preset before that bypass, before resetting or reopening any draft.
// Discarding the preset must still leave the existing operation guard active.
for(const next of ['parallel','face']){
 const {context:c}=harness();let opened=0,dirty=true,prompts=0,pending=null;
 c.$('feed').value='975';const before=plain(c.captureProjectParameters()),result=c.result;
 c.presetLibraryUI={hasUnsavedChanges:()=>dirty,beforeLeave(resume){prompts++;pending=resume;return false;}};
 const unchanged=()=>{assert.equal(opened,0);assert.equal(c.operation,'parallel');assert.equal(c.draftPending,true);assert.equal(c.result,result);assert.deepEqual(plain(c.captureProjectParameters()),before);assert.equal(c.entries.length,0);};
 c.startNewOperation(next,()=>opened++);
 assert.equal(prompts,1);assert.equal(c.$('operation-confirm').open,false);unchanged();
 // Cancel the preset confirmation: its continuation is never invoked.
 pending=null;assert.equal(dirty,true);unchanged();
 c.startNewOperation(next,()=>opened++);assert.equal(prompts,2);unchanged();
 // The manager restores its saved values before invoking the continuation.
 dirty=false;pending();assert.equal(prompts,2,'accepted preset decision does not prompt recursively');
 if(next==='parallel'){
  assert.equal(opened,1);assert.equal(c.$('operation-confirm').open,false);assert.equal(c.result,result);assert.deepEqual(plain(c.captureProjectParameters()),before);
 }else{
  unchanged();assert.equal(c.$('operation-confirm').open,true,'the operation decision follows the preset decision');
  c.$('operation-confirm-discard').click();assert.equal(opened,1);assert.equal(c.operation,'face');assert.equal(c.result,null);assert.equal(c.entries.length,0);
 }
 // Busy and unknown operation requests do not offer to discard a preset.
 dirty=true;c.worker={};c.startNewOperation('adaptive3d',()=>opened++);c.worker=null;c.startNewOperation('rough',()=>opened++);c.startNewOperation('unknown',()=>opened++);assert.equal(prompts,2);
}

// Ribbon Calculate operates on the saved sequence, never the hidden draft.
{
 const {context:c}=harness();let recalculations=0;c.recalculateProgram=()=>{recalculations++;return 'queued';};
 const oldResult=c.result,before=plain(c.captureProjectParameters());c.calculateSavedOperations();
 assert.equal(recalculations,0);assert.equal(c.result,oldResult);assert.deepEqual(plain(c.captureProjectParameters()),before);
 assert.match(c.$('status').textContent,/Não há operações para serem calculadas/);assert.equal(c.$('operation-confirm').open,false);
 c.entries=[{id:1,parameters:{...base},result:null}];assert.equal(c.calculateSavedOperations(),'queued');assert.equal(recalculations,1);
}

// Only a newly created operation receives the library default. A reopened
// draft and a saved project's tool snapshot retain their own cutting data.
{
 const {context:c}=harness();c.draftPending=false;c.result=null;
 c.startNewOperation('parallel',()=>{});
 assert.equal(c.$('allowance').value,'0','new parallel finishing starts with no stock to leave');
 assert.equal(c.$('operation-library-select').value,defaultLibraryTools()[1].id);assert.equal(c.$('operation-library-use').disabled,false);
 assert.deepEqual(['tool','diameter','flute','feed','plunge','rpm','reach','tool-number'].map(id=>c.$(id).value),['ball','4','12','1800','300','15000','40','2']);
 assert.equal(c.$('step').value,String(base.step),'new Ø4 cutter retains the valid configured lateral step');
 c.$('feed').value='1250';c.$('allowance').value='0.37';c.invalidate();c.startNewOperation('parallel',()=>{});assert.equal(c.$('feed').value,'1250');assert.equal(c.$('allowance').value,'0.37','reopening an existing draft preserves its allowance');
 c.draftPending=false;c.startNewOperation('face',()=>{});
 assert.deepEqual(['tool','diameter','flute','rpm','tool-number'].map(id=>c.$(id).value),['flat','4','15','15000','1']);
 for(const op of ['face','adaptive3d','contours2d']){c.draftPending=false;c.startNewOperation(op,()=>{});assert.equal(c.$('operation-library-select').value,defaultLibraryTools()[0].id);assert.equal(c.$('libraryToolId').value,defaultLibraryTools()[0].id);assert.equal(c.$('tool-number').value,'1');assert.equal(c.$('operation-library-use').disabled,false);}
 // Strategy choices in Passadas are real user clicks. Internal clicks used
 // to restore a saved operation must retain its independent tool snapshot.
 for(const op of ['parallel','face','parallel','adaptive3d','contours2d']){c.document.querySelector('[data-op="'+op+'"]').onclick({isTrusted:true});const expected=defaultLibraryTools()[op==='parallel'?1:0];assert.equal(c.$('operation-library-select').value,expected.id);assert.equal(c.$('libraryToolId').value,expected.id);assert.equal(c.$('tool-number').value,String(expected.toolNumber));assert.equal(c.$('tool').value,expected.tool);assert.equal(c.readParameters().allowance,['parallel','contours2d','face'].includes(op)?0:.4,op+' receives the strategy default on an explicit change');}
 c.document.querySelector('[data-op="parallel"]').onclick({isTrusted:true});c.$('libraryToolId').value='custom-t3';c.$('operation-library-select').value='custom-t3';c.$('tool').value='tapered-ball';c.$('feed').value='1700';c.document.querySelector('[data-op="parallel"]').onclick({isTrusted:true});assert.equal(c.$('libraryToolId').value,'custom-t3');assert.equal(c.$('operation-library-select').value,'custom-t3');assert.equal(c.$('tool').value,'tapered-ball');assert.equal(c.$('feed').value,'1700','clicking the active strategy keeps an explicitly chosen cutter');
 const saved={...base,originRef:'model',originZ:'bottom',libraryToolId:'missing-on-this-computer',tool:'tapered-ball',diameter:1,flute:20,taperAngle:4.18,feed:1230,plunge:321,rpm:17000};c.applyParameterInputs(saved);
 for(const id of ['libraryToolId','tool','diameter','flute','feed','plunge','rpm'])assert.equal(c.$(id).value,String(saved[id]),'restored '+id);
 assert.equal(c.$('allowance').value,String(saved.allowance),'saved allowance is not replaced by the new-operation default');
 assert.equal(c.$('originRef').value,'model','restored model-based XY is not replaced by the stock default');assert.equal(c.$('originZ').value,'bottom','restored Z reference is preserved');
 assert.equal(c.$('operation-library-select').value,'');assert.equal(c.$('operation-library-use').disabled,true);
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

// Discarding an edit detaches the draft without changing the saved operation.
// Opening that operation again restores the original parameters and result.
{
 const h=harness(),c=h.context;assert.equal(c.saveOperation(),true);c.entries[0].selected=false;c.editOperation(1);const saved=plain(c.entries[0]);
 c.$('feed').value='1200';c.editingDirty=true;c.result=null;assert.equal(h.leave(),false);c.$('operation-confirm-discard').click();
 assert.equal(h.resumes(),1);assert.equal(c.editingId,null);assert.equal(c.editingDirty,false);assert.equal(c.result,null);assert.deepEqual(plain(c.entries[0]),saved);
 c.editOperation(1);assert.equal(c.$('feed').value,'800');assert.deepEqual(plain(c.result.paths),plain(calculated.paths));
}

// Locking is enforced in the real strategy handler, even if invoked directly;
// save also rejects an inconsistent strategy introduced outside the UI.
{
 const h=harness(),c=h.context;assert.equal(c.saveOperation(),true);c.editOperation(1);const oldResult=c.result,oldVersion=c.version;
 for(const button of h.strategies)button.onclick();assert.equal(c.operation,'parallel');assert.equal(c.result,oldResult);assert.equal(c.version,oldVersion);assert.equal(c.editingDirty,false);
 c.result={...structuredClone(calculated),p:{...calculated.p,operation:'rough'}};c.editingDirty=true;assert.equal(c.saveOperation(),false);
 assert.equal(c.entries[0].parameters.operation,'parallel');assert.equal(c.editingId,1);assert.equal(c.editingDirty,true);assert.match(h.messages.at(-1).message,/tipo da operação salva/);
 c.editingId=null;c.editingDirty=false;h.strategies.find(button=>button.dataset.op==='adaptive3d').onclick();assert.equal(c.operation,'adaptive3d');assert.equal(c.result,null);assert.equal(c.draftPending,true);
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

// Face/cavity geometry is an operation snapshot, never a project-wide default.
// Successful saves (including pending operations) and both discard controls
// detach the draft. Failed saves and canceled navigation preserve it exactly.
const cavity={planeZ:0,seed:[5,5],loops:[[[2,2],[10,2],[10,8],[2,8]]],bounds:{min:[2,2],max:[10,8]}};
const selectedParameters={...base,meshMode:'adaptive',diameter:1,step:.5,resolution:.5,allowance:0,faceSelectionMode:'curved',faceAngle:20,areaMode:'faces',areaFaces:[0,1]};
function freshGeometry(c){
 assert.equal(c.editingId,null);assert.equal(c.editingDirty,false);assert.equal(c.draftPending,false);assert.equal(c.result,null);
 assert.deepEqual([...c.selectedFaces],[]);assert.deepEqual(plain(c.cavitySelections),[]);assert.equal(c.pickingArea,false);
 assert.equal(c.$('areaMode').value,'stock');assert.equal(c.$('faceSelectionMode').value,'curved');
 assert.equal(c.$('cavity-height-mode').value,'auto');assert.equal(c.$('cavity-height').value,'0');
 const draft=c.captureProjectParameters();assert.deepEqual(plain(draft.areaFaces),[]);assert.equal(draft.areaMode,'stock');assert.equal(draft.areaCavities,undefined);
}
function selectDraft(c,p=selectedParameters){
 c.applyParameterInputs(p);c.result=null;c.pickingArea=true;
 c.$('cavity-height-mode').value='manual';c.$('cavity-height').value='-1';
 // Also clear inactive geometry when starting a different operation later.
 if(p.areaMode!=='cavity')c.cavitySelections=[structuredClone(cavity)];
}
for(const pending of [false,true]){
 const {context:c}=harness();selectDraft(c);
 if(!pending)c.result=generate(model,selectedParameters);
 assert.equal(c.saveOperation({allowPending:pending}),true);freshGeometry(c);
 const saved=plain(c.entries[0]);assert.deepEqual(saved.parameters.areaFaces,[0,1]);assert.equal(saved.parameters.areaMode,'faces');assert.equal(saved.result===null,pending);
 c.startNewOperation('parallel',()=>{});assert.deepEqual([...c.selectedFaces],[]);assert.deepEqual(plain(c.cavitySelections),[]);
 assert.equal(c.$('areaMode').value,'stock');assert.deepEqual(plain(c.entries[0]),saved,'starting another operation cannot clear the saved faces');
 c.draftPending=false;c.editOperation(saved.id);assert.deepEqual([...c.selectedFaces],[0,1]);assert.equal(c.$('areaMode').value,'faces');
 c.selectedFaces.delete(0);c.invalidate();assert.deepEqual(plain(c.entries[0]),saved,'editing the draft must not mutate the saved face list');
 assert.equal(c.saveOperation({allowPending:true}),true);freshGeometry(c);assert.equal(c.entries.length,1);assert.deepEqual(plain(c.entries[0].parameters.areaFaces),[1]);
}
{
 const {context:c}=harness();selectDraft(c,{...selectedParameters,areaMode:'cavity',areaCavities:[structuredClone(cavity)]});
 assert.equal(c.saveOperation({allowPending:true}),true);freshGeometry(c);const saved=plain(c.entries[0]);
 assert.equal(saved.parameters.areaMode,'cavity');assert.deepEqual(saved.parameters.areaCavities,[cavity]);
 c.editOperation(saved.id);assert.deepEqual(plain(c.cavitySelections),[cavity]);assert.equal(c.$('areaMode').value,'cavity');
 c.cavitySelections[0].loops[0][0][0]=3;assert.deepEqual(plain(c.entries[0]),saved,'restored cavity geometry is a detached copy');
 c.editingDirty=true;c.$('discard-edit').click();freshGeometry(c);assert.deepEqual(plain(c.entries[0]),saved);
 c.editOperation(saved.id);assert.deepEqual(plain(c.cavitySelections),[cavity]);
}
for(const editing of [false,true]){
 const h=harness(),c=h.context;selectDraft(c);
 if(editing){assert.equal(c.saveOperation({allowPending:true}),true);c.editOperation(1);c.selectedFaces.delete(0);c.invalidate();}
 const saved=plain(c.entries),faces=[...c.selectedFaces],cavities=plain(c.cavitySelections);
 assert.equal(h.leave(),false);c.$('operation-confirm-cancel').click();
 assert.deepEqual([...c.selectedFaces],faces);assert.deepEqual(plain(c.cavitySelections),cavities);assert.deepEqual(plain(c.entries),saved);
 assert.equal(h.leave(),false);c.$('operation-confirm-discard').click();freshGeometry(c);assert.deepEqual(plain(c.entries),saved);
 if(editing){c.editOperation(1);assert.deepEqual([...c.selectedFaces],[0,1]);}
}
{
 const {context:c}=harness();selectDraft(c);c.$('tool-number').value='0';const before=plain(c.captureProjectParameters());
 assert.equal(c.saveOperation({allowPending:true}),false);assert.deepEqual(plain(c.captureProjectParameters()),before);assert.equal(c.pickingArea,true);assert.equal(c.entries.length,0);
 let opened=0;c.startNewOperation('parallel',()=>opened++);assert.equal(opened,1);assert.deepEqual(plain(c.captureProjectParameters()),before,'reopening the same live draft retains its geometry');
}
console.log('PASS: per-operation face/cavity snapshots, fresh geometry after add/update/discard, pending operations, immutable saved selections, restored edits and canceled/failed-save preservation.');
console.log('PASS: first ribbon operation opens directly after setup; genuine drafts retain the save/discard guard.');

{
 const {context:c}=harness();
 c.draftPending=false;
 for(const op of ['face','adaptive3d','contours2d','parallel','zContour','scallop']){
  c.startNewOperation(op,()=>{});
  assert.equal(c.draftPending,false,op);
  assert.equal(c.projectDirty,false,op);
  assert.equal(c.$('operation-confirm').open,false,op);
 }
 const field=c.$('feed'),value=field.value;
 field.value='951';c.invalidate();
 assert.ok(c.projectDirty&&c.draftPending);
 field.value=value;c.invalidate();
 assert.ok(!c.projectDirty&&!c.draftPending);
 c.$.operationDraft.calculate();c.invalidate();
 assert.ok(c.draftPending);
}
