// @ts-check
// Placement commands from assembly-ui and the recomputation boundary in
// commitAssembly / revalidateAssemblyEntries. No packing or clearance verdict.
import assert from 'node:assert/strict';
import {normalize} from '../../../src/cam/engine.js';
import {
 createAssembly,instanceGeometry,patternInstances,removeInstance,replaceAssemblySource,rotateInstance,validateAssembly,
} from '../../../src/assembly/assembly.js';
import {
 assemblyCamModel,assemblySceneChanged,assemblyTargetView,updateAssemblyParameters,
} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';
import {assemblyChamferLines} from '../../../src/assembly/assembly-chamfer.js';
import {assemblyText} from '../../../src/assembly/assembly-i18n.js';

function box(w=8,d=6,h=3){
 const vertices=[[0,0,0],[w,0,0],[w,d,0],[0,d,0],[0,0,h],[w,0,h],[w,d,h],[0,d,h]];
 const faces=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
 return normalize(faces.map(t=>t.flatMap(k=>vertices[k])));
}
function initial(){
 const layout=createAssembly({model:box(),name:'Peça',source:{format:'stl'},size:[200,140,65],position:[15,15,8]});
 const part=layout.instances[0];
 layout.instances.push({...part,id:'i3',name:'Peça (3)',position:[100,90,4]});
 layout.sources.push({id:'s2',model:box(5,9,4),name:'Outro',source:null});
 layout.instances.push({...part,id:'i4',sourceId:'s2',position:[145,30,1],name:'Outro'});
 return validateAssembly(layout);
}

// The UI uses immutable replacements for field edits and absolute drag positions.
function apply(old,action){
 const {kind,axis,value}=action;
 if(kind==='create')return createAssembly(action);
 validateAssembly(old);
 const id=action.id??old.selectedId;
 if(kind==='pattern')return patternInstances(old,id,action);
 if(kind==='remove')return removeInstance(old,id);
 if(kind==='replace')return replaceAssemblySource(old,action.sourceId,action);
 if(kind==='rotate')return rotateInstance(old,id,action.rotation);
 if(kind==='reset')return rotateInstance(old,id,[0,0,0]);
 if(kind==='select')return validateAssembly({...old,selectedId:id});
 const part=old.instances.find(item=>item.id===id);
 if(kind==='turn')return rotateInstance(old,id,part.rotation.map((v,i)=>i===axis?v+value:v));
 const {size}=instanceGeometry(old,part);
 const position=part.position.slice();
 if(kind==='min')position[axis]=value;
 if(kind==='max')position[axis]=old.size[axis]-size[axis]-value;
 if(kind==='center')position[axis]=(old.size[axis]-size[axis])/2;
 if(kind==='top')position[2]=old.size[2]-size[2];
 if(kind==='base')position[2]=0;
 const patch=kind==='rename'?{name:action.name.trim()}:{position:kind==='move'?action.position:position};
 const instances=old.instances.map(item=>item===part?{...part,...patch}:item);
 return validateAssembly({...old,instances});
}

function oracle(input){
 const {layout:previous,action,operations,draft}=input;
 const layout=apply(previous,action);
 const legacy=action.kind==='create';
 if(!legacy&&layout.sources[0].id!==previous.sources[0].id&&operations.length){
  // Dispatch the source message key so that the shared host can localize it.
  assert(assemblyText('cannotDelete'));
  throw Error('cannotDelete');
 }
 const changed=legacy||assemblySceneChanged(previous,layout);
 const model=assemblyCamModel(layout);
 const options={legacy,previous,model};
 function revise(entry,stored){
  if(!changed)return entry;
  const {param,review}=updateAssemblyParameters(entry.parameters,layout,options);
  if(!stored&&legacy&&param.operation!=='face')param.assemblyIds=[layout.instances[0].id];
  const row={...entry,parameters:param,needsAreaReview:!!entry.needsAreaReview||review};
  if(stored||Object.hasOwn(entry,'result'))row.result=null;
  return row;
 }
 const updated=revise(draft,false);
 const p=updated.parameters;
 const geometry={
  parts:model.assemblyParts,faces:model.cadFaceRanges??[],transforms:layout.instances.map(i=>instanceGeometry(layout,i)),
  triangles:model.triangles,parameters:assemblyHeightParameters(model,p),selected:[...assemblyTargetView(model,p.assemblyIds).selected],
 };
 return {layout,changed,operations:operations.map(entry=>revise(entry,true)),draft:updated,geometry};
}
function entries(layout){
 const base={assemblyIds:['i3','i1'],areaMode:'stock',top:1,marginX:2,marginY:3,bottomMargin:4,feed:110};
 const ids=base.assemblyIds;
 const lines=assemblyChamferLines(layout,assemblyCamModel(layout),ids);
 const picks=ids.map(id=>lines.find(line=>line.id.startsWith(id+':')));
 assert(picks.every(Boolean));
 const chamferSides=picks.map(({id})=>({id,side:'left'}));
 const rows=[
  {operation:'face',areaMode:'faces',areaFaces:[0,1],assemblyIds:['i3']},
  {operation:'rough',areaMode:'silhouette'},
  {operation:'rough',areaMode:'faces',areaFaces:[2,11,15],cadFaces:['i3:side']},
  {operation:'drill',drillHoles:[{x:16,y:19}]},
  {operation:'profile2d',areaMode:'cad-profile',cadProfile:{matchKey:'i1:rim'},profileTabPoints:[[5,6]]},
  {operation:'contours2d',areaMode:'cavity',areaCavities:[{planeZ:0}],cadPocket:{matchKey:'i3:base'}},
  {operation:'zContour',zRegion:{min:[1,2],max:[8,6]}},
  {operation:'chamfer',areaMode:'silhouette',blankConfirmed:true},
  {operation:'chamfer',areaMode:'model-lines',profileLines:picks,chamferSides,blankConfirmed:true},
  {operation:'rough',assemblyIds:['i4']},
  {operation:'rough',assemblyIds:['i1']},
 ];
 return rows.map((p,i)=>({id:i+1,name:'Entry '+i,parameters:{...base,...p},needsAreaReview:i===10,result:{revision:9}}));
}

