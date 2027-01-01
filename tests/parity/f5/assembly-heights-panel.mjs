// @ts-check
// reviewSTEPDrillingHeights in a fixed block. The host receives the unedited
// assembly, not the detected profiles, the suggestion or the expected limits.
import assert from 'node:assert/strict';
import {createAssembly,patternInstances,validateAssembly} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {suggestDrillingHeights,drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {targetIds} from './assembly-step-panel.mjs';
import {updated} from './assembly-actions.mjs';
import {cases} from './step-holes.mjs';

const review={click:'step-drill-heights'};
const apply={click:'step-drill-apply'};
const cancel={click:'step-drill-cancel'};
const closed={disabled:'step-drill-apply'};
const tip='step-drill-tip';
const entry=value=>({key:tip,type:String(value)});
const asHole=profile=>drillHoleFromProfile('step',profile);
const profiles=(layout,p)=>assemblyCAD(layout,assemblyCamModel(layout)).profiles(targetIds(layout,p),true);
function suggest(layout,p){
 const z=resolveOrigin(layout.size,p).position[2];
 return suggestDrillingHeights(p.drillHoles,profiles(layout,p),p.top,z);
}
function rejected(action){
 try{
  action();
 }catch(error){
  assert(error instanceof Error&&error.constructor===Error);
  return {field:'step-selection-error',text:error.message};
 }
 assert.fail('Expected a rejection');
}
function confirm(layout,p,suggestion,limitBottomOffset){
 const changes={limitTopRef:'stock-top',limitTopOffset:suggestion.topOffset,limitBottomRef:'custom',limitBottomOffset};
 const next={...p,...changes};
 const limits=resolveMachiningLimits(layout.size,next);
 if(p.operation==='drill'&&limits.top-limits.bottom>p.flute+1e-9){
  throw Error('A profundidade da ponta excede o comprimento útil da broca.');
 }
 if(p.operation!=='drill')next.blankConfirmed=false;
 return next;
}
export async function scenarios(){
 const {matched}=await cases();
 const tests=INTERFACE_LANGUAGES.map((locale,i)=>{
  const name=i%2?'blind':'through';
  const {source,original:model,p:base}=matched.find(row=>row.id===name).input;
  const layout=patternInstances(createAssembly({source,model,name,size:[450,230,30],position:[20,30,2]}),
   'i1',{columns:2,rows:1,gapX:10});
  const operation=['drill','bore','thread'][i%3];
  const p={...base,operation,areaMode:'stock',marginX:0,marginY:0,top:0,originZ:['stock-top','custom','bottom'][i%3],
   originZValue:.1265,originPoint:i%9,originAxis:['x+','y+','x-','y-'][i%4],assemblyIds:i%2?['i2']:['i2','i1'],
   drillCycle:['simple','peck','chipBreak','dwell'][i%4],tool:operation==='drill'?'drill':'flat',flute:50,reach:60,safe:10,
   [operation==='drill'?'drillPrepared':'blankConfirmed']:true,limitTopRef:'model-top',limitBottomRef:'model-bottom',
   limitTopOffset:0,limitBottomOffset:0,drillHoles:[]};
  p.drillHoles=profiles(layout,p).map(asHole);
  assert.equal(p.drillHoles.length,p.assemblyIds.length);
  const draft={parameters:p,result:{rev:1},needsAreaReview:true};
  const request={probe:'instances',layout,draft,operations:[{...draft,id:1}]};
  const initial={expected:updated(request,layout)};
  const suggestion=suggest(layout,p);
  const suggested=Math.ceil((suggestion.bottomZ-1e-10)*1000)/1000;
  const prompt={field:tip,text:String(suggested)};
  const steps=[{disabled:'calculate'},initial,review,prompt];
  if(i<3){
   steps.push(entry(-2.5),cancel,closed,initial,review,prompt);
   const bad=i===1?-32:40;
   steps.push(entry(bad),apply,rejected(()=>confirm(layout,p,suggestion,bad)),initial);
  }
  const bottom=i<3?suggested+.375:suggested;
  if(i<3)steps.push({...entry(bottom),enter:i===2});
  if(i!==2)steps.push(apply);
  const parameters=confirm(layout,p,suggestion,bottom);
  const expected=updated({...request,draft:{...draft,parameters,result:null}},layout);
  steps.push(closed,{expected},{disabled:'calculate'});
  return {id:'assembly-heights-'+locale,locale,request,steps};
 });
 for(const name of ['center','countersink','ream','tap','screwSeat','manual','unmatched','different-z','flute','move']){
  const request=structuredClone(tests[0].request);
  const p=request.draft.parameters;
  const steps=[{disabled:'calculate'}];
  if(['center','countersink','ream'].includes(name))p.drillCycle=name;
  if(['tap','screwSeat'].includes(name))p.operation=name;
  if(name==='manual')p.drillHoles.push({kind:'manual',xy:[10,10]});
  if(name==='unmatched')p.drillHoles[0].matchKey='obsolete';
  if(name==='different-z'){
   const instances=request.layout.instances.map(item=>item.id==='i2'?{...item,position:[...item.position.slice(0,2),6]}:item);
   request.layout=validateAssembly({...request.layout,instances});
   p.drillHoles=profiles(request.layout,p).map(asHole);
  }
  if(name==='flute')p.flute=1;
  const {layout}=request;
  const initial={expected:updated(request,layout)};
  if(name==='move'){
   const id=layout.selectedId;
   const x=id==='i2'?170:25;
   const instances=layout.instances.map(item=>item.id===id?{...item,position:[x,...item.position.slice(1)]}:item);
   const expected=updated(request,validateAssembly({...layout,instances}));
   assert.deepEqual(expected.draft.parameters.drillHoles,[]);
   steps.push({key:'asm-min-0',type:String(x),leaveVia:review.click},closed,{disabled:review.click},{expected});
  }else if(name==='flute'){
   const live=suggest(layout,p);
   const bottom=Math.ceil((live.bottomZ-1e-10)*1000)/1000;
   steps.push(review,apply,rejected(()=>confirm(layout,p,live,bottom)),initial,cancel,closed,initial);
  }else if(['manual','unmatched','different-z'].includes(name)){
   steps.push(review,rejected(()=>suggest(layout,p)),closed,initial);
  }else{
   steps.push({disabled:review.click},closed,initial);
  }
  tests.push({id:'assembly-heights-'+name,locale:'pt',request,steps});
 }
 return tests;
}
