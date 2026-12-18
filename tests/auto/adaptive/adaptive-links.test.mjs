import assert from 'node:assert/strict';
import {compactAdaptiveAirMoves} from '../../../src/cam/adaptive/adaptive-links.js';

const arc=Array.from({length:65},(_,i)=>[4*Math.cos(i*Math.PI/64),4*Math.sin(i*Math.PI/64),-3]);
const sameDepth=(a,b)=>a[2]===-3&&b[2]===-3;
// An already cleared convex disk contains every straight chord between points.
const disk=(a,b)=>sameDepth(a,b)&&Math.hypot(a[0],a[1])<=4.001&&Math.hypot(b[0],b[1])<=4.001;
const shortcut=compactAdaptiveAirMoves(arc,disk);
assert.deepEqual(shortcut,[arc[0],arc.at(-1)]);
assert.ok(Math.hypot(...shortcut[0].map((v,i)=>v-shortcut[1][i]))<Math.PI*4);
const none=compactAdaptiveAirMoves(arc,()=>false);assert.deepEqual(none,arc);
// A convex protected island blocks the tempting direct shortcut through it.
const avoidsIsland=(a,b)=>{
 if(!sameDepth(a,b))return false;
 const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
 const t=q?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/q)):0;
 return Math.hypot(a[0]+t*dx,a[1]+t*dy)>2.5;
};
const around=compactAdaptiveAirMoves(arc,avoidsIsland);
assert.ok(around.length>2&&around.length<arc.length);
for(let i=1;i<around.length;i++)assert.ok(avoidsIsland(around[i-1],around[i]));
// A partly cutting path cannot jump over a cutting segment, even when its
// run endpoints lie in a region where the direct link itself would be safe.
const row=[[0,0,-3],[1,2,-3],[2,0,-3],[3,2,-3],[4,0,-3]],cutA=row[1],cutB=row[2];
const partial=compactAdaptiveAirMoves(row,(a,b)=>!(a===cutA&&b===cutB));
assert.ok(partial.some((p,i)=>p===cutA&&partial[i+1]===cutB));
assert.deepEqual(row,[[0,0,-3],[1,2,-3],[2,0,-3],[3,2,-3],[4,0,-3]],'input coordinates must remain immutable');
console.log('PASS: air-only shortcuts preserve cutting edges and avoid protected islands.');
