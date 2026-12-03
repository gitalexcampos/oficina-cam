import assert from 'node:assert/strict';
import {generate,gcode} from './dist/engine.js';
import {planarFace,buildArea,demoFaces,faceOutline} from './dist/area.js';
import {Simulation} from './dist/simulation.js';
const rect=(a,b,c,d,z=-2)=>[[a,b,z,c,b,z,c,d,z],[a,b,z,c,d,z,a,d,z]];
const ring={size:[20,20,4],triangles:[...rect(0,0,20,6),...rect(0,14,20,20),...rect(0,6,6,14),...rect(14,6,20,14)]};
const p={operation:'parallel',diameter:2,step:.5,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:1,top:1,tool:'flat',direction:'x',areaMode:'silhouette',faceZ:0,faceExtension:1,facePattern:'zigzag',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};
function inside(x,y){return x>=0&&x<=20&&y>=0&&y<=20&&!(x>6&&x<14&&y>6&&y<14);}
for(const operation of ['parallel','rough','face'])for(const direction of ['x','y']){
 const r=generate(ring,{...p,operation,direction});assert(r.paths.length);const round=(v,i)=>Number((v-r.origin.position[i]).toFixed(3))+r.origin.position[i];
 for(const row of r.paths)for(let k=1;k<row.length;k++){const a=row[k-1].map(round),b=row[k].map(round);for(let t=0;t<=1;t+=.2)for(let ang=0;ang<Math.PI*2;ang+=Math.PI/16){const x=a[0]+t*(b[0]-a[0])+Math.cos(ang),y=a[1]+t*(b[1]-a[1])+Math.sin(ang);assert(inside(x,y),'rounded cutter sweep must stay inside ring without crossing hole');}}
 const sim=new Simulation(r);while(!sim.advance(sim.plan.duration,100000,Infinity)){};const s=sim.stock,i=Math.floor((10-s.x0)/s.dx),j=Math.floor((10-s.y0)/s.dy);assert.equal(s.heights[j*s.nx+i],p.top,'hole must remain uncut by paths');assert(gcode(r).includes('AREA XY: SILHUETA'));assert(!gcode(r).includes('ADAPTATIVO'));
}
const faces=demoFaces(),top=planarFace(faces,8);assert.deepEqual(top.sort((a,b)=>a-b),[8,9]);assert.throws(()=>planarFace(faces,12),/vertical/);
const outline=faceOutline(faces,top);assert.equal(outline.edges.length,4,'shared diagonal is not a selected-face boundary');assert.deepEqual(outline.bounds,{min:[10,8],max:[30,24]});assert(outline.edges.every(([a,b])=>a[2]===0&&b[2]===0));assert.deepEqual(faceOutline(faces,[]),{edges:[],bounds:null});assert.deepEqual(faceOutline(faces,[8,9,8]),outline);
// Conforming annular face: keep inner hole and outside perimeter, no diagonals.
const holed={size:[30,30,5],triangles:[]};for(let j=0;j<3;j++)for(let i=0;i<3;i++)if(i!==1||j!==1)holed.triangles.push(...rect(i*10,j*10,(i+1)*10,(j+1)*10));
const holeGroup=planarFace(holed,0),holeOutline=faceOutline(holed,holeGroup);assert.equal(holeGroup.length,16);assert.equal(holeOutline.edges.length,16);assert(holeOutline.edges.every(([a,b])=>a[0]===b[0]||a[1]===b[1]));assert.equal(holeOutline.edges.filter(([a,b])=>[a,b].every(v=>v[0]>=10&&v[0]<=20&&v[1]>=10&&v[1]<=20)).length,4,'hole border remains selectable and visible');
const holePath=generate(holed,{...p,areaMode:'faces',areaFaces:holeGroup});assert(holePath.paths.every(row=>row.every(v=>!(v[0]>10&&v[0]<20&&v[1]>10&&v[1]<20))));assert.throws(()=>faceOutline(faces,[999]),/inválida/);
const chosen=generate(faces,{...p,areaMode:'faces',areaFaces:top});for(const row of chosen.paths)for(const v of row){assert(v[0]>=11&&v[0]<=29&&v[1]>=9&&v[1]<=23,'face selection must not include coplanar or lower unrelated geometry');}
const islands={size:[20,10,4],triangles:[...rect(0,0,8,10),...rect(12,0,20,10)]};assert.deepEqual(planarFace(islands,0).sort(),[0,1]);
const lshape={size:[20,20,4],triangles:[...rect(0,0,20,6),...rect(0,6,6,20)]};const lr=generate(lshape,p);for(const row of lr.paths)for(const v of row)assert(!(v[0]>6&&v[1]>6),'must not use convex hull');
// A narrow through slit must survive even when smaller than the grid pitch.
const slit={size:[20,20,4],triangles:[...rect(0,0,9.91,20),...rect(9.99,0,20,20)]};const sr=generate(slit,p);for(const row of sr.paths)assert(row.every(v=>v[0]<9.91)||row.every(v=>v[0]>9.99),'no bridging subcell slit');
for(const params of [{areaMode:'faces',areaFaces:[]},{areaMode:'faces',areaFaces:[999]},{areaMode:'invalid'},{diameter:30},{resolution:.001}])assert.throws(()=>buildArea(ring,{...p,...params}));
assert.throws(()=>generate(ring,{...p,operation:'adaptive'}),/inválida/);
const stock=generate(ring,{...p,areaMode:'stock'});assert(!stock.area);assert(stock.paths.length>0);
// A tall part must allow a shallow selected face with a short cutting length.
const tall={size:[40,32,45],triangles:faces.triangles.map(t=>t.map((v,i)=>i%3===2?(v===-12?-45:v===-6?-40:v):v))};
for(const operation of ['parallel','rough']){
 const shallow=generate(tall,{...p,operation,areaMode:'faces',areaFaces:top,flute:2});
 assert(shallow.paths.length);assert(shallow.paths.every(row=>row.every(v=>v[2]>-1)));
 assert.throws(()=>generate(tall,{...p,operation,areaMode:'stock',flute:25}),/Comprimento livre não informado: o percurso exige alcance de 40\.798 mm.*Corte útil de 25\.000 mm usado como limite conservador/);
 const limited=generate(tall,{...p,operation,areaMode:'stock',flute:2,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-top',limitBottomOffset:0});assert(limited.paths.length);
}
console.log('PASS: three operations X/Y, concavities, holes, subcell slits, full rounded cutter containment, simulation, planar connected face selection, disconnected regions, invalid selection and adaptive removal.');
