import assert from 'node:assert/strict';
import {buildArea} from '../../../src/cam/2d/area.js';
import {curvedFace} from '../../../src/geometry/curved-faces.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {generate,fromWork,toWork} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';

const base={operation:'parallel',meshMode:'adaptive',meshTolerance:.05,pathControl:'continuous',tool:'ball',diameter:1,flute:15,step:.4,resolution:4,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'x+',areaMode:'faces',faceSelectionMode:'curved',faceAngle:20};
const curvedRectangle=(x0,y0,x1,y1,count=1024)=>{
 const triangles=[],z=x=>-2*(x/20)**2;
 // Alternate strips first: the old cell-subtraction algorithm retains more
 // than 64 temporary fragments, although the final silhouette is a rectangle.
 for(let parity=0;parity<2;parity++)for(let i=parity;i<count;i+=2){const x=x0+(x1-x0)*i/count,X=x0+(x1-x0)*(i+1)/count;
  triangles.push([x,y0,z(x),X,y0,z(X),X,y1,z(X)],[x,y0,z(x),X,y1,z(X),x,y1,z(x)]);
 }
 return triangles;
};
const dense={size:[16,16,1.28],triangles:curvedRectangle(0,0,16,16)},selected=dense.triangles.map((_,i)=>i),params={...base,areaFaces:selected};
assert.deepEqual(curvedFace(dense,0).sort((a,b)=>a-b),selected,'the fixture is one connected curved face, not disconnected islands');
const denseOriginal=structuredClone(dense),raw=buildArea(dense,params,true),safe=buildArea(dense,params);
assert.equal(raw.nx,4);assert.equal(raw.ny,4);assert.deepEqual([...raw.mask],Array(16).fill(1),'complete cells on the rectangular silhouette perimeter must remain included');
assert.deepEqual([...safe.mask],[0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0],'whole tool-center cells must clear the rectangular boundary');
const reversed=buildArea(dense,{...params,areaFaces:[...selected].reverse()},true);
assert.deepEqual([...reversed.mask],[...raw.mask],'mask cannot depend on STL triangle/selection processing order');
const winding={...dense,triangles:dense.triangles.map(t=>[...t.slice(6,9),...t.slice(3,6),...t.slice(0,3)])};
assert.deepEqual([...buildArea(winding,params,true).mask],[...raw.mask],'reversed normals do not change a projected silhouette');
assert.deepEqual(dense,denseOriginal,'projection must not alter the original 3D surface');

// An unselected hole and a gap smaller than one support cell remain excluded,
// even when other model faces fill them. Thus model collision checks cannot
// conceal a selection leak. All expected answers use simple analytic bounds.
const hole=[3.91,5.99,4.09,6.01],slit=[9.99,10.01],rects=[
 [0,0,slit[0],hole[1]],[0,hole[3],slit[0],20],
 [0,hole[1],hole[0],hole[3]],[hole[2],hole[1],slit[0],hole[3]],
 [slit[1],0,20,20]
],selectedTriangles=rects.flatMap(r=>curvedRectangle(...r,64)),
 perforated={size:[20,20,2],triangles:[...selectedTriangles,...curvedRectangle(0,0,20,20,32)]},
 perforatedParams={...base,resolution:.5,areaFaces:selectedTriangles.map((_,i)=>i)},
 inside=(x,y)=>x>=0&&x<=20&&y>=0&&y<=20&&!(x>slit[0]&&x<slit[1])&&!(x>hole[0]&&x<hole[2]&&y>hole[1]&&y<hole[3]);
