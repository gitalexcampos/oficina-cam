import assert from 'node:assert/strict';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {clipPathsToSelection,applyFaceResolution} from '../../../src/geometry/face-resolution.js';

const rect=(x0,y0,x1,y1,z=-4)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const frame=[...rect(0,0,40,10),...rect(0,20,40,30),...rect(0,10,15,20),...rect(25,10,40,20)];
const model={size:[40,30,4],triangles:[...frame,...rect(15,10,25,20)]};
const p={operation:'face',meshMode:'adaptive',meshTolerance:.1,diameter:4,areaMode:'faces',areaFaces:frame.map((_,i)=>i)};
const region=createSelectionGeometry(model,p),r=2.004;
const source=[[[-10,15,-1],[50,15,-1]]],paths=clipPathsToSelection(source,region,r);
assert.equal(paths.length,2);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const [actual,expected] of [[paths[0][0][0],r],[paths[0][1][0],15-r],[paths[1][0][0],25+r],[paths[1][1][0],40-r]])close(actual,expected);
for(const row of paths)assert.equal(row.length,2,'exact straight strokes do not need fixed-pitch intermediate points');
assert.deepEqual(source,[[[-10,15,-1],[50,15,-1]]],'selection clipping does not mutate the input moves');

// Diagonal passes graze circular offsets around the hole corners. Independently
// test every rounded exported center against the analytic rectangular hole.
const diagonal=clipPathsToSelection([[[-5,2,-1],[45,27,-1]]],region,r);
for(const row of diagonal)for(let j=1;j<row.length;j++){
 const a=row[j-1].map(v=>+v.toFixed(3)),b=row[j].map(v=>+v.toFixed(3));
 for(let i=0;i<=1000;i++){const t=i/1000,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);assert.ok(Math.min(x,y,40-x,30-y)>=2-.00001);assert.ok(Math.hypot(Math.max(15-x,0,x-25),Math.max(10-y,0,y-20))>=2-.00001);}
}

// A hole narrower than any practical grid still splits a stroke.
const slitModel={size:[40,30,4],triangles:[...rect(0,0,20,30),...rect(20.0001,0,40,30)]};
const slit=createSelectionGeometry(slitModel,{areaMode:'silhouette'});
const split=clipPathsToSelection([[[0,15,-2],[40,15,-1]]],slit,r);
assert.equal(split.length,2);close(split[0].at(-1)[0],20-r);close(split[1][0][0],20.0001+r);
for(const row of split)for(const point of row)close(point[2],-2+point[0]/40);

const base={paths:source,face:{cutPasses:1},p};
const applied=applyFaceResolution(model,p,structuredClone(base));
assert.deepEqual(applied.paths,paths);assert.equal(applied.mesh.method,'exact-straight-facing');assert.equal(applied.mesh.selectedBoundaries,true);assert.equal(applied.mesh.points,4);
const unrestricted=applyFaceResolution(model,{...p,areaMode:'stock'},structuredClone(base));
assert.deepEqual(unrestricted.paths,source);assert.equal(unrestricted.mesh.exactStraightPaths,true);assert.equal(unrestricted.mesh.selectedBoundaries,false);
assert.throws(()=>clipPathsToSelection([[[17,15,0],[23,15,0]]],region,r),/Nenhum corte/);
console.log('PASS: analytic full-cutter straight-face limits, diagonal corner capsules, subcell slits, XYZ interpolation, source invariance and exact unselected strokes.');
