// @ts-check
// P31. Pass only two radial components and a total angle to each Rust probe.
// Keep all model geometry, points, toolpaths and decisions in the JS oracle.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {generate} from '../../src/cam/engine.js';
import {mach3ArcSamples} from '../../src/cam/arc-motion.js';
import {updateSetupParameters} from '../../src/projects/setup-update.js';
import {measure} from './f5-reference/capture.mjs';
import {cases} from './f5/surface.mjs';

const ref='docs/migracao-rust/inventario/fe9df17/F5-CONSULTAS-DADOS.json';
const proof=JSON.parse(readFileSync(ref,'utf8'));
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
const git=(...args)=>execFileSync('git',args);
git('diff','--quiet',proof.base,'--','src','tests/fixtures','tests/helpers','tests/auto');
git('diff','--quiet','0e5e32cd85e3174cfe3d257ce2bee5ff497c6761','--',ref,'tests/parity/f5-reference','tests/parity/f5',
 'native/project/src','native/src','native/ui/src','cam-core','native/project/Cargo.lock');
const exe='native/ui/target/debug/examples/arc_evidence.exe';
const dir='artifacts/131/arc-evidence-01';
const web=await import(pathToFileURL(resolve(dir,'arc_evidence_web.js')).href);
web.initSync({module:readFileSync(resolve(dir,'arc_evidence_web_bg.wasm'))});
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const windows=line=>execFileSync(exe,{input:line+'\n',encoding:'utf8'});
const original=cases().find(r=>r.id==='surface-slot-one-adaptive-true').input;
const rows=[];
const expected=[];
const controls=[];
const limits=[];
const result=[];

function neighbors(value){
 const a=new Float64Array([value]);
 const b=new BigUint64Array(a.buffer);
 const bits=b[0];
 return [-1n,0n,1n].map(offset=>{
  b[0]=bits+offset;
  return a[0];
 });
}

function countArc(arc,origin,observed,index){
 const {radius,center,startPoint,sweep,start,end}=arc;
 assert.equal(arc.plane??'G17','G17');
 assert.notEqual(arc.kind,'helix');
 const dx=startPoint[0]-center[0];
 const dy=startPoint[1]-center[1];
 const samples=Array.from(mach3ArcSamples(arc,origin));
 const segments=samples.slice(1).map(([x,y],j)=>[samples[j][0],samples[j][1],x,y]);
 const positions=[];
 for(let pos=0;pos+segments.length<=observed.length;pos++){
  if(segments.every((pair,i)=>pair.every((v,k)=>v===observed[pos+i][k])))positions.push(pos);
 }
 assert.equal(positions.length,1,'Every arc must match one complete, ordered run of segment queries');
 assert(positions[0]>=index);
 rows.push([dx,dy,sweep]);
 expected.push([radius,segments.length]);
 // Independent scalar boundary probes, using the reference default sagitta.
 const step=2*Math.acos(Math.max(-1,Math.min(1,1-.001/radius)));
 for(const angle of neighbors(10*step)){
  assert(angle>0&&angle<=Math.PI+1e-8);
  controls.push([dx,dy,angle]);
  limits.push([radius,Math.max(2,Math.ceil(angle/Math.max(step,1e-6)))]);
 }
 return {start,end,segments:segments.length,offset:positions[0],ratio:sweep/Math.max(step,1e-6)};
}

for(const sample of proof.adaptive){
 const {model,p}=structuredClone(original);
 const setup=sample.id.endsWith('-2')
  ?{originRef:'custom',originX:.2512,originY:-.6472,originZ:'custom',originZValue:.1265}
  :{marginX:.127,marginY:.419};
 const {calls,result:plan}=measure(false,()=>generate(model,updateSetupParameters(p,setup)));
 assert.equal(digest(plan.paths),sample.paths);
 assert.deepEqual(plan.pathRampEnds,[160,0,128,0]);
 assert.deepEqual(plan.pathArcs.map(group=>group.length),[0,8,0,8]);
 for(const [i,level] of sample.levels.entries()){
  const log=calls.filter(c=>c.cutoff===level.cutoff&&c.name==='geometry_segment');
  assert.equal(log.length,level.segments);
  assert(log.every(c=>c.input[5]===0));
  const observed=log.map(c=>c.input.slice(0,4));
  const contours=plan.pathArcs[2*i+1];
  let index=0;
  const details=[];
  for(const arc of contours){
   const item=countArc(arc,plan.origin,observed,index);
   index=item.offset+item.segments;
   details.push(item);
  }
  const parts=details.map(item=>item.segments);
  const count=parts.reduce((a,b)=>a+b,0);
  assert.equal(observed.length-count,1319);
  assert.deepEqual(parts,[16,14,6,14,10,9,14,sample.id.endsWith('-2')?11:10]);
  const last=details.at(-1);
  assert.deepEqual([last.start,last.end],[325,331]);
  assert.equal(last.offset,1402);
  assert.equal(index,observed.length);
  result.push({id:sample.id,z:level.z,segments:observed.length,count,last,hash:digest([observed,details])});
 }
}
assert.equal(rows.length,32);
assert.equal(controls.length,96);
for(const run of [windows,web.inspect]){
 assert.deepEqual(JSON.parse(run(JSON.stringify(rows))),expected);
 assert.deepEqual(JSON.parse(run(JSON.stringify(controls))),limits);
 for(const invalid of ['[[0,0,1]]','[[1,1,0]]','[[1,1,4]]','[[1,1]]']){
  assert.equal(JSON.parse(run(invalid)),null);
 }
}
const sha256=digest([rows,expected,controls,limits,result]);
assert.equal(sha256,'443f3f1224dbb25b130a68acee385df69ab3d196f127e472732f6a620d2af98e');
console.log(JSON.stringify({result,arcs:rows.length,controls:controls.length,sha256}));
