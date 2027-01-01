// @ts-check
// P24. Direct ramp edits on an already resolved single DXF circle.
// Keep the same pass mode, cutter, selection and job across every edit.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {cases} from './planar.mjs';

const angle='profileRampAngle';
const step='profileRampStep';
const feed='profileRampFeed';
const turns='profileFinishTurns';
const continuousFields=[step,feed,turns];
const click=click=>({click});
const disabled=disabled=>({disabled});
const read=(field,value)=>({field,text:String(value)});
const invalidated={invalidated:true};

// Empty text blocks submission. A complete but out-of-range number must
// reach the original calculation and produce its precise refusal instead.
/** @type {Array<[string,string,Array<[string,number|'',boolean?]>]>} */
const matrix=[
 ['pt','spoilboard',[[angle,''],[angle,11,true],[angle,10],[angle,6.75]]],
 ['pt','continuous',[[angle,45.1,true],[angle,45],[step,.0005,true],[step,.54],[feed,0,true],[feed,200],
  [turns,1.3,true],[turns,3]]],
 ['en','helix',[[step,''],[step,.625],[angle,1.375]]],
 ['es','helix-inside',[[feed,''],[feed,123.125],[turns,1]]],
 ['de','fine',[[turns,''],[turns,4],[step,1.75]]],
 ['it','tabs-continuous',[[angle,1.5],[feed,135.5]]],
 ['fr','spoilboard',[[angle,8],[angle,4.25]]],
 ['ru','continuous',[[step,1.125],[turns,5],[angle,1.25]]],
 ['tr','helix-inside',[[angle,2.25],[step,.375],[feed,119.25]]],
 ['pl','spoilboard',[[angle,9.9]]],
 ['zh-TW','helix',[[turns,10],[feed,99.95],[step,.725]]]
];

export function scenarios(){
 const source=new Map(cases().map(row=>[row.id,row]));
 return matrix.map(([locale,name,edits])=>{
  const id='ramp-'+locale+'-'+name;
  const seed=source.get('planar-circle-'+name);
  assert(seed?.expected?.paths?.length,id);
  const request=structuredClone(seed.input);
  const {model,p,job}=structuredClone(request);
  const continuous=p.profilePassMode==='continuous';
  assert(continuous||p.profilePassMode==='single',id);
  assert.equal(p.operation,'profile2d');
  assert.equal(p.areaMode,'dxf-profile');
  assert.equal(p.tool,'flat');
  assert.equal(p.dxfProfileIds.length,1);
  const fields=continuous?[angle,...continuousFields]:[angle];
  const steps=[disabled('depth'),disabled('step')];
  if(!continuous)steps.push(...continuousFields.map(disabled));
  function inspect(){
   for(const field of fields){
    assert(Number.isFinite(p[field]),id+'.'+field);
    steps.push(read(field,p[field]));
   }
  }
  function calculate(denied=false){
   steps.push(click('calculate'));
   let plan;
   try{
    plan=generate(model,structuredClone(p),undefined,job);
   }catch(error){
    if(!denied||!(error instanceof Error)||error.constructor!==Error)throw Error(id,{cause:error});
    assert.equal(locale,'pt');
    steps.push({error:error.message},invalidated);
    return;
   }
   assert(!denied,id+' should fail in the reference');
   assert(plan.paths.length,id);
   assert.equal(plan.profile2d.targetCircles.length,1,id);
   assert.equal(plan.profile2d.rampAngle,p.profileRampAngle,id);
   if(continuous)assert.equal(plan.profile2d.finishTurns,p.profileFinishTurns,id);
   for(const row of plan.paths)assert(row.length&&row.every(point=>point.every(Number.isFinite)),id);
   const result=Object.fromEntries(Object.entries(plan).filter(([key])=>
    key.startsWith('path')||['modelSize','limits','origin','mesh','profile2d'].includes(key)));
   assert.deepEqual(Object.keys(result).sort(),Object.keys(seed.expected).sort(),id);
   steps.push({result});
  }
  inspect();
  calculate();
  for(const [key,value,denied] of edits){
   assert(fields.includes(key),id);
   assert.notEqual(p[key],value,id);
   steps.push({key,type:String(value)},invalidated);
   if(value===''){
    steps.push(read(key,''),disabled('calculate'));
    continue;
   }
   p[key]=value;
   inspect();
   calculate(denied);
  }
  assert('result' in steps.at(-1),id);
  steps.push(click('save'));
  return {id,request,locale,steps};
 });
}