export function cases(){
 const initialLayout=initial();
 const operations=entries(initialLayout);
 const draft={parameters:{operation:'rough',areaMode:'stock',assemblyIds:['i3'],top:0,limitTopRef:'model-top'}};
 const cases=[];
 function sample(id,action,patch={},refusal=false){
  const input={probe:'instances',layout:initialLayout,operations,draft,action,...patch};
  const key='instances-'+id;
  let expected;
  try{expected=oracle(input);}
  catch(error){
   if(!refusal||!(error instanceof Error)||!/^assembly\.|^cannotDelete$/.test(error.message))throw error;
   cases.push({id:key,input,error:error.message});
   return null;
  }
  assert(!refusal,id);
  cases.push({id:key,input,expected});
  return expected;
 }
 const create={kind:'create',model:box(),source:{name:'Novo',format:'stl'}};
 const legacy={layout:null,operations:[{id:1,parameters:{operation:'rough'}},{id:2,parameters:{operation:'face'}}],
  draft:{parameters:{operation:'drill',drillHoles:[{x:2,y:2}]}}};
 sample('create',create,legacy);
 sample('create-oriented',{...create,rotation:[0,90,45],size:[30,30,30]},legacy);
 sample('create-position',{...create,name:'Início',position:[5,6,7],rotation:[17,92,38]},legacy);
 for(const [key,patch] of Object.entries({size:{size:[0,1,2]},position:{position:[0,1]},source:{source:{format:'dxf'}},
  rotation:{rotation:[0,0,360001]},model:{model:{...box(),size:[1,1,1]}}})){
  sample('create-invalid-'+key,{...create,...patch},legacy,true);
 }
 const selected=sample('select',{kind:'select',id:'i4'});
 assert(!selected.changed);
 assert.deepEqual(selected.draft.parameters.assemblyIds,['i3']);
 sample('rename',{kind:'rename',name:'  Usinagem nº 4  '},{layout:selected.layout});
 sample('stationary',{kind:'move',position:[15,15,8]});
 const drag=sample('drag',{kind:'move',id:'i3',position:[100.2,91.121,4]});
 assert(drag.changed&&drag.operations.every(row=>row.result===null));
 assert(!drag.operations[8].needsAreaReview&&!drag.operations[8].parameters.blankConfirmed);
 const automatic=structuredClone(operations[8]);
 delete automatic.parameters.chamferSides;
 for(const action of [{kind:'move',position:[15.1,15.1,8]},{kind:'turn',axis:2,value:-90}]){
  const update=sample('automatic-side-'+action.kind,action,{operations:[automatic],draft:automatic});
  assert(!Object.hasOwn(update.operations[0].parameters,'chamferSides'));
  assert(!Object.hasOwn(update.draft.parameters,'chamferSides'));
 }
 const side=structuredClone(operations[8]);
 side.parameters.chamferSides[0].id='i3:mesh-999';
 const obsolete=sample('stale-side',{kind:'move',position:[15.1,15.1,8]},{operations:[side]});
 assert(obsolete.operations[0].needsAreaReview&&!obsolete.operations[0].parameters.chamferSides);
 for(const dz of [0.00000005,0.0000002]){
  const update=sample('height-'+dz,{kind:'move',position:[15,15,8+dz]},{draft:automatic});
  assert.equal(update.draft.needsAreaReview,dz>1e-7);
 }
 sample('drag-again',{kind:'move',id:'i3',position:[100.6,92.72,4]},{
  layout:drag.layout,operations:drag.operations,draft:drag.draft,
 });
 for(const axis of [0,1,2]){
  for(const kind of ['min','max','center','turn']){
   sample(kind+'-'+axis,{kind,axis,value:kind==='turn'?90:11.223,id:'i3'});
  }
 }
 for(const kind of ['top','base'])sample(kind,{kind});
 for(const [i,rotation] of [[0,0,0],[0,90,0],[27,32,77],[-14,93,-33],[0,0,360],[360000,0,0]].entries()){
  const r=sample('rotate-'+i,{kind:'rotate',id:'i1',rotation});
  sample('reset-'+i,{kind:'reset'},{layout:r.layout,operations:r.operations,draft:r.draft});
  if(i){
   const row=r.operations[8];
   assert(row.needsAreaReview);
   assert.deepEqual(row.parameters.profileLines.map(edge=>edge.id.split(':')[0]),['i3']);
  }
 }
 const patterned=sample('pattern',{kind:'pattern',columns:3,rows:2,gapX:1.75,gapY:.1});
 assert.equal(patterned.layout.instances[3].id,'i2');
 assert.deepEqual(patterned.operations[1].parameters.assemblyIds,['i3','i1']);
 sample('pattern-centered',{kind:'pattern',columns:2,rows:3,gapY:2,center:true});
 sample('pattern-single',{kind:'pattern',columns:1,rows:1});
 sample('pattern-long',{kind:'pattern',columns:2,rows:1},{layout:apply(initialLayout,{kind:'rename',name:'Á'.repeat(255)})});
 const replacement={kind:'replace',sourceId:'s1',model:box(7.6,5.8,4.1),name:'Revisão B'};
 sample('source',{...replacement},{layout:patterned.layout,operations:patterned.operations});
 sample('source-renamed',replacement,{layout:apply(initialLayout,{kind:'rename',name:'Ref. externa'})});
 sample('source-equal-bytes',{...replacement,name:'Peça',model:box()});
 sample('source-secondary',{kind:'replace',sourceId:'s2',model:box(),source:{name:'Nova fonte'}});
 const deleted=sample('remove',{kind:'remove',id:'i3'});
 assert(deleted.draft.needsAreaReview&&!deleted.draft.parameters.assemblyIds.length);
 sample('remove-selected',{kind:'remove',id:'i1'});
 sample('remove-source',{kind:'remove',id:'i4'});
 sample('root-protected',{kind:'remove',id:'i1'},{layout:deleted.layout},true);
 sample('root-no-entries',{kind:'remove',id:'i1'},{layout:deleted.layout,operations:[]});
 const once=sample('reuse-id',{kind:'pattern',columns:3,rows:1},{
  layout:deleted.layout,operations:deleted.operations,draft:deleted.draft,
 });
 assert(once.draft.needsAreaReview&&!once.draft.parameters.assemblyIds.length);
 for(const [key,patch] of Object.entries({
  badLine:{id:'i1:mesh-101'},endpoint:{a:[0,0,0]},arc:{arc:{radius:10}},
 })){
  const stale=structuredClone(operations);
  Object.assign(stale[8].parameters.profileLines[1],patch);
  const r=sample('stale-'+key,{kind:'move',position:[14,15,8]},{operations:stale});
  assert(r.operations[8].needsAreaReview&&!r.operations[8].parameters.profileLines);
 }
 for(const [key,action] of Object.entries({
  empty:{kind:'rename',name:'  '},control:{kind:'rename',name:'A\tB'},missing:{kind:'remove',id:'other'},
  source:{kind:'replace',sourceId:'none',model:box()},position:{kind:'move',position:[100001,0,0]},
  dimension:{kind:'move',position:[0,0]},angles:{kind:'rotate',rotation:[0,0,360001]},
  step:{kind:'turn',axis:2,value:-360001},zero:{kind:'pattern',columns:0,rows:3},
  gap:{kind:'pattern',columns:2,rows:2,gapY:-1},large:{kind:'pattern',columns:255,rows:1},
  fractional:{kind:'pattern',columns:2.1,rows:3},center:{kind:'pattern',columns:1,rows:1,center:1},
  overflow:{kind:'pattern',columns:2,rows:2,gapX:100000},
 }))sample('invalid-'+key,action,{},true);
 sample('last',{kind:'remove'},{layout:createAssembly(create),operations:[]},true);
 return cases;
}
