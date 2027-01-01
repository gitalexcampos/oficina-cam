// @ts-check
import assert from 'node:assert/strict';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';

// Same family, tool, project, revision and input. Only the generation differs.
export function replay(rows){
 const families=new Map();
 for(const row of rows){
  if(row.input.probe||!row.expected?.paths?.length)continue;
  const family=row.input.p.operation;
  if(!families.has(family))families.set(family,row);
 }
 const result=[];
 for(const [family,{input,expected}] of families){
  const jobs=createCalculationJobs();
  const old=jobs.beginWorker();
  old.stop();
  const current=jobs.beginWorker();
  assert.throws(()=>old.result(1,expected),e=>e?.code==='REQUEST_EXPIRED');
  current.result(1,expected);
  assert(current.current());
  result.push({id:'delivery-'+family,input:{probe:'delivery',request:input},expected:{stale:old.current(),current:expected}});
 }
 return result;
}
