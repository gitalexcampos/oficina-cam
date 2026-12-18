import assert from 'node:assert/strict';
import {adaptive2DMeshDomains} from '../../../src/cam/adaptive/adaptive-2d-domains.js';

const rectangle=(x,y,w,h)=>[
 [x,y,0,x+w,y,0,x+w,y+h,0],
 [x,y,0,x+w,y+h,0,x,y+h,0]
];
const triangles=[...rectangle(0,0,18,4),...rectangle(0,4,4,10),...rectangle(14,4,4,10),
 ...rectangle(0,14,18,4),...rectangle(25,5,5,7)];
const model={size:[30,18,1],triangles};
const faces=adaptive2DMeshDomains(model,{areaMode:'faces',areaFaces:triangles.map((_,i)=>i)});
assert.deepEqual(faces.map(domain=>domain.islands.length),[0,1]);
const ring=faces[1];
assert.ok(ring.boundary.query(2,8).distance>0);
assert.ok(ring.boundary.query(7,8).distance<0);
assert.ok(ring.boundary.segmentClearance([2,8],[16,8])<=0);

const square={size:[10,10,1],triangles:rectangle(0,0,10,10)};
const exterior={areaMode:'silhouette',silhouetteSide:'outside'};
const [frame]=adaptive2DMeshDomains(square,{...exterior,marginX:3,marginY:4});
assert.equal(frame.islands.length,1);
assert.ok(frame.boundary.query(-2,3).distance>0);
assert.ok(frame.boundary.query(2,3).distance<0);
assert.ok(frame.boundary.query(-4,3).distance<0);
const strips=adaptive2DMeshDomains(square,{...exterior,marginX:3,marginY:0});
assert.deepEqual(strips.map(domain=>domain.bounds.min[0]).sort((a,b)=>a-b),[-3,10]);
assert.ok(strips.every(domain=>domain.boundary.segmentClearance([-2,2],[12,2])<=0));
assert.throws(()=>adaptive2DMeshDomains(square,exterior),/Não há espaço externo/);

const [cadFace]=adaptive2DMeshDomains(square,{areaMode:'faces',cadFaces:['source-face']},
 {projectedTriangles:rectangle(2,3,4,5)});
assert.deepEqual(cadFace.bounds,{min:[2,3],max:[6,8]});
assert.ok(cadFace.boundary.query(1,5).distance<0);

const [protectedStock]=adaptive2DMeshDomains(square,{areaMode:'stock'},{obstacleTriangles:rectangle(2,2,6,6)});
assert.equal(protectedStock.islands.length,1);
assert.ok(protectedStock.boundary.segmentClearance([1,5],[9,5])<=0);
const split=adaptive2DMeshDomains(square,{areaMode:'faces',areaFaces:[0,1]},
 {obstacleTriangles:rectangle(3,-1,2,12)});
assert.deepEqual(split.map(domain=>domain.bounds.min[0]).sort((a,b)=>a-b),[0,5]);
assert.ok(split.every(domain=>domain.boundary.segmentClearance([1,5],[9,5])<=0));

const tangent=[[0,5,0,4,2,0,7,5,0],[0,5,0,7,5,0,4,8,0]];
const [notch]=adaptive2DMeshDomains(square,{areaMode:'stock'},{obstacleTriangles:tangent});
assert.ok(notch.boundary.query(4,5).distance<0);
assert.ok(notch.boundary.segmentClearance([2,2],[2,8])<=0);
assert.ok(notch.boundary.segmentClearance([8,2],[8,8])>0);

console.log('Adaptive 2D planar domains preserve selected projections and protect islands, stock edges and links.');
