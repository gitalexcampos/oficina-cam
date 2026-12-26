import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {appFunction,controlBinding} from '../../helpers/app-source.mjs';
import {translateText} from '../../../src/i18n/i18n.js';
import {generate,validate} from '../../../src/cam/engine.js';
import {batchPlungeReview,plungeReview} from '../../../src/application/plunge-review.js';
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
 return {id:'project',setupId:'A',identity:{},revision:1,model,originalModel:model,entries,setup:{},fixtures:[],
  machine:defaultMachineProfile(),postProcessor:'mach3',options:{language:'en'},units:{display:'in',output:'project'}};
}
function editor(entries=[]){
 const workers=[],prompts=[],messages=[],nodes=new Map();
 const noop=()=>{};
 const c={...project(entries),operationNames,operation:'drill',model,selectedMachine:defaultMachineProfile(),validate,batchPlungeReview,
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
 vm.runInNewContext(['confirmPlunges','operationParameters','calculateProjectOperation','recalculateProgram'].map(appFunction)
  .concat(controlBinding('generate','onclick')).join('\n'),c);
 return {c,workers,prompts,messages};
}

test('the dialog keeps the reviewed tool and metric units in all editor languages',()=>{
 const {c,prompts}=editor();
 const languages=['pt','en','es','de','fr','it','ru','tr'],mixed=[];
 for(const language of languages){
  c.translateText=s=>translateText(s,language);
  c.$('generate').onclick();
  assert.match(c.translateText(prompts.at(-1)),/T7 · Ø 4 mm · Z 125 mm\/min$/);
  c.confirmPlunges([{p:c.p,toolNumber:1},{p:vertical().parameters,toolNumber:2}]);
  const text=c.translateText(prompts.pop());mixed.push(text);
  assert.match(text,/T1 · Ø 4 mm · Z 125 mm\/min[\s\S]+T2 · Ø 4 mm · Z 135 mm\/min$/);
 }
 assert.equal(new Set(prompts).size,languages.length);
 assert.equal(new Set(mixed.map(text=>text.split('\n')[0])).size,languages.length);
});

test('only fresh, affirmative operator confirmation can dispatch a flat plunge to a worker',()=>{
 const {c,workers,prompts}=editor();
 for(const rejected of [false,undefined,1,Promise.resolve(true)]){
  c.accept=rejected;c.$('generate').onclick();assert.equal(workers.length,0);
 }
 assert.match(prompts[0],/corta no centro.*mergulho vertical.*avanço axial/);
 assert.match(prompts[0],/T7 · Ø 4 mm · Z 125 mm\/min/);
 c.accept=true;c.$('generate').onclick();
 const {p,context}=workers[0].request;
 assert.equal(context.flatDrillAuthorized,true);
 assert.equal(Object.hasOwn(p,'flatDrillAuthorized'),false);
 c.accept=false;c.p.feed=c.p.plunge=92;c.$('generate').onclick();
 assert.match(prompts.at(-1),/92 mm\/min/);assert.equal(workers.length,1);
 c.p=row(1,210,'drill').parameters;c.$('generate').onclick();
 assert.equal(workers.length,2);assert.equal(workers.at(-1).request.context.flatDrillAuthorized,undefined);
});

test('batch consent is scoped to current operations, survives no edits and is never saved',async()=>{
 const entries=[row(),row(2,175)],{c,workers,prompts}=editor(entries);
 c.accept=false;await c.recalculateProgram(2);
 assert.equal(c.entries,entries);assert.equal(workers.length,0);assert.doesNotMatch(prompts[0],/125 mm/);
 c.accept=true;const pending=c.recalculateProgram();
 assert.match(prompts[1],/125 mm\/min[\s\S]*175 mm\/min/);
 assert.equal(workers[0].request.context.flatDrillAuthorized,true);
 c.entries[1].parameters.feed=c.entries[1].parameters.plunge=230;
 workers[0].onmessage({data:{result:entries[0].result}});
 await pending;
 assert.equal(workers.length,1);assert.equal(c.entries[1].result,null);
 assert.equal(c.entries[1].staleReason,plungeReview(entries[1].parameters).error);
 assert.doesNotMatch(JSON.stringify(c.entries),/flatDrillAuthorized/);
 c.accept=false;await c.recalculateProgram(2);assert.match(prompts.at(-1),/230 mm\/min/);
 assert.equal(workers.length,1);
});

test('automated drafts and jobs cannot calculate existing or injected flat drilling operations',async()=>{
 const s=project(),authority={session:{},generation:1,allowChanges:true,valid:()=>true};
 s.entries[0].parameters.flatDrillAuthorized=true;
 const draft=createProjectDraft({state:()=>s},{projectId:s.id,setupId:s.setupId,expectedRevision:s.revision},authority);
 assert.throws(()=>draft.propose(draft.ticket,[{...s.entries[0],result:null}]),{code:'UNSUPPORTED_OPERATION'});
 await assert.rejects(draft.calculate(draft.ticket,null,assert.fail),{code:'UNSUPPORTED_OPERATION'});
 assert.throws(()=>createCalculationJobs().start(s,1,authority,assert.fail),{code:'UNSUPPORTED_OPERATION'});
});

test('manual NC preview and download require independent confirmation, including standalone and split files',async()=>{
 const s=project([row(),row(2,175)]),read=()=>s;
 assert.throws(()=>prepareLocalProgram(s,{flatDrillAuthorized:true}),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>localReviewPlan(read),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>localOutputLines(s.entries[0].result,s.options,null,true),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(read,{confirmPlunges:()=>true,mode:'assisted'}),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(read,{confirmPlunges:()=>true,candidate:{}}),{code:'NC_ACCESS_DENIED'});
 for(const preview of [true,false]){
  await assert.rejects(stageLocalOutput(read,{preview,flatDrillAuthorized:true}),{code:'NC_ACCESS_DENIED'});
  for(const decision of [false,Promise.resolve(true)])assert.equal(await stageLocalOutput(read,{preview,confirmPlunges:()=>decision}),undefined);
  for(const separateTools of [false,true]){
   s.options.separateTools=separateTools;
   let calls=0;
   const output=await stageLocalOutput(read,{preview,confirmPlunges:rows=>{
    calls++;assert.deepEqual(rows.map(e=>[e.toolNumber,e.p.plunge]),[[1,125],[2,175]]);return true;
   }});
   assert.equal(calls,1);
   if(separateTools)assert.equal(output.files.length,2);
   else assert.ok(preview?output.text:output.blob.size);
  }
 }
 const stale=project();
 stale.entries[0].parameters.plunge=stale.entries[0].parameters.feed=220;
 await assert.rejects(stageLocalOutput(()=>stale,{confirmPlunges:assert.fail}),{code:'stockRecalculate'});
 const single={...s,entries:[],result:s.entries[0].result,toolNumber:9,options:{}};
 await assert.rejects(stageLocalOutput(()=>single),{code:'NC_ACCESS_DENIED'});
 const file=await stageLocalOutput(()=>single,{confirmPlunges:rows=>rows.length===1&&rows[0].toolNumber===9});
 assert.ok(file.blob.size);
 await assert.rejects(stageLocalOutput(read,{confirmPlunges(){s.entries[0].result.p.feed++;return true;}}),{code:'OUTPUT_CHANGED'});
});

test('combined setups include inactive flat drills, but unselected operations never request confirmation',async()=>{
 const s=project([row(2,210,'drill')]),a=project(),setupIds=['A','B'];
 const items=[{id:'A',name:'First',state:a,session:{entries:a.entries}},{id:'B',name:'Second',workOffset:'G57'}];
 const live=()=>({document:s,entries:s.entries}),book={activeId:'B',items};
 Object.assign(s,{setupId:'B',identity:book,book,setups:items,workOffset:'G57',live});
 await assert.rejects(stageLocalOutput(()=>s,{setupIds}),{code:'NC_ACCESS_DENIED'});
 const output=await stageLocalOutput(()=>s,{setupIds,confirmPlunges:rows=>rows.length===1&&rows[0].toolNumber===1});
 assert.ok(output.blob.size);
 a.entries[0].result.p.plunge++;assert.throws(output.check,{code:'OUTPUT_CHANGED'});
 s.entries.push({...row(3),selected:false});
 assert.ok((await stageLocalOutput(()=>s,{confirmPlunges:assert.fail})).blob.size);
});

test('a recalculation does not authorize the next manual preview, download or repeat',async()=>{
 const {c,workers,prompts}=editor([row()]);
 c.accept=true;
 const pending=c.recalculateProgram(1);
 const {p,context}=workers[0].request;
 workers[0].onmessage({data:{result:generate(model,p,null,context)}});
 await pending;
 assert.ok(c.entries[0].result);assert.equal(prompts.length,1);
 Object.assign(c,{assertManualOutput:()=>{},unitUI:null,toolFilesPanel:null,showCpsReport:()=>{},getLanguage:()=>'en',document:{},
  localOutputState:()=>c,stageLocalOutput,exportTarget:()=>null,fixtureManager:{getFingerprint:()=>'[]'}});
 vm.runInNewContext(appFunction('checkedOutputTarget'),c);
 c.accept=false;assert.equal(await c.checkedOutputTarget(true),undefined);
 c.accept=true;assert.ok((await c.checkedOutputTarget(true)).text);
 c.accept=false;assert.equal(await c.checkedOutputTarget(false),undefined);
 c.accept=true;assert.ok((await c.checkedOutputTarget(false)).blob.size);
 assert.equal(prompts.length,5);
});

test('vertical consent identifies the axial feed and workholding, separate from the cut feed and drill permission',()=>{
 const {c,workers,prompts,messages}=editor();
 c.operation='profile2d';c.p=vertical().parameters;
 c.accept=false;c.$('generate').onclick();
 assert.equal(workers.length,0);
 assert.match(prompts[0]??messages.at(-1),/corta no centro.*avanço axial.*peça e o miolo/);
 assert.match(prompts[0],/T7 · Ø 4 mm · Z 135 mm\/min/);assert.doesNotMatch(prompts[0],/950 mm/);
 c.accept=true;c.$('generate').onclick();
 const {context,p}=workers[0].request;
 assert.equal(context.verticalProfileAuthorized,true);assert.equal(context.flatDrillAuthorized,undefined);
 assert.doesNotMatch(JSON.stringify(p),/Authorized/);
 for(const profilePassMode of ['multiple','single','continuous']){
  c.p.profilePassMode=profilePassMode;c.$('generate').onclick();
  assert.equal(workers.at(-1).request.context.verticalProfileAuthorized,undefined);
 }
 assert.equal(workers.length,4);assert.equal(prompts.length,2);
});

test('vertical and drilling together receive one prompt per action and separate one-use worker permissions',async()=>{
 const rows=[row(),vertical()],{c,workers,prompts,messages}=editor(rows);
 c.accept=false;await c.recalculateProgram();
 assert.equal(c.entries,rows);assert.equal(workers.length,0);
 assert.match(prompts[0]??messages.at(-1),/peça e o miolo/);
 assert.match(prompts[0],/Furação · T1 · Ø 4 mm · Z 125 mm\/min/);
 assert.match(prompts[0],/Contorno 2D · T2 · Ø 4 mm · Z 135 mm\/min/);
 c.accept=true;const pending=c.recalculateProgram();
 assert.equal(prompts.length,2);
 for(const [i,key] of ['flatDrillAuthorized','verticalProfileAuthorized'].entries()){
  const worker=workers[i],{context,p}=worker.request;
  assert.deepEqual(Object.keys(context).filter(k=>k.endsWith('Authorized')),[key]);assert.equal(context[key],true);
  worker.onmessage({data:{result:generate(model,p,null,context)}});
  await new Promise(resolve=>setImmediate(resolve));
 }
 await pending;
 assert.equal(prompts.length,2);assert.ok(c.entries.every(e=>e.result));assert.doesNotMatch(JSON.stringify(c.entries),/Authorized/);
 for(const preview of [true,false]){
  await assert.rejects(stageLocalOutput(()=>c,{preview,verticalProfileAuthorized:true,flatDrillAuthorized:true}),{code:'NC_ACCESS_DENIED'});
  const before=prompts.length;
  c.accept=false;assert.equal(await stageLocalOutput(()=>c,{preview,confirmPlunges:c.confirmPlunges}),undefined);
  c.accept=true;
  const output=await stageLocalOutput(()=>c,{preview,confirmPlunges:c.confirmPlunges});
  assert.equal(prompts.length,before+2);assert.equal(prompts.at(-1),prompts[0]);
  assert.ok(preview?output.text:output.blob.size);
 }
 c.entries[0].selected=false;
 const single=c.entries[1].result;
 assert.throws(()=>localOutputLines(single,c.options,null,true),{code:'NC_ACCESS_DENIED'});
 assert.throws(()=>prepareLocalProgram(c,{verticalProfileAuthorized:true}),{code:'NC_ACCESS_DENIED'});
 await assert.rejects(stageLocalOutput(()=>c,{confirmPlunges:()=>true,candidate:{}}),{code:'NC_ACCESS_DENIED'});
});

test('automation cannot inject or recalculate a vertical profile, even with a forged worker flag',async()=>{
 const v=vertical(),s=project([v]),authority={session:{},generation:1,allowChanges:true,valid:()=>true};
 v.parameters.verticalProfileAuthorized=true;
 const draft=createProjectDraft({state:()=>s},{projectId:s.id,setupId:s.setupId,expectedRevision:s.revision},authority);
 assert.throws(()=>draft.propose(draft.ticket,[v]),{code:'UNSUPPORTED_OPERATION'});
 await assert.rejects(draft.calculate(draft.ticket,v.id,assert.fail),{code:'UNSUPPORTED_OPERATION'});
 assert.throws(()=>createCalculationJobs().start(s,v.id,authority,assert.fail),{code:'UNSUPPORTED_OPERATION'});
});
