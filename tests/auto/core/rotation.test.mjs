import assert from 'node:assert/strict';
import {rotateModel,normalize,generate,gcode,resolveOrigin} from '../../../src/cam/engine.js';
import {demoFaces,planarFace,faceOutline} from '../../../src/cam/2d/area.js';
import {createProgram} from '../../../src/postprocessors/program.js';
import {Simulation} from '../../../src/simulation/simulation.js';
const model=demoFaces(),snapshot=structuredClone(model);
const x=rotateModel(model,[90,0,0]),y=rotateModel(model,[0,90,0]),z=rotateModel(model,[0,0,90]);
assert.deepEqual(x.size,[40,12,32]);assert.deepEqual(y.size,[12,32,40]);assert.deepEqual(z.size,[32,40,12]);
// Independent quarter-turn coordinates after translating the bounding box.
for(let t=0;t<model.triangles.length;t++)for(let i=0;i<9;i+=3){const [a,b,c]=model.triangles[t].slice(i,i+3);assert.deepEqual(x.triangles[t].slice(i,i+3),[a,-c||0,b-32]);assert.deepEqual(y.triangles[t].slice(i,i+3),[c+12,b,-a||0]);assert.deepEqual(z.triangles[t].slice(i,i+3),[32-b,a,c]);}
assert.throws(()=>planarFace(x,8),/vertical/);
assert.deepEqual(faceOutline(z,planarFace(z,8)).bounds,{min:[8,10],max:[24,30]});
// Verify rotation order against an independent matrix, then normalize translation.
const angles=[23,-37,61],r=angles.map(a=>a*Math.PI/180),[cx,cy,cz]=r.map(Math.cos),[sx,sy,sz]=r.map(Math.sin);
const matrix=[[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx],[sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx],[-sy,cy*sx,cy*cx]];
const reference=normalize(model.triangles.map(t=>{const out=[];for(let i=0;i<9;i+=3)for(const row of matrix)out.push(row.reduce((sum,v,k)=>sum+v*t[i+k],0));return out;}));
const arbitrary=rotateModel(model,angles);arbitrary.triangles.forEach((t,i)=>t.forEach((v,j)=>assert(Math.abs(v-reference.triangles[i][j])<1e-11)));
for(const degrees of [[0,0,0],[360,-720,1080]]){const restored=rotateModel(model,degrees);assert.deepEqual(restored.triangles,model.triangles);assert.notEqual(restored.triangles,model.triangles);assert.notEqual(restored.triangles[0],model.triangles[0]);assert.deepEqual(restored.orientation,[0,0,0]);}
assert.deepEqual(model,snapshot);assert.deepEqual(rotateModel(model,[0,0,450]),z);
for(const invalid of [[NaN,0,0],[Infinity,0,0],[0,0],[0,0,0,0],['90',0,0],[360001,0,0]])assert.throws(()=>rotateModel(model,invalid),/Ângulos/);
const p={operation:'parallel',diameter:4,step:2,resolution:1,feed:800,plunge:150,rpm:10000,safe:10,depth:2,flute:60,allowance:0,margin:1,top:1,tool:'flat',direction:'x',originRef:'stock',originPoint:8,originZ:'bottom'};
const result=generate(x,p),original=generate(model,p);assert.deepEqual(result.modelSize,x.size);assert.deepEqual(result.orientation,[90,0,0]);assert.notDeepEqual(result.paths,original.paths);assert.deepEqual(resolveOrigin(x.size,p).position,[41,13,-32]);
const code=gcode(result);assert(code.includes('ORIENTACAO DA PECA XYZ GRAUS: 90.000 / 0.000 / 0.000'));assert(!/^[^\n(]*\b[ABC]-?\d/m.test(code));
const entries=[{name:'Rotacionada',toolNumber:1,result},{name:'Segunda',toolNumber:1,result:generate(x,{...p,direction:'y'})}];
const program=createProgram(entries),sim=new Simulation(program);assert.deepEqual(program.modelSize,[40,12,32]);while(!sim.advance(sim.plan.duration,1000000,Infinity)){}assert.equal(sim.operationIndex,1);assert(sim.stock.removed>0);
const opposite=generate(rotateModel(model,[0,0,180]),p);assert.deepEqual(opposite.modelSize,original.modelSize);assert.throws(()=>createProgram([{toolNumber:1,result:original},{toolNumber:1,result:opposite}]),/orientação/);
console.log('PASS: XYZ setup rotation, matrix order, original restoration, face contours, rotated paths/G54, combined simulation, orientation consistency and XYZ-only output.');
