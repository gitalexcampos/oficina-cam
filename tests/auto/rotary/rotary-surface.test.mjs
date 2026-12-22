import assert from 'node:assert/strict';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {reliefMesh} from '../../../src/images/heightmap.js';

const rad=Math.PI/180;
function frustum(length,radius,r2=radius,count=8){
 const triangles=[];
 function vertex(i,x,r){
  const a=i*2*Math.PI/count;
  return [x,radius+r*Math.sin(a),r*Math.cos(a)-radius];
 }
 for(let i=0;i<count;i++){
  const a=vertex(i,0,radius),b=vertex(i+1,0,radius);
  const c=vertex(i,length,r2),d=vertex(i+1,length,r2);
  triangles.push([...a,...b,...c],[...c,...b,...d],[0,radius,-radius,...a,...b],[length,radius,-radius,...c,...d]);
 }
 return {triangles,size:[length,2*radius,2*radius]};
}
const setup={mode:'model',strategy:'circular',diameter:18,length:10,offsetX:.75,offsetY:.35,offsetZ:-.4,
 angle:27,clearance:2,reverse:false,step:1.1,scallop:.12,tolerance:.06,depth:2,prepared:true};
function params(fields={},tool={}){
 return {operation:'parallel',tool:'ball',diameter:3,flute:12,rotaryFinish:{...setup,...fields},...tool};
}
const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify({a,b,tol}));
const between=(a,b,t)=>a+(b-a)*t;
const part=frustum(8,7,4.5);
const snapshot=structuredClone(part);

