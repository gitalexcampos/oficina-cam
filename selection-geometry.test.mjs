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
// Whole support-cell containment uses the projected silhouette, not center or
// corner sampling. Merely touching its border is valid, including a cell that
// exactly fills the selected rectangle, while holes inside it remain excluded.
near(square.cellClearance(0,0,10,10),0);
near(square.cellClearance(1,2,9,8),1);
near(square.cellClearance(0,0,5,5),0);
assert.ok(square.cellClearance(-1,2,4,8)<0);
assert.ok(square.cellClearance(-2e-12,2,-1e-12,8)<0,'a cell wholly outside by less than point-query epsilon remains excluded');
assert.ok(square.cellClearance(0,0,10+1e-12,10)<0,'no epsilon may certify a protruding cell');
near(ring.cellClearance(0,0,20,4),0);
near(ring.cellClearance(0,0,4,20),0);
assert.ok(ring.cellClearance(0,0,18,7)<0,'center inside does not certify a rectangle crossing a hole');
assert.ok(microscopicSlit.cellClearance(0,0,20,20)<0,'a microscopic slit still crosses the open cell');
const tinyHole=createSelectionGeometry(model([...rect(0,0,10,7.2),...rect(0,7.21,10,10),...rect(0,7.2,7.2,7.21),...rect(7.21,7.2,10,7.21)]),p);
assert.ok(tinyHole.cellClearance(0,0,10,10)<0,'a hole smaller than a support cell cannot disappear after a boundary touch');
assert.ok(tinyHole.cellClearance(7,7,8,8)<0,'a tiny off-center island rejects a cell whose four corners and center are selected');
for(const bounds of [[0,0,0,1],[0,0,1,Infinity],[2,0,1,1]])assert.throws(()=>square.cellClearance(...bounds),/Célula/);
assert.ok(square.stats.internalEdges===1&&square.stats.candidateEdges===4,'triangulation is removed before overlap queries');
// A densely tessellated curved sheet has the same rectangular silhouette as
// its coarse version. More than 80k facets must not turn it into a complex
// region, nor cause overlap work proportional to its internal triangulation.
const denseTriangles=[],divisions=224,densePoint=(x,y)=>[32*x/divisions,32*y/divisions,-3*Math.sin(Math.PI*x/divisions)];
for(let y=0;y<divisions;y++)for(let x=0;x<divisions;x++){
 const a=densePoint(x,y),b=densePoint(x+1,y),c=densePoint(x+1,y+1),d=densePoint(x,y+1);denseTriangles.push([...a,...b,...c],[...a,...c,...d]);
}
const dense=createSelectionGeometry({size:[32,32,3],triangles:denseTriangles},{...p,areaMode:'faces',areaFaces:denseTriangles.map((_,i)=>i)});
assert.ok(dense.stats.projectedTriangles>80000);
assert.ok(dense.stats.edgeCoverageChecks<denseTriangles.length,'internal tessellation is excluded before projected overlap checks');
near(dense.query(16,16).distance,16);
for(let y=0;y<32;y++)for(let x=0;x<32;x++)near(dense.cellClearance(x,y,x+1,y+1),Math.min(x,y,31-x,31-y));
console.log('PASS: exact selected projection union, internal diagonals/overlaps, concavity, coplanar selection holes, subcell slits, winding and continuous stroke certificates.');
console.log('PASS: projected-silhouette whole-cell clearance, exact boundary touches, enclosed subcell holes, microscopic gaps and exterior cells.');
console.log('PASS: dense curved selection above 80k facets retains its exact silhouette without internal-edge overlap work.',JSON.stringify({triangles:denseTriangles.length,candidateEdges:dense.stats.candidateEdges,edgeCoverageChecks:dense.stats.edgeCoverageChecks}));
