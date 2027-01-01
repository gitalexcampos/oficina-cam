// @ts-check
// P29. Drive the two pitch editors against one unrounded value in generate().
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {threadStandards} from '../../../src/cam/2d/thread-standards.js';
import {tapFeed} from '../../../src/tools/tap-tool.js';
import {cases} from './holes.mjs';

const pitch='threadPitch';
const min='threadPitchMin';
const max='threadPitchMax';
const tpi='threadPitch-tpi';
const high='threadPitchMin-tpi';
const low='threadPitchMax-tpi';
const click=click=>({click});
const read=(field,value)=>({field,text:String(value)});
const disabled=disabled=>({disabled});
const invalidated={invalidated:true};

// The optional flag expects a refusal from generate(). Zero TPI instead
// clears the metric editor, preventing submission until it is corrected.
// 25.4 / 31.75 is just below 0.8, violating the exact six-decimal tap check.
// 33.76106206452882 TPI yields 0.752346 mm before TPI display rounding.
/** @type {Array<[string,string,string,Array<[string,number|string,boolean?]>]>} */
const matrix=[
 ['pt','cut','tap-right',[[tpi,0],[tpi,4,true],[tpi,31.75,true],[tpi,25]]],
 ['en','form','tap-left',[[tpi,32],[pitch,.812345]]],
 ['es','precise','tap-precision',[[tpi,33.76106206452882]]],
 ['de','stock','tap-stock-bottom',[[pitch,.875],[tpi,32]]],
 ['pt','standard','thread-left',[[tpi,22],['threadStandard','fine',true],['threadSize','M8x1']]],
 ['it','custom','thread-iso',[['threadStandard','custom'],[tpi,0],[tpi,23.1234567890123],[pitch,1.125]]],
 ['fr','profile','thread-external',[['threadAngle',55],[tpi,24]]],
 ['ru','minimum','thread-iso',[[high,0],[high,23],[min,.98765]]],
 ['tr','maximum','thread-left',[[low,0],[low,18],[max,1.375]]],
 ['pl','teeth','thread-conventional-4',[['threadTeeth',3],['threadTeeth',2]]],
 ['zh-TW','bounds','thread-external',[[high,24.1234567890123],[low,19.1234567890123],[tpi,21]]],
 ['pt','range','thread-iso',[[min,1.3,true],[min,1.1],[low,21,true],[low,19],['threadAngle',55,true],['threadAngle',60]]],
 ['pt','multi','thread-multi',[['threadTeeth',3,true],['threadTeeth',1],[high,24],['threadTeeth',2,true],[min,1.25]]]
];

// src/ui/thread-tool.js::syncThreadTPI formats the alternate field on blur.
function display(value){
 const reciprocal=25.4/value;
 return Number.isFinite(reciprocal)&&reciprocal>0?String(Number(reciprocal.toPrecision(12))):'';
}

export function scenarios(){
 const source=new Map(cases().map(row=>[row.id,row]));
 return matrix.map(([locale,label,name,edits])=>{
  const id='pitch-'+label;
  const seed=source.get('holes-'+name);
  assert(seed&&seed.expected?.paths?.length,id);
  /** @type {any} */
  const request=structuredClone(seed.input);
  const {model,p,...context}=structuredClone(request);
  assert(!Object.hasOwn(request,'libraryToolId')&&!Object.hasOwn(p,'libraryToolId'),id);
  const tap=p.operation==='tap';
  const steps=[];
  function inspect(key){
   steps.push(read(key,p[key]),read(key+'-tpi',display(p[key])));
   if(key===pitch&&!tap&&p.threadStandard!=='custom'){
    steps.push(disabled(pitch),disabled(tpi),disabled('threadDiameter'));
   }
  }
  function run(refusal=false){
   steps.push(click('calculate'));
   let result;
   try{
    result=generate(model,structuredClone(p),undefined,context);
   }catch(error){
    if(!refusal||!(error instanceof Error)||error.constructor!==Error)throw Error(id,{cause:error});
    assert.equal(locale,'pt');
    steps.push({error:error.message},invalidated);
    return;
   }
   assert(!refusal,id+' expected refusal');
   assert(result.paths.length,id);
   assert.equal(result.p.threadPitch,p.threadPitch,id);
   for(const path of result.paths)assert(path.every(point=>point.every(Number.isFinite)),id);
   steps.push({result});
  }
  function edit(key,n){
   steps.push({key,type:String(n)},invalidated,read('pilot',false));
   p.blankConfirmed=false;
  }
  function reenter(){
   // src/ui/tapping-ui.js clears both dimensions on every pitch input.
   steps.push(read('pilotDiameter',''),read('tapLeadLength',''),disabled('calculate'));
   p.feed=tapFeed(p);
   p.plunge=p.feed;
   steps.push(read('feed',p.feed));
   p.pilotDiameter=p.tapKind==='cut'?5.125:5.375;
   edit('pilotDiameter',p.pilotDiameter);
   steps.push(read('pilotDiameter',p.pilotDiameter),disabled('calculate'));
   p.tapLeadLength=2.125;
   edit('tapLeadLength',p.tapLeadLength);
   steps.push(read('tapLeadLength',p.tapLeadLength));
  }
  function choose(key,value){
   // src/ui/hole-milling-ui.js::sizes/selectSize, metric and custom only.
   assert.equal(p.threadSide,'internal',id);
   steps.push(click(key),click(key+':'+value),invalidated,read(key,value),read('pilot',false));
   p.blankConfirmed=false;
   p[key]=value;
   const list=threadStandards[p.threadStandard];
   if(key==='threadStandard')p.threadSize=list[0]?.key??'';
   const size=list.find(item=>item.key===p.threadSize);
   if(size){
    p.threadDiameter=size.diameter;
    p.threadPitch=size.pitch;
    p.pilotDiameter=size.pilot;
    steps.push(read('threadSize',p.threadSize));
   }
   p.threadMinorDiameter=0;
   inspect(pitch);
  }
  inspect(pitch);
  if(!tap){
   inspect(min);
   inspect(max);
   steps.push(read('threadAngle',p.threadAngle),read('threadTeeth',p.threadTeeth));
  }
  run();
  let checkPilot=locale==='pt';
  for(const [key,value,refusal] of edits){
   if(typeof value==='string'){
    choose(key,value);
   }else{
    const alternate=key.endsWith('-tpi');
    const field=alternate?key.slice(0,-4):key;
    edit(key,value);
    if(alternate&&value===0){
     p[field]=NaN;
     steps.push(read(field,''),read(key,''),disabled('calculate'));
     if(tap)steps.push(read('feed',''),read('pilotDiameter',''),read('tapLeadLength',''));
     continue;
    }
    p[field]=alternate?25.4/value:value;
    if([pitch,min,max].includes(field))inspect(field);
    else steps.push(read(field,p[field]));
    if(tap)reenter();
   }
   if(checkPilot&&!refusal){
    run(true);
    checkPilot=false;
   }
   steps.push(click('pilot'),read('pilot',true));
   p.blankConfirmed=true;
   run(refusal);
  }
  assert('result' in steps[steps.length-1],id+' must recover');
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
