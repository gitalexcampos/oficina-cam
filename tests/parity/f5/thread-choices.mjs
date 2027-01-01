// @ts-check
// P27–29. Change only the operation controls on an already resolved cutter.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {threadStandards} from '../../../src/cam/2d/thread-standards.js';
import {cases} from './holes.mjs';

// The third element of an edit marks an incompatible selection. No cutter
// dimensions are changed to accommodate the newly selected thread.
/** @type {Array<[string,string,string,Array<[string,string|number,boolean?]>]>} */
const matrix=[
 ['pt','fine','thread-iso',[['threadStandard','fine',true],['threadSize','M8x1']]],
 ['fr','unc','thread-unc-1/4-20',[['threadStandard','custom'],['threadStandard','unc']]],
 ['en','unf','thread-unf-1/4-28',[['threadStandard','custom'],['threadStandard','unf']]],
 ['pt','inch','thread-unc-1/4-20',[['threadStandard','unf',true],['threadStandard','unc'],
  ['threadSize','5/16-18',true],['threadSize','1/4-20']]],
 ['de','custom','thread-iso',[['threadStandard','custom'],['threadDiameter',8.1],['threadPitch',1.125]]],
 ['zh-TW','side','thread-iso',[['holeClearance',5],['threadSide','external'],['threadMinorDiameter',6.75],
  ['threadHand','left'],['millDirection','conventional'],['threadSide','internal']]],
 ['fr','cut','tap-right',[['threadHand','left']]],
 ['en','form','tap-left',[['threadHand','right']]]
];

const click=click=>({click});
const read=(field,value)=>({field,text:String(value)});
const invalidated={invalidated:true};

// src/ui/hole-milling-ui.js::sizes and selectSize. With no matching key,
// the rebuilt select chooses the first row unless 1/4 is available.
function selectSize(p,reset){
 const list=threadStandards[p.threadStandard];
 if(reset)p.threadSize=(list.find(s=>s.key.startsWith('1/4-'))??list[0])?.key??'';
 const item=list.find(s=>s.key===p.threadSize);
 if(item){
  p.threadDiameter=item.diameter;
  p.threadPitch=item.pitch;
  p.pilotDiameter=p.threadSide==='internal'?item.pilot:item.diameter;
 }else if(p.threadSide==='external')p.pilotDiameter=p.threadDiameter;
 p.threadMinorDiameter=0;
}

export function scenarios(){
 const source=new Map(cases().map(r=>[r.id,r]));
 return matrix.map(([locale,label,name,edits])=>{
  const row=source.get('holes-'+name);
  assert(row&&row.expected?.paths?.length,name);
  const id='thread-choices-'+label;
  /** @type {any} */
  const request=structuredClone(row.input);
  const {p,model,...context}=structuredClone(request);
  const steps=[];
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
  calculate();
  for(const [key,value,refusal] of edits){
   assert.notEqual(p[key],value,id+' '+key);
   p[key]=value;
   if(typeof value==='string'){
    steps.push(click(key),click(key+':'+value));
    if(['threadStandard','threadSize','threadSide'].includes(key))selectSize(p,key==='threadStandard');
   }else steps.push({key,type:String(value)});
   steps.push(read(key,value),invalidated);
   if(p.operation==='thread'){
    const fields=['threadDiameter','threadPitch','pilotDiameter'];
    if(p.threadStandard!=='custom')fields.push('threadSize');
    if(p.threadSide==='external')fields.push('threadMinorDiameter');
    for(const field of fields)if(field!==key)steps.push(read(field,p[field]));
   }
   p.blankConfirmed=false;
   steps.push(read('pilot',false));
   if(locale==='pt'&&!refusal)calculate(true);
   steps.push(click('pilot'),read('pilot',true));
   p.blankConfirmed=true;
   calculate(refusal);
  }
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
