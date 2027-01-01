// @ts-check
// Only restored drafts, the original assembly and pointer events enter the UI.
// Compute both the selected rim IDs and the expected order on the JS side.
import assert from 'node:assert/strict';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {createAssembly,patternInstances,rotateInstance,validateAssembly,addAssemblyModel} from '../../../src/assembly/assembly.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {drillHoleFromProfile,DRILL_MAX_HOLES} from '../../../src/cam/2d/drilling.js';
import {matchingHoleCenters} from '../../../src/ui/hole-milling-ui.js';
import {cases} from './step-holes.mjs';
import {updated} from './assembly-actions.mjs';
import {targetIds} from './assembly-step-panel.mjs';

const pick='pick-same-holes';
const disabled=disabled=>({disabled});
const errorField=text=>({field:'step-selection-error',text});
const asHole=profile=>drillHoleFromProfile('step',profile);
const circles=(layout,ids,detected=false)=>assemblyCAD(layout,assemblyCamModel(layout))
 .profiles(ids,detected).filter(p=>p.circle);
const manual=(x,y)=>({kind:'manual',xy:[x,y]});
const initial=(name,model,source)=>createAssembly({name,model,source,size:[500,230,40],position:[20,30,2]});
export async function scenarios(){
 const {matched}=await cases();
 const fixture=name=>matched.find(c=>c.id===name).input;
 const group=(name,count)=>{
  const {source,original}=fixture(name);
  return patternInstances(initial(name,original,source),'i1',{columns:count,rows:1,gapX:20});
 };
 const result=[];
 function test(id,layout,operation,assemblyIds,drillHoles,options={}){
  const {locale='pt',enabled=true,overflow=false,repeat=false,fromList=false}=options;
  const flag=operation==='tap'?'tapConfirmed':operation==='drill'?'drillPrepared':'blankConfirmed';
  const p={...fixture('through').p,marginX:0,marginY:0,top:0,originZ:'stock-top',operation,areaMode:'stock',
   assemblyIds,drillHoles:fromList?[]:drillHoles,[flag]:true,limitTopRef:'model-top',limitBottomRef:'model-bottom'};
  const draft={parameters:p,result:{rev:1},needsAreaReview:true};
  const request={probe:'instances',layout,draft,operations:[{...draft,id:2}]};
  const show=!['tap','screwSeat'].includes(operation)&&p.drillHoles.some(h=>h.kind==='step');
  const steps=[disabled('calculate'),show?{enabled:'step-drill-heights'}:disabled('step-drill-heights')];
  const check=d=>steps.push({expected:updated({...request,draft:d},layout)});
  result.push({id:'assembly-matching-'+id,locale,request,steps});
  if(!enabled){
   steps.push(disabled(pick));
   check(draft);
   return;
  }
  if(fromList){
   steps.push(disabled(pick),{click:'step-drill-detection'},{click:'step-hole-0'});
   assert.deepEqual(drillHoles,[asHole(circles(layout,targetIds(layout,p),true)[0])]);
  }
  const ids=targetIds(layout,p);
  const all=assemblyCAD(layout,assemblyCamModel(layout)).profiles(ids);
  const run=selected=>matchingHoleCenters(selected,'step',all,DRILL_MAX_HOLES);
  steps.push({click:pick});
  if(overflow){
   const message='Selecione de 1 a 1000 centros para furar.';
   assert.throws(()=>run(drillHoles),{message});
   steps.push(errorField(message));
   check(draft);
   return;
  }
  const holes=run(drillHoles);
  steps.push(errorField(''));
  assert.deepEqual(holes.slice(0,drillHoles.length),drillHoles);
  const next={...draft,result:null,parameters:{...p,drillHoles:holes,[flag]:false}};
  check(next);
  if(repeat){
   assert.deepEqual(run(holes),holes);
   steps.push({click:pick});
   check(next);
  }
  return holes;
 }
 const copies=group('through',3);
 const ids=['i2','i1'];
 const all=circles(copies,['i1','i2']);
 const first=asHole(all[0]);
 for(const [i,locale] of INTERFACE_LANGUAGES.entries()){
  const op=['tap','bore','thread','screwSeat'][i%4];
  const lower=i===1;
  const layout=i===2?rotateInstance(copies,'i2',[0,0,90]):copies;
  const selected=lower?[asHole(all[1])]:[first];
  const holes=test(locale,layout,op,ids,selected,{locale,repeat:i===0,fromList:i===3});
  assert.equal(holes.length,2);
  assert.equal(holes[0].z,lower?-38:-30);
  assert.equal(holes[1].z,-30);
  assert(holes[1].matchKey.startsWith('i2:'));
 }
 const plate=group('p01',2);
 const raised=validateAssembly({...plate,instances:plate.instances.map(item=>
  item.id==='i2'?{...item,position:[130,30,6]}:item)});
 const plateFirst=asHole(circles(raised,['i1'],true)[1]);
 const eight=test('heights',raised,'thread',ids,[plateFirst]);
 assert.equal(eight.length,8);
 assert.deepEqual(eight.map(h=>h.z),[-28,-24,-24,-24,-24,-28,-28,-28]);
 assert.equal(test('subset',plate,'bore',['i1'],[plateFirst]).length,4);
 const mesh=addAssemblyModel(copies,{name:'mesh',model:fixture('blind').original});
 assert.equal(test('mesh',mesh,'tap',['i4','i1'],[first]).length,1);
 test('mesh-only',mesh,'tap',['i4'],[first],{enabled:false});
 test('drill',copies,'drill',ids,[first],{enabled:false});
 test('manual-last',copies,'bore',ids,[first,manual(11,11)],{enabled:false});
 test('no-centers',copies,'thread',ids,[],{enabled:false});
 const second=asHole(all[2]);
 for(const gap of [.000499,.000501]){
  const hits=test('xy-'+gap,copies,'screwSeat',ids,[manual(second.xy[0]+gap,second.xy[1]),first]);
  assert.equal(hits.length,gap<.0005?2:3);
 }
 const many=Array.from({length:999},(_,i)=>manual(10+i%100,160+Math.floor(i/100)));
 test('full-duplicates',copies,'tap',ids,[...many.slice(1),first,second]);
 test('full-new',copies,'tap',ids,[...many,first],{overflow:true});
 // The first insertion would fit but a later one would overflow. The draft is atomic.
 test('late-limit',copies,'thread',['i1','i2','i3'],[...many.slice(1),first],{overflow:true});
 return result;
}
