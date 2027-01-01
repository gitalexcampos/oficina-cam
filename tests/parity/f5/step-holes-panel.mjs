// @ts-check
// app.js updateSTEPDrillingUI and reviewSTEPDrillingHeights. The request
// carries the imported model and source only. Never submit a machining job.
import assert from 'node:assert/strict';
import {resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {suggestDrillingHeights} from '../../../src/cam/2d/drilling.js';
import {stepDrillCandidate} from '../../../src/application/selection-service.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/i18n.js';
import {cases} from './step-holes.mjs';

const click=click=>({click});
const disabled=disabled=>({disabled});
const field=(field,value)=>({field,text:String(value)});
const review=click('step-drill-heights');
const toggle=click('step-hole-0');
const apply=click('step-drill-apply');
const tip='step-drill-tip';
const bottom='limitBottomOffset';
const invalidated={invalidated:true};

function rejection(run){
 try{
  run();
 }catch(error){
  assert(error instanceof Error&&error.constructor===Error);
  return error.message;
 }
 assert.fail('Expected STEP review to reject this input');
}

export async function scenarios(){
 const {matched}=await cases();
 const ids=['through','blind','edited','z90','x180','split','exit-absent','exit-inverted','exit-doubled','coincident-exit'];
 assert.equal(ids.length,INTERFACE_LANGUAGES.length);
 return ids.map((name,index)=>{
  const fixture=matched.find(row=>row.id===name);
  assert(fixture,name);
  const {model,original,source}=fixture.input;
  const {profiles}=fixture.expected;
  assert.equal(profiles.length,1);
  const p={...fixture.input.p,top:0,originZ:'stock-top',operation:'drill',areaMode:'stock',safe:10,resolution:.5,
   step:1,feed:300,rpm:3000,drillCycle:'simple',drillPeck:4,drillRetract:2,drillHoles:[],
   limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset:-3,
   ...defaultToolForOperation([],'drill','twist')};
  const request={model,projectSource:source,originalModel:original,p};
  const locale=INTERFACE_LANGUAGES[index];
  const id='step-holes-'+name;
  const origin=resolveOrigin(model.size,p);
  const {hole,work:[x,y]}=stepDrillCandidate(profiles[0],origin);
  // updateDrillingUI shows diameter only on milling and flat-drill rows.
  assert.equal(p.tool,'drill');
  const row=field('center-0','1 · X '+x.toFixed(3)+' · Y '+y.toFixed(3));
  const initial=field(bottom,p.limitBottomOffset);
  const steps=[initial,disabled('step-drill-heights'),click('step-drill-detection'),toggle,invalidated,row];
  if(name==='through'||name==='blind'){
   steps.push(toggle,disabled('remove-0'),disabled('step-drill-heights'),invalidated,toggle,row);
  }
  const suggest=()=>suggestDrillingHeights([hole],profiles,p.top,origin.position[2]);
  const scenario={id,locale,request,steps,stepReview:true};
  if(!profiles[0].drilling.type){
   const expectedFailure=rejection(suggest);
   steps.push(review,{error:expectedFailure},disabled('step-drill-apply'),initial,row,invalidated);
   return {...scenario,expectedFailure};
  }
  const suggestion=suggest();
  const suggested=Math.ceil((suggestion.bottomZ-1e-10)*1000)/1000;
  const prompt=field(tip,suggested);
  steps.push(review,prompt);
  if(name==='through'||name==='blind'){
   steps.push({key:tip,type:'-2.5'},click('step-drill-cancel'),initial,disabled('step-drill-apply'),review,prompt);
  }
  const changes=limitBottomOffset=>({...p,drillHoles:[hole],limitTopOffset:suggestion.topOffset,limitBottomOffset});
  let confirmed=suggested;
  if(name==='blind'){
   const error=rejection(()=>resolveMachiningLimits(model.size,changes(1)));
   confirmed=-3.625;
   steps.push({key:tip,type:'1'},apply,{error},initial,invalidated,{key:tip,type:String(confirmed)});
  }
  const limits=resolveMachiningLimits(model.size,changes(confirmed));
  assert(limits.top-limits.bottom<=p.flute+1e-9);
  steps.push(apply,field(bottom,confirmed),disabled('step-drill-apply'),row,invalidated);
  return scenario;
 });
}
