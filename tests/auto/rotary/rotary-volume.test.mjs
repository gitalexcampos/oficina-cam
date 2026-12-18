import assert from 'node:assert/strict';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {indexedEnvelope} from '../../../src/cam/rotary/rotary-geometry.js';
import {createStock,removeSweep} from '../../../src/simulation/simulation.js';

const blank={shape:'box',length:50,width:34,height:24,reverse:false};
const flat={tool:'flat',diameter:4,flute:45};
function cuttingField(c,angle,volume,{oy=0,oz=0,clip=false}={}){
 const {y:h,z:r}=indexedEnvelope(c,angle),m=Math.abs(oy);
 const origin=[c.length/2,h+oy,-r+oz];
 const p={...flat,operation:'face',marginX:0,marginY:m,resolution:.2,top:Math.max(0,oz),bottomMargin:Math.max(0,-oz)};
 const field=createStock({modelSize:[c.length,2*h,clip?1:2*r],p},{quality:volume.quality});
 volume.begin(angle,origin,field);
 return {origin,field};
}
function sweep(volume,group,x,y,z,cutter=flat){
 const {field,origin}=group;
 const point=[x+origin[0],y+origin[1],z+origin[2]];
 removeSweep(field,[point[0],point[1],field.top+2],point,cutter);
 return volume.apply(field);
}
const face=(v,g,z)=>sweep(v,g,0,0,z,{...flat,diameter:100});
const close=(actual,expected,tolerance=1e-7)=>assert(Math.abs(actual-expected)<=tolerance,actual+' != '+expected);
function occupied(v,x,y,z){
 return v.cells[Math.floor((x-v.x0)/v.dx)+v.nx*(Math.floor((y-v.y0)/v.dy)+v.ny*Math.floor((z-v.z0)/v.dz))];
}

// Successive 1 mm face cuts. Adjacent cuts intersect at the corners.
// Returning to an earlier angle cannot recreate or count any of those cells.
const v=createRotaryVolume(blank,'detail'),memory=v.cells;
assert.deepEqual([v.nx,v.ny,v.nz],[200,136,96]);
assert.equal(v.cells.length,200*136*96);
const stages=[[0,11,1700],[90,16,2850],[180,11,4500],[270,16,5600]];
for(const [angle,z,expected] of stages){
 const g=cuttingField(blank,angle,v),before=v.revision;
 v.dirty=null;
 assert.equal(v.apply(g.field),0);
 assert.equal(v.revision,before);
 assert.equal(v.dirty,null);
 assert(face(v,g,z)>0);
 close(v.removed,expected);
 assert.equal(v.revision,before+1);
 assert(v.dirty);
 assert.equal(v.dirty.x1,v.nx);
 assert.equal(v.dirty.x0,0);
 assert.equal(face(v,g,z),0);
 close(v.removed,expected);
 assert.equal(v.revision,before+1);
}
const final=v.cells.slice();
for(const a of [0,45,-45,13.777,90,180,195,-270,360]){
 const g=cuttingField(blank,a,v,{oy:1.25,oz:-1.5});
 assert.equal(v.apply(g.field),0);
 if(a===0||a===360)assert.equal(face(v,g,11),0);
}
assert.deepEqual(v.cells,final);
close(v.removed,5600);
v.reset();
assert.strictEqual(v.cells,memory);
assert(!v.cells.includes(0));
close(v.removed,0);
assert.deepEqual(v.dirty,{x0:0,y0:0,z0:0,x1:v.nx,y1:v.ny,z1:v.nz});

// A localized hole opened in the top then re-entered from the bottom.
// Neither projection hides or fills the blind hole behind the active face.
const top=cuttingField(blank,0,v);
v.dirty=null;
sweep(v,top,5,4,2);
assert.equal(occupied(v,5,4,4),0);
assert.equal(occupied(v,5,4,1),1);
assert.equal(occupied(v,7.5,4,4),1);
assert.equal(v.dirty.z1,v.nz);
assert(v.dirty.x0>v.nx/2&&v.dirty.y0>v.ny/2);
const initialCount=v.removed;
const bottom=cuttingField(blank,180,v);
assert.throws(()=>v.apply(top.field),/Stale/);
sweep(v,bottom,5,-4,-3);
close(v.removed,initialCount*24/10);
assert.equal(occupied(v,5,4,0),0);
assert.equal(occupied(v,5,-4,0),1);
assert.equal(v.dirty.z0,0);
assert.equal(v.dirty.z1,v.nz);
assert.equal(v.dirty.y0>v.ny/2,true);
const fullCount=v.removed;
const clipped=cuttingField(blank,180,v,{clip:true});
sweep(v,clipped,5,-4,-12);
close(v.removed,fullCount);
sweep(v,clipped,-5,4,-12);
close(v.removed,2*fullCount);
v.reset();
assert.throws(()=>v.apply(clipped.field),/Stale/);