const cellIsInside=(x,y,h)=>x>=0&&x+h<=20&&y>=0&&y+h<=20&&!(x<slit[1]&&x+h>slit[0])&&!(x<hole[2]&&x+h>hole[0]&&y<hole[3]&&y+h>hole[1]);
const projected=buildArea(perforated,perforatedParams,true),contained=buildArea(perforated,perforatedParams);
for(let y=0;y<projected.ny;y++)for(let x=0;x<projected.nx;x++){
 const i=y*projected.nx+x,X=x*projected.h,Y=y*projected.h;
 assert.equal(projected.mask[i],+cellIsInside(X,Y,projected.h),'the complete cell, including subcell holes and gaps, must be certified');
 if(!contained.mask[i])continue;
 for(const dx of [0,.25,.5])for(const dy of [0,.25,.5])for(let a=0;a<64;a++)assert(inside(X+dx+.503*Math.cos(a*Math.PI/32),Y+dy+.503*Math.sin(a*Math.PI/32)),'every point in a safe center cell must contain the complete cutter footprint');
}
const union=createSelectionGeometry(perforated,perforatedParams);
assert(union.query(4,6).distance<0);assert(union.query(10,10).distance<0);
assert(union.segmentClearance([2,6],[8,6])<=0);assert(union.segmentClearance([8,10],[12,10])<=0);

// Exercise the production tolerance-based Parallel 3D entry point at the exact
// resolution that used to throw. Sample the rounded G54 cutting segments
// against the known rectangular silhouette, independently of its geometry API.
const result=generate(dense,params);assert(result.paths.length>0);let samples=0;
const round=point=>fromWork(toWork(point,result.origin).map(v=>+v.toFixed(3)),result.origin);
for(const row of result.paths)for(let i=1;i<row.length;i++){
 const a=round(row[i-1]),b=round(row[i]);
 for(let k=0;k<=8;k++)for(let angle=0;angle<32;angle++){
  const t=k/8,x=a[0]+(b[0]-a[0])*t+.5*Math.cos(angle*Math.PI/16),y=a[1]+(b[1]-a[1])*t+.5*Math.sin(angle*Math.PI/16);
  assert(x>=0&&x<=16&&y>=0&&y<=16,'rounded cutting sweep must remain inside the selected curved projection');samples++;
 }
}
assert(samples>100);
// The same silhouette feeds fixed-height contours and layered roughing. At
// Z=0 the selected curved patch lies entirely below the finishing plane; this
// isolates XY selection from a deliberately obstructed, lower cutting plane.
const contourParams={...params,operation:'contours2d',tool:'flat',top:.5,originRef:'model',originPoint:0,originZ:'model-top',contourPasses:2,contourHeight:'lower',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:0};
const additional=[];
for(const p of [contourParams,{...contourParams,operation:'adaptive3d',diameter:4,depth:.7,limitBottomRef:'model-bottom',adaptiveLoad:1.6,adaptiveFineStep:0,adaptiveHelixDiameter:1.2,adaptiveRampAngle:3}]){
 const r=generate(dense,p);assert(r.paths.length>0);let checked=0;
 // These are the rounded/export-equivalent line and arc samples consumed by
 // simulation, checked against analytic rectangle bounds instead of the
 // selection's own distance/cell certificate.
 for(const segment of simulationMotionSegments(r))if(segment.kind==='cut')for(const t of [0,.5,1])for(let angle=0;angle<32;angle++){
  const x=segment.a[0]+(segment.b[0]-segment.a[0])*t+p.diameter/2*Math.cos(angle*Math.PI/16),y=segment.a[1]+(segment.b[1]-segment.a[1])*t+p.diameter/2*Math.sin(angle*Math.PI/16);
  assert(x>=0&&x<=16&&y>=0&&y<=16,`${p.operation} must preserve the selected silhouette throughout rounded cutter sweeps`);checked++;
 }
 assert(checked>100);additional.push({operation:p.operation,passes:r.paths.length,samples:checked});
}
console.log('PASS: dense curved projection formerly exceeding 64 cell fragments, whole-cell silhouettes, winding/order independence, subcell holes and gaps, full-cutter containment and real Parallel 3D / Contours 2D / Adaptive 3D.',{triangles:dense.triangles.length,passes:result.paths.length,samples,additional});
