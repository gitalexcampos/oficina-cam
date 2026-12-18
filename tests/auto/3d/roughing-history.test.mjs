import assert from 'node:assert/strict';
import {heightGrid} from '../../../src/cam/engine.js';
import {createEngagementRoughing} from '../../../src/cam/adaptive/adaptive-3d-load.js';

// A fan of wide bottom triangles is common in closed STL models. Only
// horizontal facets at the exact initial floor can skip cell clipping.
const size=[12,10,5],bottom=[0,0,-5,12,0,-5,0,10,-5];
const near=[0,0,-5,12,0,-5,0,10,-5+1e-12];
const wall=[1,1,-4,5,6,-4,5,6,-2],grid=triangles=>heightGrid({size,triangles},.5);
assert.deepEqual(grid([bottom]),grid([]));
assert.deepEqual(grid([bottom,near,wall,bottom]),grid([near,wall]));
assert.ok(grid([near]).cells[0]>-5);
assert.equal(Math.max(...grid([wall]).cells),-2);
const wide={size:[450,400,1],triangles:Array(101).fill([0,0,-1,450,0,-1,0,400,-1])};
assert.throws(()=>heightGrid(wide,1),/STL muito complexo/);
assert.throws(()=>heightGrid(wide,.9),/Malha muito grande/);

const n=24,area=n*n;
const job=()=>createEngagementRoughing({
 p:{diameter:4,allowance:.2,adaptiveLoad:1.2,adaptiveFineStep:.5,adaptiveMotion:'continuous',
  adaptiveHelixDiameter:3,adaptiveRampAngle:2,feed:800,plunge:100,safe:5,meshMode:'adaptive',meshTolerance:.1},
 top:0,origin:{position:[0,0,0]},bounds:{min:[0,0],max:[12,12]},mainCount:3,
 grid:{x0:0,y0:0,nx:n,ny:n,h:.5,stockCell:new Uint8Array(area).fill(1)},
 append:()=>{},addSweep:()=>0
});
const plane=(z,kind='main')=>({level:{z,kind},components:[{seed:[6,6]}],
 reach:new Float64Array(area),clearance:()=>6,safeModel:([a,b])=>
 [a,b].every(pt=>pt.every(x=>Number.isFinite(x))&&pt[0]>=2.21&&pt[0]<=9.79&&pt[1]>=2.21&&pt[1]<=9.79)});

// A previous plane can have exhausted its own rejection budget. A new
// descending plane still needs to prove every cut, keeping cumulative stats.
{
 const control=job(),deep=job();
 deep.stats.rejected=250000;
 const a=control.planLevel(plane(-1)),b=deep.planLevel(plane(-1));
 assert.ok(control.stats.rejected>0&&control.stats.cuts>0);
 assert.deepEqual(a,b);
 assert.deepEqual(deep.stats,{...control.stats,rejected:250000+control.stats.rejected});
 assert.deepEqual(deep.planLevel(plane(-.5,'fine')),control.planLevel(plane(-.5,'fine')));
}
// Simulate 250,000 failed attempts in the current cycle. The next failure
// must still stop this cycle without accepting an unproven move.
{
 const limited=job(),level=plane(-1),safe=level.safeModel;
 let started=false;
 level.safeModel=row=>{
  if(!started){started=true;limited.stats.rejected=250000;}
  return safe(row);
 };
 assert.throws(()=>limited.planLevel(level),/limite de cálculo/);
 assert.equal(limited.stats.rejected,250001);
}

// Reuse only the exact accepted prefix. A different sweep invalidates all
// following answers, including answers in previously allocated later pages.
{
 const planner=job(),start=[0,0],end=[1,1];
 const memo=()=>planner.hybridMemo({accept(){},acceptInset(){}});
 const first=memo();
 for(let i=0;i<100000;i++)first.cut(start,[i,0]).ok=!!(i%2);
 assert.equal(first.cut(start,end),null);
 const replay=memo();
 for(let i=0;i<100000;i++)assert.equal(replay.cut(start,[i,0]).ok,!!(i%2));
 const changed=memo();
 for(let i=0;i<2048;i++)assert.equal(changed.cut(start,[i,0]).ok,!!(i%2));
 assert.equal(changed.cut([-0,0],[2048,0]).ok,undefined);
 assert.equal(changed.cut(start,[2049,0]).ok,undefined);
 const swapped=memo();
 for(let i=0;i<2047;i++)swapped.cut(start,[i,0]);
 assert.equal(swapped.corner(start,end,.02).clear,undefined);
 swapped.front(start,1,true).ranks='cached';
 const alternate=memo();
 for(let i=0;i<2047;i++)alternate.cut(start,[i,0]);
 alternate.corner(start,end,.02);
 assert.equal(alternate.front(start,1,false).ranks,undefined);
}
console.log('PASS: grid floor, per-cycle rejection guard, step-ups and paged stock history.');
