// @ts-check
// Independent checks of the information supplied to the proposed proofs.
// The data below are synthetic endpoints, not a machining request. No planner,
// project, worker, NC writer, or third-party prototype is invoked.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {pathContinues,pathEntryHeight,pathRetractHeight} from '../../src/cam/engine.js';

execFileSync('git',['diff','--quiet','fe9df17b','--','src/cam/engine.js']);

// P24. The reports in p24-p31-9d1e9125 identify the input projection.
// All fields except the continuation flag and one endpoint's Z are fixed.
// Check whether identical XY and nominal link heights determine continuation.
const sample=(continued,z)=>({
 p:{operation:'profile2d',safe:10},origin:{position:[0,0,0]},
 paths:[[[1,2,-1],[2,2,-1]],[[2,2,z],[3,2,-1]]],
 pathContinuations:[false,continued],pathRetractHeights:[10,10],pathEntryHeights:[10,10]
});
const visible=s=>({
 xy:s.paths.map(row=>row.map(([x,y])=>[x,y])),
 heights:[s.pathRetractHeights,s.pathEntryHeights]
});
const fixtures=[sample(true,-1),sample(false,-1),sample(true,-1.0004),sample(true,-1.0006)];
for(const s of fixtures){
 assert.deepEqual(visible(s),visible(fixtures[0]));
 assert.equal(pathEntryHeight(s,1),10);
 assert.equal(pathRetractHeight(s,1),10);
}
const decisions=fixtures.map(s=>pathContinues(s,1));
assert.deepEqual(decisions,[true,false,true,false]);

// P24 D2. In nanometres, the maximum XY rounding displacement bounded
// by half a grid step on each axis has squared bound 500² + 500².
// Compare exactly. No measured clearance and no replacement threshold.
const squared=2n*500n**2n;
const allowance=3000n-2293n;
assert(allowance**2n<squared);
assert((allowance+1n)**2n>squared);

// P31. A horizontal plane normal (1,0,0) and a flat tool. Consider a
// projected tangency to a face at x=R. The height coefficient vanishes
// identically, even when the specified vertical margin changes.
function horizontal(radius,faceX,faceZ,toolZ,margin){
 const nz=0n;
 const face=nz*faceZ-faceX;
 const segment=-nz*toolZ;
 return face+segment+radius+nz*margin;
}
for(const z of [-1n,0n,1n]){
 for(const margin of [0n,1n,4n]){
  assert.equal(horizontal(2n,2n,0n,z,margin),0n);
  assert(horizontal(2n,1n,0n,z,margin)>0n);
  assert(horizontal(2n,3n,0n,z,margin)<0n);
 }
}
console.log(JSON.stringify({continuation:decisions,roundingSquaredNm:String(squared),
 differenceSquaredNm:String(allowance**2n),horizontalTangencies:9,adjacentControls:18}));
