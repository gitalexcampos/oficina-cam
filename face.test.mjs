import assert from 'node:assert/strict';
import {generate,gcode} from './dist/engine.js';
import {Simulation} from './dist/simulation.js';
const model={size:[20,12,8],triangles:[]},p={operation:'face',diameter:6,step:3.5,resolution:.4,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:5,allowance:.2,margin:2,top:2.5,tool:'flat',direction:'x',faceZ:0,faceExtension:2,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top'};
for(const direction of ['x','y'])for(const facePattern of ['zigzag','oneway']){
 const r=generate(model,{...p,direction,facePattern}),along=direction==='x'?0:1,cross=1-along;
 assert.equal(r.face.target,.2);assert.equal(r.face.layers,3);assert.equal(r.face.cutPasses,r.face.lanes*3);
 assert.equal(r.paths.length,facePattern==='zigzag'?3:r.face.cutPasses);
 for(let k=0;k<r.paths.length;k++){const row=r.paths[k],layer=facePattern==='zigzag'?k:Math.floor(k/r.face.lanes),expected=[1.5,.5,.2][layer];assert(row.every(v=>Math.abs(v[2]-expected)<1e-10));
 for(let i=0;i<row.length;i+=2){const a=row[i],b=row[i+1];assert.equal(a[cross],b[cross]);assert(Math.min(a[along],b[along])<=-p.margin-p.diameter/2-p.faceExtension);assert(Math.max(a[along],b[along])>=model.size[along]+p.margin+p.diameter/2+p.faceExtension);if(i>0){assert.equal(row[i-1][along],a[along],'zigzag connects outside block');assert(Math.abs(a[cross]-row[i-1][cross])<=p.step+1e-9);}}
 }
 const sim=new Simulation(r);while(!sim.advance(sim.plan.duration,10000,Infinity)){};for(const h of sim.stock.heights)assert(Math.abs(h-.2)<.0006,'every stock sample must reach facing plane');
 const expectedVolume=(20+4)*(12+4)*(2.5-.2);assert(Math.abs(sim.stock.removed-expectedVolume)<1e-5);
 const code=gcode(r);assert(code.includes('(FACEAMENTO - PLANO FINAL G54 Z-2.300)'));assert(code.includes('G0 Z7.500'));assert(!/NaN|Infinity/.test(code));
}
for(const changes of [{tool:'ball'},{faceZ:3},{faceZ:-9},{faceExtension:-1},{faceExtension:NaN},{faceZ:NaN},{facePattern:'invalid'},{flute:1},{depth:.000001}])assert.throws(()=>generate(model,{...p,...changes}));
const coarse=generate(model,{...p,depth:5,allowance:0});assert.equal(coarse.face.layers,1);assert(coarse.paths[0].every(v=>v[2]===0));
console.log('PASS: facing X/Y and zigzag/one-way, multiple levels, outside-stock entries/links, full edge coverage, simulated final plane/volume, G54 export and invalid settings.');
