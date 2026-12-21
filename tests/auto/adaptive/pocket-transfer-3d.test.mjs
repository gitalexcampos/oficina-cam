import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderRoughingPockets} from '../../../src/cam/adaptive/adaptive-pocket-order.js';

// Exercise the dependency and transfer proof independently of the particular
// seam chosen by the cutting strategy. Rows at ±12 are in one C-shaped
// pocket. The other pocket occupies the gap crossed by a short retract.
function job(){
 const paths=[[-12,-1],[0,-1],[-12,-2],[12,-2],[0,-2]].map(([x,z])=>[[x,-1,z],[x,1,z]]);
 const levels=[{kind:'main',z:-1,pathStart:0,pathEnd:2},{kind:'main',z:-2,pathStart:2,pathEnd:5}];
 return {paths,adaptive3d:{levels,links:{},resolution:.1},p:{safe:6},
  pathMicroLifts:paths.map(()=>[]),pathContinuations:paths.map(()=>false),
  pathRetractHeights:[6,6,6,-.5,6]};
}
const regions=[0,1,2,2,4];
test('A delayed cut cancels a low transfer across the other pocket, even with unchanged endpoints',()=>{
 const result=orderRoughingPockets(job(),regions,1);
 assert.deepEqual(result.paths.map(row=>row[0][0]),[-12,-12,12,0,0]);
 assert.equal(result.pathRetractHeights[2],6);
 assert.equal(result.adaptive3d.links.fullRetracts,4);
});
test('A low transfer keeps its certificate when postponed cuts are out of reach',()=>{
 const r=job();
 for(const i of [1,4])for(const q of r.paths[i])q[1]+=12;
 const result=orderRoughingPockets(r,regions,1);
 assert.equal(result.pathRetractHeights[2],-.5);
 assert.equal(result.adaptive3d.links.localRetracts,1);
});
test('An overlapping tool envelope or an inseparable transfer cannot be reordered as independent pockets',()=>{
 for(const kind of ['wall','micro']){
  const r=job();
  if(kind==='wall'){
   for(const i of [1,4])for(const q of r.paths[i])q[0]=-10.01;
  }else{
   r.pathMicroLifts[1]=[{start:-1,end:0}];
   r.pathMicroLifts[4]=[{start:-1,end:0}];
  }
  const original=structuredClone(r);
  assert.deepEqual(orderRoughingPockets(r,regions,1),original);
 }
});
