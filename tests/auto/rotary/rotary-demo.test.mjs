import assert from 'node:assert/strict';
import {rotaryDemoModel,indexedDefaults,createIndexedGeometry} from '../../../src/cam/rotary/rotary-geometry.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import {applyRotaryRest} from '../../../src/cam/rotary/rotary-rest.js';

const model=rotaryDemoModel(),{triangles}=model;
assert.deepEqual(model.size,[80,36,36]);
assert.ok(triangles.length>1000&&triangles.length<5000);
const verts=new Map(),edges=new Map(),rings=new Map(),caps=[0,0];
let r2=0;
function vertex(p){
 const key=p.join(',');
 if(!verts.has(key)){
  verts.set(key,verts.size);
  const [x,y,z]=p;
  if(!rings.has(x))rings.set(x,[]);
  rings.get(x).push([y-18,z+18]);
  r2=Math.max(r2,(y-18)**2+(z+18)**2);
 }
 return verts.get(key);
}
const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
for(const t of triangles){
 assert.ok(t.length===9&&t.every(Number.isFinite));
 const a=t.slice(0,3),b=t.slice(3,6),c=t.slice(6);
 const ids=[a,b,c].map(vertex);
 for(let k=0;k<3;k++){
  const u=ids[k],v=ids[(k+1)%3],key=Math.min(u,v)+'/'+Math.max(u,v);
  if(!edges.has(key))edges.set(key,[]);
  edges.get(key).push(u<v?1:-1);
  min[k]=Math.min(min[k],a[k],b[k],c[k]);max[k]=Math.max(max[k],a[k],b[k],c[k]);
 }
 const [x,y,z]=b.map((v,i)=>v-a[i]),[X,Y,Z]=c.map((v,i)=>v-a[i]);
 const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
 if(a[0]===b[0]&&b[0]===c[0]){
  assert.ok(a[0]===0||a[0]===80);
  assert.ok(a[0]?nx>0:nx<0,'each end cap faces away from the grip');
  caps[Number(a[0]>0)]++;
 }else{
  // The radial dot product is affine on each triangle. Testing all three
  // corners proves the entire facet faces outward, without radial undercuts.
  for(const p of [a,b,c])assert.ok(ny*(p[1]-18)+nz*(p[2]+18)>0);
 }
}
assert.deepEqual(min,[0,0,-36]);assert.deepEqual(max,[80,36,0]);
assert.equal(Math.ceil(Math.sqrt(r2)*2000)/1000,36);
assert.ok(caps[0]>0&&caps[0]===caps[1]);
for(const pair of edges.values())assert.ok(pair.length===2&&pair[0]===-pair[1],'closed edge with opposite winding');
assert.equal(verts.size-edges.size+triangles.length,2,'no through holes');
function flutesAt(x){
 const section=rings.get(x).map(([y,z])=>[Math.hypot(y,z),(Math.atan2(z,y)+2*Math.PI)%(2*Math.PI)]);
 const outer=Math.max(...section.map(p=>p[0])),inner=Math.min(...section.map(p=>p[0]));
 assert.ok(outer-inner>1.8&&outer-inner<1.9);
 const valleys=section.filter(p=>Math.abs(p[0]-inner)<1e-7);
 assert.equal(valleys.length,6);
 return Math.min(...valleys.map(p=>p[1]));
}
const twist=flutesAt(55.5)-flutesAt(24.5);
assert.ok(twist>.25&&twist<.4,'gentle twist between the ends of the fluted region');
const indexed=createIndexedGeometry(model,[0,0,0],{...indexedDefaults(model),shape:'cylinder'},rotateModel);
assert.equal(indexed.radius,18);
for(const angle of [0,23,90,180])assert.deepEqual(indexed.pose(angle).model.size.slice(0,1),[80]);

// Use the editor defaults for machining a 40 mm blank. The finishing cut
// must be accepted on the actual stock left by the first spiral.
const stock={mode:'model',strategy:'spiral',diameter:40,length:110,offsetX:0,offsetY:0,offsetZ:0,
 angle:0,clearance:5,reverse:false,scallop:.025,tolerance:.04,depth:1,prepared:false,stepDown:1.5,restLimit:2.5};
function cut(roughing,previous){
 const p={operation:'parallel',tool:roughing?'flat':'ball',diameter:4,flute:roughing?15:12,
  rotaryFinish:{...stock,step:roughing?3:.6,allowance:roughing?.6:.2,roughing,useRest:!roughing}};
 const raw=rotarySurfacePaths(model,p);
 const result=applyRotaryRest({...raw,p},previous);
 assert.equal(result.stats.strategy,'spiral');assert.ok(result.paths.length>0);
 for(const path of result.paths)for(const point of path)assert.ok(point.every(Number.isFinite));
 return {...result,p,modelSize:model.size,rotaryId:roughing?'rough':'finish'};
}
const rough=cut(true,[]),finish=cut(false,[rough]);
assert.ok(rough.stats.layers>1);
assert.ok(finish.stats.restMaxMM>0&&finish.stats.restMaxMM<=stock.restLimit);
assert.ok(finish.stats.minZ<rough.stats.minZ);
assert.deepEqual(model,rotaryDemoModel(),'the demo does not retain work from a previous job');
console.log('Closed rotary handle, outward normals, indexed poses and two spiral cuts OK.',triangles.length,'faces, remaining stock',finish.stats.restMaxMM,'mm');
