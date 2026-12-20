import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';

const tool={tool:'barrel',diameter:10,cornerRadius:2,tipDiameter:4,barrelRadius:50,flute:21,
 reach:34,shankDiameter:10,holderDiameter:30,holderLength:20};
const peak=2+Math.sqrt(95);
const options={resolution:.5,maxSamples:15000};
const centre=t=>[0,1,2].map(k=>(t[k]+t[k+3]+t[k+6])/3);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

test('Barrel reach · flat, corner, lateral arc and vertical contacts have distinct offsets',()=>{
 for(const slope of [0,1,10,Infinity]){
  const x=slope===Infinity?0:1,z=slope===Infinity?8:slope;
  const model={size:[2,2,12],triangles:[[0,0,-z,x,0,0,x,1,0],[0,0,-z,x,1,0,0,1,-z]]};
  const result=analyzeToolReach(model,tool,options);
  assert.ok(result.statuses.length&&result.statuses.every(v=>v==='reachable'));
  for(const [i,pose] of result.poses.entries()){
   const [sx,sy,sz]=centre(result.triangles[i]);
   const radial=slope===Infinity?5:slope>5?-45+50*slope/Math.hypot(slope,1):slope?2+2*slope/Math.hypot(slope,1):0;
   const height=slope>5?peak-50/Math.hypot(slope,1):2-2/Math.hypot(slope,1);
   close(Math.abs(pose[0]-sx),radial);close(pose[1],sy);close(sz-pose[2],height);
  }
 }
});
test('Barrel reach · a narrow opening admits a shallow tip but not the equator',()=>{
 for(const depth of [1,15]){
  // Evaluate a small floor patch using both walls, not just the tool tip.
  const model={size:[8,1,depth],triangles:[[3.9,0,-depth,4.1,0,-depth,4,0.15,-depth]]};
  for(const x of [0,8])model.triangles.push([x,-2,0,x,2,0,x,2,-depth],[x,-2,0,x,2,-depth,x,-2,-depth]);
  const map=analyzeToolReach(model,tool,options);
  const states=map.statuses.filter((_,i)=>map.sourceTriangleIndices[i]===0);
  assert.deepEqual(states,[depth===1?'reachable':'unreachable']);
 }
});
