import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {appFunction,controlBinding} from '../../helpers/app-source.mjs';

import {generate,validate} from '../../../src/cam/engine.js';
import {PlungeChoices,plungeReview} from '../../../src/application/plunge-review.js';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';
import {createProjectDraft} from '../../../src/application/project-draft.js';
import {localOutputLines,localReviewPlan,stageLocalOutput} from '../../../src/application/local-output.js';
import {prepareLocalProgram} from '../../../src/desktop/mcp-app.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machiningPreviewInvalidated,invalidateMachiningDependencies,prepareMachiningContext,withPreviousPlanarHeight,operationNames} from '../../../src/postprocessors/program.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';

const model={size:[40,30,10],triangles:[[0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0]]};
function row(id=1,feed=125,tool='flat'){
 const parameters={operation:'drill',tool,diameter:4,flute:15,drillAngle:tool==='flat'?180:118,drillCycle:'simple',drillRetract:2,
  marginX:8,marginY:8,top:0,safe:5,areaMode:'stock',originRef:'stock',originAxis:'x+',originPoint:0,originZ:'stock-top',
  limitBottomRef:'custom',limitBottomOffset:-3,resolution:.5,feed,plunge:feed,rpm:6000,drillHoles:[{kind:'manual',xy:[5*id,6]}]};
 return {id,toolNumber:id,name:'Op '+id,parameters,result:generate(model,parameters,null,{flatDrillAuthorized:tool==='flat'})};
}
function vertical(id=2){
 const parameters={operation:'profile2d',tool:'flat',diameter:4,flute:15,step:1,depth:2,feed:950,plunge:135,rpm:6000,
  resolution:.5,meshTolerance:.05,meshMode:'adaptive',direction:'x',allowance:0,marginX:8,marginY:8,top:0,safe:5,areaMode:'silhouette',
  originRef:'stock',originAxis:'x+',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitTopOffset:0,
  limitBottomRef:'custom',limitBottomOffset:-3,profilePassMode:'vertical',profileWidth:0,profileTabs:false};
 return {id,toolNumber:id,name:'Profile '+id,parameters,result:null};
}
function project(entries=[row()]){
 return {plungeChoices:new PlungeChoices(),id:'project',setupId:'A',identity:{},revision:1,model,originalModel:model,entries,setup:{},fixtures:[],
  machine:defaultMachineProfile(),postProcessor:'mach3',options:{language:'en'},units:{display:'in',output:'project'}};
}
function editor(entries=[]){
 const workers=[],prompts=[],messages=[],nodes=new Map();
 const noop=()=>{};
 const c={...project(entries),operationNames,operation:'drill',model,selectedMachine:defaultMachineProfile(),validate,
  translateText:s=>s,window:{confirm:message=>{prompts.push(message);return c.accept;}},
  version:0,calculationTimer:0,worker:null,cavityWorker:null,recalculationRun:null,recalculationProgress:null,result:null,
  projectIOBusy:false,rotationPending:false,editingId:null,editingDirty:false,draftNeedsAreaReview:false,fixtureManager:null,
  calculationJobs:createCalculationJobs(),machiningPreviewInvalidated,withPreviousPlanarHeight,prepareMachiningContext,updateSetupParameters,invalidateMachiningDependencies,
  captureSharedSetup:()=>({}),readParameters:()=>structuredClone(c.p),p:row().parameters,structuredClone,
  invalidate(){c.version++;c.result=null;},setTimeout:noop,clearTimeout:noop,renderProgram:noop,draw:noop,
  setZeroPicking:noop,markProjectChanged:noop,setAreaPicking:noop,clearSimulation:noop,leaveGeometrySelection:noop,
  status:s=>messages.push(s),projectMessage:s=>messages.push(s),
  $(id){if(!nodes.has(id))nodes.set(id,{value:7,scrollIntoView:noop});return nodes.get(id);},
  Worker:class{constructor(){workers.push(this);}postMessage(request){this.request=structuredClone(request);}terminate(){}}
 };
 vm.runInNewContext(['selectPlungeTool','operationParameters','calculateProjectOperation','recalculateProgram'].map(appFunction)
  .concat(controlBinding('generate','onclick')).join('\n'),c);
 return {c,workers,prompts,messages};
}