// Independent contact oracle. Inverse-transform a sphere centre to the
// original mesh and measure its Euclidean distance to each triangle by
// Voronoi regions, without axis projection, the path BVH or cutter offsets.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const d2=(p,v,t)=>dot(p,p)-2*t*dot(p,v)+t*t*dot(v,v);
function oracle(model){
 const triangles=model.triangles.map(t=>{
  const a=t.slice(0,3),b=t.slice(3,6),c=t.slice(6);
  return {a,b,c,ab:sub(b,a),ac:sub(c,a),bc:sub(c,b)};
 });
 function distance2(p,{a,b,c,ab,ac,bc}){
  const ap=sub(p,a),d1=dot(ab,ap),d2a=dot(ac,ap);
  if(d1<=0&&d2a<=0)return dot(ap,ap);
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return dot(bp,bp);
  const vc=d1*d4-d3*d2a;
  if(vc<=0&&d1>=0&&d3<=0)return d2(ap,ab,d1/(d1-d3));
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return dot(cp,cp);
  const vb=d5*d2a-d1*d6;
  if(vb<=0&&d2a>=0&&d6<=0)return d2(ap,ac,d2a/(d2a-d6));
  const va=d3*d6-d5*d4;
  if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0)return d2(bp,bc,(d4-d3)/(d4-d3+d5-d6));
  const k=1/(va+vb+vc),u=vb*k,v=vc*k;
  return (ap[0]-u*ab[0]-v*ac[0])**2+(ap[1]-u*ab[1]-v*ac[1])**2+(ap[2]-u*ab[2]-v*ac[2])**2;
 }
 return (x,a,h,c)=>{
  const [L,Y,Z]=model.size;
  const theta=(a-c.angle)*rad;
  const p=[x+L/2-c.offsetX,Y/2+c.offsetY+h*Math.sin(theta),-Z/2+c.offsetZ+h*Math.cos(theta)];
  let min=Infinity;
  for(const t of triangles)min=Math.min(min,distance2(p,t));
  return Math.sqrt(min);
 };
}
let verified=0,clearance=Infinity;
function verify(model,p,result){
 const {paths,stats}=result,dist=oracle(model),r=p.diameter/2,c=p.rotaryFinish;
 for(const path of paths){
  for(let i=0;i<path.length;i++){
   const a=path[i-1]??path[0],b=path[i];
   for(let k=i?1:6;k<=6;k++){
    const u=k/6,x=between(a[0],b[0],u),angle=between(a[1],b[1],u),z=between(a[2],b[2],u);
    const actual=dist(x,angle,z+r,c)-r;
    clearance=Math.min(clearance,actual);verified++;
    assert.ok(actual>=-1e-7,JSON.stringify({x,angle,z,actual}));
    if(k===6){
     // Any arbitrary over-lift on a smooth face would also fail this check.
     assert.ok(actual>=stats.margin-1e-7&&actual<=stats.margin+.0010001,JSON.stringify({x,angle,z,actual}));
    }
    if(k%3===0)for(const extra of [.35,1,2.5,4.5]){
     assert.ok(dist(x,angle,z+r+extra,c)>=r-1e-7,'shank interference');
    }
   }
  }
 }
}
for(const strategy of ['longitudinal','circular','spiral']){
 const p=params({strategy}),progress=[];
 const result=rotarySurfacePaths(part,p,f=>progress.push(f));
 const {stats,paths}=result;
 assert.equal(progress[0],0);assert.equal(progress.at(-1),1);
 assert.ok(progress.every((f,i)=>!i||f>=progress[i-1]));
 assert.equal(stats.passes,paths.length);
 assert.equal(stats.points,paths.reduce((s,v)=>s+v.length,0));
 assert.ok(stats.step<=setup.step&&stats.maxZ-stats.minZ>2.5);
 assert.equal(stats.checks,stats.points-stats.passes+stats.splits+stats.merged);
 assert.ok(paths.every(path=>path.every(([x,a,z])=>x>=-3.25&&x<=4.75&&z>0&&z<=9.05)));
 if(strategy==='circular'){
  for(const [i,v] of paths.entries()){
   assert.ok(v.every(([x])=>x===v[0][0]));
   close(v[0][1],i%2?180:-180);close(v.at(-1)[1],-v[0][1]);
   close(v.at(-1)[2],v[0][2],.001001);
  }
 }else if(strategy==='longitudinal'){
  assert.ok(paths.every(v=>v.every(([,a])=>a===v[0][1]&&a>=-180&&a<180)));
  assert.ok(paths.every((v,i)=>v[0][0]===(i%2?4.75:-3.25)&&v.at(-1)[0]===(i%2?-3.25:4.75)));
 }else{
  assert.equal(paths.length,1);
  const v=paths[0];close(v[0][1],0);close(v.at(-1)[1],stats.turns*360);
  close(v[0][0],-3.25);close(v.at(-1)[0],4.75);
  assert.ok(v.every(([x,a],i)=>!i||x>=v[i-1][0]&&a>v[i-1][1]));
  assert.ok(v.some(([x,a,z],i)=>i&&x!==v[i-1][0]&&a!==v[i-1][1]&&z!==v[i-1][2]));
 }
 verify(part,p,result);
 const mirrored=rotarySurfacePaths(part,params({strategy,reverse:true}));
 assert.deepEqual(mirrored.paths,paths,'reverse belongs exclusively to the machine post');
}
assert.deepEqual(part,snapshot);

// An interior shell and a narrower, occluded waist must not replace the
// exterior contact. The square corners also exercise adaptive subdivision.
const shell=frustum(8,7,7,4),inner=frustum(8,4,3,4);
const nested={size:shell.size,triangles:[...shell.triangles,...inner.triangles.map(t=>t.map((v,i)=>v+[0,3,-3][i%3]))]};
const centred=params({angle:0,offsetY:0,offsetZ:0,offsetX:0,strategy:'circular'});
const square=rotarySurfacePaths(shell,centred);
assert.deepEqual(rotarySurfacePaths(nested,centred).paths,square.paths);
assert.ok(square.stats.splits>0);
close(square.stats.minZ,7/Math.SQRT2+square.stats.margin,.012);
close(square.stats.maxZ,7+square.stats.margin,.001001);
verify(shell,centred,square);
const straight=rotarySurfacePaths(shell,params({...centred.rotaryFinish,strategy:'longitudinal'}));
assert.ok(straight.stats.merged>0&&straight.paths.every(path=>path.length===2));


