import assert from 'node:assert/strict';
import {generate,normalize,resolveOrigin} from '../../../src/cam/engine.js';
import {stockMargins} from '../../../src/geometry/stock.js';
import {Simulation,createStock} from '../../../src/simulation/simulation.js';
import {createProgram} from '../../../src/postprocessors/program.js';
const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]),p={operation:'parallel',tool:'flat',diameter:2,flute:20,step:1,resolution:.5,feed:800,plunge:150,rpm:10000,safe:10,depth:1,allowance:0,marginX:5,marginY:2,top:1,direction:'x',originRef:'stock',originZ:'stock-top',faceZ:0,faceExtension:1,facePattern:'zigzag'};
assert.deepEqual(stockMargins({margin:3}),[3,3]);assert.deepEqual(stockMargins({margin:3,marginX:0}),[0,3]);
for(let i=0;i<9;i++){const o=resolveOrigin(model.size,{...p,originPoint:i});assert.deepEqual(o.position,[-5+22*(i%3)/2,-2+14*Math.floor(i/3)/2,1]);}
for(const operation of ['parallel','rough','face'])for(const direction of ['x','y'])for(const originAxis of ['x+','y+']){
 const out=generate(model,{...p,operation,direction,originAxis,...(operation==='face'?{faceZ:-p.top}:{})}),xs=out.paths.flat().map(v=>v[0]),ys=out.paths.flat().map(v=>v[1]);
 const alongX=(direction==='x')!==(originAxis==='y+'),extra=p.diameter/2+p.faceExtension+.002;
 assert.ok(Math.abs(Math.min(...xs)-(-5-(operation==='face'&&alongX?extra:0)))<1e-8);
 assert.ok(Math.abs(Math.max(...xs)-(17+(operation==='face'&&alongX?extra:0)))<1e-8);
 assert.ok(Math.abs(Math.min(...ys)-(-2-(operation==='face'&&!alongX?extra:0)))<1e-8);
 assert.ok(Math.abs(Math.max(...ys)-(12+(operation==='face'&&!alongX?extra:0)))<1e-8);
 const stock=createStock(out);assert.equal(stock.x0,-5);assert.equal(stock.y0,-2);assert.equal(stock.nx*stock.dx,22);assert.equal(stock.ny*stock.dy,14);
 if(operation==='face'){const sim=new Simulation(out);while(!sim.advance(sim.plan.duration,1000000,Infinity)){}assert.ok(sim.stock.heights.every(z=>Math.abs(z-p.top)<1e-8));assert.equal(sim.stock.removed,0);}
}
const base=generate(model,p),legacy=generate(model,{...p,marginX:undefined,marginY:undefined,margin:3}),symmetric=generate(model,{...p,marginX:3,marginY:3});assert.deepEqual(legacy.paths,symmetric.paths);createProgram([{result:legacy,toolNumber:1},{result:symmetric,toolNumber:1}]);
for(const changed of [{marginX:6},{marginY:3}])assert.throws(()=>createProgram([{result:base,toolNumber:1},{result:generate(model,{...p,...changed}),toolNumber:1}]),/mesmo modelo, bloco/);
for(const bad of [{marginX:-1},{marginY:NaN},{marginX:10001},{marginY:Infinity}])assert.throws(()=>generate(model,{...p,...bad}),/Margem/);
console.log('PASS: independent X/Y margins, nine stock origins, X/Y and rotated facing/raster extents, full facing simulation, shared-program validation and legacy compatibility.');
