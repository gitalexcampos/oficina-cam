// @ts-check
// P24 diagnostic evidence only. No Rust planner, output file for paths or device.
// Observe the frozen predicates on the 19 existing DXF pairs, with no edits to src.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {closedProfileSeed,resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {createClosedContourGeometry} from '../../src/cam/3d/cavity.js';
import {planarCutRadius} from '../../src/tools/cutter.js';
import {cases} from './f5/profile-extra.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='fc43c2dc68a5cf13d8224871d7693cf6a4eb45be';
const file=dir+'F5-PARES-DADOS.json';
const previous=JSON.parse(readFileSync(dir+'F5-PREPARACAO-DADOS.json','utf8')).profile;
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const record=process.argv[2]==='--record';
const report=record||process.argv[2]==='--inspect'?null:JSON.parse(readFileSync(file,'utf8'));
const tested=report?report.tested:git('rev-parse','HEAD');
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/auto');
 git('diff','--quiet',entry,'--','native','cam-core','tests/parity/f5',dir+'F5-PREPARACAO-DADOS.json');
 git('diff','--quiet',tested,'--','tests/parity/profile-witness.mjs');
}
guard();

// Private helpers are evaluated verbatim. The only input to checkProfileNeighbors
// here is the non-vertical, unshaped outside-circle branch of the stored fixtures.
const source=readFileSync('src/cam/2d/profile-2d.js','utf8').replaceAll('\r\n','\n');
function original(name){
 const start=source.indexOf('function '+name+'(');
 assert(start>0);
 const end=source.indexOf('\n\n',start);
 assert(end>start);
 const body=source.slice(start,end);
 return runInNewContext('('+body+')',{closedProfileSeed,createClosedContourGeometry});
}
const points=original('profileCirclePoints');
const query=original('profileContourQuery');
const check=original('checkProfileNeighbors');

// Explicit witnesses on the three equal-distance fixtures. Coordinates are
// binary64 in [1, 64] mm. Multiplying by 2^52 is exact, even above 2^53.
// Compare squared integer expressions with two fixed decimal bounds.
const scale=2n**52n;
function integer([x,y]){
 for(const v of [x,y])assert(Number.isFinite(v)&&v>=1&&v<=64);
 return [BigInt(x*2**52),BigInt(y*2**52)];
}
function bounds(id,rows,profiles){
 if(id==='diagonal-below'){
  const [x,y]=integer(rows[0][20]);
  const [a,b]=integer(profiles[1].loop[88]);
  assert(((x-a)**2n+(y-b)**2n)*10000n**2n<(10012n*scale)**2n);
  return {upperExclusive:1.0012,vertices:[20,88]};
 }
 const edges=id==='oblique-above'?[7,86]:id==='y-axis'?[39,118]:null;
 if(!edges)return;
 // For each direction, fix one separating line normal from the measured
 // chord. Projection bounds on both endpoints also bound its whole segment.
 for(const [i,k] of edges.entries()){
  const [x,y]=integer(rows[i][k]);
  const [a,b]=integer(rows[i][k+1]);
  const nx=b-y;
  const ny=x-a;
  const project=point=>{
   const [u,v]=integer(point);
   return nx*u+ny*v;
  };
  const hi=rows[i].map(project).reduce((a,b)=>a>b?a:b);
  const lo=profiles[1-i].loop.map(project).reduce((a,b)=>a<b?a:b);
  assert(lo>hi);
  assert(((lo-hi)*10000n)**2n>(10016n*scale)**2n*(nx**2n+ny**2n));
 }
 return {lowerExclusive:1.0016,edges};
}

