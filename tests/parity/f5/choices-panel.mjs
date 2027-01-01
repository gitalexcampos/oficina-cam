// @ts-check
// Cycle changes with the same twist drill. Only the current cycle's fields
// enter the calculation. The hidden fields retain their last typed values.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {drillKindForCycle} from '../../../src/cam/2d/drilling.js';
import {cases} from './holes.mjs';
import {scenarios as threading} from './thread-choices.mjs';
import {scenarios as seats} from './seat-choices.mjs';
import {scenarios as geometries} from './cutter-fields.mjs';

function drills(){
 const rows=cases();
 const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
 return languages.map((locale,i)=>{
  const seed=['peck','chipBreak','dwell','simple'][i%4];
  const request=structuredClone(rows.find(r=>r.id==='holes-drill-'+seed).input);
  const {model,p}=structuredClone(request);
  const id='twist-'+seed+'-'+locale;
  const state={drillDwell:p.drillDwell??.5,drillDwellUnit:p.drillDwellUnit??'seconds',drillChipLift:p.drillChipLift??.5};
  const steps=[];
  const click=click=>({click});
  const calculate=()=>{
   const result=generate(model,structuredClone(p));
   assert(result.paths.length);
   steps.push(click('calculate'),{result});
  };
  function choose(key,value){
   assert.notEqual(p[key],value);
   steps.push(click(key),click(key+':'+value),{field:key,text:value},{invalidated:true});
   p[key]=value;
   if(key==='drillCycle'){
    assert.equal(drillKindForCycle(value),'twist');
    delete p.drillChipLift;
    delete p.drillDwell;
    delete p.drillDwellUnit;
    p.plunge=p.feed;
    if(value==='dwell'){
     p.drillDwell=state.drillDwell;
     p.drillDwellUnit=state.drillDwellUnit;
    }
    if(value==='chipBreak')p.drillChipLift=state.drillChipLift;
   }else state.drillDwellUnit=value;
  }
  calculate();
  if(i===0){
   choose('drillCycle','dwell');
   steps.push({key:'drillDwell',type:'0.375'});
   p.drillDwell=state.drillDwell=.375;
   choose('drillDwellUnit','milliseconds');
   calculate();
   choose('drillCycle','chipBreak');
   steps.push({key:'drillChipLift',type:'0.265'});
   p.drillChipLift=state.drillChipLift=.265;
   calculate();
   choose('drillCycle','simple');
   calculate();
   choose('drillCycle','dwell');
   steps.push({field:'drillDwell',text:'0.375'},{field:'drillDwellUnit',text:'milliseconds'});
   calculate();
   choose('drillCycle','chipBreak');
   steps.push({field:'drillChipLift',text:'0.265'});
  }else{
   choose('drillCycle',{peck:'chipBreak',chipBreak:'dwell',dwell:'simple',simple:'peck'}[seed]);
  }
  calculate();
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}

export function scenarios(){
 return [...drills(),...seats(),...threading(),...geometries()];
}
