// @ts-check
// Local arithmetic and frozen JS only. No candidate, postprocessor or machine output.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cases as pairs} from './f5/profile-extra.mjs';
import {generate,toWork} from '../../src/cam/engine.js';

execFileSync('git',['diff','--quiet','fe9df17bdc9875d3366f924650b79fb10d4da0c5','--','src']);
const data=readFileSync('artifacts/131/p31-reference-9c409485/reference.json');
assert.equal(createHash('sha256').update(data).digest('hex'),'36ed5bd71a47154824a27d4f35ec95f149e6b5ab8f3689e313cfd691001099e7');
const cases=JSON.parse(data.toString('utf8'));
const sample=cases.find(row=>row.id==='surface-rough-x+flat').input.request;
const grid=x=>Number(x.toFixed(3).replace('.',''));
const observations=[];
for(const axis of ['x+','x-','y+','y-']){
 const direction=axis[0];
 const across=direction==='x'?1:0;
 const sign=axis.endsWith('+')?1:-1;
 for(const originY of [.0625-2**-57,.0625,.0625+2**-56]){
  const y=.125;
  const z=-.2;
  const model={size:[1,y,-z],triangles:[[0,0,z,1,0,z,1,y,z],[0,0,z,1,y,z,0,y,z]]};
  const p={...sample.p,originX:0,originY,originZValue:0,direction,originAxis:axis,allowance:0,marginX:0,marginY:0,
   top:0,safe:2,meshMode:'adaptive',meshTolerance:.1,step:y,depth:1,pathControl:'continuous'};
  const {paths,origin}=generate(model,p);
  const cross=paths.map(row=>row.map(point=>grid(toWork(point,origin)[across])));
  const expected=[0,y].map(v=>sign*Math.round((v-originY)*1000));
  const swapped=[0,y].map(v=>Math.round(sign*(v-originY)*1000));
  assert.deepEqual(cross,expected.map(n=>[n,n]));
  observations.push({axis,originY,expected,swapped});
 }
}
assert.equal(observations.length,12);
assert.equal(observations.filter(o=>o.expected.some((v,i)=>v!==o.swapped[i])).length,4);

let ties=0;
let checks=0;
let deviations=0;
for(const {input:{request:{model,p}},expected:{paths,origin}} of cases){
 const main=(p.direction==='x')!==p.originAxis.startsWith('y')?0:1;
 const side=1-main;
 const margins=[p.marginX,p.marginY];
 const span=model.size[side]+2*margins[side];
 const per=Math.ceil(span/p.step)+1;
 assert.equal(paths.length,per*4);
 const axes=origin.axes;
 for(const [i,path] of paths.entries()){
  const j=i%per;
  for(const k of [0,1]){
   const point=k===0?path[0]:path.at(-1);
   const actual=toWork(point,origin).map(grid);
   for(const axis of [side,main]){
    const local=axis===side?-margins[side]+span*j/(per-1):(j+k)%2?model.size[axis]+margins[axis]:-margins[axis];
    const index=axes.findIndex(v=>v[axis]!==0);
    const sign=axes[index][axis];
    assert.equal(Math.abs(sign),1);
    const raw=(local-origin.position[axis])*1000;
    const expected=sign*Math.round(raw);
    assert.equal(actual[index],expected);
    checks++;
    if(raw-Math.floor(raw)===.5)ties++;
    if(Math.round(sign*raw)!==expected)deviations++;
   }
  }
 }
}
assert.equal(checks,3552);
assert.deepEqual([ties,deviations],[96,48]);
console.log(JSON.stringify({observations,checks,ties,deviations}));

// B22. Compare the squared distance of the binary64 DXF centers to the exact decimal 10.0045 mm.
const unit=1n<<72n;
function exact(mm){
 const n=mm*Number(unit);
 assert(Number.isInteger(n));
 return BigInt(n);
}
const sizes={};
for(const {id,input} of pairs()){
 const name=id.slice('profile-extra-'.length);
 if(!['boundary','diagonal-above','oblique-above','y-axis'].includes(name))continue;
 const [a,b]=input.model.dxf.segments.slice(-2);
 assert.deepEqual([a.r,b.r,input.p.diameter,input.p.allowance],[4,4,2,0]);
 const dx=exact(a.c[0])-exact(b.c[0]);
 const dy=exact(a.c[1])-exact(b.c[1]);
 const delta=(dx**2n+dy**2n)*10000n**2n-(100045n*unit)**2n;
 sizes[name]=delta<0n?'below':delta>0n?'above':'equal';
}
assert.deepEqual(sizes,{boundary:'above','diagonal-above':'above','oblique-above':'below','y-axis':'above'});

// For the one-tab case, the center of a radius-1 cutter crossing AB at both margins
// lies strictly inside B's support strip even on the line itself. Fixed Z cannot save it.
const a=exact(20.0006);
const b=exact(30.0062);
const base=10000n;
const left=a*base+50030n*unit;
const right=b*base-50015n*unit;
const inner=b*base-40000n*unit;
const outer=b*base-60200n*unit;
assert(outer<left&&left<=right&&right<inner);

// Predicate-only test of gentle() in the later scratch source. The two endpoints are synthetic.
function roundedDrop(angle,start,end){
 const slope=Math.tan(angle*Math.PI/180);
 const degree=.017455064928217585;
 const [a,b]=[start,end].map(point=>point.map(grid));
 const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
 const drop=a[2]-b[2];
 const cap=Math.max(slope*length+1,(slope+degree)/(1-slope*degree)*length);
 const rawLength=Math.hypot(start[0]-end[0],start[1]-end[1]);
 assert(start[2]-end[2]<=slope*rawLength);
 return {length,drop,cap,acceptedByScalarTest:length>0&&drop<=cap};
}
const veto=roundedDrop(40,[19.904676016,25.001802157,-19.640488288],[19.906209564,25.00180136,-19.641772152]);
const synthetic=roundedDrop(5,[0,0,-1.00048],[.001,0,-1.00052]);
assert.deepEqual([veto.length,veto.drop,veto.acceptedByScalarTest],[1,2,false]);
assert.deepEqual([synthetic.length,synthetic.drop,synthetic.acceptedByScalarTest],[1,1,true]);
console.log(JSON.stringify({sizes,veto,synthetic}));
