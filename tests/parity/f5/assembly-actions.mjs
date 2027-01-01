// @ts-check
// The state and machining entries come from the instances matrix. Issue one
// additional command against the original JS layout and recompute selections.
import assert from 'node:assert/strict';
import {rotateModel} from '../../../src/cam/engine.js';
import {cases as instances} from './instances.mjs';
import {addAssemblyModel,createAssembly,duplicateInstance,instanceGeometry,validateAssembly} from '../../../src/assembly/assembly.js';
import {
 assemblyCamModel,assemblySceneChanged,assemblyTargetView,updateAssemblyParameters
} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';

const baseline=instances();
export function row(id){
 const hit=baseline.find(item=>item.id==='instances-'+id);
 assert(hit,id);
 return structuredClone(hit);
}
export function requestFrom(state){
 const {layout,operations,draft}=state;
 return structuredClone({probe:'instances',layout,operations,draft});
}

export function updated(request,layout,legacy=false){
 const {layout:previous,draft,operations}=request;
 validateAssembly(layout);
 const model=assemblyCamModel(layout);
 const changed=legacy||assemblySceneChanged(previous,layout);
 function revise(entry,stored){
  if(!changed)return entry;
  const {param,review}=updateAssemblyParameters(entry.parameters,layout,{previous,model,legacy});
  if(!stored&&legacy&&param.operation!=='face')param.assemblyIds=[layout.instances[0].id];
  const state={...entry,parameters:param,needsAreaReview:!!entry.needsAreaReview||review};
  if(stored||Object.hasOwn(entry,'result'))state.result=null;
  return state;
 }
 const next=revise(draft,false);
 const p=next.parameters;
 const geometry={
  parts:model.assemblyParts,faces:model.cadFaceRanges??[],triangles:model.triangles,
  transforms:layout.instances.map(i=>instanceGeometry(layout,i)),
  parameters:assemblyHeightParameters(model,p),selected:[...assemblyTargetView(model,p.assemblyIds).selected]
 };
 return {layout,changed,draft:next,operations:operations.map(entry=>revise(entry,true)),geometry};
}

export function localFile(name='Novo modelo.stl'){
 const model=row('stationary').expected.layout.sources[1].model;
 return {name,source:{name,format:'stl'},model};
}

export function placeholder(){
 const request=requestFrom(row('create').expected);
 request.operations=[];
 const {layout}=request;
 layout.sources[0].source=null;
 layout.sources[0].name=layout.instances[0].name='Superfície de exemplo';
 layout.margins=[1,2,3,4];
 layout.size=[40,30,20];
 return request;
}

export function apply(request,action){
 const old=request.layout;
 if(action.kind==='add'){
  const {name,source,model}=action;
  const item={name,source,model};
  const sample=old.instances.length===1&&!request.operations.length&&!old.sources[0].source&&
   old.sources[0].name==='Superfície de exemplo';
  const next=sample?{...createAssembly({...item,size:old.size}),margins:old.margins}:addAssemblyModel(old,item);
  return updated(request,next);
 }
 const layout=action.kind==='duplicate'
  ?duplicateInstance(old,action.id??old.selectedId)
  :validateAssembly({...old,size:old.size.map((v,i)=>i===action.axis?action.value:v)});
 return updated(request,layout);
}

