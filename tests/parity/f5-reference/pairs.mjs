// @ts-check
// P24. Compare all first-pass chords on both original implementations,
// including the equal-to-threshold case and the pairs skipped by box tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {closedProfileSeed,resolveProfileGeometry} from '../../../src/cam/2d/profile-2d.js';
import {createClosedContourGeometry} from '../../../src/cam/3d/cavity.js';
import {planarCutRadius} from '../../../src/tools/cutter.js';
import {cases} from '../f5/profile-extra.mjs';
import {measure} from './capture.mjs';

const source=readFileSync('src/cam/2d/profile-2d.js','utf8').replaceAll('\r\n','\n');
const start=source.indexOf('function profileCirclePoints(');
const end=source.indexOf('\n\n',start);
assert(start>0&&end>start);
const sample=runInNewContext('('+source.slice(start,end)+')');

function distances({model,p}){
 const {profiles}=resolveProfileGeometry(model,p);
 assert.equal(profiles.length,2);
 const batch={};
 const queries=profiles.map(({loop})=>createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),true,batch));
 const compensation=planarCutRadius(p,-3)+p.allowance+p.profileWidth;
 const rows=profiles.map(({circle})=>sample({center:circle.center,radius:circle.radius+(compensation+.004)}));
 const values=[];
 for(const [i,row] of rows.entries()){
  const target=queries[1-i];
  for(let j=1;j<row.length;j++){
   const gap=target.segmentClearance(row[j-1],row[j]);
   assert(Number.isFinite(gap));
   values.push(gap);
  }
 }
 return {values,geometry:[rows,profiles.map(p=>p.loop)]};
}

export function pairs(previous,prior,hash,refusal){
 const {result:rows}=measure(false,cases);
 const {result:reference}=measure(true,cases);
 assert.deepEqual(rows,reference);
 assert.equal(hash(rows),previous.sha256);
 const byShape=new Set();
 const decisions=prior.observations.map(({id,minimum,threshold,sha256,queriesPerOrder,rust})=>{
  const row=rows.find(r=>r.id===id);
  assert.equal(hash(row),sha256);
  assert.equal(rust,'unsupported planar context');
  refusal(row.input,rust);
  const run=()=>distances(row.input);
  const {result,calls}=measure(false,run);
  const {values,geometry}=result;
  const scalar=measure(true,run).result;
  assert.deepEqual(values,scalar.values,id);
  assert.equal(hash(geometry),hash(scalar.geometry));
  assert.equal(values.length,queriesPerOrder);
  assert.equal(calls.filter(c=>c.name==='planar_query'&&c.input[0]===2&&c.input[5]===true).length,values.length);
  assert.equal(Math.min(...values),minimum.gap);
  assert.equal(minimum.gap<threshold,!!row.error);
  byShape.add(hash(geometry));
  return {id,count:values.length,below:values.filter(x=>x<threshold).length,at:values.filter(x=>x===threshold).length,
   trace:hash(values)};
 });
 const refused=decisions.filter(d=>d.below>0).length;
 const queries=decisions.reduce((n,d)=>n+d.count,0);
 assert.deepEqual([decisions.length,refused,queries],[19,9,6086]);
 return {shapes:byShape.size,queries,refused,decisions};
}
