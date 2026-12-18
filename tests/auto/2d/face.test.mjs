import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import {generate,gcode,resolveFaceTarget} from '../../../src/cam/engine.js';
import {Simulation,motionPlan} from '../../../src/simulation/simulation.js';
const model={size:[20,12,8],triangles:[]},p={operation:'face',diameter:6,step:3.5,resolution:.4,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:5,allowance:.2,margin:2,top:2.5,tool:'flat',direction:'x',faceZ:-2.5,faceZRef:'stock-top',faceExtension:2,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top'};
for(const meshMode of ['fixed','adaptive'])for(const direction of ['x','y'])for(const facePattern of ['zigzag','oneway']){
 const r=generate(model,{...p,meshMode,meshTolerance:.1,direction,facePattern}),along=direction==='x'?0:1,cross=1-along;
 assert.equal(r.face.target,p.top);assert.equal(r.face.layers,1);assert.equal(r.face.cutPasses,r.face.lanes);
 assert.equal(r.face.reference,'stock-top');assert.equal(r.face.offset,0);assert.equal(r.p.faceZ,0);assert.equal(r.p.allowance,0);
 assert.equal(r.paths.length,facePattern==='zigzag'?1:r.face.cutPasses);
 for(const row of r.paths){assert(row.every(v=>v[2]===p.top));for(let i=0;i<row.length;i+=2){const a=row[i],b=row[i+1];assert.equal(a[cross],b[cross]);assert(Math.min(a[along],b[along])<=-p.margin-p.diameter/2-p.faceExtension);assert(Math.max(a[along],b[along])>=model.size[along]+p.margin+p.diameter/2+p.faceExtension);if(i>0){assert.equal(row[i-1][along],a[along],'zigzag connects outside block');assert(Math.abs(a[cross]-row[i-1][cross])<=p.step+1e-9);}}}
 const sim=new Simulation(r);while(!sim.advance(sim.plan.duration,10000,Infinity)){};assert(sim.stock.heights.every(h=>h===p.top));assert.equal(sim.stock.removed,0,'a nominal top skim removes no modeled material');
 const code=gcode(r);assert(code.includes('(FACEAMENTO - PLANO FINAL G54 Z0.000)'));assert(code.includes('G0 Z7.500'));assert(!/NaN|Infinity/.test(code));
}
for(const changes of [{tool:'ball'},{faceExtension:-1},{faceExtension:NaN},{facePattern:'invalid'},{safe:2.5}])assert.throws(()=>generate(model,{...p,...changes}));
// Legacy depth, final-plane and stock-to-leave values cannot lower the pass.
for(const faceZ of [-100,0,100,NaN])for(const depth of [NaN,.000001,5]){
 const params={...p,faceZ,depth,allowance:500},r=generate(model,params);
 assert.equal(r.face.target,p.top);assert.equal(r.face.layers,1);assert.equal(r.p.faceZ,0);assert.equal(r.p.allowance,0);
 assert.equal(params.faceZ,faceZ);assert.equal(params.depth,depth);assert.equal(params.allowance,500,'calculation does not mutate parameters');
}
// G54 changes the emitted coordinates, never permits a physical cut below top.
for(const top of [0,2.5,5])for(const originZValue of [0,.4567,-3.1234])for(const enabled of [false,true]){
 const params={...p,top,originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue,...(enabled?{limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0}:{})},r=generate(model,params),lift=r.face.target-top;
 assert.equal(resolveFaceTarget(model.size,params),r.face.target);assert(lift>=-1e-12&&lift<.001);assert.equal(r.face.roundingLift,Math.max(0,lift));
 assert.equal(r.limits.stockTop,top);assert.equal(r.limits.assumesClearedAbove,false);
 for(const line of expandModalNC(gcode(r).split('\n')))if(/^G1 /.test(line)){const z=Number(line.match(/\bZ(-?[\d.]+)/)[1])+originZValue;assert(z>=top-1e-12,'rounded NC must not cut beneath stock');assert(z<=top+.001);}
 const sim=new Simulation(r);assert(sim.stock.heights.every(h=>h===top));while(!sim.advance(sim.plan.duration,10000,Infinity)){};assert(Math.abs(sim.stock.removed)<1e-8);assert(sim.stock.heights.every(h=>Math.abs(h-top)<1e-10));
 for(const segment of motionPlan(r).segments)if(segment.kind==='cut')assert(segment.a[2]>=top-1e-12&&segment.b[2]>=top-1e-12);
}
assert.throws(()=>generate(model,{...p,limitTopRef:'stock-top',limitTopOffset:-.1,limitBottomRef:'model-bottom'}),/limite superior não pode ficar abaixo/);
assert.throws(()=>generate(model,{...p,limitTopRef:'stock-top',limitBottomRef:'stock-top',limitBottomOffset:.1}),/limite inferior.*acima/);
const zeroBand=generate(model,{...p,limitTopRef:'stock-top',limitBottomRef:'stock-top'});assert.equal(zeroBand.face.target,p.top);assert.equal(zeroBand.face.layers,1);
console.log('PASS: single stock-top skim in both modes/directions/patterns, no simulated removal, ignored legacy descent/allowance, full edge coverage, upward G54 quantization and incompatible-height rejection.');
