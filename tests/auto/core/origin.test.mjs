import assert from 'node:assert/strict';
import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import {resolveOrigin,generate,gcode,normalize} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
const p={operation:'parallel',diameter:4,step:1,resolution:.5,feed:800,plunge:120,rpm:12000,safe:10,depth:1,flute:25,allowance:.2,margin:2,top:1,tool:'ball',direction:'x'},size=[10,20,5];
assert.deepEqual(resolveOrigin(size,p).position,[0,0,0]);
for(const ref of ['model','stock'])for(let point=0;point<9;point++)for(const zMode of ['model-top','stock-top','bottom','stock-bottom']){const m=ref==='stock'?2:0,zero=resolveOrigin(size,{...p,bottomMargin:3,originRef:ref,originPoint:point,originZ:zMode});assert.deepEqual(zero.position,[-m+(10+2*m)*(point%3)/2,-m+(20+2*m)*Math.floor(point/3)/2,zMode==='stock-bottom'?-8:zMode==='bottom'?-5:zMode==='stock-top'?1:0]);}
assert.deepEqual(resolveOrigin(size,{...p,originRef:'custom',originX:-3.5,originY:7.2,originZ:'custom',originZValue:20}).position,[-3.5,7.2,20]);
for(const bad of [{originRef:'invalid'},{originPoint:9},{originPoint:1.5},{originZ:'bad'},{originRef:'custom',originX:NaN,originY:0},{originZ:'custom',originZValue:Infinity}])assert.throws(()=>resolveOrigin(size,{...p,...bad}),/inválida|Coordenadas/);
const model=normalize([[0,0,0,10,0,5,10,20,5],[0,0,0,10,20,5,0,20,0]]),base=generate(model,p);
const settings=[{originRef:'stock',originPoint:0,originZ:'stock-top'},{originRef:'stock',originPoint:4,originZ:'stock-bottom'},{originRef:'model',originPoint:4,originZ:'bottom'},{originRef:'stock',originPoint:8,originZ:'model-top'},{originRef:'custom',originX:1.23456,originY:-3.45678,originZ:'custom',originZValue:12.34567}];
for(const setting of settings){const result=generate(model,{...p,...setting});assert.deepEqual(result.paths,base.paths,'zero must not change the physical toolpath');const code=gcode(result),offset=result.origin.position,plan=motionPlan(result);
 assert(!/^G(?:10|92)\b/m.test(code),'do not program machine work offsets');
 assert(code.includes('G0 Z'+(p.safe-offset[2]).toFixed(3)));
 // Independently reconstruct absolute programmed XYZ from emitted motion lines.
 let xyz=[undefined,undefined,undefined],points=[];
 for(const line of expandModalNC(code.split('\n'))){if(!/^G[01] /.test(line))continue;let before=xyz.slice();for(const match of line.matchAll(/([XYZ])(-?[0-9.]+)/g))xyz['XYZ'.indexOf(match[1])]=Number(match[2]);if(xyz.every(Number.isFinite)&&xyz.some((v,i)=>v!==before[i]))points.push(xyz.slice());}
 assert.equal(points.length,plan.segments.length+1);const simPoints=[plan.start,...plan.segments.map(s=>s.b)];points.forEach((point,k)=>point.forEach((v,i)=>assert(Math.abs(v-(simPoints[k][i]-offset[i]))<1e-8,'simulation and export must agree')));
 const sim=new Simulation(result);while(!sim.advance(plan.duration,10000,Infinity)){};assert(sim.stock.removed>0);assert.equal(sim.position[2],Number((p.safe-offset[2]).toFixed(3))+offset[2]);
}
console.log('PASS: 72 model/stock origin presets including stock base with margin, custom/invalid zeros, unchanged physical toolpaths, translated retracts and exact simulation/export agreement.');
