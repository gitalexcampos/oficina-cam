import assert from 'node:assert/strict';
import {compactLinearPaths} from '../../../src/cam/path-compaction.js';
import {resolveOrigin,gcode,toWork} from '../../../src/cam/engine.js';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';

const p={operation:'parallel',safe:10,feed:1200,plunge:300,rpm:10000,diameter:4,flute:20,allowance:0,top:0,originRef:'custom',originX:.1234,originY:.5678,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const origin=resolveOrigin([20,20,5],p),row=[[0,0,-1],[1,1,-1],[2,2,-1],[3,3,-1],[2,2,-1],[2,2,-1],[2,3,-2],[2,4,-3],[2,5,-4],[3,5,-4]];
const original={paths:[row],p,origin,modelSize:[20,20,5],limits:{enabled:false}},before=structuredClone(original);
const compact=compactLinearPaths(original);assert.equal(compact.motionOptimization.linearPointsRemoved,5);assert.deepEqual(before.paths[0],row);
const rounded=r=>r.map(pt=>toWork(pt,origin).map(v=>+v.toFixed(3)));
const points=rounded(row),simplified=rounded(compact.paths[0]);
// Every original vertex occurs on the corresponding directed compact segment.
// Reversals and corners survive, and their ordering cannot be exchanged.
let segment=0;
for(const point of points){
 while(segment<simplified.length-2){const end=simplified[segment+1],d=point.map((v,k)=>v-end[k]),v=end.map((n,k)=>n-simplified[segment][k]);if(d.reduce((s,n,k)=>s+n*v[k],0)<=1e-9)break;segment++;}
 const a=simplified[segment],b=simplified[segment+1],v=b.map((n,k)=>n-a[k]),q=v.reduce((s,n)=>s+n*n,0),t=q?point.reduce((s,n,k)=>s+(n-a[k])*v[k],0)/q:0;
 assert.ok(t>=-1e-9&&t<=1+1e-9);assert.ok(point.every((n,k)=>Math.abs(n-a[k]-t*v[k])<1e-9));
 if(point.every((n,k)=>Math.abs(n-b[k])<1e-9)&&segment<simplified.length-2)segment++;
}
assert.ok([...expandModalNC(gcode(compact).split('\n'))].length<[...expandModalNC(gcode(before).split('\n'))].length);
assert.deepEqual(compact.paths[0].at(-1),row.at(-1));assert.deepEqual(compact.paths[0][0],row[0]);
console.log('PASS: exact rounded G54 line compaction preserves corners, reversals, slopes and endpoints without tolerance loss.');
