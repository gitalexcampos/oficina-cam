// @ts-check
// P27–29. Only a resolved XYZ request enters the panel. The JS oracle
// below follows the input handlers, then generates the complete result anew.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {tapFeed} from '../../../src/tools/tap-tool.js';
import {cases} from './holes.mjs';

// Each edit specifies a successful replacement and optionally a refused
// value to try first. A failed calculation must leave no saved preview.
/** @type {Array<[string,string,Array<[string,number,number?]>]>} */
const matrix=[
 ['pt','drill-peck',[['feed',365.125],['drillRetract',2.555,.0001],['drillPeck',2.375,.0009]]],
 ['en','drill-chipBreak',[['drillPeck',3.25],['drillChipLift',.375],['drillRetract',2.75]]],
 ['es','drill-dwell',[['drillDwell',.25],['feed',251.25]]],
 ['de','drill-dwell-min',[['drillDwell',.015]]],
 ['it','drill-center',[['drillRetract',1.75],['feed',198]]],
 ['pt','drill-ream',[['pilotDiameter',5.75,6],['drillPilotDepth',11.5,10]]],
 ['fr','drill-countersink',[['drillPilotDepth',8.75],['pilotDiameter',4.75]]],
 ['pt','tap-right',[['rpm',425,900],['drillRetract',2.625,.01],['pilotDiameter',5.125],
  ['drillPilotDepth',11.125,8.8],['tapLeadLength',2.25,9]]],
 ['ru','tap-left',[['rpm',389],['tapLeadLength',1.825]]],
 ['tr','tap-precision',[['rpm',481],['drillPilotDepth',9.75]]],
 ['pl','bore-helical',[['boreDiameter',8.5],['axialAllowance',.125],['radialCorrection',-.0125]]],
 ['pt','bore-pilot',[['boreDiameter',11.5,4],['pilotDiameter',5.125,4],['axialAllowance',.125],
  ['finishPasses',2,6],['radialCorrection',.02]]],
 ['zh-TW','bore-circular',[['pilotDiameter',5.25],['pilotDiameter',0],['finishPasses',1]]],
 ['pt','thread-left',[['pilotDiameter',6.75,8],['threadStarts',1,5],['threadPasses',3,0],
  ['holeClearance',.75,0],['finishPasses',2],['radialCorrection',.0125]]],
 ['de','thread-external',[['holeClearance',5.5],['radialCorrection',-.015]]],
 ['pt','seat-counterbore',[['seatDepth',6.125,0],['seatPilotDepth',9.125],['depth',1.75],['step',1.125]]],
 ['pt','seat-cone',[['seatTipOffset',.225,0],['seatPilotDepth',9.125,1]]],
 ['es','seat-spotface',[['seatDepth',1.25],['seatPilotDepth',10]]],
 ['en','seat-g54',[['seatTipOffset',.25],['seatPilotDepth',9.25]]]
];

const click=click=>({click});
const read=(field,value)=>({field,text:String(value)});
const invalidated={invalidated:true};

export function scenarios(){
 const source=new Map(cases().map(r=>[r.id,r]));
 return matrix.map(([locale,name,edits])=>{
  const row=source.get('holes-'+name);
  assert(row&&row.expected?.paths?.length,name);
  /** @type {any} */
  const request=structuredClone(row.input);
  const {p,model,...context}=structuredClone(request);
  const id='cycles-'+name;
  const steps=[];
  let checkConfirmation=locale==='pt';
  function calculate(refusal=false){
   steps.push(click('calculate'));
   let result;
   try{
    result=generate(model,structuredClone(p),undefined,context);
   }catch(e){
    if(!refusal||!(e instanceof Error)||e.constructor!==Error)throw Error(id,{cause:e});
    assert.equal(locale,'pt');
    steps.push({error:e.message},invalidated);
    return;
   }
   assert(!refusal,id+' expected a refusal');
   assert(result.paths.length,id);
   for(const path of result.paths)assert(path.every(point=>point.every(Number.isFinite)),id);
   steps.push({result});
  }
  function enter(key,value,refusal){
   assert.notEqual(p[key],value,id+' '+key);
   steps.push({key,type:String(value)},read(key,value),invalidated);
   p[key]=value;
   // src/ui/tapping-ui.js::readTapping and src/ui/screw-seat-ui.js::change
   if(p.operation==='tap'&&key==='rpm'){
    p.feed=tapFeed(p);
    p.plunge=p.feed;
    steps.push(read('feed',p.feed));
   }
   if(p.operation==='drill'&&key==='feed')p.plunge=p.feed;
   if(key==='seatDepth'&&p.seatSize!==undefined)p.seatSize='custom';
   // drill-cycles-ui.js, hole-milling-ui.js and the pilot checkbox.
   if(p.operation!=='drill'||key==='pilotDiameter'||key==='drillPilotDepth'){
    p.blankConfirmed=false;
    if(p.operation!=='bore'||p.pilotDiameter!==0){
     steps.push(read('pilot',false));
     if(checkConfirmation&&!refusal){
      calculate(true);
      checkConfirmation=false;
     }
     steps.push(click('pilot'),read('pilot',true));
     p.blankConfirmed=true;
    }
   }
   calculate(refusal);
  }
  calculate();
  for(const [key,valid,invalid] of edits){
   if(invalid!==undefined)enter(key,invalid,true);
   enter(key,valid,false);
  }
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
