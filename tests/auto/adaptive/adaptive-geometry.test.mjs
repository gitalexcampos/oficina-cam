import assert from 'node:assert/strict';
import {createAdaptiveGeometry,validateAdaptiveGeometryOptions} from '../../../src/cam/adaptive/adaptive-geometry.js';

const p={meshMode:'adaptive',meshTolerance:.1,allowance:.2},near=(actual,expected,tolerance=1e-10)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);
const ramp={size:[10,10,10],triangles:[[0,0,0,10,0,0,0,10,-10]]},rampSource=structuredClone(ramp),rampGeometry=createAdaptiveGeometry(ramp,p),rampLevel=rampGeometry.level(-4.798);
// Z=-5 clips the sloping triangle to 0<=y<=5 and x+y<=10.
near(rampLevel.cutoff,-5);near(rampLevel.query(2,7).distance,2);assert.deepEqual(rampLevel.query(2,7).nearest,[2,5]);
near(rampLevel.query(9,4).distance,3/Math.SQRT2);near(rampLevel.query(1,1).distance,0);
near(rampLevel.segmentClearance([-1,6],[12,6]),1);near(rampLevel.segmentClearance([1,1],[2,2]),0);near(rampLevel.segmentClearance([2,7],[2,7]),2);
const cached=rampGeometry.level(-4.798);assert.equal(cached,rampLevel);assert.equal(rampGeometry.stats.levelsBuilt,1);assert.equal(rampGeometry.stats.levelCacheHits,1);
assert.deepEqual(ramp,rampSource,'indexing and clipping must not mutate source STL facets');

// Projected-degenerate facets must still protect a vertical wall/point. At
// Z=-5 this triangular wall projects to x=5, 2.5<=y<=7.5.
const wall=createAdaptiveGeometry({size:[10,10,10],triangles:[[5,0,-10,5,10,-10,5,5,0]]},p).level(-4.798);
near(wall.query(7,5).distance,2);assert.deepEqual(wall.query(7,5).nearest,[5,5]);near(wall.query(5,9).distance,1.5);near(wall.query(5,5).distance,0);
near(wall.segmentClearance([2,5],[8,5]),0);near(wall.segmentClearance([7,2],[7,8]),2);near(wall.segmentClearance([5,0],[5,4]),0);
const point=createAdaptiveGeometry({size:[10,10,10],triangles:[[2,3,-10,2,3,0,2,3,-2]]},p).level(-4.798);
near(point.query(5,7).distance,5);assert.deepEqual(point.query(5,7).nearest,[2,3]);
const floor=createAdaptiveGeometry({size:[10,10,10],triangles:[[0,0,-1,10,0,-1,0,10,-1]]},p);
assert.deepEqual(floor.level(-.798).query(2,2),{distance:Infinity,nearest:null},'equal-height floors must remain accessible');
near(floor.level(-.8).query(2,2).distance,0);

const rectangles=[],triangles=[],rect=(x,y,w,h,z)=>{rectangles.push({minX:x,minY:y,maxX:x+w,maxY:y+h,z});triangles.push([x,y,z,x+w,y,z,x+w,y+h,z],[x,y,z,x+w,y+h,z,x,y+h,z]);};
let seed=1209;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
for(let i=0;i<250;i++)rect(random()*90,random()*90,.05+random()*5,.05+random()*5,[-1,-3,-7][i%3]);
rect(45,45,.00005,7,0); // a feature far smaller than the coarse support raster
const model={size:[100,100,10],triangles},geometry=createAdaptiveGeometry(model,p),level=geometry.level(-4.798),protectedRectangles=rectangles.filter(rect=>rect.z>-5);
const rectangleDistance=(rect,x,y)=>Math.hypot(Math.max(rect.minX-x,0,x-rect.maxX),Math.max(rect.minY-y,0,y-rect.maxY));
for(let i=0;i<2000;i++){
 const x=-10+random()*120,y=-10+random()*120,expected=Math.min(...protectedRectangles.map(rect=>rectangleDistance(rect,x,y))),actual=level.query(x,y);
 near(actual.distance,expected,2e-12);near(Math.hypot(x-actual.nearest[0],y-actual.nearest[1]),actual.distance,2e-12);
 assert.ok(protectedRectangles.some(rect=>rectangleDistance(rect,...actual.nearest)<1e-10),'nearest witness must belong to protected source geometry');
}
assert.ok(geometry.stats.indexLeaves>1&&geometry.stats.indexNodes>geometry.stats.indexLeaves);
assert.ok(geometry.stats.primitiveChecks<2000*protectedRectangles.length,'the spatial index must avoid scanning all protected facets at every query');
// Independent sampled oracle: distance is 1-Lipschitz along a segment, so its
// exact minimum cannot exceed a sampled minimum or miss it by half a step.
for(let i=0;i<200;i++){
 const a=[-10+random()*120,-10+random()*120],b=[a[0]-15+random()*30,a[1]-15+random()*30],steps=100;let sampled=Infinity;
 for(let j=0;j<=steps;j++){const x=a[0]+j/steps*(b[0]-a[0]),y=a[1]+j/steps*(b[1]-a[1]);for(const rect of protectedRectangles)sampled=Math.min(sampled,rectangleDistance(rect,x,y));}
 const actual=level.segmentClearance(a,b),gap=Math.hypot(b[0]-a[0],b[1]-a[1])/(2*steps);
 assert.ok(actual<=sampled+1e-10);assert.ok(sampled-actual<=gap+1e-10,'segment certificates must include the entire continuous motion');
}
const thin=createAdaptiveGeometry({size:[100,100,10],triangles:triangles.slice(-2)},p).level(-4.798);
near(thin.query(45.001,48).distance,.00095,1e-11,'thin features must not disappear between coarse samples');
assert.throws(()=>level.query(NaN,0),/Ponto/);assert.throws(()=>geometry.level(Infinity),/Altura/);
assert.throws(()=>level.segmentClearance([0,0],[Infinity,0]),/Segmento/);
assert.throws(()=>validateAdaptiveGeometryOptions({...p,meshMode:'constructor'}),/Modo/);
assert.throws(()=>validateAdaptiveGeometryOptions({...p,meshTolerance:0}),/Tolerância/);
validateAdaptiveGeometryOptions({meshMode:'fixed',meshTolerance:0});validateAdaptiveGeometryOptions({});
console.log('PASS: exact clipped sloped facets, vertical/point walls, equal-height floors, thin geometry, indexed nearest witnesses, cache, source invariance and analytic rectangle-union oracle. '+JSON.stringify(geometry.stats));
