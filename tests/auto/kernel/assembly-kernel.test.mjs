import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createFootprintXY,footprintsConflict,footprintSweepConflict} from '../../../src/assembly/assembly-clearance.js';
import {assemblyKernelBounds,assemblyKernelConflict,assemblyKernelPick,assemblyKernelSweep} from '../../../src/assembly/assembly-kernel.js';
import {roughingKernel} from '../../../src/cam/roughing-kernel.js';
import {createAssembly} from '../../../src/assembly/assembly.js';
import {packAssembly} from '../../../src/assembly/assembly-packing.js';

const saved=process.env.OFICINA_ASSEMBLY_JS;
const mode=rust=>{if(rust)delete process.env.OFICINA_ASSEMBLY_JS;else process.env.OFICINA_ASSEMBLY_JS='1';};
let seed=0x5a17;
const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sample=(n,make)=>Array.from({length:n},(_,i)=>make(i));
function circleBand(n,outer,inner){
 const xy=[];
 const point=(i,r)=>[outer+r*Math.cos(i*2*Math.PI/n),outer+r*Math.sin(i*2*Math.PI/n)];
 for(let i=0;i<n;i++){
  const a=point(i,outer),b=point(i+1,outer),c=point(i+1,inner),d=point(i,inner);
  xy.push(...a,...b,...c,...a,...c,...d);
 }
 return createFootprintXY(new Float64Array(xy),[outer*2,outer*2]);
}
const a=circleBand(96,25,16),b=circleBand(64,8,3),origin=[0,0];
const side=createFootprintXY(new Float64Array([1,0,1,4,1,0]),[1,4]);
const corner=createFootprintXY(new Float64Array([0,0,5,0,0,5]),[5,5]);
const positions=sample(1600,()=>[next()*64-16,next()*64-16]);
const probes=sample(1500,()=>[[next()*60-5,next()*60-5],[next()*60-5,next()*60-5]]);
function paired(){
 const results=[];
 for(const [i,pos] of positions.entries()){
  const gap=[0,1e-7,1.1e-7,1,2,4][i%6];
  results.push(footprintsConflict(a,origin,b,pos,gap));
  results.push(footprintsConflict(a,pos,side,origin,gap));
 }
 for(const [i,[start,end]] of probes.entries()){
  results.push(footprintSweepConflict(a,origin,start,end,.1+(i%7)/4,false));
  results.push(footprintSweepConflict(a,origin,start,end,1.25,true));
 }
 for(const gap of [0,5e-8,1.01e-7,.1,1])for(const dx of [-2e-7,-1e-7,0,1e-7,2e-7]){
  for(const [l,r] of [[side,side],[corner,side],[corner,corner],[a,b]]){
   results.push(footprintsConflict(l,origin,r,[gap+dx,0],gap));
  }
  results.push(footprintSweepConflict(a,origin,[25,25],[25,25],16+dx));
 }
 return results;
}

const source=readFileSync(new URL('../../../src/assembly/assembly-view.js',import.meta.url),'utf8');
const jsDepth=Function('"use strict";'+source.slice(source.indexOf('function triangles('),source.indexOf('function pick('))+
 'return (item,scale,x,y)=>{let d=-Infinity;triangles(item,scale,(p,ux,uy,vx,vy,det)=>{d=Math.max(d,depthAt(x,y,p,ux,uy,vx,vy,det))});return d;}')();
const rows=sample(1024,()=>sample(9,i=>(i%3===2?-1:1)*next()*50));
const frame=[.8,.6,0,-.48,.64,.60,.36,-.48,.8];
const item={model:{triangles:rows},basis:frame,origin:[100,80,5]};
function jsBounds(rows,m){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const t of rows)for(let j=0;j<9;j+=3){
  for(let i=0;i<3;i++){
   const k=i*3,y=m[k]*t[j]+m[k+1]*t[j+1]+m[k+2]*t[j+2];
   lo[i]=Math.min(lo[i],y);hi[i]=Math.max(hi[i],y);
  }
 }
 return {lo,hi};
}

