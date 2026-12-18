import assert from 'node:assert/strict';
import {adaptiveFrontIsolines,smoothAdaptiveFront,adaptiveClearanceBound} from '../../../src/cam/adaptive/adaptive-fronts.js';
const plane=Float64Array.from({length:12},(_,i)=>i%4);
const open=adaptiveFrontIsolines(plane,4,3,2,1.5,10,20);
assert.equal(open.length,1);assert.equal(open[0].closed,false);
assert.ok(open[0].points.every(p=>p[0]===13));
assert.deepEqual(open[0].points.map(p=>p[1]).sort((a,b)=>a-b),[20,22,24]);
const nx=101,ny=81,h=.1,field=Float64Array.from({length:nx*ny},(_,i)=>Math.min(Math.hypot(i%nx*h-2.5,Math.floor(i/nx)*h-4),Math.hypot(i%nx*h-7.5,Math.floor(i/nx)*h-4)));
const rings=adaptiveFrontIsolines(field,nx,ny,h,1.5);
assert.equal(rings.length,2);
for(const ring of rings){assert.equal(ring.closed,true);assert.deepEqual(ring.points[0],ring.points.at(-1));const center=ring.points[0][0]<5?2.5:7.5;assert.ok(ring.points.every(p=>Math.abs(Math.hypot(p[0]-center,p[1]-4)-1.5)<.002));}
const donut=Float64Array.from({length:nx*ny},(_,i)=>Math.abs(Math.hypot(i%nx*h-5,Math.floor(i/nx)*h-4)-2.5));
const nested=adaptiveFrontIsolines(donut,nx,ny,h,.5);assert.equal(nested.length,2);assert.ok(nested.every(row=>row.closed));
const saddle=adaptiveFrontIsolines(new Float64Array([1,-1,-1,1]),2,2,1,0);assert.equal(saddle.length,2);assert.ok(saddle.every(row=>!row.closed&&row.points.length===2));
const exact=adaptiveFrontIsolines(plane,4,3,2,1,10,20);assert.equal(exact.length,1);assert.ok(exact[0].points.every(p=>p[0]===12));
const straight=[[1,3],[1.1,3],[7,3],[11,3]],straightBefore=structuredClone(straight),smoothedLine=smoothAdaptiveFront(straight,false,.4,1.5);
assert.deepEqual(straight,straightBefore);assert.deepEqual(smoothedLine[0],straight[0]);assert.deepEqual(smoothedLine.at(-1),straight.at(-1));assert.ok(smoothedLine.every(p=>Math.abs(p[1]-3)<1e-10));
const noisy=Array.from({length:120},(_,i)=>{const a=2*Math.PI*i/120,r=10+(i%2?.12:-.12);return [r*Math.cos(a),r*Math.sin(a)];});noisy.push(noisy[0].slice());
const curve=smoothAdaptiveFront(noisy,true,.2,1.5),perimeter=points=>points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
assert.deepEqual(curve[0],curve.at(-1));assert.ok(perimeter(curve)<perimeter(noisy));assert.ok(curve.every(p=>Math.hypot(...p)>9.7&&Math.hypot(...p)<10.2));
let area=0;for(let i=1;i<curve.length;i++){area+=curve[i-1][0]*curve[i][1]-curve[i][0]*curve[i-1][1];assert.ok(Math.hypot(curve[i][0]-curve[i-1][0],curve[i][1]-curve[i-1][1])<=.20000001);}assert.ok(area>0,'closed front keeps its winding');
assert.deepEqual(smoothAdaptiveFront([[2,3],[2,3]],false,.2,1),[[2,3]]);
assert.throws(()=>smoothAdaptiveFront(straight,false,0,1));
// Independently bound distance to actual closed blocked-cell rectangles,
// including corners and inside cells, rather than using a planner oracle.
const blockers=[[2,3],[7,6],[10,2],[6,10]],side=13,cell=.7,ox=-2,oy=3,cellCenters=blockers.map(([i,j])=>[ox+i*cell,oy+j*cell]);
const squaredField=Float64Array.from({length:side*side},(_,k)=>Math.min(...blockers.map(([i,j])=>(k%side-i)**2+(Math.floor(k/side)-j)**2))),worldField=Float64Array.from(squaredField,v=>Math.sqrt(v)*cell);
for(let a=0;a<71;a++)for(let b=0;b<73;b++){
 const x=ox+(side-1)*cell*a/70,y=oy+(side-1)*cell*b/72,exact=Math.min(...cellCenters.map(([cx,cy])=>Math.hypot(Math.max(0,Math.abs(x-cx)-cell/2),Math.max(0,Math.abs(y-cy)-cell/2))));
 const bound=adaptiveClearanceBound(worldField,side,side,cell,ox-cell/2,oy-cell/2,x,y),other=adaptiveClearanceBound(squaredField,side,side,cell,ox-cell/2,oy-cell/2,x,y,true);
 assert.ok(bound<=exact+1e-10,'neighbor bounds must never overestimate distance to any blocked rectangle');assert.ok(Math.abs(bound-other)<1e-10);
 const i=Math.floor((x-ox)/cell+.5),j=Math.floor((y-oy)/cell+.5),old=worldField[j*side+i]-cell*Math.SQRT2/2-Math.hypot(x-(ox+i*cell),y-(oy+j*cell));assert.ok(bound>=old-1e-10);
}
assert.equal(adaptiveClearanceBound(worldField,side,side,cell,ox,oy,ox-cell,oy),-Infinity);
console.log('PASS: open/closed contour topology, nested boundaries, saddle vertices, and geometry-only smoothing with fixed open endpoints and retained closed winding.');
