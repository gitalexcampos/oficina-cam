// @ts-check
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {cases,program} from './parts.mjs';
import {readMotion,inspectNC} from './measure.mjs';

export function collect(){
 const results={};
 for(const spec of cases)for(const rough of [true,false]){
  const key=spec.id+(rough?'/rough':'/finish');
  if(spec.offset===14){
   assert.throws(()=>program(spec,rough),/No radial surface on part of the turn/);
   results[key]={refused:'radial gap'};
   continue;
  }
  const plan=program(spec,rough);
  const moves=readMotion([...plan.lines()]);
  if(spec.indexed){
   const turns=moves.filter(m=>m.from[3]!==m.to[3]);
   assert.deepEqual(turns.map(m=>m.to[3]),[90,180,270]);
   for(const {angle,program:group} of plan.groups){
    const expected=[...simulationMotionSegments(group)];
    const nc=moves.filter(m=>m.from[3]===angle&&m.to[3]===angle);
    const point=p=>p.map((v,j)=>Math.round(1000*(v-group.origin.position[j]))/1000||0);
    // The first positioning rapid goes to the start of the simulated segment.
    assert.deepEqual(nc[0].to.slice(0,3),point(expected[0].a));
    assert.deepEqual(nc.slice(1).map(m=>m.to.slice(0,3)),expected.map(m=>point(m.b)));
   }
  }
  else{
   const simulated=plan.moves.filter(m=>m.kind!=='dwell');
   assert.equal(moves.length,simulated.length);
   for(const [i,m] of moves.entries()){
    assert.deepEqual(m.to,simulated[i].b.map(v=>v===0?0:v));
   }
  }
  const stats=inspectNC(moves,spec);
  assert.equal(stats.collisions+stats.gouged+stats.rapidHits,0,key);
  assert.ok(stats.clearance>=-.05,key);
  results[key]=stats;
 }
 return results;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 console.log(JSON.stringify(collect(),null,2));
}
