// @ts-check
// Read-only witness for P24 2B on the frozen JS. No search or path modification.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {toWork} from '../../src/cam/engine.js';
import {cases} from './f5/profile-extra.mjs';

execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
// One micrometre is U units. Multiplication by 2^64 is exact for these binary64 values.
const U=1n<<64n;
function raw(x){
 const scaled=x*Number(U);
 assert(Number.isInteger(scaled));
 return BigInt(scaled)*1000n;
}
const rounded=x=>BigInt(x.toFixed(3).replace('.',''))*U;
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
const det=(p,q)=>p[0]*q[1]-p[1]*q[0];
const norm=p=>dot(p,p);
const min=(a,b)=>a<b?a:b;
const max=(a,b)=>a>b?a:b;

// Values returned as squared distances in units^2, with a positive denominator.
function range(c,p,q){
 const w=sub(q,p);
 const d=sub(c,p);
 const n=norm(w);
 const s=dot(w,d);
 const a=norm(d);
 const b=norm(sub(c,q));
 const inside=s>0n&&s<n;
 return {
  low:inside?[det(w,d)**2n,n]:[min(a,b),1n],
  vertex:[min(a,b),1n],
  high:[max(a,b),1n]
 };
}
const near=([num,den])=>4n*num<(10003n*U)**2n*den;
// Conditional implication of shifting each endpoint by <= 0.5 µm per axis.
// Compare squared distance to (r ± sqrt(0.5))^2, isolating the radical first.
function outside([num,den],r,upper,grid){
 const base=den*U*U;
 const diff=(upper?1n:-1n)*(2n*num-(2n*r*r+(grid?1n:0n))*base);
 return diff>0n&&(!grid||diff*diff>8n*r*r*base*base);
}
const under=(value,grid)=>outside(value,5003n,false,grid);
const over=(value,grid)=>outside(value,5004n,true,grid);

// Use a half-open ray in the AB direction, to count a shared vertex only once.
// These fixtures exclude collinear edges, null segments and contact with a center.
function crossing(a,b,p,q){
 const v=sub(b,a);
 const x=det(v,sub(p,a));
 const y=det(v,sub(q,a));
 assert(x!==0n||y!==0n);
 if((x>0n)===(y>0n))return null;
 const sign=y>x?1n:-1n;
 const den=(y-x)*sign;
 const at=p.map((n,i)=>(n*y-q[i]*x)*sign-a[i]*den);
 const along=dot(at,v);
 assert(along!==0n&&along!==den*norm(v));
 return {sign:Number(sign),a:along>0n,b:along>den*norm(v),distance:[norm(at),den*den]};
}

function testOracle(){
 const a=[0n,0n];
 const b=[20011n*U/2n,0n];
 const p=[5002n*U,-55n*U];
 const q=[5003n*U,90n*U];
 const r=range(a,p,q);
 const hit=crossing(a,b,p,q);
 assert(hit&&hit.a&&!hit.b);
 assert(!under(hit.distance,true)&&!over(hit.distance,true));
 assert(!under(r.vertex,true)&&!over(r.high,true));
 assert(!near(range(b,p,q).low));
 assert(under(r.low,true));
 assert.deepEqual(r.low,[(725345n*U*U)**2n,21026n*U*U]);
 const vertical=[[5003n*U,-U],[5003n*U,U]];
 const ok=range(a,vertical[0],vertical[1]);
 assert(!under(ok.low,false)&&!over(ok.high,false));
 assert(!near(range(b,vertical[0],vertical[1]).low));
 assert(!near([(10003n*U)**2n,4n]));
 assert(near([(10003n*U-1n)**2n,4n]));
 assert(!over([(5004n*U)**2n,1n],false));
 assert(over([(5004n*U+1n)**2n,1n],false));
 assert(over([(5005n*U)**2n,1n],true));
 assert(!over([(5004n*U+U/2n)**2n,1n],true));
}
testOracle();

