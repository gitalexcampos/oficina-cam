import {expandModalNC} from '../../helpers/nc-test-parser.mjs';
import assert from 'node:assert/strict';
import {resolveOrigin,toWork,fromWork,generate,gcode} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {projectViewDirection} from '../../../src/ui/view-cube.js';
const model=demoFaces(),p={operation:'parallel',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:12000,safe:10,depth:3,flute:25,allowance:.2,margin:1,top:1,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.3456};
const mappings={'x+':([x,y,z])=>[x,y,z],'y+':([x,y,z])=>[y,-x,z],'x-':([x,y,z])=>[-x,-y,z],'y-':([x,y,z])=>[-y,x,z]};
function expected(point,origin,axis){return mappings[axis](point.map((v,i)=>v-origin.position[i]));}
function agree(result){
 const plan=motionPlan(result),origin=result.origin,axis=result.p.originAxis??'x+',code=result.operations?programGcode(result):gcode(result),commands=[];let position=expected(plan.start,origin,axis);
 for(const line of expandModalNC(code.split('\n'))){if(!/^G[01] /.test(line))continue;const next=position.slice();for(const m of line.matchAll(/([XYZ])(-?\d+(?:\.\d+)?)/g))next['XYZ'.indexOf(m[1])]=Number(m[2]);if(Math.hypot(...next.map((v,i)=>v-position[i]))>1e-8)commands.push(next);position=next;}
 assert.equal(commands.length,plan.segments.length);commands.forEach((v,i)=>{const point=expected(plan.segments[i].b,origin,axis);v.forEach((n,j)=>assert(Math.abs(n-point[j])<1e-8,'physical simulation must agree with exported machine coordinates'));});
 assert(!/^G(?:10|68|92)\b/m.test(code));assert.equal(code.split('\n').filter(l=>l==='M30').length,1);
}
for(const axis of Object.keys(mappings)){
 const origin=resolveOrigin(model.size,{...p,originAxis:axis}),point=[12.3456,7.8912,-3.4567];assert.deepEqual(toWork(point,origin),expected(point,origin,axis));fromWork(toWork(point,origin),origin).forEach((v,i)=>assert(Math.abs(v-point[i])<1e-12));
 const [x,y,z]=origin.axes;assert.deepEqual([x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]].map(n=>n||0),z,'right handed XYZ, no mirroring');
 for(const operation of ['parallel','rough','face']){const r=generate(model,{...p,originAxis:axis,operation}),baseline=generate(model,{...p,operation,direction:axis.startsWith('y')?'y':'x'});assert.deepEqual(r.paths,baseline.paths,'pass direction follows work axes without moving the physical surface');agree(r);const sim=new Simulation(r);while(!sim.advance(sim.plan.duration,1000000,Infinity)){}if(operation==='face')assert(Math.abs(sim.stock.removed)<1e-8);else assert(sim.stock.removed>0);}
 const a=generate(model,{...p,originAxis:axis}),b=generate(model,{...p,originAxis:axis,direction:'y'}),program=createProgram([{toolNumber:1,result:a},{toolNumber:1,result:b}]);agree(program);
 if(axis!=='x+')assert.throws(()=>createProgram([{toolNumber:1,result:a},{toolNumber:1,result:generate(model,p)}]),/sentidos dos eixos/);
}
assert.throws(()=>resolveOrigin(model.size,{...p,originAxis:'flip-y'}),/inválida/);
// Screen projection must not mirror the model: right × up points toward camera.
for(const yaw of [-2,-.65,0,1,Math.PI])for(const pitch of [0,.8,Math.PI/2]){const b=[[1,0,0],[0,1,0],[0,0,1]].map(v=>projectViewDirection(v,yaw,pitch)),right=b.map(v=>v[0]),up=b.map(v=>-v[1]),depth=b.map(v=>v[2]),cross=[right[1]*up[2]-right[2]*up[1],right[2]*up[0]-right[0]*up[2],right[0]*up[1]-right[1]*up[0]];assert(Math.abs(cross.reduce((s,n,i)=>s+n*depth[i],0)-1)<1e-12);}
assert(projectViewDirection([1,0,0],0,Math.PI/2)[0]>0);assert(projectViewDirection([0,1,0],0,Math.PI/2)[1]<0);
console.log('PASS: four right-handed G54 orientations, all strategies, rotated pass directions, rounded export/simulation agreement, mixed-frame rejection and unmirrored camera.');
