// @ts-check
// app.js add-drill-point, addDrillHole, updateDrillingUI and removal.
import assert from 'node:assert/strict';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {createAssembly,patternInstances} from '../../../src/assembly/assembly.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {resolveOrigin,toWork,fromWork} from '../../../src/cam/engine.js';
import {drillHoleFromProfile,DRILL_MAX_HOLES} from '../../../src/cam/2d/drilling.js';
import {matchingHoleCenters} from '../../../src/ui/hole-milling-ui.js';
import {cases} from './step-holes.mjs';
import {updated} from './assembly-actions.mjs';
import {targetIds} from './assembly-step-panel.mjs';

const click=click=>({click});
const disabled=disabled=>({disabled});
const field=(field,text)=>({field,text});
const notice=text=>field('step-selection-error',text);
const add=click('add-drill-point');
const match='pick-same-holes';
const input=(x,y)=>[{key:'drill-x',type:String(x)},{key:'drill-y',type:String(y)}];
const duplicate='Há centros de furação repetidos.';

export async function scenarios(){
 const {matched}=await cases();
 const {original:model,source,p:setup}=matched.find(c=>c.id==='through').input;
 return INTERFACE_LANGUAGES.map((locale,i)=>{
  const operation=['drill','bore','thread','tap','screwSeat'][i%5];
  const flat=i===5;
  const mesh=i===9;
  const part=createAssembly({name:'part',model,...(mesh?{}:{source}),size:[300,160,20],position:[20,30,2]});
  const layout=patternInstances(part,'i1',{columns:2,rows:1,gapX:12});
  const flag=operation==='tap'?'tapConfirmed':operation==='drill'?'drillPrepared':'blankConfirmed';
  const cad=assemblyCAD(layout,assemblyCamModel(layout));
  const selected=mesh?[]:[drillHoleFromProfile('step',cad.profiles(['i2'],true)[0])];
  const p={...setup,operation,areaMode:'stock',tool:flat||operation!=='drill'?'flat':'drill',
   originPoint:i%9,originAxis:['x+','y+','x-','y-'][i%4],originZ:'stock-top',marginX:0,marginY:0,top:0,
   assemblyIds:['i2','i1'],drillHoles:selected,[flag]:true};
  const origin=resolveOrigin(layout.size,p);
  const draft={parameters:p,result:{rev:1},needsAreaReview:true};
  const request={probe:'instances',layout,draft,operations:[{...draft,id:1}]};
  const show=selected.length&&!['tap','screwSeat'].includes(operation);
  const steps=[disabled('calculate'),show?{enabled:'step-drill-heights'}:disabled('step-drill-heights')];
  function check(holes,original=false){
   const next=original?draft:{...draft,result:null,parameters:{...p,[flag]:false,drillHoles:holes}};
   steps.push({expected:updated({...request,draft:next},layout)});
   for(const [j,hole] of holes.entries()){
    const [x,y]=toWork([...hole.xy,0],origin);
    const diameter=hole.radius&&(flat||operation!=='drill')?' · Ø'+(hole.radius*2).toFixed(3):'';
    steps.push(field('center-'+j,(j+1)+' · X '+x.toFixed(3)+' · Y '+y.toFixed(3)+diameter));
   }
   steps.push(disabled('remove-'+holes.length));
  }
  if(i===0||mesh){
   steps.push(add,notice('Informe coordenadas X e Y válidas em G54.'));
   check(selected,true);
  }
  if(i===1){
   const [a,b]=toWork([...selected[0].xy,0],origin);
   steps.push(...input(a+.000499,b),add,notice(duplicate));
   check(selected,true);
  }
  const [u,v]=toWork([85.125,17.625,0],origin);
  const manual={kind:'manual',xy:fromWork([u,v,0],origin).slice(0,2)};
  assert.deepEqual(manual.xy,[85.125,17.625]);
  steps.push(...input(u,v),add,notice(''),disabled(match));
  check([...selected,manual]);
  if(i===0||mesh){
   steps.push(add,notice(duplicate));
   check([...selected,manual]);
  }
  steps.push(click('remove-'+selected.length),notice(''));
  check(selected);
  if(operation==='drill'||mesh){
   steps.push(disabled(match));
  }else{
   const holes=matchingHoleCenters(selected,'step',cad.profiles(targetIds(layout,p)),DRILL_MAX_HOLES);
   assert.equal(holes.length,2);
   steps.push(click(match));
   check(holes);
   steps.push(click('remove-0'));
   check(holes.slice(1));
  }
  return {id:'assembly-centers-'+locale,locale,request,steps};
 });
}