// Compare against independent, continuous half-space clipping of every
// centre in the part's coordinate system, including the uncut cylinder.
for(const shape of ['box','cylinder'])for(const reverse of [true,false]){
 const c={shape,reverse,length:17,width:13,height:shape==='cylinder'?13:9};
 const s=createRotaryVolume(c,'standard');
 const {nx,ny,nz,dx,dy,dz,x0,y0,z0}=s;
 const expected=new Uint8Array(s.cells.length);
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){
  const y=y0+dy*(j+.5),z=z0+dz*(k+.5);
  if(shape==='box'||y*y+z*z<=c.width*c.width/4)
   expected.fill(1,(k*ny+j)*nx,(k*ny+j+1)*nx);
 }
 assert.deepEqual(s.cells,expected);
 const initial=s.cells.slice();
 let count=0;
 for(const [a,floor] of [[32.4,2.178],[-12.1,1.276],[105.6,1.765],[208.25,1.854]]){
  const g=cuttingField(c,a,s,{oy:-.5,oz:.9});
  face(s,g,floor);
  const rad=a*Math.PI/180*(reverse?-1:1);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){
   const y=y0+(j+.5)*dy,z=z0+(k+.5)*dz;
   if(y*Math.sin(rad)+z*Math.cos(rad)<=floor)continue;
   for(let i=0;i<nx;i++){
    const index=(k*ny+j)*nx+i;
    if(expected[index]){expected[index]=0;count++;}
   }
  }
  assert.deepEqual(s.cells,expected);
  close(s.removed,count*dx*dy*dz);
 }
 s.reset();assert.deepEqual(s.cells,initial);
}

// Oblique, eccentric and reverse: a non-symmetric cut must end up at the
// right physical Y/Z, and an incremental sweep must agree with a single update.
for(const reverse of [false,true]){
 const c={...blank,reverse},s=createRotaryVolume(c,'detail');
 const a=37.5,r=a*Math.PI/180*(reverse?-1:1);
 const q=cuttingField(c,a,s,{oy:2.06,oz:-1.44});
 const ball={...flat,tool:'ball'};
 for(const z of [10,5,2,-2])sweep(s,q,-6,-4,z,ball);
 const xyz=(x,y,z)=>[x,y*Math.cos(r)+z*Math.sin(r),z*Math.cos(r)-y*Math.sin(r)];
 assert.equal(occupied(s,...xyz(-6,-4,0)),0);
 assert.equal(occupied(s,...xyz(-6,-4,-3)),1);
 assert.equal(occupied(s,...xyz(-6,4,0)),1);
 const ref=s.cells.slice(),removed=s.removed;
 s.reset();sweep(s,cuttingField(c,a,s,{oy:2.06,oz:-1.44}),-6,-4,-2,ball);
 assert.deepEqual(s.cells,ref);close(s.removed,removed);
}
for(const [quality,limit] of [['standard',2],['detail',10],['finish',20]]){
 const sample=createRotaryVolume(blank,quality);
 for(const [angle,z,expected] of stages){
  face(sample,cuttingField(blank,angle,sample),z);
  close(sample.removed,expected);
 }
 const large=createRotaryVolume({...blank,length:8500,width:7600,height:8100},quality);
 assert(large.samplingLimited);
 assert(large.cells.byteLength<=limit*1024*1024);
}
assert.throws(()=>createRotaryVolume({...blank,length:0}));
assert.throws(()=>createRotaryVolume({...blank,shape:'cylinder'}));
assert.throws(()=>createRotaryVolume(blank,'other'));
assert.throws(()=>v.begin(0,[1000,1000,0],top.field),/Incomplete/);
console.log('PASS: indexed 3D volume, intersecting faces, opposite-side holes, angled half-spaces, cylinder, offsets, reverse, reset, memory and dirty bounds.');
