// @ts-check
// Exercise the actual assembly-targets.js event handlers against an independent
// document. Only the original snapshot and the egui input events reach Rust.
import assert from 'node:assert/strict';
import {addAssemblyModel,createAssembly,patternInstances,removeInstance} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {createAssemblyTargets} from '../../../src/assembly/assembly-targets.js';
import {getLanguage,INTERFACE_LANGUAGES,setLanguage} from '../../../src/i18n/i18n.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {apply,updated} from './assembly-actions.mjs';
import {cases} from './step-holes.mjs';

const field=(field,text)=>({field,text});
const click=click=>({click});
const show='asm-target-title';
const all='asm-target-all';
export function controls(){
 const elements=[];
 function createElement(){
  const node={dataset:{},classList:{toggle(){}},setAttribute(){},append(){},prepend(){},replaceChildren(){},remove(){}};
  elements.push(node);
  return node;
 }
 const root=createElement();
 const doc={createElement,getElementById:id=>id==='panel-area'?root:null};
 const element=id=>elements.findLast(n=>n.id===id);
 const item=id=>elements.findLast(n=>n.dataset.targetId===id);
 const copies=source=>elements.findLast(n=>n.dataset.targetSource===source);
 return {doc,element,item,copies};
}

export async function scenarios(){
 const {matched}=await cases();
 const {source,original:model,p:base}=matched.find(row=>row.id==='through').input;
 const previous=getLanguage();
 const rows=[];
 try{
  for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
   setLanguage(locale,{persist:false});
   const origin=createAssembly({source,model,name:'A',size:[450,230,30],position:[20,30,2]});
   const pair=patternInstances(origin,'i1',{columns:2,rows:1,gapX:10});
   const layout=addAssemblyModel(pair,{model,name:'A'});
   const operation=['drill','tap','thread','screwSeat','bore'][i%5];
   const flag=operation==='drill'?'drillPrepared':operation==='tap'?'tapConfirmed':'blankConfirmed';
   const hole=drillHoleFromProfile('step',assemblyCAD(layout,assemblyCamModel(layout)).profiles(['i2'],true)[0]);
   const parameters={...base,operation,areaMode:'stock',top:0,marginX:0,marginY:0,originZ:'stock-top',
    limitTopRef:'model-top',limitBottomRef:'model-bottom',assemblyIds:['i2'],drillHoles:[hole],[flag]:true};
   const draft={parameters,result:{rev:1},needsAreaReview:true};
   const request={probe:'instances',layout,draft,operations:[{...draft,id:1}]};
   let state=updated(request,layout);
   const elements=controls();
   const picker=createAssemblyTargets({doc:elements.doc,getAssembly:()=>state.layout,getOperation:()=>operation,onChange(ids){
    // app.js onChange: clearing the targets is not a manual center removal.
    const parameters={...state.draft.parameters,assemblyIds:ids,drillHoles:[]};
    const draft={...state.draft,parameters,result:null,needsAreaReview:!ids.length};
    const next=updated({...state,draft},state.layout);
    state={...next,changed:state.changed};
   }});
   try{
    picker.restore(parameters.assemblyIds);
    const sourceId=layout.instances[0].sourceId;
    const copies='asm-target-copies-'+sourceId;
    const steps=[{disabled:'calculate'},click(show)];
    const check=()=>{
     assert.deepEqual(state.draft.parameters.assemblyIds,picker.read());
     steps.push({expected:state},field(show,elements.element(show).textContent+' · '+elements.element('asm-target-count').textContent),
      field('asm-target-hint',elements.element('asm-target-hint').textContent));
    };
    const toggle=id=>{
     steps.push(click('asm-target-'+id));
     elements.item(id).onchange();
     check();
    };
    const toggleAll=()=>{
     const node=elements.element(all);
     node.checked=!node.checked;
     node.onchange();
     steps.push(click(all));
     check();
    };
    check();
    const button=elements.copies(sourceId);
    steps.push(field('asm-target-name-i1','STEP · A'),field('asm-target-name-i3','A'),
     field('asm-target-copies',button.textContent),field('asm-target-copy-hint',button.title.split(' · ')[0]));
    toggle('i3');
    assert.equal(state.draft.parameters[flag],true);
    assert.deepEqual(state.draft.parameters.drillHoles,[]);
    steps.push(click(copies));
    button.onclick();
    assert.deepEqual(picker.read(),['i1','i2','i3']);
    assert(button.disabled);
    steps.push({disabled:copies});
    check();
    toggleAll();
    assert(state.draft.needsAreaReview);
    toggle('i3');
    assert(!state.draft.needsAreaReview);
    steps.push({disabled:'step-drill-detection'});
    toggleAll();
    if(i===0){
     steps.push(click(show),click('asm-duplicate'),click(show));
     state=apply(state,{kind:'duplicate'});
     picker.sync();
     assert.deepEqual(picker.read(),['i1','i2','i3']);
     check();
     const id=state.layout.selectedId;
     toggle(id);
     steps.push(click(show),click('asm-remove'),click(show));
     state=updated(state,removeInstance(state.layout,id));
     picker.sync();
     assert(!picker.read().includes(id));
     check();
    }
    steps.push(click(show),{disabled:all},{disabled:'calculate'});
    rows.push({id:'assembly-targets-'+locale,locale,request,steps});
   }finally{
    picker.destroy();
   }
  }
 }finally{
  setLanguage(previous,{persist:false});
 }
 return rows;
}