export function cases(){
 const start=requestFrom(row('stationary').expected);
 const copies=[];
 function sample(name,action,request=start,rejection=''){
  const id='assembly-action-'+name;
  const input={...request,action};
  let expected;
  try{
   expected=apply(request,action);
  }catch(e){
   if(!rejection||!(e instanceof Error))throw e;
   assert.equal(e.message,rejection);
   copies.push({id,input,error:e.message});
   return;
  }
  assert(!rejection,id);
  copies.push({id,input,expected});
  return expected;
 }
 const duplicate={kind:'duplicate'};
 const first=sample('duplicate',duplicate);
 assert.equal(first.layout.selectedId,'i2');
 sample('again',duplicate,requestFrom(first));
 sample('source-2',{...duplicate,id:'i4'});
 sample('turned',duplicate,requestFrom(row('rotate-2').expected));
 sample('renamed',duplicate,requestFrom(row('rename').expected));
 sample('full',duplicate,requestFrom(row('create').expected));
 const constrained=(size,position)=>{
  const request=requestFrom(row('create').expected);
  request.layout.size=size;
  request.layout.instances[0].position=position;
  return request;
 };
 for(const [id,size,at] of [
  ['back',[12,18,3],[0,0,0]],['left',[24,7,3],[15,0,0]],['front',[12,18,3],[0,12,0]],
  ['zero-gap',[16,6,3],[0,0,0]],['row',[19,17,3],[5,5,0]],['height',[45,17,3],[1,1,2]],
  ['fallback',[8,6,3],[0,0,0]],['bound',[8,6,3],[99999,1,0]],['epsilon',[21-1e-8,6,3],[0,0,0]]
 ]){
  sample(id,duplicate,constrained(size,at));
 }
 const maximum=constrained([1000,1000,3],[0,0,0]);
 maximum.layout.instances=Array.from({length:256},(_,i)=>({...maximum.layout.instances[0],id:'i'+(i+1),position:[0,i*3,0]}));
 sample('limit',duplicate,maximum,'assembly.limit');
 for(const axis of [0,1,2]){
  const resize={kind:'size',axis};
  const same=sample('same-'+axis,{...resize,value:start.layout.size[axis]});
  assert(!same.changed);
  for(const value of [.001,35.12345678,100000]){
   const out=sample('size-'+axis+'-'+value,{...resize,value});
   assert(out.changed&&out.operations.every(entry=>entry.result===null));
  }
  for(const value of [null,-1,0,.000999,100000.01]){
   sample('invalid-'+axis+'-'+value,{...resize,value},start,'assembly.size');
  }
 }
 const file={kind:'add',...localFile()};
 const added=sample('local',file);
 assert.equal(added.layout.selectedId,'i2');
 assert.equal(added.layout.instances.at(-1).position[2],0);
 const second=sample('another',file,requestFrom(added));
 assert.equal(second.layout.selectedId,'i5');
 sample('local-turned',file,requestFrom(row('rotate-2').expected));
 sample('local-single',file,requestFrom(row('create').expected));
 sample('local-source-name',{...file,name:undefined});
 sample('local-sequence',{kind:'add',model:file.model});
 sample('local-limit',file,maximum,'assembly.limit');
 sample('local-drawing',{...file,source:{format:'dxf'}},start,'assembly.unsupported');
 sample('local-invalid',{...file,model:{...file.model,size:[2,2,2]}},start,'assembly.model');
 sample('local-empty',{...file,name:''},start,'assembly.invalid');
 const demo=placeholder();
 const replaced=sample('sample',file,demo);
 assert.equal(replaced.layout.instances.length,1);
 assert.deepEqual(replaced.layout.margins,demo.layout.margins);
 sample('sample-in-use',file,{...demo,operations:row('create').expected.operations});
 return [...copies,...stockRows()];
}

// app.js changeStockMode + assemblySetupShift, in an isolated draft without
// saved operations, external links, fixtures or a geometry-derived zero.
const marginKeys=['marginX','marginY','top','bottomMargin'];
export function stockRequest(rotation=[0,0,0]){
 const request=requestFrom(row('create').expected);
 const {layout,draft}=request;
 request.operations=[];
 layout.instances[0].rotation=rotation;
 layout.margins=[2.125,.7,3.123,.21];
 draft.parameters={
  operation:'profile2d',areaMode:'cad-profile',assemblyIds:['i1'],cadProfile:{matchKey:'i1:rim'},
  profileTabPoints:[[3,4]],areaFaces:[2],marginX:0,marginY:0,top:0,bottomMargin:0,
  originRef:'custom',originX:6.125,originY:5.25,originZ:'custom',originZValue:-2.123
 };
 draft.result={revision:12};
 return request;
}

