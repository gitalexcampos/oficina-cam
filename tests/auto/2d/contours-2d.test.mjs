import assert from 'node:assert/strict';
import {generate,gcode,toWork,fromWork} from '../../../src/cam/engine.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {boundedResolution} from '../../../src/geometry/stock.js';
const model=demoContours2D(),p={operation:'contours2d',tool:'flat',diameter:4,flute:20,step:.8,resolution:.15,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:3,marginY:3,top:1,direction:'x',areaMode:'silhouette',contourPasses:5,contourHeight:'surface',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const r=generate(model,p);assert.equal(r.contours.automaticPasses,true);assert.ok(r.contours.passes>=5);assert.equal(r.contours.coverage.remainingCells,0);assert.ok(r.contours.resolution>=p.resolution);assert.ok(r.paths.length>=5);
const round=point=>fromWork(toWork(point,r.origin).map(v=>+v.toFixed(3)),r.origin);
for(const [index,row] of r.paths.entries()){if(!r.contours.residualPathIndices.includes(index))assert.deepEqual(row[0],row.at(-1));assert.ok(row.every(v=>Math.abs(v[2]-r.contours.z)<1e-9));for(let i=1;i<row.length;i++)for(const t of [0,.5,1]){const a=round(row[i-1]),b=round(row[i]),x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);for(let k=0;k<16;k++){const xx=x+2*Math.cos(k*Math.PI/8)-32,yy=y+2*Math.sin(k*Math.PI/8)-24;assert.ok((xx/32)**2+(yy/24)**2<=1+1e-6,'outer ellipse clearance');assert.ok((xx/14)**2+(yy/10)**2>=1-1e-6,'hole clearance');}}}
const code=gcode(r);assert.ok(code.includes('ACABAMENTO PLANO / Z FIXO'));const plan=motionPlan(r);assert.ok(plan.segments.some(s=>s.kind==='rapid'));assert.ok(plan.segments.filter(s=>s.kind==='cut').every(s=>s.a[2]===s.b[2]&&s.feed===p.feed));
const sim=new Simulation(r);while(!sim.advance(sim.plan.duration,100000,Infinity)){}assert.ok(sim.stock.removed>0);
const sequence=createProgram([{result:r,toolNumber:1},{result:r,toolNumber:2}]);assert.equal(programGcode(sequence).split('\n').filter(x=>x==='M30').length,1);assert.equal(motionPlan(sequence).boundaries.length,2);
const ring=demoFaces(),onFace=generate(ring,{...p,areaMode:'faces',areaFaces:[0,1,2,3,4,5,6,7],resolution:.2,contourPasses:2});assert.ok(Math.abs(onFace.contours.z+6)<.001);for(const row of onFace.paths)for(const [x,y,z] of row){assert.ok(z>=-6);assert.ok(Math.hypot(Math.max(10-x,0,x-30),Math.max(8-y,0,y-24))>=2,'raised island excluded');}
assert.throws(()=>generate(model,{...p,contourHeight:'lower'}),/não cabe/);assert.deepEqual(generate(model,{...p,contourPasses:0}).paths,r.paths,'obsolete manual count never truncates coverage');assert.throws(()=>generate(model,{...p,tool:'ball'}),/topo reto/);
const scaled={size:model.size.map(v=>v*4),triangles:model.triangles.map(t=>t.map(v=>v*4))};const large=generate(scaled,{...p,resolution:.02,flute:30,contourPasses:2});assert.ok(large.paths.length);assert.ok(large.contours.resolution>.02);assert.ok(large.area.nx*large.area.ny<=155000);
const h=boundedResolution([800,500,30],{marginX:5,marginY:2},.1,65000);assert.ok((Math.ceil(810/h)+4)*(Math.ceil(504/h)+4)<=65000);
console.log('PASS: closed oval offsets, hole/cutter clearance along rounded XY moves, fixed Z, automatic face height, model/island protection, simulation/program integration and bounded resolution on large STL.');
