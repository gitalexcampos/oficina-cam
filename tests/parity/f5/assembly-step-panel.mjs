// @ts-check
// Drive the stock panel. Only the initial assembly is passed to the host.
// The JS side recomputes the owner's holes and G54 after every scene edit.
import assert from 'node:assert/strict';
import {createAssembly,patternInstances,validateAssembly} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {createAssemblyTargets} from '../../../src/assembly/assembly-targets.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {stepDrillCandidate} from '../../../src/application/selection-service.js';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import {updated} from './assembly-actions.mjs';
import {cases} from './step-holes.mjs';

const click=click=>({click});
const disabled=disabled=>({disabled});
const open=click('step-drill-detection');
// Use the actual panel restore/read sequence, including the order of tied rims.
export function targetIds(layout,p){
 const element=()=>({dataset:{},classList:{toggle(){}},setAttribute(){},append(){},prepend(){},replaceChildren(){},remove(){}});
 const doc={createElement:element,getElementById:id=>id==='panel-area'?element():null};
 const picker=createAssemblyTargets({doc,getAssembly:()=>layout,getOperation:()=>p.operation,onChange(){}});
 try{
  picker.restore(p.assemblyIds);
  return picker.read();
 }finally{picker.destroy()}
}
function rows(state,locale){
 const {layout,draft:{parameters:p}}=state;
 const model=assemblyCamModel(layout);
 const origin=resolveOrigin(model.size,p);
 return assemblyCAD(layout,model).profiles(targetIds(layout,p),true).map(profile=>{
  const {hole,work:[x,y,z]}=stepDrillCandidate(profile,origin);
  const d=profile.drilling;
  const kind=translateText(d.type==='blind'?'Furo cego':'Furo passante',locale);
  const depth=(d.entryZ-d.bottomZ).toFixed(3);
  const text=kind+' · Ø'+(hole.radius*2).toFixed(3)+' mm · X'+x.toFixed(3)+' Y'+y.toFixed(3)+' Z'+z.toFixed(3)+' · '+depth+' mm';
  return {hole,text};
 });
}

export async function scenarios(){
 const {matched}=await cases();
 const tests=INTERFACE_LANGUAGES.map((locale,i)=>{
  const name=i%2?'blind':'through';
  const {source,original:model,p}=matched.find(r=>r.id===name).input;
  const layout=patternInstances(createAssembly({source,model,name,size:[450,230,30],position:[20,30,2]}),
   'i1',{columns:2,rows:1,gapX:10});
  const operation=['drill','tap','bore','thread','screwSeat'][i%5];
  const flag=operation==='drill'?'drillPrepared':operation==='tap'?'tapConfirmed':'blankConfirmed';
  const parameters={...p,operation,areaMode:'stock',marginX:0,marginY:0,top:0,originZ:'stock-top',
   originPoint:i%9,originAxis:['x+','y+','x-','y-'][i%4],assemblyIds:i%2?['i2']:['i2','i1'],
   drillHoles:[],[flag]:true,limitTopRef:'model-top',limitBottomRef:'model-bottom'};
  const request={probe:'instances',layout,draft:{parameters,result:{rev:1},needsAreaReview:true},
   operations:[{id:1,parameters,result:{rev:2}}]};
  let state=updated(request,layout);
  const steps=[open,disabled('calculate'),disabled('step-drill-heights')];
  function check(){
   steps.push({expected:state});
   rows(state,locale).forEach((r,j)=>steps.push({field:'step-hole-'+j,text:r.text}));
  }
  function toggle(index){
   const {hole}=rows(state,locale)[index];
   const p=state.draft.parameters;
   const holes=p.drillHoles.slice();
   const found=holes.findIndex(h=>Math.hypot(h.xy[0]-hole.xy[0],h.xy[1]-hole.xy[1])<.0005);
   if(found>=0)holes.splice(found,1);else holes.push(hole);
   const draft={...state.draft,parameters:{...p,drillHoles:holes,[flag]:false},result:null};
   const next=updated({...state,draft},state.layout);
   state={...next,changed:state.changed};
   steps.push(click('step-hole-'+index));
   check();
  }
  check();
  toggle(0);
  assert(state.draft.parameters.drillHoles[0].matchKey.startsWith(i%2?'i2:':'i1:'));
  if(i<2){
   toggle(0);
   toggle(0);
   if(i===0)toggle(1);
   const id=i===0?'i2':'i1';
   if(state.layout.selectedId!==id){
    steps.push(click('asm-select-'+id));
    state=updated(state,{...state.layout,selectedId:id});
    check();
   }
   const x=i===0?170:25;
   // Click the old candidate to commit the move. Mouse release on the
   // replacement list must not select a hole at its former screen position.
   steps.push({key:'asm-min-0',type:String(x),leaveVia:'step-hole-0'});
   const instances=state.layout.instances.map(item=>item.id===id?{...item,position:[x,...item.position.slice(1)]}:item);
   state=updated(state,validateAssembly({...state.layout,instances}));
   assert(state.changed);
   assert.deepEqual(state.draft.parameters.drillHoles,[]);
   assert.equal(state.draft.needsAreaReview,true);
   assert.equal(state.operations[0].result,null);
   check();
   toggle(0);
   steps.push(open,disabled('step-hole-0'),open);
   check();
  }
  return {id:'assembly-step-'+locale,locale,request,steps};
 });
 for(const [name,patch] of [
  ['empty',{assemblyIds:[]}],
  ['stale',{assemblyIds:['i3']}],
  ['other',{operation:'face'}],
  ['rotary',{rotaryAngle:90}],
  ['full',{drillHoles:Array.from({length:1000},(_,i)=>({kind:'manual',xy:[i%100+10,180+Math.floor(i/100)]}))}]
 ]){
  const request=structuredClone(tests[0].request);
  request.draft.parameters={...request.draft.parameters,...patch};
  const expected=updated(request,request.layout);
  const actions=name==='full'?[open,click('step-hole-0')]:[disabled('step-drill-detection')];
  tests.push({id:'assembly-step-'+name,locale:'pt',request,steps:[...actions,{expected},disabled('calculate')]});
 }
 return tests;
}