function shift(p,margins,sign){
 const [x,y,top]=margins;
 const move=[x*sign,y*sign,-top*sign];
 for(const [i,key] of ['originX','originY','originZValue'].entries()){
  if(p[key]!=null&&p[key]!=='')p[key]=Number(p[key])+move[i];
 }
 marginKeys.forEach((key,i)=>p[key]=sign===1?0:margins[i]);
}

export function stockAction(request,action){
 const {kind,axis,value}=action;
 const {layout,operations}=request;
 const draft=structuredClone(request.draft);
 const p=draft.parameters;
 let single=request.single;
 let changed=false;
 if(kind==='margins'){
  if(layout.instances.length!==1)throw Error('oneOnly');
  if(operations.length)throw Error('returnParts');
  const {model,name,source}=layout.sources[0];
  single={model,name,source,rotation:layout.instances[0].rotation};
  shift(p,layout.margins??[0,0,0,0],-1);
  for(const k of ['assemblyIds','cadPocket','cadPockets','cadFaces','cadParallelFaces',
   'cadProfile','cadProfiles','areaCavity','areaCavities','zRegion','dxfProfileIds'])delete p[k];
  for(const k of ['areaFaces','drillHoles','profileTabPoints'])if(k in p)p[k]=[];
  if(p.operation==='chamfer'){
   delete p.profileLines;
   delete p.chamferSides;
   p.blankConfirmed=false;
   draft.needsAreaReview=true;
  }
  p.areaMode=['profile2d','chamfer'].includes(p.operation)?'silhouette':'stock';
  changed=true;
 }
 if(kind==='margin'){
  changed=value!==p[marginKeys[axis]];
  p[marginKeys[axis]]=value;
 }
 const margins=marginKeys.map(key=>p[key]);
 const [x,y,top,bottom]=margins;
 const geometry=rotateModel(single.model,single.rotation);
 const stockSize=geometry.size.map((n,i)=>n+(i===2?bottom+top:2*margins[i]));
 if(kind==='fixed'){
  const fixed=createAssembly({...single,size:stockSize,position:[x,y,bottom]});
  fixed.margins=margins;
  shift(p,margins,1);
  return updated({draft,layout:null,operations},fixed,true);
 }
 if(changed&&'result' in draft)draft.result=null;
 return {changed,layout:null,single,draft,operations,geometry,stockSize};
}

function stockRows(){
 const cases=[];
 function sample(tag,request,action,error){
  const id='assembly-stock-'+tag;
  const {layout,operations,draft,single}=request;
  const input={probe:'instances',layout,operations,draft,single,action};
  if(error){
   assert.throws(()=>stockAction(input,action),e=>e.message===error);
   cases.push({id,input,error});
   return;
  }
  const expected=stockAction(input,action);
  cases.push({id,input,expected});
  return expected;
 }
 const margins={kind:'margins'};
 const fixed={kind:'fixed'};
 sample('many',row('stationary').expected,margins,'oneOnly');
 sample('stored',row('create').expected,margins,'returnParts');
 for(const [i,angles] of [[0,0,0],[0,90,0],[21,-17.25,92],[360,360000,-360]].entries()){
  const single=sample('return-'+i,stockRequest(angles),margins);
  assert(single.geometry.size.every(n=>n>0));
  const resized=sample('adjust-'+i,single,{kind:'margin',axis:i,value:1.123456789+i});
  const restored=sample('fixed-'+i,resized,fixed);
  assert.equal(restored.layout.margins[i],1.123456789+i);
  sample('again-'+i,restored,margins);
 }
 const basic=stockRequest();
 delete basic.layout.margins;
 delete basic.draft.parameters.originX;
 basic.draft.parameters.originY='';
 const single=sample('legacy',basic,margins);
 sample('legacy-fixed',single,fixed);
 const chamfer=stockRequest();
 chamfer.draft.parameters={...chamfer.draft.parameters,operation:'chamfer',profileLines:[{id:'i1:rim'}],
  chamferSides:[{id:'i1:rim',side:'left'}],blankConfirmed:true};
 sample('chamfer',chamfer,margins);
 return cases;
}
