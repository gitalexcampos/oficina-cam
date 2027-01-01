// @ts-check
// P24 2A. Compare two interpretations of the raw maximum on the frozen JS fixtures.
// This test does not implement neighbour checks, produce Rust candidates or decide CAM acceptance.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {toWork} from '../../src/cam/engine.js';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {cases} from './f5/profile-extra.mjs';

const hash=text=>createHash('sha256').update(text).digest('hex');
const inventory='docs/migracao-rust/inventario/fe9df17/';
const packageRoot='artifacts/131/p24-p31-c64a2453/';
function checked(relative,expected){
 const text=readFileSync(packageRoot+relative,'utf8');
 assert.equal(hash(text),expected,relative);
 return text;
}
const spec=checked('P24-2A.md','b4a3e9b5fc716bd6f8417e6403320d50c9fb2033161006d187ee90184e54f3d3');
const rust=checked('p24/prova/src/lib.rs','92e9e36c89d72128e296f43e57ca678b3865a5da2329d4a922105fd6cbf34a9f');
const second=checked('p24/segundo.mjs','2c6841f402675b14785f736c7d7267af49a5d9e88b5c53bfbfae59f39b6899ec');
assert(spec.includes('| Sobra máxima | ≤ 4,000 µm | Consequência: ≤ 4,707108 µm |'));
assert(spec.includes('soma 0,001 nm'));
assert(rust.includes('if rounded { 4_707_108 } else { 4_000_001 }'));
assert(second.includes('hi=R[own]+r+al+mm(rounded?4707108n:4000001n)'));

// Value units are 1/(2^72 * 10^9) mm, exact for all three caps and all checked coordinates.
const pm=1n<<72n;
const mm=pm*1000000000n;
const tick=mm/1000n;
const literal=4000000n*pm;
const effective=4000001n*pm;
const final=4707108n*pm;
const magnitude=10n**21n;
const sq=x=>x*x;
function exact(x){
 const v=x*Number(pm);
 assert(Number.isFinite(x));
 assert(Number.isInteger(v));
 return BigInt(v)*1000000000n;
}
// Axis-aligned setup. Verify the actual JS work transform and decimal grid at every coordinate.
function program(q,o){
 const grid=toWork(q,o);
 return grid.slice(0,2).map((x,i)=>{
  const source=exact(q[i])-exact(o.position[i]);
  assert.equal(exact(x),source);
  const n=BigInt(x.toFixed(3).replace('.',''))*tick;
  assert(4n*sq(n-source)<=sq(tick));
  return n;
 });
}
function root(n){
 let a=1n<<BigInt(Math.ceil(n.toString(2).length/2));
 for(;;){
  const b=(a+n/a)/2n;
  if(b>=a)break;
  a=b;
 }
 assert(sq(a)<=n&&n<sq(a+1n));
 return a;
}
// Lower endpoint in 10^-21 mm. One additional unit bounds the exact radius strictly above.
const floorRadius=d2=>root(d2*sq(magnitude)/sq(mm));
const above=(d2,r,limit)=>d2>sq(r+limit);
for(const cap of [literal,effective,final]){
 assert(!above(sq(5n*mm+cap-1n),5n*mm,cap));
 assert(!above(sq(5n*mm+cap),5n*mm,cap));
 assert(above(sq(5n*mm+cap+1n),5n*mm,cap));
}
for(const cap of [literal,effective]){
 assert(final>cap);
 assert(2n*sq(final-cap)>=sq(tick));
}
const all=cases();
const frozen=JSON.parse(readFileSync(inventory+'F5-PREPARACAO-DADOS.json','utf8')).profile;
assert.equal(hash(JSON.stringify(all)),frozen.sha256);
const names=['multiple','single','steep','directed','continuous','tabs'];
const rows=[];
const different=new Set();
for(const name of names){
 const row=all.find(r=>r.id==='profile-extra-'+name);
 assert(row?.expected);
 const g=row.expected;
 const {p,model}=row.input;
 const targets=resolveProfileGeometry(model,p).profiles.map(profile=>profile.circle);
 assert.equal(targets.length,2);
 assert.equal(p.allowance,0);
 assert.equal(p.diameter,2);
 assert.equal(g.paths.length%2,0);
 assert.deepEqual(g.origin.axes,[[1,0,0],[0,1,0],[0,0,1]]);
 let maxRaw=0n;
 let maxGrid=0n;
 let index=[];
 let points=0;
 let rawChanged=0;
 let rawAboveBoth=0;
 let gridAbove=0;
 for(const [i,path] of g.paths.entries()){
  const owner=Number(i>=g.paths.length/2);
  const t=targets[owner];
  assert.equal(t.radius,4);
  assert.deepEqual(g.profile2d.targetCircles[owner].center,t.center);
  const r=exact(t.radius)+exact(p.diameter)/2n+exact(p.allowance);
  const center=t.center.map((x,k)=>exact(x)-exact(g.origin.position[k]));
  for(const [j,q] of path.entries()){
   assert(q.every(Number.isFinite));
   const rounded=program(q,g.origin);
   const raw=sq(exact(q[0])-exact(t.center[0]))+sq(exact(q[1])-exact(t.center[1]));
   const grid=sq(rounded[0]-center[0])+sq(rounded[1]-center[1]);
   if(raw>maxRaw){
    maxRaw=raw;
    index=[i,j];
   }
   if(grid>maxGrid)maxGrid=grid;
   if(above(raw,r,literal)!==above(raw,r,effective)){
    rawChanged++;
    different.add([owner,exact(q[0]),exact(q[1])].join('/'));
   }
   if(above(raw,r,effective))rawAboveBoth++;
   if(above(grid,r,final))gridAbove++;
   points++;
  }
 }
 assert(rawChanged>0);
 assert.equal(rawAboveBoth,0);
 assert.equal(gridAbove,0);
 const excess=floorRadius(maxRaw)-5004n*magnitude/1000n;
 const gridAllowance=floorRadius(maxGrid)-5n*magnitude;
 rows.push({name,points,rawChanged,rawAboveBoth,gridAbove,index,excess21:String(excess),maxGridStock21:String(gridAllowance)});
}
assert.equal(rows.reduce((n,r)=>n+r.points,0),7064);
assert.equal(rows.reduce((n,r)=>n+r.rawChanged,0),2327);
assert.equal(different.size,179);
assert.equal(rows.find(r=>r.name==='continuous')?.excess21,'3365941');
assert(rows.every(r=>r.maxGridStock21==='4664108650116827554'));
console.log(JSON.stringify({differentXYByOwner:different.size,rows},null,2));