function observe({id,input:{model,p},error},prior){
 assert.equal(p.tool,'flat');
 assert.equal(p.areaMode,'dxf-profile');
 assert.equal(p.silhouetteSide,'outside');
 assert(['single','multiple','continuous'].includes(p.profilePassMode));
 const {profiles}=resolveProfileGeometry(model,p);
 assert.equal(profiles.length,2);
 assert(profiles.every(v=>v.circle));
 const radius=planarCutRadius(p,-3);
 assert.equal(radius,1);
 const threshold=radius+.0015;
 const batch={};
 // First radial pass. Only the width fixture has another pass, and the
 // original aborts on its first pass. No interpolation or motion is built.
 const compensation=radius+p.allowance+p.profileWidth;
 const sampled=profiles.map(({circle})=>points({center:circle.center,radius:circle.radius+(compensation+.004)}));
 const queries=profiles.map(({loop})=>query(loop,true,batch));
 let calls=0;
 let first=null;
 const sources=queries.map((geometry,index)=>({geometry:{
  bounds:geometry.bounds,
  segmentClearance(a,b){
   const gap=geometry.segmentClearance(a,b);
   calls++;
   if(gap<threshold&&first===null)first={source:1-index,edge:sampled[1-index].indexOf(a),gap};
   return gap;
  }
 }}));
 let reason=null;
 try{
  for(const [i,row] of sampled.entries())check(row,sources,i,false,radius,p,batch,false);
 }catch(e){
  reason=e.message;
 }
 assert.equal(reason,error??null,id);
 assert.equal(Boolean(first),!!error,id);
 // Independent readout of the full two sets of scalar queries, including
 // pairs skipped by the bounding box or a prior refusal. No early exit.
 const distances=[];
 for(const [i,row] of sampled.entries()){
  const geometry=queries[1-i];
  for(let k=0;k<row.length-1;k++){
   const gap=geometry.segmentClearance(row[k],row[k+1]);
   assert(Number.isFinite(gap),id);
   distances.push({source:i,edge:k,gap});
  }
 }
 const reversed=[];
 for(const item of distances.toReversed()){
  const {source:i,edge:k}=item;
  const row=sampled[i];
  const gap=queries[1-i].segmentClearance(row[k],row[k+1]);
  assert.equal(gap,item.gap,id);
  reversed.push(gap);
 }
 const minimum=distances.reduce((a,b)=>a.gap<=b.gap?a:b);
 assert.equal(minimum.gap,Math.min(...reversed));
 assert.equal(minimum.gap<threshold,!!error,id);
 const [a,b]=profiles.map(v=>v.circle.center);
 const dx=b[0]-a[0];
 const dy=b[1]-a[1];
 const separation=Math.hypot(dx,dy);
 const degrees=separation===0?null:Math.atan2(dy,dx)*180/Math.PI;
 const name=id.slice('profile-extra-'.length);
 if(name==='boundary')assert.equal(minimum.gap,threshold);
 const proof=bounds(name,sampled,profiles);
 assert.equal(prior.actual,'unsupported planar context');
 return {id,sha256:prior.sha256,separation,degrees,threshold,sourceEdges:profiles.map(v=>v.loop.length-1),
  sampledEdges:sampled.map(v=>v.length-1),calls,first,minimum,queriesPerOrder:distances.length,
  ...(proof?{proof}:{}),reference:error?'refusal':'accepted',rust:prior.actual};
}

const rows=cases();
assert.equal(hash(rows),previous.sha256);
const observations=previous.pending.map(prior=>{
 const row=rows.find(r=>r.id===prior.id);
 assert(row);
 assert.equal(hash(row),prior.sha256);
 return observe(row,prior);
});
const refused=observations.filter(r=>r.first).length;
const proofs=observations.filter(r=>'proof' in r).length;
assert.deepEqual([observations.length,refused,proofs],[19,9,3]);
const queries=observations.reduce((sum,r)=>sum+r.queriesPerOrder,0);
const result={base,entry,tested,refused,proofs,queries,observations};
guard();
if(record)writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
else if(process.argv[2]!=='--inspect')assert.deepEqual(result,report);
console.log({tested,refused,proofs,queries});
for(const r of observations)console.log(r.id,r.calls,r.first?.gap,r.minimum.gap);
