// @ts-check
// Historical observations. No worker from the lab, product fallback or machine output.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {generate} from '../../src/cam/engine.js';

const root='artifacts/131/';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const raw=readFileSync(root+'p31-reference-9c409485/reference.json');
assert.equal(sha(raw),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const sources=JSON.parse(raw.toString('utf8'));
assert.equal(sources.length,12);
const flat=sources.find(row=>row.id==='surface-rough-x+flat');
execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);

const grid=v=>Number(v.toFixed(3).replace('.',''));
const countPoints=rows=>rows.reduce((n,r)=>n+r.length,0);
const one=1n<<72n;
function exact(v){
 const n=v*Number(one);
 assert(Number.isInteger(n));
 return BigInt(n)*1000n;
}

// Observed surface-resolution.js:286,306 and the different integer decision in rough_proof.rs:324-330.
function levelTest(depth,originZValue){
 const model={size:[1,1,2],triangles:[[0,0,-2,1,0,-2,1,1,-2],[0,0,-2,1,1,-2,0,1,-2]]};
 const p=parameters({depth,originZValue});
 const {paths,origin}=generate(model,p);
 const value=(-depth-originZValue)*1000-1e-8;
 const actual=grid(paths[0][0][2]-origin.position[2]);
 assert.equal(actual,Math.ceil(value));
 // Here the dividend is positive, so truncation gives the Euclidean quotient.
 const other=-Number((exact(depth)+exact(originZValue)+one/100000000n)/one);
 return {depth,originZValue,value,actual,other};
}

function parameters(p){
 return {...flat.input.request.p,originX:0,originY:0,originZValue:0,direction:'x',allowance:0,marginX:0,marginY:0,
  top:0,safe:2,meshMode:'adaptive',meshTolerance:.1,step:1,pathControl:'continuous',...p};
}

function around(value){
 const d=new DataView(new ArrayBuffer(8));
 d.setFloat64(0,value);
 const n=d.getBigUint64(0);
 return [-1n,0n,1n].map(delta=>{
  d.setBigUint64(0,n+delta);
  return d.getFloat64(0);
 });
}

const levels=[...around(1.00399999999).map(d=>levelTest(d,.13)),...around(.99999999999).map(d=>levelTest(d,0))];
assert.deepEqual(levels.map(r=>r.actual-r.other),[0,1,0,0,-1,0]);

function duplicate(){
 const z=-.2;
 const w=.001;
 const model={size:[1,w,-z],triangles:[[0,0,z,1,0,z,1,w,z],[0,0,z,1,w,z,0,w,z]]};
 const {paths,origin}=generate(model,parameters({originY:.0005,step:w,depth:1}));
 const cross=rows=>rows.map(r=>r.map(point=>grid(point[1]-origin.position[1])));
 assert.deepEqual(cross(paths),[[0,0],[1,1]]);
 const repeated=structuredClone(paths);
 for(const point of repeated[1])point[1]=paths[0][0][1];
 assert.deepEqual(cross(repeated),[[0,0],[0,0]]);
 for(const [i,row] of repeated.entries()){
  const difference=exact(i*w)-exact(origin.position[1])-BigInt(cross(repeated)[i][0])*one;
  assert(difference>=-one/2n-(1n<<62n)&&difference<=one/2n+(1n<<62n));
  assert.deepEqual(row.map(point=>point[0]),i?[1,0]:[0,1]);
 }
 return {reference:cross(paths),repeated:cross(repeated)};
}

// Structural check of the lab's "complete" on these finite, dense JS fixtures only.
// It does not establish the origin of an answer. The differential oracle below is test-only.
function shape(data){
 const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const rows=data.paths;
 const heights=v=>Array.isArray(v)&&v.length===rows.length&&v.every(Number.isFinite);
 return Array.isArray(rows)&&rows.length>0&&rows.every(row=>Array.isArray(row)&&row.length&&row.every(xyz))
  &&xyz(data.origin?.position)&&data.limits!==null&&typeof data.limits==='object'&&!Array.isArray(data.limits)
  &&heights(data.pathEntryHeights)&&heights(data.pathRetractHeights);
}

function body(plan){
 const {paths,origin,limits,pathEntryHeights,pathRetractHeights,modelSize,motionOptimization}=plan;
 return {paths,origin,limits,pathEntryHeights,pathRetractHeights,modelSize,motionOptimization};
}

