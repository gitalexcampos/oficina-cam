import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import {normalize,generate,gcode,resolveOrigin,resolveMachiningLimits,rotateModel,toWork,fromWork} from '../../../src/cam/engine.js';
import {stockBottom} from '../../../src/geometry/stock.js';
import {createStock,Simulation,motionPlan,removeSweep} from '../../../src/simulation/simulation.js';
import {createProgram,snapshotOperationResult} from '../../../src/postprocessors/program.js';
import {motionDisplayParts} from '../../../src/ui/path-display.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';

const near=(a,b,message='')=>assert.ok(Math.abs(a-b)<1e-7,`${message}: ${a} != ${b}`);
const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]),before=structuredClone(model);
const base={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge:150,rpm:10000,safe:10,depth:1,allowance:.1,marginX:2,marginY:1,top:1,direction:'x',originRef:'stock',originPoint:4,originZ:'bottom',faceZ:0,faceExtension:1,facePattern:'zigzag',meshTolerance:.1};
// A complete NC hash would also freeze optimized rapid heights and redundant
// collinear vertices. Verify physical coverage and exported cutter motion;
// explicit zero bottom margin still must preserve the complete new NC file.
function auditRamp(result){
 const lines=gcode(result).split('\n'),decoded=ncMotionRecords(lines),plan=motionPlan(result),stock=createStock(result,{quality:'finish'}),p=result.p,r=p.diameter/2;
 near(ncDuration(lines),plan.duration,'independent NC duration');assert.equal(decoded.moves.length,plan.segments.length);
 const safe=+(p.safe-result.origin.position[2]).toFixed(3);assert.equal(decoded.start[2],safe);assert.equal(decoded.moves.at(-1)[3],safe);
 const lanes=Math.ceil((model.size[1]+2*p.marginY)/p.step)+1,levels=p.operation==='rough'?Math.ceil((p.top+model.size[2])/p.depth):1;
 if(p.operation!=='face'){assert.equal(result.paths.length,lanes*levels,'all depth layers and raster lanes remain');for(const row of result.paths)near(Math.abs(row.at(-1)[0]-row[0][0]),model.size[0]+2*p.marginX,'complete lane span');}
 const latitudes=new Set(result.paths.flat().map(point=>point[1].toFixed(3)));assert.equal(latitudes.size,lanes,'all programmed lateral passes remain');
 let previous=fromWork(decoded.start,result.origin);
 for(let i=0;i<decoded.moves.length;i++){
  const [mode,x,y,z,feed]=decoded.moves[i],next=fromWork([x,y,z],result.origin),segment=plan.segments[i],before=stock.removed;
  assert.equal(mode,segment.kind==='rapid'?'G0':'G1');assert.equal(feed,segment.feed);assert.ok(next.every((v,k)=>Math.abs(v-segment.b[k])<1e-8),'NC and simulation follow the same exported geometry');
  removeSweep(stock,previous,next,p);if(mode==='G0')assert.ok(stock.removed-before<1e-8,'exported rapid does not cut stock or support');
  else{
   const length=Math.hypot(...next.map((v,k)=>v-previous[k])),parts=Math.max(1,Math.ceil(length/.1));
   for(let n=0;n<=parts;n++){const t=n/parts,q=previous.map((v,k)=>v+(next[k]-v)*t),dy=Math.max(0,-q[1],q[1]-10);if(dy>r)continue;const reach=Math.sqrt(Math.max(0,r*r-dy*dy)),lo=Math.max(0,q[0]-reach),hi=Math.min(12,q[0]+reach);if(lo<=hi)assert.ok(q[2]>=hi/3-4+p.allowance-1e-7,'full flat cutter preserves the analytic ramp and allowance');}
  }
  previous=next;
 }
 assert.ok(stock.heights.every(z=>z>=-4-1e-8),'machining never enters the support beneath the STL');
}
for(const meshMode of ['fixed','adaptive'])for(const operation of ['parallel','rough','face']){
 const p={...base,meshMode,operation,...(operation==='face'?{faceZ:base.faceZ+base.allowance-base.top}:{})},legacy=generate(model,p),zero=generate(model,{...p,bottomMargin:0}),extra=generate(model,{...p,bottomMargin:3});
 assert.equal(gcode(zero),gcode(legacy));assert.deepEqual(zero.paths,legacy.paths);auditRamp(legacy);auditRamp(extra);
 assert.deepEqual(extra.paths,legacy.paths,'extra material below STL must not automatically deepen paths');assert.deepEqual(extra.limits,legacy.limits);
 const a=new Simulation(legacy),b=new Simulation(extra);while(!a.advance(a.plan.duration,100000,Infinity)){}while(!b.advance(b.plan.duration,100000,Infinity)){}
 assert.deepEqual(a.stock.heights,b.stock.heights,'support below STL remains after the same machining');near(a.stock.removed,b.stock.removed);near(b.stock.bottom,-7);
 const area=b.stock.nx*b.stock.dx*b.stock.ny*b.stock.dy,volume=stock=>stock.heights.reduce((sum,z)=>sum+(z-stock.bottom)*stock.dx*stock.dy,0);
 near(volume(b.stock)-volume(a.stock),area*3,'all support volume remains');assert.ok(b.stock.heights.every(z=>z>=-4-1e-8));
}
assert.equal(stockBottom(model.size,{}),-4);assert.equal(stockBottom(model.size,{bottomMargin:0}),-4);assert.equal(stockBottom(model.size,{bottomMargin:3}),-7);
for(const bottomMargin of [-1,NaN,Infinity,10000.001,'2'])assert.throws(()=>generate(model,{...base,bottomMargin}),/margem|Margem|inferior/);

