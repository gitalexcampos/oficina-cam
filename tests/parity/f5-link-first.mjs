// @ts-check
// F5 review 1. Only heights, with frozen rows. No planner or editor integration.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {generate,toWork,fromWork} from '../../src/cam/engine.js';
import {applyLocalLinks} from '../../src/cam/local-links.js';
import {cutterProfile} from '../../src/tools/cutter.js';
import {cutterKernelParameters} from '../../src/simulation/simulation-kernel.js';

const hash=data=>createHash('sha256').update(data).digest('hex');
const root='artifacts/131/first-49c98a0d/';
const raw=readFileSync('artifacts/131/p31-reference-9c409485/reference.json');
assert.equal(hash(raw),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const source=readFileSync(root+'approved/cam-core/src/link.rs');
assert.equal(hash(source),'59b79dc846bcf4726a3a1cb037b10292a51a799ce6d8d05e45718c36282c4cee');
for(const [file,digest] of [
 ['stock.rs','52dadd80db66dd37b5d9bce3bbc496d950d9fe39f1441f753ec11df86efb2f3f'],
 ['cutter.rs','f04c656e1120c6a37bd5dee003e030da24a3d5b315ea69f721991b2e54ca5d87']
])assert.equal(hash(readFileSync(root+'approved/cam-core/src/'+file)),digest);
const wasm=readFileSync(root+'target/wasm32-unknown-unknown/debug/oficina_cam_core.wasm');
const module=new WebAssembly.Module(wasm);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
function bits(n){
 assert(Number.isFinite(n));
 const b=Buffer.alloc(8);
 b.writeDoubleBE(n);
 return b.toString('hex');
}
function same(got,want,at){
 const a=bits(got);
 const b=bits(want);
 if(a!==b)throw Error(JSON.stringify({at,got,want,actualBits:a,expectedBits:b}));
}

// No entry or retract list is supplied. All cuts and queries use one fresh instance.
function* play({model,p,paths,origin,limits}){
 const k=new WebAssembly.Instance(module).exports;
 assert.equal(p.operation,'rough');
 assert.equal(p.areaMode,'stock');
 assert.equal(p.meshMode,'adaptive');
 assert.equal(p.pathControl,'continuous');
 assert.equal(limits.enabled,false);
 assert.equal(limits.assumesClearedAbove,false);
 assert(!p.holderDiameter&&!p.shankDiameter&&p.reach>0);
 const profile=cutterProfile(p);
 const width=model.size[0]+2*p.marginX;
 const height=model.size[1]+2*p.marginY;
 const budget=12000000;
 let h=Math.max(.05,Math.min(.5,profile.radius/8),Math.sqrt(width*height/65000));
 while(Math.ceil(width/h)*Math.ceil(height/h)>65000)h*=1.025;
 const nx=Math.ceil(width/h);
 const ny=Math.ceil(height/h);
 const ptr=k.link_init(nx,ny,-p.marginX,-p.marginY,h,Math.max(p.top,limits.stockTop),
  budget,.004,.5,p.safe,origin.position[2],false,0,0,p.flute,p.reach,...cutterKernelParameters(p,profile));
 assert(ptr>0&&ptr%8===0);
 const snap=pt=>fromWork(toWork(pt,origin).map(n=>Number(n.toFixed(3))),origin);
 function cut(a,b){
  assert.equal(k.link_cut(...a,...b),0,'link_cut budget');
 }
 let last;
 let cuts=0;
 for(const [i,row] of paths.entries()){
  const first=snap(row[0]);
  if(i>0){
   // Rough has no parallel frame and does not propose direct finishing links.
   const possible=k.link_plan(...last,...first,paths[i-1].at(-1)[2],row[0][2],p.step,0,0,-Infinity,Infinity);
   assert.equal(possible,0,'unexpected direct candidate');
  }
  // link_init initializes the first pair to safe. Read before mutating the grid.
  const [entry,retract]=new Float64Array(k.memory.buffer,ptr,2);
  const work=k.link_stats();
  assert(work<=budget);
  yield {i,entry,retract,work,cuts};
  cut(first,first);
  cuts++;
  last=first;
  for(const point of row.slice(1)){
   const next=snap(point);
   cut(last,next);
   cuts++;
   last=next;
  }
 }
 yield {i:paths.length,cells:nx*ny,h,work:k.link_stats(),cuts};
}

function check(capture){
 const {id,input:{request},expected}=capture;
 const p={...request.p,meshMode:'adaptive',pathControl:'continuous'};
 const model=request.model;
 const {paths,origin,limits}=expected;
 const plan=generate(structuredClone(model),structuredClone(p));
 assert.deepEqual({paths:plan.paths,origin:plan.origin,limits:plan.limits},expected);
 for(const name of ['pathContinuations','pathDirectLinks','pathSmoothLinks','pathArcs']){
  assert(!plan[name]?.some(v=>Array.isArray(v)?v.length:!!v),name);
 }
 const data={p,model,paths,origin,limits};
 const reference=applyLocalLinks(structuredClone(model),structuredClone({p,paths,origin,limits,modelSize:model.size}));
 assert(!reference.links.replayLimited);
 const n=paths.length;
 const points=paths.reduce((acc,row)=>acc+row.length,0);
 assert.equal(id,'surface-rough-'+p.originAxis+p.tool);
 assert.equal(n,p.originAxis[0]==='x'?88:60);
 if(id==='surface-rough-x+flat')assert.equal(points,396);
 const fields=['pathEntryHeights','pathRetractHeights'];
 for(const name of fields){
  for(const r of [plan,reference,capture])assert.equal(r[name].length,n);
 }
 const stream=play(data);
 const results=[];
 for(let i=0;i<n;i++){
  const sample=stream.next().value;
  assert.equal(sample.i,i);
  for(const [index,name] of fields.entries()){
   const at={id,i,name,work:sample.work,previousCuts:sample.cuts};
   const want=reference[name][i];
   same(plan[name][i],want,{...at,source:'generator'});
   same(capture[name][i],want,{...at,source:'capture'});
   const actual=index?sample.retract:sample.entry;
   same(actual,want,{...at,source:'link.rs'});
   results.push(bits(actual));
  }
 }
 const end=stream.next().value;
 assert.equal(end.i,n);
 assert.equal(end.cuts,points);
 assert.equal(end.work,reference.links.testedCells);
 assert.equal(end.cells,reference.links.gridCells);
 same(end.h,reference.links.gridResolution,'grid resolution');
 assert.equal(stream.next().done,true);
 const record={id,rows:n,points,initial:1,plans:n-1,components:results.length,
  cuts:end.cuts,cells:end.cells,h:end.h,tested:end.work,first:results.slice(0,2),last:results.slice(-2),
  digest:hash(results.join('')),wasm:hash(wasm)};
 console.log(JSON.stringify(record));
 return record;
}
const all=JSON.parse(raw.toString('utf8'));
const first=all.find(r=>r.id==='surface-rough-x+flat');
assert(first);
const scope=process.argv[2]??'first';
assert(['first','sequence'].includes(scope));
const previous=process.env.OFICINA_LINK_JS;
try{
 process.env.OFICINA_LINK_JS='1';
 const start=check(first);
 if(scope==='sequence'){
  const results=[start];
  assert.equal(all.length,12);
  const combinations=new Set();
  for(const axis of ['x+','y+','x-','y-']){
   for(const tool of ['ball','flat','tapered-ball'])combinations.add('surface-rough-'+axis+tool);
  }
  assert.deepEqual(new Set(all.map(row=>row.id)),combinations);
  // No second case is calculated until all checks on the first one have succeeded.
  for(const row of all)if(row!==first)results.push(check(row));
  const total=key=>results.reduce((a,r)=>a+r[key],0);
  assert.deepEqual([total('rows'),total('points'),total('plans'),total('components')],[888,7026,876,1776]);
 }
}finally{
 if(previous===undefined)delete process.env.OFICINA_LINK_JS;
 else process.env.OFICINA_LINK_JS=previous;
}