// A raised ring narrower than the initial sample spacing, a vertical wall
// and a back-facing lip. The ball and shank still clear the original faces.
function shoulders(stations,count=12){
 const R=Math.max(...stations.map(([,r])=>r)),L=stations.at(-1)[0],triangles=[];
 for(let j=0;j<count;j++){
  function v(i,a){const [x,r]=stations[i],t=a*2*Math.PI/count;return [x,r*Math.sin(t)+R,r*Math.cos(t)-R];}
  for(let i=1;i<stations.length;i++){
   const a=v(i-1,j),b=v(i-1,j+1),c=v(i,j),d=v(i,j+1);
   triangles.push([...a,...b,...c],[...c,...b,...d]);
  }
  const last=stations.length-1;
  triangles.push([0,R,-R,...v(0,j),...v(0,j+1)],[L,R,-R,...v(last,j),...v(last,j+1)]);
 }
 return {size:[L,2*R,2*R],triangles};
}
const shoulder=shoulders([[0,3],[1.9,3],[1.9,7],[1.94,7],[1.94,3],[5,3],[4.6,6],[6,7],[6,4],[8,4]],8);
const shoulderParams=params({strategy:'longitudinal',angle:0,offsetY:0,offsetZ:0,offsetX:0,step:1.8,scallop:.3});
const ring=rotarySurfacePaths(shoulder,shoulderParams);
assert.ok(ring.stats.splits>0);
assert.ok(ring.paths[0].some(([x,,z])=>x<-1.9&&x>-2.3&&z>6.98));
verify(shoulder,shoulderParams,ring);

