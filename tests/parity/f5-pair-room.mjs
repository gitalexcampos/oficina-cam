// @ts-check
// P24 2A. Measure the original vertices without constructing any new tool path.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {cases} from './f5/profile-extra.mjs';

execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const u=1n<<64n;
const square=x=>x*x;
const norm=([x,y])=>square(x)+square(y);
const offset=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const abs=x=>x<0n?-x:x;
function units(x){
 const v=x*Number(u);
 assert(Number.isInteger(v));
 return BigInt(v)*1000n;
}
const ceil=5004n*u;
const floor=5003n*u;
const neighbor=10003n*u/2n;
// Test a strict positive slack, never added to a permitted ceiling or removed from a floor.
// 2^-34 micrometres is a measurement threshold only.
const slack=u>>34n;
function minimum(center,start,end){
 const p=offset(start,center);
 const q=offset(end,center);
 const delta=offset(q,p);
 const t=-(p[0]*delta[0]+p[1]*delta[1]);
 const den=norm(delta);
 if(t<=0n)return [norm(p),1n];
 if(t>=den)return [norm(q),1n];
 return [norm(p)*den-t*t,den];
}
function min(a,b){
 return !a||a[0]*b[1]>b[0]*a[1]?b:a;
}
function difference([num,den],limit){
 // Reports only. All pass/fail comparisons are integer inequalities.
 const d=Math.sqrt(Number(num)/Number(den)/Number(u*u));
 return Number(num-den*limit*limit)/Number(den*u*u)/(d+Number(limit)/Number(u));
}
function inspect(row){
 const {origin,paths,pathArcs,profile2d}=row.expected;
 const {p,model}=row.input;
 const pair=model.dxf.segments.slice(-2);
 assert.deepEqual(pair.map(s=>({center:s.c,radius:s.r})),profile2d.targetCircles);
 assert.deepEqual([pair[0].r,pair[1].r,p.diameter,p.allowance],[4,4,2,0]);
 assert.deepEqual(origin.position,[0,0,0]);
 assert.deepEqual(origin.axes,[[1,0,0],[0,1,0],[0,0,1]]);
 assert.deepEqual(pathArcs,paths.map(()=>[]));
 const centers=pair.map(s=>s.c.map(units));
 const layers=p.profilePassMode==='multiple'?Math.ceil(3/p.depth):1;
 assert.equal(paths.length,4*layers);
 let excursions=0;
 let visits=0;
 let edges=0;
 let largest=0n;
 let cell=u;
 let own;
 let next;
 let decimal;
 let simulation;
 for(const [i,points] of paths.entries()){
  const index=Math.floor(i/(2*layers));
  const a=centers[index];
  const b=centers[1-index];
  let prev;
  for(const point of points){
   visits++;
   const xy=point.slice(0,2);
   const raw=xy.map(units);
   const grid=xy.map(v=>BigInt(v.toFixed(3).replace('.',''))*u);
   const binary=xy.map(v=>units(Number(v.toFixed(3))));
   const r2=norm(offset(raw,a));
   if(r2>ceil*ceil){
    excursions++;
    if(r2>largest)largest=r2;
    for(const d of offset(raw,grid)){
     const room=u/2n-abs(d);
     if(room<cell)cell=room;
    }
   }
   for(const q of [grid,binary])assert(offset(raw,q).every(v=>2n*abs(v)<=u));
   if(prev){
    edges++;
    own=min(own,minimum(a,prev.raw,raw));
    next=min(next,minimum(b,prev.raw,raw));
    decimal=min(decimal,minimum(b,prev.grid,grid));
    simulation=min(simulation,minimum(b,prev.binary,binary));
   }
   prev={raw,grid,binary};
  }
 }
 assert(own&&next&&decimal&&simulation);
 assert(largest>ceil*ceil);
 assert(largest-square(ceil)<2n*ceil*slack);
 assert(cell>slack);
 assert(own[0]>square(floor+slack)*own[1]);
 assert(next[0]>square(neighbor+slack)*next[1]);
 for(const [n,d] of [decimal,simulation])assert(n>=square(neighbor)*d);
 return {id:row.id,visits,edges,excursions,ceilingSatisfied:false,
  excessUm:difference([largest,1n],ceil),cellUm:Number(cell)/Number(u),
  floorSlackUm:difference(own,floor),neighborSlackUm:difference(next,neighbor),
  decimalSlackUm:difference(decimal,neighbor),binarySlackUm:difference(simulation,neighbor)};
}

const rows=cases();
const totals=[0,0,0];
for(const [name,count] of Object.entries({multiple:416,single:312,steep:227,directed:416,continuous:540,tabs:416})){
 const row=rows.find(r=>r.id==='profile-extra-'+name);
 assert(row);
 const record=inspect(row);
 assert.equal(record.excursions,count);
 totals[0]+=record.visits;
 totals[1]+=record.edges;
 totals[2]+=record.excursions;
 console.log(JSON.stringify(record));
}
assert.deepEqual(totals,[7064,7024,2327]);
