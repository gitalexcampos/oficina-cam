// @ts-check
// Independent, offline check of the proposed <1 mm chord witnesses.
// Evidence about the two recorded polygons only. No editor verdict or output.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {planarCutRadius} from '../../src/tools/cutter.js';
import {cases} from './f5/profile-extra.mjs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const load=name=>JSON.parse(readFileSync(dir+'F5-'+name+'-DADOS.json','utf8'));
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
execFileSync('git',['diff','--quiet','fe9df17b','--','src','tests/fixtures','tests/helpers']);
execFileSync('git',['diff','--quiet','28a766e5','--','cam-core','native/src',
 'native/project/src/machining/planar','tests/parity/f5',dir+'F5-*-DADOS.json']);
const inputs=cases();
assert.equal(hash(inputs),load('PREPARACAO').profile.sha256);
const source=readFileSync('src/cam/2d/profile-2d.js','utf8').replaceAll('\r\n','\n');
const start=source.indexOf('function profileCirclePoints(');
const end=source.indexOf('\n\n',start);
assert(start>0&&end>start);
const sample=runInNewContext('('+source.slice(start,end)+')');
const unit=1n<<52n;
const mm=v=>{
 assert(v>=1&&v<=64);
 const integer=BigInt(v*2**52);
 assert.equal(Number(integer)/2**52,v);
 return integer;
};
const det=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
const sq=(a,b)=>a*a+b*b;
const sign=v=>v===0n?0:v>0n?1:-1;
const lower=(a,b)=>a<b?a:b;
const higher=(a,b)=>a>b?a:b;
function touches(a,b,c,d){
 for(let i=0;i<2;i++){
  if(lower(a[i],b[i])>higher(c[i],d[i])||lower(c[i],d[i])>higher(a[i],b[i]))return false;
 }
 return sign(det(a,b,c))*sign(det(a,b,d))<=0&&sign(det(c,d,a))*sign(det(c,d,b))<=0;
}
// Exact squared distance as an unreduced fraction, in units of 2^-104 mm².
function point([x,y],[a,b],[c,d]){
 const u=c-a,v=d-b;
 const t=(x-a)*u+(y-b)*v;
 const len=sq(u,v);
 if(t<=0n)return [sq(x-a,y-b),1n];
 if(t>=len)return [sq(x-c,y-d),1n];
 return [((x-a)*v-(y-b)*u)**2n,len];
}
const nearer=(x,y)=>x[0]*y[1]<y[0]*x[1]?x:y;
function pair(a,b,c,d){
 if(touches(a,b,c,d))return [0n,1n];
 return [point(a,c,d),point(b,c,d),point(c,a,b),point(d,a,b)].reduce(nearer);
}
const compare=([n,d])=>sign(n-unit*unit*d);
function ring(vertices){
 assert.deepEqual(vertices.at(-1),vertices[0]);
 const pts=vertices.slice(0,-1).map(([x,y])=>[mm(x),mm(y)]);
 const edges=pts.map((q,i)=>[q,pts[(i+1)%pts.length]]);
 const turn=sign(det(pts[0],pts[1],pts[2]));
 assert(turn!==0);
 // Strict convexity and winding, including the closing edge. Only after
 // this proof may the half-plane tests classify disjoint nested rings.
 for(const [i,[a,b]] of edges.entries()){
  for(const [j,p] of pts.entries())if(i!==j&&(i+1)%pts.length!==j)assert.equal(sign(det(a,b,p)),turn);
 }
 return {edges,contains:q=>edges.every(([a,b])=>sign(det(a,b,q))===turn)};
}
function measure(a,b){
 let best=null,first=null,count=0;
 for(const [i,[p,q]] of a.edges.entries()){
  for(const [j,[u,v]] of b.edges.entries()){
   count++;
   const f=pair(p,q,u,v);
   if(compare(f)<0&&!first)first=[i,j];
   if(!best||nearer(best,f)===f)best=f;
  }
 }
 assert(best);
 const [n,d]=best;
 const relation=n===0n?'contact':a.contains(b.edges[0][0])||b.contains(a.edges[0][0])?'nested':'apart';
 // Outward integer bound on the minimum in millionths of a millimetre.
 let lo=-1n,hi=100000000n;
 while(hi-lo>1n){
  const m=(lo+hi)>>1n;
  if(m*m*unit*unit*d>=n*1000000000000n)hi=m;
  else lo=m;
 }
 assert(hi*hi*unit*unit*d>=n*1000000000000n);
 assert.equal(first!==null,compare(best)<0);
 return {count,relation,first,sign:compare(best),upper:Number(hi)};
}
for(const delta of [-1n,0n,1n]){
 const z=unit+delta;
 const row=[[0n,0n],[4n*unit,0n],[unit,z],[2n*unit,z]];
 assert.equal(compare(pair(...row)),sign(delta));
 assert.equal(compare(pair(...row.reverse())),sign(delta));
}
for(const [a,b,c,d] of [
 [[0n,0n],[2n,0n],[1n,-1n],[1n,1n]],
 [[0n,0n],[2n,0n],[1n,0n],[3n,0n]],
 [[0n,0n],[1n,0n],[1n,0n],[2n,1n]],
 [[1n,0n],[1n,0n],[0n,0n],[2n,0n]]
])assert.equal(pair(a,b,c,d)[0],0n);
const box=(x,y)=>ring([[x,x],[x,y],[y,y],[y,x],[x,x]]);
assert.deepEqual(measure(box(1,7),box(3,5)),{count:16,relation:'nested',first:null,sign:1,upper:2000000});
assert.equal(measure(box(3,5),box(1,7)).relation,'nested');

