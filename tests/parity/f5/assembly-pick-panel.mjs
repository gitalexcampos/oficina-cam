// @ts-check
// Use the original mesh picker and list events to predict selection. The
// application receives pointer positions and keys, never the hit or its ID.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {removeInstance,rotateInstance} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {createAssemblyTargets} from '../../../src/assembly/assembly-targets.js';
import {getLanguage,setLanguage} from '../../../src/i18n/i18n.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {controls,scenarios as lists} from './assembly-targets-panel.mjs';
import {projected} from './step-canvas-panel.mjs';
import {apply,updated} from './assembly-actions.mjs';

const js=readFileSync('src/app/app.js','utf8');
const start=js.indexOf('function visibleMeshHitAt(');
const end=js.indexOf('function pickZRegionAt(',start);
assert(start>0&&end>start);
const visible=runInNewContext('('+js.slice(start,end)+')');
const viewButton='asm-pick-parts';
const title='asm-target-title';
const closed={disabled:'step-canvas-min'};
const click=click=>({click});
const field=(field,text)=>({field,text});

function script(request,locale,i){
 const p=request.draft.parameters;
 p.safe=10;
 p.originAxis=['x+','y+','x-','y-'][i%4];
 if(i===3)request.layout=rotateInstance(request.layout,'i1',[0,0,90]);
 let state=updated(request,request.layout);
 const elements=controls();
 const picker=createAssemblyTargets({doc:elements.doc,getAssembly:()=>state.layout,getOperation:()=>p.operation,onChange(ids){
  const parameters={...state.draft.parameters,assemblyIds:ids,drillHoles:[]};
  const draft={...state.draft,parameters,result:null,needsAreaReview:!ids.length};
  state={...updated({...state,draft},state.layout),changed:state.changed};
 }});
 const steps=[{disabled:'calculate'},click(title)];
 const check=()=>{
  assert.deepEqual(state.draft.parameters.assemblyIds,picker.read());
  const label=id=>elements.element(id).textContent;
  steps.push({expected:state},field(title,label(title)+' · '+label('asm-target-count')),field(viewButton,label(viewButton)),
   field('asm-target-hint',label('asm-target-hint')),picker.picking()?{enabled:'topview'}:closed);
 };
 const mode=()=>{
  elements.element(viewButton).onclick();
  steps.push(click(viewButton));
  check();
 };
 function hit(xyz,want,view='top',wheel=false){
  const model=assemblyCamModel(state.layout);
  const [w,d]=model.size;
  const zero=resolveOrigin(model.size,p);
  const yaw=(view==='iso'?-.65:0)-Math.atan2(zero.axes[0][1],zero.axes[0][0]);
  const pitch=view==='iso'?.8:view==='side'?0:Math.PI/2;
  const project=([x,y,z])=>projectViewDirection([x-w/2,y-d/2,z],yaw,pitch);
  const [x,y]=project(xyz);
  const face=visible(x,y,model,project);
  const part=face&&model.assemblyParts.find(row=>face.index>=row.start&&face.index<row.start+row.count);
  assert.equal(part?.id,want);
  if(part&&!wheel)assert(picker.pick(part.id));
  steps.push({canvas:projected(model,p,xyz,view),...(wheel?{wheelWhileHeld:15}:{})});
  check();
 }
 try{
  picker.restore(p.assemblyIds);
  check();
  mode();
  if(i===0){
   hit([86,37,-20],'i2','iso');
   hit([86,37,-20],'i2','iso');
  }
  steps.push(click('topview'));
  hit([180,130,0],undefined);
  if(i===1){
   hit([86,37,-20],'i2','top',true);
   steps.push(click('fit'));
   assert(state.draft.result);
  }
  hit([86,37,-20],'i2');
  assert(state.draft.needsAreaReview);
  assert.equal(state.draft.result,null);
  assert.deepEqual(state.draft.parameters.drillHoles,[]);
  hit([26,82,-22],'i3');
  hit([26,37,-20],'i1');
  assert.deepEqual(picker.read(),['i1','i3']);
  if(i===0){
   steps.push(click('sideview'));
   // Front instance wins over i3 at the same projected XY.
   hit([26,75,-25],'i1','side');
   steps.push(click('topview'));
   elements.copies('s1').onclick();
   steps.push(click('asm-target-copies-s1'));
   check();
   steps.push(click('asm-duplicate'));
   state=apply(state,{kind:'duplicate'});
   picker.sync();
   const copy=state.layout.selectedId;
   assert(!picker.read().includes(copy));
   check();
   const part=state.geometry.parts.find(row=>row.id===copy);
   const at=[part.min[0]+6,part.min[1]+7,part.max[2]];
   hit(at,copy);
   steps.push(click('asm-remove'));
   state=updated(state,removeInstance(state.layout,copy));
   picker.sync();
   assert(!picker.read().includes(copy));
   check();
   hit(at,undefined);
  }
  elements.item('i1').onchange();
  steps.push(click('asm-target-i1'));
  check();
  if(i%2){
   steps.push({escape:true});
   picker.stop();
   check();
  }else mode();
  if(i===2){
   elements.item('i1').onchange();
   steps.push(click('asm-target-i1'),click('pick-drill-holes'),{enabled:'topview'});
   mode();
   picker.stop();
   steps.push(click('pick-drill-holes'),field(viewButton,elements.element(viewButton).textContent));
   steps.push(click('pick-drill-holes'));
   check();
  }
  steps.push({disabled:'calculate'});
  return {id:'assembly-pick-'+locale,locale,request,steps};
 }finally{
  picker.destroy();
 }
}

export async function scenarios(){
 const previous=getLanguage();
 try{
  const rows=(await lists()).map(({request,locale},i)=>{
   setLanguage(locale,{persist:false});
   return script(structuredClone(request),locale,i);
  });
  for(const patch of [{operation:'face'},{rotaryAngle:90}]){
   const request=structuredClone(rows[0].request);
   Object.assign(request.draft.parameters,patch);
   const steps=[{disabled:title},{disabled:viewButton},closed,{disabled:'calculate'},{expected:updated(request,request.layout)}];
   rows.push({id:'assembly-pick-inactive-'+rows.length,locale:'pt',request,steps});
  }
  return rows;
 }finally{
  setLanguage(previous,{persist:false});
 }
}