// Existing base references refer to the model. An explicit stock-base zero is
// physically three millimetres lower and changes coordinates, not the toolpath.
for(const originAxis of ['x+','x-','y+','y-']){
 const p={...base,bottomMargin:3,originAxis},modelZero=resolveOrigin(model.size,p),stockZero=resolveOrigin(model.size,{...p,originZ:'stock-bottom'});
 near(modelZero.position[2],-4);near(stockZero.position[2],-7);assert.deepEqual(stockZero.position.slice(0,2),modelZero.position.slice(0,2));
 const a=generate(model,p),b=generate(model,{...p,originZ:'stock-bottom'});assert.deepEqual(a.paths,b.paths);near(motionPlan(a).duration,motionPlan(b).duration);
 for(const row of a.paths)for(const point of row)near(toWork(point,stockZero)[2]-toWork(point,modelZero)[2],3);
}
const limits=resolveMachiningLimits(model.size,{...base,bottomMargin:3,limitTopRef:'stock-top',limitBottomRef:'model-bottom'});
near(limits.bottom,-4);near(limits.top,1);
assert.throws(()=>resolveMachiningLimits(model.size,{...base,bottomMargin:3,limitBottomRef:'model-bottom',limitBottomOffset:-1}),/base|inferior/,'stock support is not a request for deeper machining');

const result=generate(model,{...base,bottomMargin:3}),stock=createStock(result),width=16,depth=12;
near(stock.nx*stock.dx,width);near(stock.ny*stock.dy,depth);near(stock.top-stock.bottom,8);
near(stock.heights.reduce((sum,z)=>sum+(z-stock.bottom)*stock.dx*stock.dy,0),width*depth*8);
// Direct simulation sweeps still clamp at the actual physical stock floor.
removeSweep(stock,[-10,5,-100],[30,5,-100],base);assert.ok(stock.heights.some(z=>z===-7));assert.ok(stock.heights.every(z=>z>=-7));
const same=generate(model,{...base,bottomMargin:3,operation:'rough'}),program=createProgram([{result,toolNumber:1},{result:same,toolNumber:1}]);
near(createStock(program).bottom,-7);const sim=new Simulation(program);while(!sim.advance(sim.plan.duration,100000,Infinity)){}assert.ok(sim.stock.heights.every(z=>z>=-4-1e-8));sim.reset();assert.ok(sim.stock.heights.every(z=>z===1));
for(const bottomMargin of [0,2,4])assert.throws(()=>createProgram([{result,toolNumber:1},{result:generate(model,{...base,bottomMargin}),toolNumber:1}]),/mesmo modelo, bloco/);
createProgram([{result:generate(model,base),toolNumber:1},{result:generate(model,{...base,bottomMargin:0}),toolNumber:1}]);
const snapshot=snapshotOperationResult(result);snapshot.p.bottomMargin=9;assert.equal(result.p.bottomMargin,3);

const rotated=rotateModel(model,[90,0,0]);near(rotated.size[2],10);near(stockBottom(rotated.size,{bottomMargin:3}),-13);assert.deepEqual(model,before);
const colorMove={a:[5,5,-25],b:[6,5,-25],kind:'cut',pathIndex:0,pointIndex:1};
assert.equal(motionDisplayParts(colorMove,result)[0].kind,'cut');assert.equal(motionDisplayParts(colorMove,{...result,p:{...result.p,bottomMargin:0}})[0].kind,'travel');

// Contours retain every height and point when only the support stock changes.
for(const meshMode of ['fixed','adaptive']){
 const oval=demoContours2D(),p={...base,meshMode,originZ:'model-top',operation:'contours2d',areaMode:'silhouette',contourPasses:2,contourHeight:'surface'};
 const a=generate(oval,p),b=generate(oval,{...p,bottomMargin:3});assert.deepEqual(a.paths,b.paths);assert.deepEqual(a.contours,b.contours);
 const island=demoAdaptive3D(),q={...base,meshMode,originZ:'model-top',operation:'adaptive3d',diameter:4,depth:2,adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,areaMode:'stock'};
 const c=generate(island,q),d=generate(island,{...q,bottomMargin:3});assert.deepEqual(c.paths,d.paths);assert.deepEqual(c.adaptive3d,d.adaptive3d);assert.equal(gcode(c),gcode(d),'support does not change machinable residual or NC');
}
console.log('PASS: lower stock allowance validation, independent NC/cutter/coverage replay, retained support volume, unchanged machining heights/geometry, separate model/stock G54 bases, combined stock, reset, rotation and display envelope.');