const records=load('TESTEMUNHAS').rows;
const rows=[];
for(const {id,sha256,reference,first,sourceEdges,sampledEdges} of load('PARES').observations){
 if(reference!=='refusal')continue;
 const row=inputs.find(r=>r.id===id);
 assert.equal(hash(row),sha256);
 assert(row.error);
 const {model,p}=row.input;
 assert.equal(p.diameter,2);
 const {profiles}=resolveProfileGeometry(model,p);
 const compensation=planarCutRadius(p,-3)+p.allowance+p.profileWidth;
 const samples=profiles.map(({circle:c})=>sample({center:c.center,radius:c.radius+(compensation+.004)}));
 const loops=profiles.map(p=>p.loop);
 assert.equal(hash([samples,loops]),records.find(r=>r.id===id).geometry);
 assert.deepEqual(Array.from(samples,v=>v.length-1),sampledEdges);
 assert.deepEqual(loops.map(v=>v.length-1),sourceEdges);
 const directions=samples.map((v,i)=>measure(ring(v),ring(loops[1-i])));
 const witness=directions.some(r=>r.sign<0);
 assert.equal(witness,directions.some(r=>r.upper<1000000));
 rows.push({id,firstJS:[first.source,first.edge],witness,directions});
}
assert.equal(rows.length,9);
const pairs=rows.flatMap(r=>r.directions).reduce((n,r)=>n+r.count,0);
assert.equal(pairs,426158);
const missing=rows.filter(r=>!r.witness);
assert.deepEqual(missing.map(r=>r.id.slice('profile-extra-'.length)),['below','nested','diagonal-below','oblique-below']);
for(const r of missing){
 assert(r.directions.every(d=>d.sign===1));
 assert(r.directions.every(d=>d.relation===(r.id.endsWith('nested')?'nested':'apart')));
}
const sha256=hash(rows);
assert.equal(sha256,'e6ca3c40bdf6c684556738dc6c68b3a9b5b98c8d7d59eadd4d86823fb7d09c48');
console.log(JSON.stringify({pairs,witnesses:rows.length-missing.length,sha256}));
for(const row of rows)console.log(row.id,row.firstJS,...row.directions.map(r=>[r.relation,r.upper,r.first]));
