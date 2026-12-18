import assert from 'node:assert/strict';
import {orderParallelPaths} from '../../../src/cam/3d/parallel-order.js';

function naiveOrder(paths){const unused=new Set(paths.map((_,i)=>i));unused.delete(0);const indices=[0];while(unused.size){const last=paths[indices.at(-1)].at(-1);let chosen=-1,distance=Infinity;for(const i of unused){const d=last.reduce((sum,value,a)=>sum+(value-paths[i][0][a])**2,0);if(d<distance||(d===distance&&i<chosen)){chosen=i;distance=d;}}indices.push(chosen);unused.delete(chosen);}return indices.map(i=>paths[i]);}
function travel(paths){let distance=0;for(let i=1;i<paths.length;i++)distance+=Math.hypot(...paths[i][0].map((v,k)=>v-paths[i-1].at(-1)[k]));return distance;}
function assertPermutation(source,output){assert.equal(output.length,source.length);assert.equal(output[0],source[0]);assert.equal(new Set(output).size,source.length);for(const row of output)assert.ok(source.includes(row),'same complete row objects, with their direction and point values');}

const fragments=[];for(let y=0;y<20;y++)for(const x of [0,80,160]){const row=[[x,y*.5,-3],[x+12,y*.5,-3]];fragments.push(y%2?row.reverse():row);}
const preserved=JSON.stringify(fragments),grouped=orderParallelPaths(fragments);assertPermutation(fragments,grouped.paths);assert.equal(JSON.stringify(fragments),preserved);assert.ok(grouped.stats.reorderedPaths>0);assert.ok(grouped.stats.travel.xy<grouped.stats.originalTravel.xy/10);assert.deepEqual(grouped.paths,naiveOrder(fragments));
const cavityOrder=grouped.paths.map(row=>Math.floor(row[0][0]/80)),switches=cavityOrder.filter((region,i)=>i&&region!==cavityOrder[i-1]).length;assert.equal(switches,2,'finish all fragments of each cavity before crossing to another');

const zigzag=Array.from({length:100},(_,i)=>i%2?[[20,i*.1,-4],[0,i*.1,-4]]:[[0,i*.1,-4],[20,i*.1,-4]]),regular=orderParallelPaths(zigzag);assert.equal(regular.paths,zigzag);assert.equal(regular.stats.reorderedPaths,0);
const differentZ=[[[0,0,0],[0,0,0]],[[1,0,20],[1,0,20]],[[3,0,0],[3,0,0]]],heightOrder=orderParallelPaths(differentZ);assert.equal(heightOrder.paths[1],differentZ[2],'nearest search uses XYZ rather than XY only');
const ties=[[[0,0,0],[0,0,0]],[[1,0,0],[1,0,0]],[[-1,0,0],[-1,0,0]]];assert.equal(orderParallelPaths(ties).paths[1],ties[1],'equal distance prefers the original index');
const worse=[[[0,0,0],[0,0,0]],[[2,0,0],[0,0,0]],[[1,0,0],[100,0,0]]],fallback=orderParallelPaths(worse);assert.equal(fallback.paths,worse);assert.equal(fallback.stats.fallback,true);assert.equal(fallback.stats.reason,'longer-route');assert.equal(fallback.stats.reorderedPaths,0);assert.deepEqual(fallback.stats.travel,fallback.stats.originalTravel);

// Independent exhaustive nearest-neighbor reference on varied small jobs.
let seed=12345;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
for(let example=0;example<12;example++){
 const paths=Array.from({length:70},()=>[[random()*100,random()*100,random()*10],[random()*100,random()*100,random()*10]]),greedy=naiveOrder(paths),actual=orderParallelPaths(paths),expected=travel(greedy)>travel(paths)+1e-9?paths:greedy;assert.deepEqual(actual.paths,expected);assertPermutation(paths,actual.paths);
}
const duplicates=Array.from({length:5000},()=>[[0,0,0],[0,0,0]]),duplicateOrder=orderParallelPaths(duplicates);assert.equal(duplicateOrder.paths,duplicates);assert.ok(duplicateOrder.stats.testedCandidates<duplicates.length*20,'active minimum index prunes equal-point ties');
const count=100000,dense=Array.from({length:count},(_,i)=>i%2?[[20,i*.1,-4],[0,i*.1,-4]]:[[0,i*.1,-4],[20,i*.1,-4]]),started=performance.now(),ordered=orderParallelPaths(dense),milliseconds=performance.now()-started;assert.equal(ordered.paths,dense);assert.ok(ordered.stats.visitedNodes<count*80,'spatial tree prunes the 100k-pass job instead of scanning every remaining pass');assert.equal(ordered.stats.reorderedPaths,0);
console.log('PASS: nearby cavity fragments, original direction/geometry, unchanged zigzag, exact XYZ nearest neighbors, stable ties, shorter-route fallback and 100k-pass spatial pruning. '+JSON.stringify({cavityXYBefore:grouped.stats.originalTravel.xy,cavityXYAfter:grouped.stats.travel.xy,count,visitedNodes:ordered.stats.visitedNodes,testedCandidates:ordered.stats.testedCandidates,milliseconds}));
