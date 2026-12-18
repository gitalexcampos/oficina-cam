import assert from 'node:assert/strict';
import {generate,gcode,fromWork} from '../../../src/cam/engine.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';
import {motionPlan} from '../../../src/simulation/simulation.js';

const model=demoContours2D(),base={operation:'contours2d',tool:'flat',diameter:4,flute:20,reach:30,step:.8,resolution:.3,feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:.1,marginX:9,marginY:7,top:1,direction:'x',areaMode:'silhouette',contourPasses:3,contourHeight:'lower',meshMode:'adaptive',meshTolerance:.05,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const polygon=Array.from({length:128},(_,i)=>[32+32*Math.cos(i*2*Math.PI/128),24+24*Math.sin(i*2*Math.PI/128)]);
function inside(point,loop){let yes=false;for(let i=0,j=loop.length-1;i<loop.length;j=i++){const a=loop[i],b=loop[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
function distance(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);}
function audit(point,p){
 assert.ok(!inside(point,polygon),'outside cannot enter the outer outline or its through hole');
 const clearance=Math.min(...polygon.map((a,i)=>distance(point,a,polygon[(i+1)%polygon.length])));
 assert.ok(clearance>=p.diameter/2+p.allowance-1e-6,'full cutter remains outside silhouette after NC rounding/arcs');
 assert.ok(point[0]-p.diameter/2>=-p.marginX-1e-6&&point[0]+p.diameter/2<=64+p.marginX+1e-6,'full cutter within stock X');
 assert.ok(point[1]-p.diameter/2>=-p.marginY-1e-6&&point[1]+p.diameter/2<=48+p.marginY+1e-6,'full cutter within stock Y');
}
for(const meshMode of ['adaptive','fixed']){
 const p={...base,meshMode,silhouetteSide:'outside'},r=generate(model,p),text=gcode(r),nc=ncMotionRecords(text.split('\n')),plan=motionPlan(r);
 assert.ok(r.paths.length);assert.equal(r.area.silhouetteSide,'outside');assert.ok(r.paths.some(row=>row.some(point=>point[0]<0||point[1]<0)),'setup margins are included');
 assert.match(text,/ACABAMENTO PLANO/);assert.match(text,/LADO DA SILHUETA: EXTERNO/);
 assert.ok(Math.abs(ncDuration(text.split('\n'))-plan.duration)<1e-7,'simulation uses the exported motions');
 for(const [i,row] of r.paths.entries()){if(!r.contours.residualPathIndices.includes(i))assert.deepEqual(row[0],row.at(-1));assert.ok(row.every(p=>p[2]===r.contours.z));}
 let last=fromWork(nc.start,r.origin),cuts=0;
 for(const [mode,x,y,z] of nc.moves){const point=fromWork([x,y,z],r.origin);if(mode==='G1'){for(const t of [0,.25,.5,.75,1])audit(last.map((v,i)=>v+(point[i]-v)*t),p);cuts++;}last=point;}
 assert.ok(cuts>20);assert.ok(structuredClone(r).paths.length,'worker result contains no geometry functions');
}
const old=generate(model,{...base,allowance:0,contourHeight:'surface'}),explicit=generate(model,{...base,allowance:0,contourHeight:'surface',silhouetteSide:'inside'});
assert.deepEqual(explicit.paths,old.paths,'old projects keep existing inside paths');
assert.throws(()=>generate(model,{...base,silhouetteSide:'invalid'}),/lado interno ou externo/);
const block={size:[20,20,4],triangles:[[0,0,0,20,0,0,20,20,0],[0,0,0,20,20,0,0,20,0]]};
assert.throws(()=>generate(block,{...base,marginX:0,marginY:0,silhouetteSide:'outside'}),/espaço externo/);
assert.throws(()=>generate(block,{...base,marginX:1,marginY:1,silhouetteSide:'outside'}),/não cabe/);
console.log('PASS: outside planar finishing respects full cutter/stock/whole outline, excludes holes, supports margins and fixed Z, certifies exported arcs, preserves legacy inside behavior and rejects impossible regions.');
