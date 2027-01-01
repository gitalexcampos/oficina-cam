// @ts-check
// Reference coordinates come from the STEP profiles, independently of the
// Rust mesh. The host sees only the initial draft and actual pointer events.
import assert from 'node:assert/strict';
import {createAssembly,patternInstances,rotateInstance,validateAssembly} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {pickDrillingProfile} from '../../../src/cam/2d/drilling.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {updated} from './assembly-actions.mjs';
import {targetIds} from './assembly-step-panel.mjs';
import {projected} from './step-canvas-panel.mjs';
import {cases} from './step-holes.mjs';

const select={click:'pick-drill-holes'};
const closed={disabled:'step-canvas-min'};
const error=text=>({field:'step-selection-error',text});
function refused(profiles){
 try{
  pickDrillingProfile(profiles.map(profile=>({kind:'step',profile,distance:0})));
 }catch(e){
  assert(e instanceof Error);
  return error(e.message);
 }
 assert.fail('Expected STEP pick to fail');
}

export async function scenarios(){
 const {matched}=await cases();
 const rows=INTERFACE_LANGUAGES.map((locale,i)=>{
  const name=i%2?'blind':'through';
  const {source,original:model,p:base}=matched.find(r=>r.id===name).input;
  const block=createAssembly({source,model,name,size:[160,85,25],position:[10,20,2]});
  const pair=patternInstances(block,'i1',{columns:2,rows:1,gapX:20});
  const rotated=i%3?rotateInstance(pair,'i2',[0,0,i%2?90:180]):pair;
  const layout=validateAssembly({...rotated,selectedId:'i1'});
  const operation=['drill','bore','thread','screwSeat','tap'][i%5];
  const flag=operation==='drill'?'drillPrepared':operation==='tap'?'tapConfirmed':'blankConfirmed';
  const p={...base,operation,areaMode:'stock',marginX:0,marginY:0,top:0,originZ:'stock-top',safe:10,
   originPoint:i%9,originAxis:['x+','y+','x-','y-'][i%4],assemblyIds:i%2?['i2']:['i2','i1'],[flag]:true,
   drillHoles:[],limitTopRef:'stock-top',limitBottomRef:'model-bottom'};
  const scene=assemblyCamModel(layout);
  const cad=assemblyCAD(layout,scene);
  const wires=cad.profiles(targetIds(layout,p));
  const second=wires.filter(w=>w.matchKey.startsWith('i2:'));
  const circle=second.find(w=>w.circle);
  const same=second.filter(w=>w.circle&&Math.hypot(...w.circle.center.map((v,k)=>v-circle.circle.center[k]))<1e-6
   &&Math.abs(w.circle.radius-circle.circle.radius)<=1e-6);
  assert(same.length>=2);
  const hole=pickDrillingProfile(same.map(profile=>({kind:'step',profile,distance:0})));
  assert.equal(hole.z,Math.max(...same.map(w=>w.z)));
  const point=(rim,j)=>({canvas:projected(scene,p,[...rim.points[j%rim.points.length],rim.z])});
  const click=point(circle,i*7);
  if(i===2)p.drillHoles=[{kind:'manual',xy:[hole.xy[0]+.00049,hole.xy[1]]}];
  const draft={parameters:p,result:{rev:3},needsAreaReview:true};
  const request={probe:'instances',layout,draft,operations:[{...draft,id:1}]};
  const before={expected:updated(request,layout)};
  const after=drillHoles=>{
   const parameters={...p,[flag]:false,drillHoles};
   return {expected:updated({...request,draft:{...draft,parameters,result:null}},layout)};
  };
  const steps=[closed,{disabled:'calculate'},select,before];
  if(i<2){
   steps.push({click:'sideview'},click,error('Use a vista superior para selecionar círculos.'),before,{click:'topview'});
   steps.push({...click,wheelWhileHeld:12},before,{click:'fit'});
   const boundary=second.find(w=>!w.circle);
   steps.push(point(boundary,0),refused([boundary]),before);
   if(i===1){
    const outside=cad.profiles(['i1']).find(w=>w.circle);
    steps.push(point(outside,0),refused([]),before);
   }
  }
  if(i===2)steps.push(click,after([]));
  steps.push(click,error(''),after([hole]),click,after([]),click,after([hole]),select,closed,after([hole]));
  if(i===0){
   const instances=layout.instances.map(item=>item.id==='i1'?{...item,position:[15,20,2]}:item);
   const changed=updated(after([hole]).expected,validateAssembly({...layout,instances}));
   assert.deepEqual(changed.draft.parameters.drillHoles,[]);
   steps.push(select,{key:'asm-min-0',type:'15'},closed,{expected:changed});
   const [rim]=cad.profiles(['i1']).filter(w=>w.circle);
   const moved=assemblyCAD(changed.layout,assemblyCamModel(changed.layout)).profiles(['i1']).filter(w=>w.circle);
   assert.equal(moved[0].circle.center[0],rim.circle.center[0]+5);
   const first=pickDrillingProfile(moved.map(profile=>({kind:'step',profile,distance:0})));
   const parameters={...changed.draft.parameters,drillHoles:[first],[flag]:false};
   const next=updated({...changed,draft:{...changed.draft,parameters}},changed.layout);
   steps.push(select,point(moved[0],0),{expected:{...next,changed:true}});
  }
  return {id:'assembly-canvas-'+locale,locale,request,steps};
 });
 for(const patch of [{operation:'face'},{rotaryAngle:90},{assemblyIds:[]},{assemblyIds:['i9']}]){
  const request=structuredClone(rows[0].request);
  Object.assign(request.draft.parameters,patch);
  const steps=[{disabled:select.click},closed,{expected:updated(request,request.layout)}];
  rows.push({id:'assembly-canvas-inactive-'+rows.length,locale:'pt',request,steps});
 }
 return rows;
}