// Exercise the real image-import mesh, its skirt and its bottom fan. The
// same top surface with a different base must wrap to exactly the same paths.
function image(baseMM,mismatch){
 const n=17,alpha=new Uint8Array(n*n).fill(255);
 const tones=Uint8Array.from({length:n*n},(_,i)=>{
  const y=Math.floor(i/n);
  return mismatch&&y===n-1?0:Math.round(128+120*Math.cos(y*2*Math.PI/(n-1)));
 });
 return reliefMesh({width:n,height:n,alpha,tones},1.7,{widthMM:8,reliefMM:3,baseMM,samples:65,invert:false});
}
const relief=params({mode:'relief',angle:0,offsetY:0,offsetZ:0,depth:2});
const map=rotarySurfacePaths(image(1,false),relief);
assert.equal(map.stats.seamAdjusted,false);
assert.deepEqual(map.paths,rotarySurfacePaths(image(6,false),relief).paths);
assert.ok(map.stats.minZ>=6.98&&map.stats.minZ<7.08);
assert.ok(map.stats.maxZ>=8.99&&map.stats.maxZ<=9.05);
for(const path of map.paths){
 close(path[0][2],path.at(-1)[2],.00101);
 assert.ok(path[0][2]>8.99);
 const centre=path.reduce((a,b)=>Math.abs(a[1])<Math.abs(b[1])?a:b);
 assert.ok(centre[2]<7.09);
}
// The wrapped relief is constrained by exactly the same physical cutter
// radius and independent, asymmetric X planes as an imported mesh.
for(const strategy of ['circular','longitudinal','spiral']){
 const p=structuredClone(relief);
 p.rotaryFinish.strategy=strategy;
 p.rotarySides={left:2.1234,right:2.6554};
 const limited=rotarySurfacePaths(image(1,false),p);
 const xs=limited.paths.flatMap(row=>row.map(q=>q[0]));
 assert.equal(Math.min(...xs),-1.376);
 assert.equal(Math.max(...xs),.844);
 if(strategy==='spiral')assert.equal(limited.paths.length,1);
}
const seam=rotarySurfacePaths(image(1,true),relief);
assert.equal(seam.stats.seamAdjusted,true);
for(const path of seam.paths)close(path[0][2],path.at(-1)[2],.00101);
const shifted=rotarySurfacePaths(image(1,false),params({...relief.rotaryFinish,angle:180}));
assert.ok(shifted.paths[0][0][2]<7.09);
assert.throws(()=>rotarySurfacePaths(part,params({diameter:12})),/outside/);
assert.throws(()=>rotarySurfacePaths(part,params({length:8})),/outside/);
assert.throws(()=>rotarySurfacePaths(part,params({step:1e-6})),/large/);
assert.throws(()=>rotarySurfacePaths(part,params({tolerance:.001})),/precision/);
assert.throws(()=>rotarySurfacePaths(part,params({},{flute:2})),/cutting length/);
assert.throws(()=>rotarySurfacePaths(part,params({},{tool:'flat'})),/ball end/);
assert.throws(()=>rotarySurfacePaths(part,params({mode:'relief'})),/stock/);
assert.throws(()=>rotarySurfacePaths(image(1,false),params({...relief.rotaryFinish,depth:9})),/stock/);
assert.throws(()=>rotarySurfacePaths({...part,triangles:[part.triangles[0]]},centred),/radial surface/);
// A narrow off-axis projection at one end loses support for part of the
// turn. Only the unsupported end of the centre domain may be shortened.
{
 const shift=(m,x)=>m.triangles.map(t=>t.map((v,i)=>i%3?v:v+x));
 const tip={size:[30,6,6],triangles:[[0,5.9,-3,2.5,5.8,-3,2.5,6,-3],...shift(frustum(27.5,3),2.5)]};
 const split={size:tip.size,triangles:[...frustum(10,3).triangles,...shift(frustum(10,3),20)]};
 for(const strategy of ['longitudinal','circular','spiral']){
  const p=params({length:42,diameter:10,offsetX:0,offsetY:0,offsetZ:0,angle:0,strategy});
  const saved=structuredClone(p),res=rotarySurfacePaths(tip,p);
  assert.deepEqual(p,saved);
  assert.equal(res.stats.trimmedEnds.length,1);
  const [[left,start]]=res.stats.trimmedEnds;
  assert.equal(left,-15);assert(start>left&&start<=-12);
  assert(res.paths.every(row=>row.length>=2&&row.every(([x,a,z])=>x>=start&&z>0)));
  assert.equal(res.stats.minZ,Math.min(...res.paths.flat().map(q=>q[2])));
  if(strategy==='spiral')assert.equal(res.paths.length,1);
  assert.throws(()=>rotarySurfacePaths(split,p),/radial surface/);
  assert.throws(()=>rotarySurfacePaths(tip,{...p,flute:1.5}),/cutting length/);
 }
}
for(const lang of ['pt','en','es','de','it','fr','ru','tr']){
 assert.throws(()=>rotarySurfacePaths(part,params({step:0}),()=>{},lang),e=>e.message.length>24);
}
// Verify the actual nominal cusp at the midpoint of neighbouring paths.
// A tighter target must add passes even when the step cap does not change.
for(const strategy of ['longitudinal','circular','spiral']){
 const target=.018,R=7,r=1.5,stock=frustum(8,R,R,32);
 const options={strategy,diameter:2*R,step:2,angle:0,offsetX:0,offsetY:0,offsetZ:0};
 const coarse=rotarySurfacePaths(stock,params({...options,scallop:.09})).stats;
 const fine=rotarySurfacePaths(stock,params({...options,scallop:target})).stats;
 assert(fine.step<coarse.step);
 assert((strategy==='spiral'?fine.turns:fine.passes)>(strategy==='spiral'?coarse.turns:coarse.passes));
 const d=fine.step/2,theta=d/R;
 const cusp=strategy==='longitudinal'?
  (R+r)*Math.cos(theta)-Math.sqrt(r*r-((R+r)*Math.sin(theta))**2)-R:
  r-Math.sqrt(r*r-d*d);
 assert(cusp>0&&cusp<=target+1e-8,`${strategy} ${cusp}`);
}
console.log('Rotary surface contact OK', {verified,minClearanceMM:clearance});