// Browser input and click events are trusted. Synthetic input, project data
// and plugin objects cannot set the native Event's read-only isTrusted bit.
class OperatorEvent extends Event{
 constructor(type='click',id='operation-library-use'){super(type);this.id=id;}
 get isTrusted(){return true;}
 get target(){return {id:this.id};}
}
function chooseSaved(s,entry){
 s.plungeChoices.select(new OperatorEvent(),entry.parameters,entry.toolNumber);
 s.plungeChoices.save(entry);
 s.plungeChoices.edit();
}

test('manual selection is required once per draft, cutter and axial mode',()=>{
 for(const entry of [row(),vertical()]){
  const {c,workers,prompts,messages}=editor();
  c.operation=entry.parameters.operation;c.p=entry.parameters;
  const rule=plungeReview(c.p);
  for(const event of [undefined,{isTrusted:true},new Event('click'),new Event('input'),new OperatorEvent('click','generate'),new OperatorEvent('input','feed')]){
   c.selectPlungeTool(event);c.$('generate').onclick();
   assert.equal(workers.length,0);assert.ok(messages.at(-1).includes(rule.error));
  }
  c.selectPlungeTool(new OperatorEvent('input',c.operation==='drill'?'tool':'profilePassMode'));
  c.$('generate').onclick();
  c.p.plunge=92;if(c.operation==='drill')c.p.feed=92;
  c.$('generate').onclick();
  assert.equal(workers.length,2);
  for(const {request:{p,context}} of workers){
   assert.deepEqual(Object.keys(context).filter(k=>k.endsWith('Authorized')),[rule.key]);
   assert.equal(context[rule.key],true);assert.doesNotMatch(JSON.stringify(p),/Authorized/);
  }
  c.p.diameter=5;c.$('generate').onclick();assert.equal(workers.length,2);
  assert.deepEqual(prompts,[]);
 }
});

test('manual cutter definition can be completed, then saved, reopened or discarded independently',()=>{
 const choices=new PlungeChoices(),e=row(),p={...e.parameters,diameter:NaN,flute:NaN,flutes:NaN};
 choices.select(new OperatorEvent('input','tool'),p,1);
 for(const [key,value] of [['diameter',4],['flute',15],['flutes',2]]){
  p[key]=value;choices.change(new OperatorEvent('input',key),p,1);
 }
 choices.authorize(p,1);choices.save(e);choices.edit();
 assert.equal(choices.matches(p,1),false);
 assert.equal(choices.matches(p,1,1),true);
 assert.equal(choices.matches(p,1,2),false);
 assert.equal(choices.matches(vertical().parameters,1,1),false);
 assert.equal(choices.matches(p,2,1),false);
 for(const [key,value] of Object.entries({diameter:6,flute:20,flutes:4,reach:40,shankDiameter:5,libraryToolId:'other'})){
  assert.equal(choices.matches({...p,[key]:value},1,1),false);
 }
 choices.edit(1);choices.authorize({...p,drillRetract:3},1);
 choices.change(new OperatorEvent('input','diameter'),{...p,diameter:5},1);
 assert.equal(choices.matches(p,1),false);
 choices.edit(1);choices.authorize(p,1);
 choices.save({...e,parameters:{...p,diameter:6}});
 assert.equal(choices.matches(p,1,1),false);
 assert.equal(PlungeChoices.reviewed(structuredClone(choices),p,1,1),false);
});

test('editor commits pending choices on save and update, and drops them on removal',()=>{
 const {c,messages}=editor();
 Object.assign(c,{nextOperationId:1,draftPending:true,selectedOperationId:null,
  captureProjectParameters:()=>structuredClone(c.p),checkOperationMetadata(){},programReady:()=>false,
  resetDraft(){c.plungeChoices.edit();c.editingId=null;c.editingDirty=false;},
  applyParameterInputs(p){c.p=structuredClone(p);}
 });
 vm.runInNewContext(['saveOperation','editOperation','removeOperation'].map(appFunction).join('\n'),c);
 c.$('operation-name').value='Holes';
 c.selectPlungeTool(new OperatorEvent('click','library-use'));
 assert.equal(c.saveOperation({allowPending:true}),true,messages.at(-1));
 assert.equal(c.plungeChoices.matches(c.p,7),false);
 c.editOperation(1);
 c.p.drillHoles.push({kind:'manual',xy:[10,5]});c.editingDirty=true;
 c.plungeChoices.authorize(c.p,7);
 assert.equal(c.saveOperation({allowPending:true}),true,messages.at(-1));
 c.plungeChoices.authorize(c.entries[0].parameters,7,1);
 c.removeOperation(1);
 assert.equal(c.entries.length,0);
 assert.equal(c.plungeChoices.matches(c.p,7,1),false);
});

