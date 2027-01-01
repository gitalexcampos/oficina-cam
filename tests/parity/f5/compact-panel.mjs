// @ts-check
// P29 regression on the small viewport used by controls.mjs. Use the same
// known operation and re-confirm the pilot after changing the cutter range.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {cases} from './holes.mjs';

export function scenarios(){
 const row=cases().find(r=>r.id==='holes-thread-iso');
 assert(row.expected?.paths?.length);
 const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
 return languages.map(locale=>{
  const request=structuredClone(row.input);
  const {model,p,...context}=structuredClone(request);
  const steps=[{click:'calculate'},{result:row.expected},{visible:'save'}];
  assert.notEqual(p.threadPitchMin,.98765);
  p.threadPitchMin=.98765;
  steps.push({key:'threadPitchMin',type:String(p.threadPitchMin)},{invalidated:true},{field:'pilot',text:'false'});
  steps.push({scroll:true},{visible:'pilot'},{click:'pilot'},{field:'pilot',text:'true'});
  const result=generate(model,p,undefined,context);
  assert(result.paths.length);
  steps.push({click:'calculate'},{result},{visible:'save'},{click:'save'},{visible:'edit'});
  return {id:'compact-thread-'+locale,request,locale,steps};
 });
}
