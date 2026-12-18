import assert from 'node:assert/strict';
import {generate,gcode,resolveOrigin,resolveMachiningLimits,toWork} from '../../../src/cam/engine.js';
import {applyPathSmoothing,simplifyCertifiedPath} from '../../../src/cam/path-smoothing.js';
import {validatedPathArcs,fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const base={operation:'parallel',tool:'flat',diameter:1,flute:12,reach:40,step:.5,resolution:.5,feed:1000,plunge:300,rpm:15000,safe:8,depth:2,allowance:0,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.04,smoothPath:true,smoothingTolerance:.01};
const rectangle=(w,d,z)=>[[0,0,z,w,0,z,w,d,z],[0,0,z,w,d,z,0,d,z]],plane={size:[20,8,5],triangles:rectangle(20,8,-5)};
function raw(model,p,paths,extras={}){return {p,paths,modelSize:model.size,origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),...extras};}
function parity(result){const code=gcode(result),nc=ncMotionRecords(code.split('\n')),plan=motionPlan(result);assert.equal(nc.moves.length,plan.segments.length);assert(Math.abs(ncDuration(code.split('\n'))-plan.duration)<1e-7);for(let i=0;i<nc.moves.length;i++){const work=toWork(plan.segments[i].b,result.origin);assert(work.every((value,k)=>Math.abs(value-nc.moves[i][k+1])<1e-8));assert.equal(plan.segments[i].feed,nc.moves[i][4]);}return {moves:nc.moves.length,bytes:Buffer.byteLength(code)};}

// The reusable primitive keeps every semantic split, even on a perfectly
// straight dense row. The certify callback sees only uninterrupted G1 spans.
const line=Array.from({length:21},(_,i)=>[i,2,-4.995]),states=line.map((_,i)=>i<=5?'G1/F100':i<=10?'G1/F200':i<=12?'G0':'G1/F200'),tested=[];
const simple=simplifyCertifiedPath(line,{tolerance:.01,segmentStates:states,protectedIndices:[3,17],certify:(a,b,lo,hi)=>{tested.push([lo,hi]);return true;}});
for(const index of [0,3,5,10,12,17,20])assert(simple.indices.includes(index));
for(const [lo,hi] of tested)for(let i=lo+2;i<=hi;i++)assert.equal(states[i],states[lo+1]);
assert.deepEqual(line,Array.from({length:21},(_,i)=>[i,2,-4.995]));

// This is a primitive/NC fixture, not a claimed improvement over generate's
// existing exact-collinearity compactor. Retained endpoint tangents stay exact.
const dense=Array.from({length:1001},(_,i)=>[i*.02,2,-4.995]),denseResult=raw(plane,{...base},[dense]),denseBefore=parity(denseResult);applyPathSmoothing(plane,denseResult);const denseAfter=parity(denseResult);
assert.equal(denseResult.paths[0].length,4);assert.deepEqual(denseResult.paths[0].slice(0,2),dense.slice(0,2));assert.deepEqual(denseResult.paths[0].slice(-2),dense.slice(-2));assert(denseResult.pathSmoothing.maxDeviation<1e-12);assert(denseAfter.moves<denseBefore.moves&&denseAfter.bytes<denseBefore.bytes);
const feeds=line.map((_,i)=>i<=8?100:200),ramp=raw(plane,{...base},[line],{pathSegmentFeeds:[feeds],pathRampEnds:[4]});applyPathSmoothing(plane,ramp);
assert.deepEqual(ramp.paths[0].slice(0,5),line.slice(0,5));assert(ramp.paths[0].some(point=>point[0]===8));assert.equal(ramp.pathRampEnds[0],4);assert.equal(ramp.pathSegmentFeeds[0].length,ramp.paths[0].length);
assert.throws(()=>applyPathSmoothing(plane,{...raw(plane,{...base},[line]),pathRetractHeights:[8]}),/antes das entradas/,'a changed sweep cannot reuse previously certified stock-clearance metadata');

// A tiny ridge fits inside the geometric filter tolerance. The new segment
// must still stay above the source: RDP tolerance is never a gouging allowance.
const xs=[0,9.9,10,10.1,20],zs=[-5,-5,-4.99,-5,-5],ridgeTriangles=[];
for(let i=1;i<xs.length;i++){const a=[xs[i-1],0,zs[i-1]],b=[xs[i],0,zs[i]],c=[xs[i],8,zs[i]],d=[xs[i-1],8,zs[i-1]];ridgeTriangles.push([...a,...b,...c],[...a,...c,...d]);}
const ridge={size:[20,8,5],triangles:ridgeTriangles},height=x=>{let best=-5;for(let i=1;i<xs.length;i++){const lo=Math.max(xs[i-1],x-.5),hi=Math.min(xs[i],x+.5);if(lo>hi)continue;const at=u=>zs[i-1]+(zs[i]-zs[i-1])*(u-xs[i-1])/(xs[i]-xs[i-1]);best=Math.max(best,at(lo),at(hi));}return best;};
const ridgeRow=Array.from({length:201},(_,i)=>{const x=i*.1;return [x,4,Math.ceil((height(x)+.005)*1000)/1000];}),ridgeResult=raw(ridge,{...base,smoothingTolerance:.02},[ridgeRow]);applyPathSmoothing(ridge,ridgeResult);assert(ridgeResult.pathSmoothing.blockedShortcuts>0);
for(const row of ridgeResult.paths)for(let i=1;i<row.length;i++)for(let k=0;k<=200;k++){const a=row[i-1],b=row[i],x=a[0]+(b[0]-a[0])*k/200,z=a[2]+(b[2]-a[2])*k/200;assert(z>=height(x)-1e-8,'the complete flat cutter preserves the sub-tolerance crest');}