test('batch preflight preserves existing paths, then checks exact worker inputs again',async()=>{
 const entries=[row(),row(2,175)],{c,workers,prompts,messages}=editor(entries);
 chooseSaved(c,entries[0]);await c.recalculateProgram();
 assert.equal(c.entries,entries);assert.equal(workers.length,0);assert.equal(messages.at(-1),plungeReview(entries[1].parameters).error);
 chooseSaved(c,entries[1]);const pending=c.recalculateProgram();
 assert.equal(workers[0].request.context.flatDrillAuthorized,true);
 c.entries[1].parameters.feed=c.entries[1].parameters.plunge=230;
 workers[0].onmessage({data:{result:entries[0].result}});
 await pending;
 assert.equal(workers.length,1);assert.equal(c.entries[1].result,null);
 assert.equal(c.entries[1].staleReason,plungeReview(entries[1].parameters).error);
 assert.doesNotMatch(JSON.stringify(c.entries),/flatDrillAuthorized/);
 assert.deepEqual(prompts,[]);
});

test('automated drafts and jobs cannot calculate existing or injected flat drilling operations',async()=>{
 const s=project(),authority={session:{},generation:1,allowChanges:true,valid:()=>true};
 s.entries[0].parameters.flatDrillAuthorized=true;
 const draft=createProjectDraft({state:()=>s},{projectId:s.id,setupId:s.setupId,expectedRevision:s.revision},authority);
 assert.throws(()=>draft.propose(draft.ticket,[{...s.entries[0],result:null}]),{code:'UNSUPPORTED_OPERATION'});
 await assert.rejects(draft.calculate(draft.ticket,null,assert.fail),{code:'UNSUPPORTED_OPERATION'});
 assert.throws(()=>createCalculationJobs().start(s,1,authority,assert.fail),{code:'UNSUPPORTED_OPERATION'});
});

test('manual output uses scoped choices for repeated preview, download, standalone and split files',async()=>{
 const s=project([row(),row(2,175)]),read=()=>s;
 for(const preview of [true,false]){
  await assert.rejects(stageLocalOutput(read,{preview,flatDrillAuthorized:true,confirmPlunges:()=>true}),{code:'NC_ACCESS_DENIED'});
 }
 for(const e of s.entries)chooseSaved(s,e);
 assert.throws(()=>prepareLocalProgram(s,{flatDrillAuthorized:true}),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>localReviewPlan(read),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>localOutputLines(s.entries[0].result,s.options,null,true),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(read,{mode:'assisted'}),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(read,{candidate:{}}),{code:'NC_ACCESS_DENIED'});
 for(const preview of [true,false])for(const separateTools of [false,true]){
  s.options.separateTools=separateTools;
  const output=await stageLocalOutput(read,{preview,confirmPlunges:assert.fail});
  if(separateTools)assert.equal(output.files.length,2);
  else assert.ok(preview?output.text:output.blob.size);
 }
 const stale=project();chooseSaved(stale,stale.entries[0]);
 stale.entries[0].parameters.plunge=stale.entries[0].parameters.feed=220;
 await assert.rejects(stageLocalOutput(()=>stale),{code:'stockRecalculate'});
 const single={...s,entries:[],result:s.entries[0].result,toolNumber:9,options:{}};
 await assert.rejects(stageLocalOutput(()=>single),{code:'NC_ACCESS_DENIED'});
 single.plungeChoices.select(new OperatorEvent(),single.result.p,9);
 assert.ok((await stageLocalOutput(()=>single)).blob.size);
 const copy=structuredClone(single);
 await assert.rejects(stageLocalOutput(()=>copy),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(read,{assertFixtures(){s.entries[0].result.p.feed++;}}),{code:'OUTPUT_CHANGED'});
});

test('losing or replacing a choice while staging invalidates output even without a revision change',async()=>{
 const s=project(),read=()=>s,entry=s.entries[0];
 chooseSaved(s,entry);
 await assert.rejects(stageLocalOutput(read,{assertFixtures:async()=>{s.plungeChoices.retain([]);}}),{code:'OUTPUT_CHANGED'});
 chooseSaved(s,entry);
 const output=await stageLocalOutput(read);
 s.plungeChoices=new PlungeChoices();chooseSaved(s,entry);
 assert.equal(output.isCurrent(),false);
 assert.throws(output.check,{code:'OUTPUT_CHANGED'});
});