function benchPacking(){
 // A closed annulus with 512 triangles. Clone each input first, as a
 // worker would, so this includes rebuilding both geometry indexes.
 const triangles=[],n=64;
 const point=(i,r)=>[12+r*Math.cos(i*2*Math.PI/n),12+r*Math.sin(i*2*Math.PI/n),0];
 const bottom=p=>[p[0],p[1],-3];
 for(let i=0;i<n;i++){
  const a=point(i,12),b=point(i+1,12),c=point(i+1,7),d=point(i,7);
  triangles.push([...a,...b,...c],[...a,...c,...d],[...bottom(a),...bottom(c),...bottom(b)],[...bottom(a),...bottom(d),...bottom(c)]);
  for(const [p,q] of [[a,b],[c,d]])triangles.push([...p,...bottom(p),...q],[...bottom(p),...bottom(q),...q]);
 }
 const layout=createAssembly({name:'ring',model:{size:[24,24,3],triangles},size:[150,100,6]});
 const times=[[],[]];let reference;
 for(let i=0;i<6;i++)for(const side of [i%2,1-i%2]){
  mode(side===1);
  const copy=structuredClone(layout),start=performance.now();
  const pack=packAssembly(copy,{mode:'fill',gap:1,margin:1,turn:0},[]);
  if(i)times[side].push(performance.now()-start);
  if(!reference)reference=pack;
  assert.deepEqual(pack,reference);
 }
 const [js,rust]=times.map(t=>t.sort((a,b)=>a-b)[2]);
 console.log('Full packing of',reference.instances.length,'rings; median JS',js.toFixed(2),'ms; Rust',rust.toFixed(2),'ms; ratio',(js/rust).toFixed(2));
}

function bench(name,js,wasm,n){
 const run=fn=>{
  const start=performance.now();let sum=0;
  for(let i=0;i<n;i++)sum+=fn(i)?1:0;
  return {ms:performance.now()-start,sum};
 };
 const times=[[],[]];
 for(let t=0;t<6;t++){
  let check;
  for(const side of [t%2,1-t%2]){
   mode(side===1);const {ms,sum}=run(side?wasm:js);
   if(check===undefined)check=sum;else assert.equal(sum,check);
   if(t)times[side].push(ms);
  }
 }
 const [j,w]=times.map(arr=>arr.sort((x,y)=>x-y)[2]);
 console.log(name,n,'queries; median JS',j.toFixed(2),'ms; Rust',w.toFixed(2),'ms; ratio',(j/w).toFixed(2));
}

try{
 mode(true);
 assert.ok(roughingKernel()?.assembly_build);
 assert.equal(assemblyKernelConflict(side,origin,side,origin,0),false);
 assert.equal(assemblyKernelConflict(side,origin,side,origin,.1),true);
 assert.equal(assemblyKernelConflict(corner,origin,corner,[5,0],0),false);
 assert.equal(assemblyKernelConflict(corner,origin,corner,[4.99,0],0),true);
 assert.equal(assemblyKernelSweep(a,25,25,25,25,12,false),false);
 assert.equal(assemblyKernelSweep(a,25,25,25,25,16.01,false),true);
 assert.equal(assemblyKernelSweep(corner,0,6,6,0,.1,false),false);
 assert.equal(assemblyKernelSweep(corner,0,6,6,0,.1,true),true);
 const actual=paired();
 mode(false);
 assert.equal(assemblyKernelConflict(a,origin,b,origin,1),null);
 assert.equal(assemblyKernelPick(item,1,0,0),null);
 assert.equal(assemblyKernelBounds(rows,frame),null);
 const expected=paired();
 for(let i=0;i<actual.length;i++)assert.equal(actual[i],expected[i],'disagreement at query '+i);
 mode(true);
 for(let i=0;i<135;i++){
  const p=circleBand(8,3,2);
  assert.equal(assemblyKernelConflict(a,origin,p,[22,22],1),false);
 }
 assert.equal(assemblyKernelConflict(a,origin,b,[5,5],1),true);
 for(const matrix of [frame,...sample(8,()=>sample(9,()=>next()*2-1))])
  assert.deepEqual(assemblyKernelBounds(rows,matrix),jsBounds(rows,matrix));
 for(const [x,y] of [[0,0],[100,80],...sample(80,()=>[60+next()*140,20+next()*125])]){
  assert.equal(assemblyKernelPick(item,1.7,x,y),jsDepth(item,1.7,x,y));
 }
 console.log('PASS: assembly Wasm parity for',actual.length,'placements and sweeps, degeneracies, cache rollover, rotation and viewport depth.');
 if(process.argv.includes('--bench')){
  const pairs=i=>footprintsConflict(a,origin,b,positions[i%positions.length],i%2);
  const moves=i=>footprintSweepConflict(a,origin,...probes[i%probes.length],.5,i%3===0);
  bench('Two rings (192 and 128 triangles)',pairs,pairs,20000);
  bench('Passages and rapids (192 triangles)',moves,moves,20000);
  const surface=sample(24576,i=>rows[i%rows.length]),view={...item,model:{triangles:surface}};
  bench('Rotation bounds (24,576 triangles)',i=>jsBounds(surface,frame),i=>assemblyKernelBounds(surface,frame),125);
  bench('3D clicks (24,576 triangles)',i=>jsDepth(view,1.7,i,90),i=>assemblyKernelPick(view,1.7,i,90),125);
  benchPacking();
 }
}finally{
 if(saved===undefined)delete process.env.OFICINA_ASSEMBLY_JS;else process.env.OFICINA_ASSEMBLY_JS=saved;
}
