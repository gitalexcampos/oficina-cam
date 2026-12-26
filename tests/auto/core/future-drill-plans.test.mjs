import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareMachiningContext,invalidateMachiningDependencies,machiningPreviewInvalidated} from '../../../src/postprocessors/program.js';
import {createProjectDraft} from '../../../src/application/project-draft.js';

const model={size:[30,25,8],triangles:[]};
const setup={marginX:1,marginY:2,top:0,bottomMargin:0,originAxis:'x+',originRef:'stock',originPoint:0,originZ:'model-top'};
const rough={...setup,operation:'adaptive3d',areaMode:'faces',areaFaces:[0],tool:'flat',diameter:6,flute:20};
const drill={...setup,operation:'drill',areaMode:'stock',tool:'drill',diameter:4,flute:15,drillAngle:118,
 drillCycle:'simple',drillRetract:2,safe:5,feed:200,rpm:3000,resolution:.5,drillHoles:[{kind:'manual',xy:[10,10]}]};
const path=p=>({p,modelSize:model.size,paths:[[[5,5,0],[10,10,-2]]]});
const row=(id,parameters)=>({id,parameters,name:'Op '+id,toolNumber:id,result:path(parameters)});
const first=row(1,rough),later={...row(2,drill),result:null};
const plans=(entry,p=rough,m=model)=>prepareMachiningContext(p,[first,entry],1,m).futureDrills;

test('face roughing uses explicit later plans without reading future results or export selection',()=>{
 const unchecked={...later,selected:false,get result(){throw Error('Unexpected path dependency');}};
 for(const operation of ['contours2d','adaptive3d']){
  const p={...rough,operation},context=prepareMachiningContext(p,[first,unchecked],1,model);
  assert.deepEqual(context.futureDrills,[drill]);
  assert.deepEqual(context.previousOperations,operation==='contours2d'?[]:undefined);
 }
 const peck={...drill,drillCycle:'peck',drillPeck:1,drillKind:'twist'};
 assert.deepEqual(plans(row(3,peck)),[peck]);
 assert.deepEqual(prepareMachiningContext(rough,[later,first],1,model),{});
 assert.deepEqual(prepareMachiningContext(rough,[first,later],null,model),{});
 const prior=row('setup/other/2',drill),rest={...rough,restMachining:true};
 const both=prepareMachiningContext(rest,[prior,first,later],1,model);
 assert.deepEqual(both.futureDrills,[drill]);
 assert.deepEqual(both.previousOperations.map(e=>e.id),[prior.id]);
 assert.throws(()=>prepareMachiningContext(rest,[first,later],1,model),/anterior/);
});

test('invalid, ambiguous, incompatible or unconfirmed plans cannot authorize a face change',()=>{
 for(const patch of [{needsAreaReview:true},{disabled:true},{hidden:true},{enabled:false},{excluded:true},{id:1},
  {setupId:'elsewhere'},{workOffset:'G55'},{parameters:undefined,result:path(drill)}])
  assert.equal(plans({...later,...patch}),undefined);
 for(const patch of [{tool:'flat'},{operation:'tap'},{drillKind:'center'},{drillCycle:'dwell'},{drillCycle:'peck',drillPeck:0},
  {drillHoles:[]},{drillHoles:[...drill.drillHoles,...drill.drillHoles]},{drillHoles:[{kind:'manual',xy:[32,10]}]},
  {feed:0},{flute:1},{diameter:NaN},{limitBottomOffset:20},{originAxis:'y+'},{originRef:'model'},{originPoint:1},
  {originZ:'bottom'},{marginY:3},{bottomMargin:1},{top:1},{rotaryAngle:0},{assemblyIds:[2]}])
  assert.equal(plans(row(2,{...drill,...patch})),undefined,JSON.stringify(patch));
 for(const patch of [{operation:'adaptive2d'},{operation:'parallel'},{areaMode:'stock'},{rotaryAngle:0},{assemblyIds:[1]}])
  assert.equal(plans(later,{...rough,...patch}),undefined);
 for(const patch of [{assemblyParts:[{}]},{dxf:{}}])assert.equal(plans(later,rough,{...model,...patch}),undefined);
});

test('only changes in eligible future drill intent propagate forward through stock consumers',()=>{
 const independent=row(3,{...rough,operation:'parallel'}),consumer=row(4,{...rough,areaMode:'stock',restMachining:true});
 const before=[first,independent,consumer,later];
 for(const patch of [{needsAreaReview:true},...[{diameter:3},{drillAngle:120},{drillHoles:[{kind:'manual',xy:[9,8]}]},
  {limitBottomOffset:2},{feed:0},{originAxis:'x-'}].map(change=>({parameters:{...drill,...change}}))]){
  const next=invalidateMachiningDependencies([first,independent,consumer,{...later,...patch}],before,[2]);
  assert.deepEqual(next.map(e=>!!e.result),[false,true,false,false]);
  assert.equal(machiningPreviewInvalidated(rough,next,1),true);
  assert.equal(machiningPreviewInvalidated(rough,next,null),false);
  assert.equal(machiningPreviewInvalidated(independent.parameters,next,3),false);
 }
 for(const patch of [{name:'Other',selected:false,toolNumber:9},{result:path(drill)},{parameters:{...drill,feed:250,rpm:5000}}]){
  const next=invalidateMachiningDependencies([first,independent,consumer,{...later,...patch}],before,[2]);
  assert.equal(next[0].result,first.result);
  assert.equal(next[2].result,consumer.result);
  assert.equal(machiningPreviewInvalidated(rough,next,1),false);
 }
 for(const [next,old] of [[[first,later],[first]],[[first],[first,later]],[[later,first],[first,later]],[[first,later],[later,first]],
  [[first,later],[first,{...later,needsAreaReview:true}]]])
  assert.equal(invalidateMachiningDependencies(next,old).find(e=>e.id===1).result,null);
 assert.equal(invalidateMachiningDependencies([first,row(2,{...drill,rotaryAngle:0})],[first])[0].result,first.result);
});

test('a draft recalculates once in physical order with the later drill still pending',async()=>{
 const state={id:'project',setupId:'active',revision:1,identity:{},model,originalModel:model,setup,entries:[first,later]};
 const draft=createProjectDraft({state:()=>state,publish:entries=>entries},
  {projectId:state.id,setupId:state.setupId,expectedRevision:1},{session:{},generation:1,valid:()=>true});
 const seen=[];
 const ticket=await draft.calculate(draft.ticket,null,async({id,p,entries})=>{
  const context=prepareMachiningContext(p,entries,id,model);
  seen.push(id);
  if(id===1){
   assert.equal(entries[1].result,null);
   assert.deepEqual(context.futureDrills,[entries[1].parameters]);
  }else assert.deepEqual(context,{});
  return path(p);
 });
 assert.deepEqual(seen,[1,2]);
 assert.ok(draft.apply(ticket).every(e=>e.result&&!e.staleReason&&!e.parameters.futureDrills));
});
