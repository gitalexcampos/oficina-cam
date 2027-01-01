// @ts-check
// P28–29. Exercise the same resolved cutter throughout each session.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {screwSeatSuggestion} from '../../../src/cam/2d/screw-standards.js';
import {cases} from './holes.mjs';

// Strings select a menu item. Numbers edit a field. The optional third
// item expects the calculation to fail even after confirming the pilot.
/** @type {Array<[string,string,Array<[string,string|number,boolean?]>]>} */
const matrix=[
 ['pt','seat-counterbore',[
  ['seatSize','M3',true],['seatSize','M6'],['seatType','spotface'],['seatDepth',.375],
  ['seatType','counterbore'],['seatDiameter',12.75]
 ]],
 ['es','seat-spotface',[
  ['seatSize','M5'],['seatType','counterbore'],['seatSize','custom'],['seatSize','M4'],['pilotDiameter',4.75]
 ]],
 ['it','seat-cone',[
  ['seatSize','M4'],['seatDiameter',9.35],['seatSize','M5'],['pilotDiameter',5.4]
 ]],
 ['pt','seat-countersink-M6',[
  ['seatSize','M8'],['seatAngle',82,true],['seatAngle',90],['seatDiameter',8.9,true],['seatDiameter',17.25]
 ]],
 ['ru','seat-counterbore-M3',[
  ['seatSize','M4'],['millDirection','conventional'],['seatType','spotface'],['seatSize','M6']
 ]],
 ['pl','bore-helical',[['boreMode','circular'],['millDirection','conventional']]],
 ['tr','bore-circular',[['boreMode','helical'],['millDirection','climb']]],
 ['pt','bore-pilot',[
  ['boreMode','helical'],['millDirection','conventional'],['boreMode','circular'],['millDirection','climb']
 ]]
];

const click=click=>({click});
const read=(field,value)=>({field,text:String(value)});
const invalidated={invalidated:true};

// src/ui/screw-seat-ui.js reads the cone intersection without the rounding
// used by the displayed, read-only depth field.
function coneDepth(p){
 if(p.seatType!=='countersink')return;
 const offset=(p.seatDiameter-p.pilotDiameter)/2,angle=p.seatAngle;
 p.seatDepth=offset>0&&angle>0&&angle<180?offset/Math.tan(angle*Math.PI/360):null;
}

export function scenarios(){
 const source=new Map(cases().map(r=>[r.id,r]));
 return matrix.map(([locale,name,edits])=>{
  const row=source.get('holes-'+name);
  assert(row&&row.expected?.paths?.length,name);
  /** @type {any} */
  const request=structuredClone(row.input);
  const {model,p,...context}=structuredClone(request);
  const id='seat-choices-'+name;
  const steps=[];
  let checkConfirmation=locale==='pt';
  function calculate(refusal=false){
   steps.push(click('calculate'));
   let result;
   try{result=generate(model,structuredClone(p),undefined,context);}
   catch(e){
    if(!refusal||!(e instanceof Error)||e.constructor!==Error)throw Error(id,{cause:e});
    assert.equal(locale,'pt');
    steps.push({error:e.message},invalidated);
    return;
   }
   assert(!refusal&&result.paths.length,id);
   for(const path of result.paths)assert(path.every(point=>point.every(Number.isFinite)),id);
   steps.push({result});
  }
  calculate();
  for(const [key,value,refusal=false] of edits){
   assert.notEqual(p[key],value,id+' '+key);
   p[key]=value;
   if(typeof value==='string'){
    steps.push(click(key),click(key+':'+value));
    if(key==='seatType'||key==='seatSize'){
     const size=screwSeatSuggestion(p.seatType,p.seatSize);
     if(size){
      for(const k of ['pilotDiameter','seatDiameter','seatAngle','seatDepth'])p[k]=size[k];
      coneDepth(p);
     }
     for(const k of ['pilotDiameter','seatDiameter',p.seatType==='countersink'?'seatAngle':'seatDepth']){
      steps.push(read(k,p[k]));
     }
    }
   }else{
    steps.push({key,type:String(value)},read(key,value));
    if(p.seatSize!==undefined)p.seatSize='custom';
    coneDepth(p);
   }
   p.blankConfirmed=false;
   steps.push(invalidated);
   if(p.operation==='screwSeat'||p.pilotDiameter>0){
    steps.push(read('pilot',false));
    if(checkConfirmation&&!refusal){
     calculate(true);
     checkConfirmation=false;
    }
    steps.push(click('pilot'),read('pilot',true));
    p.blankConfirmed=true;
   }
   calculate(refusal);
  }
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
