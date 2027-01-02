// @ts-check
// Released pairs and roughings through the real editor: interruption, result,
// an edit which discards it, recalculation, save, reopening and another save.
import assert from 'node:assert/strict';
import {pairs,planes} from './released.mjs';

const locales=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
const calculate={click:'calculate'};
const projected=value=>({result:{paths:value.paths,origin:value.origin,limits:value.limits}});

function steps(value,feed){
 const result=projected(value);
 return [{disabled:'edit'},{...calculate,interrupt:true},result,
  {key:'feed',type:String(feed-1)},{invalidated:true},calculate,result,
  {key:'feed',type:String(feed)},{invalidated:true},calculate,result,
  {click:'save'},{click:'edit'},calculate,result,{click:'save'}];
}
export function scenarios(){
 const rows=[
  ...pairs().map(row=>({...row,request:row.input})),
  ...planes().map(row=>({...row,request:row.input,saved:6}))
 ].map(({id,request,saved,expected},i)=>({
  id,request,saved,locale:locales[i%10],steps:steps(expected,request.p.feed),blocked:false
 }));
 assert.equal(rows.length,22);
 return rows;
}