function examine(row,mode){
 const grid=mode!=='raw';
 const {model,p}=row.input;
 const {profile2d,origin,paths,pathArcs}=row.expected;
 const circles=model.dxf.segments.slice(-2);
 assert.deepEqual(circles.map(c=>({center:c.c,radius:c.r})),profile2d.targetCircles);
 assert.deepEqual([circles[0].r,circles[1].r,p.diameter,p.allowance],[4,4,2,0]);
 assert.deepEqual(origin.position,[0,0,0]);
 assert.deepEqual(origin.axes,[[1,0,0],[0,1,0],[0,0,1]]);
 assert.equal(paths.length,8);
 assert.deepEqual(pathArcs,paths.map(()=>[]));
 const centers=circles.map(c=>c.c.map(raw));
 const stats={edges:0,crossings:0,ownLow:0,ownHigh:0,neighbor:0,hidden:0};
 let least;
 let witness;
 for(const [i,points] of paths.entries()){
  const [a,b]=i<4?centers:[centers[1],centers[0]];
  const line=points.map(pt=>{
   assert.deepEqual(toWork(pt,origin),pt);
   const exact=pt.slice(0,2).map(raw);
   const g=pt.slice(0,2).map(rounded);
   assert(sub(exact,g).every(n=>2n*n>=-U&&2n*n<=U));
   if(!grid)return exact;
   if(mode==='decimal')return g;
   const binary=pt.slice(0,2).map(x=>raw(Number(x.toFixed(3))));
   assert(sub(exact,binary).every(n=>2n*n>=-U&&2n*n<=U));
   return binary;
  });
  assert.deepEqual(line[0],line.at(-1));
  let wa=0;
  let wb=0;
  for(let j=1;j<line.length;j++){
   const start=line[j-1];
   const end=line[j];
   assert.notDeepEqual(start,end);
   const hit=crossing(a,b,start,end);
   if(hit?.a)wa+=hit.sign;
   if(hit?.b)wb+=hit.sign;
   if(hit?.a&&!hit.b)stats.crossings++;
   const own=range(a,start,end);
   const other=range(b,start,end);
   stats.edges++;
   if(under(own.low,grid))stats.ownLow++;
   if(over(own.high,grid))stats.ownHigh++;
   const [n,d]=other.low;
   if(!least||n*least[1]<d*least[0]){
    least=[n,d];
    witness=[i,j-1,j];
   }
   if(near(other.low)){
    stats.neighbor++;
    if(!near(other.vertex))stats.hidden++;
   }
  }
  assert.equal(wa,1);
  assert.equal(wb,0);
 }
 assert(least);
 const [n,d]=least;
 const scale=d*U*U;
 // Only format the difference after all decisions. Rationalize to avoid cancellation.
 const dist=Math.sqrt(Number(n)/Number(scale));
 const delta=Number(4n*n-10003n**2n*scale)/Number(4n*scale)/(dist+5001.5);
 return {stats,witness,deltaUm:delta};
}
// [raw edges above literal own ceiling, neighbor failures raw/rounded,
//  failures invisible to endpoint checks raw/rounded]. Repeated visits count.
const expected={
 boundary:[652,0,8,0,0],
 'diagonal-above':[680,16,0,0,0],
 'oblique-above':[688,8,4,8,4],
 'y-axis':[620,8,4,8,4]
};
const rows=cases();
for(const [name,counts] of Object.entries(expected)){
 const row=rows.find(r=>r.id==='profile-extra-'+name);
 assert(row);
 const source=examine(row,'raw');
 const decimal=examine(row,'decimal');
 const simulation=examine(row,'binary');
 assert.deepEqual(simulation.stats,decimal.stats);
 const [ownHigh,rawFails,gridFails,hiddenRaw,hiddenGrid]=counts;
 const reference={edges:1264,crossings:8,ownLow:0,ownHigh,neighbor:rawFails,hidden:hiddenRaw};
 assert.deepEqual(source.stats,reference);
 assert.deepEqual(decimal.stats,{...reference,ownHigh:0,neighbor:gridFails,hidden:hiddenGrid});
 console.log(JSON.stringify({name,source,decimal,simulation}));
}