test('combined output checks each setup independently, even with identical operation and tool numbers',async()=>{
 const s=project(),a=project(),setupIds=['A','B'];
 const items=[{id:'A',name:'First',state:a,session:{entries:a.entries,plungeChoices:a.plungeChoices}},{id:'B',name:'Second',workOffset:'G57'}];
 const live=()=>({document:s,entries:s.entries}),book={activeId:'B',items};
 Object.assign(s,{setupId:'B',identity:book,book,setups:items,workOffset:'G57',live});
 chooseSaved(s,s.entries[0]);
 await assert.rejects(stageLocalOutput(()=>s,{setupIds}),{code:'NC_ACCESS_DENIED'});
 chooseSaved(a,a.entries[0]);
 const output=await stageLocalOutput(()=>s,{setupIds});
 assert.ok(output.blob.size);
 a.entries[0].result.p.plunge++;assert.throws(output.check,{code:'OUTPUT_CHANGED'});
 s.entries.push({...row(3),selected:false});
 assert.ok((await stageLocalOutput(()=>s)).blob.size);
});

test('mixed repeated recalculation, preview and export reuse the two independent choices without a dialog',async()=>{
 const rows=[row(),vertical()],{c,workers,prompts}=editor(rows);
 for(const e of rows)chooseSaved(c,e);
 for(let i=0;i<2;i++){
  const pending=c.recalculateProgram();
  for(const [j,key] of ['flatDrillAuthorized','verticalProfileAuthorized'].entries()){
   const worker=workers[2*i+j],{context,p}=worker.request;
   assert.deepEqual(Object.keys(context).filter(k=>k.endsWith('Authorized')),[key]);assert.equal(context[key],true);
   worker.onmessage({data:{result:generate(model,p,null,context)}});
   await new Promise(resolve=>setImmediate(resolve));
  }
  await pending;assert.ok(c.entries.every(e=>e.result));assert.doesNotMatch(JSON.stringify(c.entries),/Authorized/);
 }
 Object.assign(c,{assertManualOutput:()=>{},unitUI:null,toolFilesPanel:null,showCpsReport:()=>{},getLanguage:()=>'en',document:{},
  localOutputState:()=>c,stageLocalOutput,exportTarget:()=>null,fixtureManager:{getFingerprint:()=>'[]'}});
 vm.runInNewContext(appFunction('checkedOutputTarget'),c);
 assert.ok((await c.checkedOutputTarget(true)).text);
 assert.ok((await c.checkedOutputTarget(false)).blob.size);
 assert.deepEqual(prompts,[]);
 c.entries[0].selected=false;
 assert.throws(()=>localOutputLines(c.entries[1].result,c.options,null,true),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>prepareLocalProgram(c,{verticalProfileAuthorized:true}),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(()=>c,{candidate:{}}),{code:'NC_ACCESS_DENIED'});
});

test('automation cannot inject or recalculate a vertical profile, even with a forged worker flag',async()=>{
 const v=vertical(),s=project([v]),authority={session:{},generation:1,allowChanges:true,valid:()=>true};
 v.parameters.verticalProfileAuthorized=true;
 const draft=createProjectDraft({state:()=>s},{projectId:s.id,setupId:s.setupId,expectedRevision:s.revision},authority);
 assert.throws(()=>draft.propose(draft.ticket,[v]),{code:'UNSUPPORTED_OPERATION'});
 await assert.rejects(draft.calculate(draft.ticket,v.id,assert.fail),{code:'UNSUPPORTED_OPERATION'});
 assert.throws(()=>createCalculationJobs().start(s,v.id,authority,assert.fail),{code:'UNSUPPORTED_OPERATION'});
});

test('Only a trusted 90 degree edit can authorize vertical entry for this cutter',()=>{
 const {parameters:p,toolNumber:t}=vertical();
 const choices=new PlungeChoices();
 for(const angle of [89.9,91,90]){
  const event=new class extends OperatorEvent{
   get target(){return {id:'profileRampAngle',valueAsNumber:angle};}
  }('input');
  choices.select(event,p,t);
  assert.equal(choices.matches(p,t),angle===90);
  assert.equal(choices.matches({...p,diameter:3},t),false);
 }
 choices.select(new Event('input'),p,t);
 assert.equal(choices.matches(p,t),false);
});
