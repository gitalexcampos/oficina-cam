// @ts-check
// Same-diameter STEP selection uses all original profile loops, while
// suggested drilling heights require separate cylindrical evidence.
import assert from 'node:assert/strict';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {resolveOrigin,rotateModel,toWork} from '../../../src/cam/engine.js';
import {stepHolesForModel,stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {drillHoleFromProfile,suggestDrillingHeights} from '../../../src/cam/2d/drilling.js';
import {matchingHoleCenters} from '../../../src/ui/hole-milling-ui.js';
import {cases} from './step-holes.mjs';

export async function scenarios(){
 const {matched}=await cases();
 return INTERFACE_LANGUAGES.map((locale,i)=>{
  const changed=i===4||i===9;
  const {source,original}=matched.find(r=>r.id===(changed?'p01-exit':'p01')).input;
  const model=i%2?rotateModel(original,[0,0,90]):original;
  const profiles=stepProfilesForModel(source,original,model);
  const detected=stepHolesForModel(source,original,model);
  const first=drillHoleFromProfile('step',detected[i%4]);
  const p={top:0,safe:5,areaMode:'stock',originRef:'stock',originPoint:i%9,originAxis:i%2?'y-':'x+',originZ:'stock-top',
   marginX:1,marginY:2,bottomMargin:0,limitBottomRef:'custom',limitBottomOffset:-4,resolution:.5,step:1,feed:800,rpm:10000,
   drillHoles:[first],operation:'bore',tool:'flat',boreMode:'circular',boreDiameter:11,pilotDiameter:5,
   diameter:4,flute:12,reach:16,depth:1.5,allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',
   radialCorrection:0,finishPasses:1,plunge:300,blankConfirmed:true};
  const origin=resolveOrigin(model.size,p);
  const expected=matchingHoleCenters(p.drillHoles,'step',profiles,1000);
  assert.equal(expected.length,4);
  assert(expected.every(h=>h.z===0));
  const steps=[{field:'pilot',text:'true'},{click:'pick-same-holes'},{field:'pilot',text:'false'},{invalidated:true}];
  for(const [index,h] of expected.entries()){
   const [x,y]=toWork([...h.xy,0],origin);
   steps.push({field:'center-'+index,text:(index+1)+' · X '+x.toFixed(3)+' · Y '+y.toFixed(3)+' · Ø'+(h.radius*2).toFixed(3)});
  }
  steps.push({click:'pick-same-holes'},{disabled:'remove-4'},{click:'step-drill-heights'});
  const request={model,projectSource:source,originalModel:original,p};
  const row={id:'matching-step-'+locale,locale,request,steps,stepReview:true,expected};
  const suggest=()=>suggestDrillingHeights(expected,detected,p.top,origin.position[2]);
  if(changed){
   let expectedFailure;
   try{
    suggest();
   }catch(error){
    expectedFailure=error.message;
   }
   assert.match(expectedFailure,/profundidade identificada/);
   steps.push({error:expectedFailure},{disabled:'step-drill-apply'},{field:'limitBottomOffset',text:'-4'});
   return {...row,expectedFailure};
  }
  const {bottomZ}=suggest();
  steps.push({field:'step-drill-tip',text:String(bottomZ)},{click:'step-drill-cancel'},{field:'limitBottomOffset',text:'-4'});
  return row;
 });
}