// A protected G17 span shares a row with redundant linear vertices. All arc
// source vertices survive while an outside duplicate can be removed safely.
const arcPoints=Array.from({length:65},(_,i)=>[10+2*Math.cos(-Math.PI/2+i*Math.PI/64),4+2*Math.sin(-Math.PI/2+i*Math.PI/64),-4.995]),arcRow=[[0,2,-4.995],[1,2,-4.995],[2,2,-4.995],[2,2,-4.995],[5,2,-4.995],...arcPoints,[9,6,-4.995],[5,6,-4.995],[1,6,-4.995],[0,6,-4.995]],arcResult=raw(plane,{...base},[arcRow]);
const fitted=fitMach3Arcs(arcPoints,arcResult.origin,.01,()=>true);assert(fitted.length);arcResult.pathArcs=[fitted.map(arc=>({...arc,start:arc.start+5,end:arc.end+5}))];const oldArcs=validatedPathArcs(arcResult,0,arcResult.origin);applyPathSmoothing(plane,arcResult);const newArcs=validatedPathArcs(arcResult,0,arcResult.origin);
assert.equal(newArcs.length,oldArcs.length);assert(arcResult.pathSmoothing.removedPoints>0);for(let i=0;i<newArcs.length;i++){assert.deepEqual(newArcs[i].center,oldArcs[i].center);assert.deepEqual(newArcs[i].startPoint,oldArcs[i].startPoint);assert.deepEqual(newArcs[i].endPoint,oldArcs[i].endPoint);}assert.equal(arcResult.paths[0].filter(point=>point[0]===2&&point[1]===2).length,0,'outside duplicate/collinear vertices can disappear without protecting false vertical transitions');parity(arcResult);

// Actual generator integration: a shallow faceted relief at 37 degrees has no
// automatic vertical-plane arcs. Measure incremental final NC improvements.
const count=60,w=24,d=8,reliefTriangles=[],vertex=(i,y)=>[i*w/count,y,-4+.5*Math.sin(i*w/count*.5)];
for(let i=0;i<count;i++){const a=vertex(i,0),b=vertex(i+1,0),c=vertex(i+1,d),e=vertex(i,d);reliefTriangles.push([...a,...b,...c],[...a,...c,...e]);}
const relief={size:[w,d,5],triangles:reliefTriangles},p={...base,tool:'ball',diameter:2,step:.6,parallelAngle:37,smoothPath:false},off=generate(relief,p),on=generate(relief,{...p,smoothPath:true,smoothingTolerance:.01}),offNC=parity(off),onNC=parity(on);
assert(on.pathSmoothing.removedPoints>0&&onNC.moves<offNC.moves&&onNC.bytes<offNC.bytes,'the optional filter improves actual generated NC beyond the pre-existing optimizer');assert(on.pathSmoothing.maxDeviation<=.01+1e-12);assert.equal(on.paths.length,off.paths.length);
for(let i=0;i<on.paths.length;i++){assert.deepEqual(on.paths[i].slice(0,2),off.paths[i].slice(0,2));assert.deepEqual(on.paths[i].slice(-2),off.paths[i].slice(-2));}
const capped=raw(plane,{...base,smoothingTolerance:10,meshTolerance:.005},[line]);applyPathSmoothing(plane,capped);assert.equal(capped.pathSmoothing.effectiveTolerance,.005);
for(const value of [0,-1,null,Infinity,'0.01'])assert.throws(()=>generate(plane,{...base,smoothingTolerance:value}),/Tolerância da suavização/);
assert.throws(()=>generate(plane,{...base,operation:'adaptive3d'}),/Paralelo 3D/);
console.log('PASS: certified RDP3D, full-span semantic barriers, protected entry/exit/ramp/feeds and arcs, duplicate handling, no sub-tolerance crest gouging, bounded total surface error, optional generator integration and final NC/simulation parity.');
console.log(JSON.stringify({syntheticDensePolyline:{before:denseBefore,after:denseAfter},realRelief:{before:offNC,after:onNC,maxDeviation:on.pathSmoothing.maxDeviation,removedPoints:on.pathSmoothing.removedPoints},ridge:{before:ridgeRow.length,after:ridgeResult.paths[0].length,blockedShortcuts:ridgeResult.pathSmoothing.blockedShortcuts}}));