// Derive the band positions and layer limit from the request, never from returned rows.
// These twelve fixtures have only cardinal axes, untrimmed stock and a custom G54.
function placement(req,paths){
 const {model:{size},p}=req;
 const [w,d,h]=size;
 const alongX=(p.direction==='x')!==p.originAxis.startsWith('y');
 const main=alongX?0:1;
 const side=1-main;
 const origin=[p.originX,p.originY,p.originZValue];
 const margin=[p.marginX,p.marginY];
 const span=[w+2*p.marginX,d+2*p.marginY];
 const bands=Math.ceil(span[side]/p.step);
 const per=bands+1;
 const layers=Math.ceil((p.top+h)/p.depth);
 if(paths.length!==per*layers)return 'count';
 const expected=(v,k)=>Math.round((v-origin[k])*1000);
 const low=expected(-margin[main],main);
 const high=expected(size[main]+margin[main],main);
 for(const [i,path] of paths.entries()){
  const j=i%per;
  const layer=Math.floor(i/per)+1;
  const cross=expected(-margin[side]+span[side]*j/bands,side);
  const level=Math.ceil((Math.max(-h,p.top-layer*p.depth)-origin[2])*1000-1e-8);
  if(path.length<2)return 'short';
  const first=grid(path[0][main]-origin[main]);
  const last=grid(path.at(-1)[main]-origin[main]);
  if(first!==(j%2?high:low)||last!==(j%2?low:high))return 'ends';
  let previous=first;
  for(const point of path){
   if(grid(point[side]-origin[side])!==cross)return 'cross';
   if(grid(point[2]-origin[2])<level)return 'level';
   const current=grid(point[main]-origin[main]);
   if(j%2?current>previous:current<previous)return 'direction';
   previous=current;
  }
 }
 return 'ok';
}

function audit(source){
 const {model,p}=source.input.request;
 const effective={...p,pathControl:'continuous',meshMode:'adaptive'};
 const plan=generate(structuredClone(model),effective);
 const reference=body(plan);
 const {pathEntryHeights,pathRetractHeights}=source;
 const original={...source.expected,pathEntryHeights,pathRetractHeights,modelSize:model.size,motionOptimization:plan.motionOptimization};
 assert.deepEqual(reference,original,source.id);
 assert(shape(original));
 assert(!Object.keys(plan).some(key=>key.startsWith('path')&&!Object.hasOwn(reference,key)));
 const {paths}=original;
 assert.equal(placement(source.input.request,paths),'ok');
 const duplicateBand=paths.slice();
 duplicateBand[1]=structuredClone(duplicateBand[0]).reverse();
 assert.equal(placement(source.input.request,duplicateBand),'cross');
 const independent=structuredClone(original);
 let omitted=0;
 for(let i=0;i<paths.length;i++){
  const copy={...independent};
  for(const field of ['paths','pathEntryHeights','pathRetractHeights'])copy[field]=independent[field].toSpliced(i,1);
  assert(shape(copy)&&!isDeepStrictEqual(copy,reference));
  assert.equal(placement(source.input.request,copy.paths),'count');
  omitted++;
  if(source===flat&&i===87)assert.deepEqual([copy.paths.length,countPoints(copy.paths)],[87,394]);
 }
 const mutations=[
  x=>x.paths.find(row=>row.length>2)[1][2]-=.001,
  x=>x.pathEntryHeights[1]+=.001,
  x=>x.pathRetractHeights[1]+=.001,
  x=>x.origin.position[0]+=.001,
  x=>x.limits.bottom+=.001,
  x=>x.pathContinuations=[true],
  x=>x.pathArcs=[[{start:0,end:2}]],
  x=>x.paths[1]=structuredClone(duplicateBand[1])
 ];
 for(const mutate of mutations){
  const copy=structuredClone(original);
  mutate(copy);
  assert(shape(copy)&&!isDeepStrictEqual(copy,reference));
 }
 // A single removal of an entry height must be caught even by the structural check.
 assert(!shape({...original,pathEntryHeights:pathEntryHeights.slice(1)}));
 return {id:source.id,omitted,changes:mutations.length,points:countPoints(paths)};
}

const rows=sources.map(audit);
const sum=key=>rows.reduce((n,r)=>n+r[key],0);
assert.deepEqual([sum('omitted'),sum('changes'),sum('points')],[888,96,7026]);
console.log(JSON.stringify({levels,band:duplicate(),rows,missedByShape:sum('omitted')+sum('changes')}));

if(process.argv.includes('--windows')){
 const exe=root+'f5-recheck-74df0df9/target/debug/examples/f5-preview-observe.exe';
 const input=JSON.stringify(sources.map(row=>row.input.request));
 const output=execFileSync(exe,{input,encoding:'utf8',maxBuffer:4e6}).trim().split(/\r?\n/).map(s=>JSON.parse(s));
 assert.equal(output.length,sources.length);
 const report=output.map((observed,i)=>{
  const {input,id}=sources[i];
  const {model,p}=input.request;
  const fixed=generate(structuredClone(model),{...p,pathControl:'continuous'});
  assert.deepEqual(observed.paths,fixed.paths,id);
  const oz=fixed.origin.position[2];
  const low=observed.paths.flat().map(q=>grid(q[2]-oz));
  const base=exact(-model.size[2])+exact(p.allowance)+4n*one;
  const below=low.filter(v=>BigInt(v)*one+exact(oz)<base).length;
  assert(observed.retained&&observed.savedPrevious,id+' changed since the archived revision');
  assert.equal(observed.recalculationError,'UNSUPPORTED_OPERATION');
  assert.equal(observed.canSaveAfterCalculation,false);
  return {id,points:low.length,below,min:Math.min(...low)/1000+oz};
 });
 assert.equal(report.reduce((n,r)=>n+r.below,0),504);
 console.log(JSON.stringify({historicalStalePreviews:report.length,report,probe:sha(readFileSync(exe))}));
}
