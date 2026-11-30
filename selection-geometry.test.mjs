import assert from 'node:assert/strict';
import {createSelectionGeometry} from './dist/selection-geometry.js';

// Independent polygon/rectangle-union answers. None of these use the CAM
// raster, projected-union builder, or its own clearance certificates.
const distanceToSegment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy,t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
const polygonDistance=(p,vertices)=>Math.min(...vertices.map((a,i)=>distanceToSegment(p,a,vertices[(i+1)%vertices.length])));
const rect=(x0,y0,x1,y1,z=0)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
const model=triangles=>({size:[30,30,8],triangles});
const p={areaMode:'silhouette',resolution:1,diameter:2,tool:'flat',allowance:0};
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}`);

const square=createSelectionGeometry(model(rect(0,0,10,10)),p);
for(const [x,y] of [[5,5],[2,2],[2,7],[0,5],[10,10],[-2,5]]){
 const expected=Math.min(x,y,10-x,10-y);near(square.query(x,y).distance,expected);
}
assert.ok(square.query(5,5).distance>4.99,'the shared triangulation diagonal is not a boundary');
near(square.segmentClearance([2,3],[8,3]),2);
assert.ok(square.segmentClearance([-2,5],[12,5])<=0,'outside endpoints cannot certify an inside stroke');

// Two overlapping rectangles at different Z have an L-shaped projected union.
const vertices=[[0,0],[8,0],[8,3],[12,3],[12,9],[4,9],[4,6],[0,6]],
 overlapping=model([...rect(0,0,8,6),...rect(4,3,12,9,-3)]),original=structuredClone(overlapping),
 union=createSelectionGeometry(overlapping,p);
let seed=3920;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
for(let i=0;i<1500;i++){
 const x=-2+random()*16,y=-2+random()*13,inside=(x>=0&&x<=8&&y>=0&&y<=6)||(x>=4&&x<=12&&y>=3&&y<=9),distance=polygonDistance([x,y],vertices);
 near(union.query(x,y).distance,(inside?1:-1)*distance);
}
near(union.query(6,4).distance,Math.sqrt(5));
assert.ok(union.segmentClearance([1,5],[5,8])<=0,'an endpoint-inside shortcut crossing the concavity must fail');
assert.ok(union.segmentClearance([5,2],[7,7])>0,'covered internal rectangle edges must not reject a valid connector');
assert.deepEqual(overlapping,original,'boundary construction must not mutate source triangles');

// All source facets are coplanar, including the hole filler. Only the face
// selection creates the hole, so model obstacle checks cannot hide a bug.
const frame=[...rect(0,0,20,4),...rect(0,16,20,20),...rect(0,4,4,16),...rect(16,4,20,16)],
 filled=model([...frame,...rect(4,4,16,16)]),ring=createSelectionGeometry(filled,{...p,areaMode:'faces',areaFaces:frame.map((_,i)=>i)}),
 outer=[[0,0],[20,0],[20,20],[0,20]],inner=[[4,4],[16,4],[16,16],[4,16]];
for(let i=0;i<800;i++){
 const x=-1+random()*22,y=-1+random()*22,inside=x>=0&&x<=20&&y>=0&&y<=20&&!(x>4&&x<16&&y>4&&y<16),d=Math.min(polygonDistance([x,y],outer),polygonDistance([x,y],inner));
 near(ring.query(x,y).distance,(inside?1:-1)*d);
}
assert.ok(ring.segmentClearance([2,10],[18,10])<=0,'a full stroke across an unselected hole must be rejected');
near(ring.segmentClearance([2,2],[18,2]),2);
const full=createSelectionGeometry(filled,p);near(full.query(10,10).distance,10);

const slit=createSelectionGeometry(model([...rect(0,0,10,20),...rect(10.0001,0,20,20)]),p);
assert.ok(slit.query(10.00005,10).distance<0,'subcell slits must remain excluded');
assert.ok(slit.segmentClearance([5,10],[15,10])<=0);
const microscopicSlit=createSelectionGeometry(model([...rect(0,0,10,20),...rect(10+1e-12,0,20,20)]),p);
assert.ok(microscopicSlit.segmentClearance([5,10],[15,10])<=0,'floating-point coverage tolerances cannot certify a stroke across a real slit');
const flipped=createSelectionGeometry(model(overlapping.triangles.map(t=>[...t.slice(6,9),...t.slice(3,6),...t.slice(0,3)])),p);
for(const point of [[6,4],[2,2],[11,7],[10,1]])near(flipped.query(...point).distance,union.query(...point).distance);
const angle=.371,rotate=([x,y])=>[7.12345+x*Math.cos(angle)-y*Math.sin(angle),3.23456+x*Math.sin(angle)+y*Math.cos(angle)],rotatedModel=model(overlapping.triangles.map(t=>{const out=[];for(let i=0;i<9;i+=3)out.push(...rotate(t.slice(i,i+2)),t[i+2]);return out;})),rotated=createSelectionGeometry(rotatedModel,p);
for(let i=0;i<700;i++){const source=[-2+random()*16,-2+random()*13],at=rotate(source);near(rotated.query(...at).distance,union.query(...source).distance);}
near(rotated.segmentClearance(rotate([5,2]),rotate([7,7])),union.segmentClearance([5,2],[7,7]));
console.log('PASS: exact selected projection union, internal diagonals/overlaps, concavity, coplanar selection holes, subcell slits, winding and continuous stroke certificates.');
