// @ts-check
// Data for the isolated band verifier. No worker, admission or NC result.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {generate,toWork} from '../../src/cam/engine.js';
execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const raw=readFileSync('artifacts/131/p31-reference-9c409485/reference.json');
assert.equal(createHash('sha256').update(raw).digest('hex'),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const rows=JSON.parse(raw.toString('utf8'));
const sample=rows.find(r=>r.id==='surface-rough-x+flat').input.request.p;
const checks=[];
const tick=x=>Number(x.toFixed(3).replace('.',''));
function inspect(model,p,capture){
 const plan=generate(structuredClone(model),structuredClone(p));
 const {paths,origin,limits}=plan;
 if(capture)assert.deepEqual({paths,origin,limits},capture.expected);
 assert(!limits.enabled&&!limits.assumesClearedAbove);
 assert.equal(limits.stockTop,p.top);
 assert.equal(limits.bottom,-model.size[2]);
 const work=paths.map(points=>points.map(pt=>toWork(pt,origin).map(tick)));
 return {size:model.size,p,paths,work};
}
for(const row of rows){
 const {model,p}=row.input.request;
 checks.push(inspect(model,{...p,meshMode:'adaptive',pathControl:'continuous'},row));
}
assert.equal(checks.length,12);
function block(w,h,patch){
 const z=-h;
 const model={size:[1,w,h],triangles:[[0,0,z,1,0,z,1,w,z],[0,0,z,1,w,z,0,w,z]]};
 const p={...sample,top:0,safe:2,marginX:0,marginY:0,allowance:0,originX:0,originY:0,originZValue:0,
  direction:'x',step:w,depth:1,pathControl:'continuous',meshMode:'adaptive',meshTolerance:.1,...patch};
 return inspect(model,p);
}
function neighbors(x){
 const data=new DataView(new ArrayBuffer(8));
 data.setFloat64(0,x);
 const n=data.getBigUint64(0);
 return [-1n,0n,1n].map(i=>{
  data.setBigUint64(0,n+i);
  return data.getFloat64(0);
 });
}
const levels=[];
for(const [value,z] of [[1.00399999999,.13],[.99999999999,0]]){
 for(const depth of neighbors(value))levels.push(block(1,2,{depth,originZValue:z}));
}
const turns=[];
for(const originAxis of ['x+','x-','y+','y-']){
 for(const originY of neighbors(.0625))turns.push(block(.125,.2,{originAxis,direction:originAxis[0],originY}));
}
const repeat=block(.001,.2,{originY:.0005});
const collapsed=block(.0011,.2,{step:.001});
assert.deepEqual(repeat.work.map(row=>row[0][1]),[0,1]);
assert.deepEqual(collapsed.work.map(row=>row[0][1]),[0,1,1]);
process.stdout.write(JSON.stringify({checks,levels,turns,repeat,collapsed}));
