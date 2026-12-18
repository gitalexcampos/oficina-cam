import assert from 'node:assert/strict';
import {normalize,rotateModel,resolveOrigin,toWork} from '../../../src/cam/engine.js';
import {indexedDefaults,indexedEnvelope,indexedStockTop,sweptRadius,createIndexedGeometry} from '../../../src/cam/rotary/rotary-geometry.js';

const rad=Math.PI/180,close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,JSON.stringify({a,b,tol}));
// An asymmetric solid: the centre of its bounding box is not preserved by rotation.
const points=[[0,0,0],[34,1,3],[5,19,6],[9,5,12]];
const source=normalize([[0,2,1],[0,1,3],[1,2,3],[2,0,3]].map(face=>face.flatMap(i=>points[i])));
source.cadFaceRanges=[{id:'occt:0123456789abcdef',first:0,last:1}];
source.cadTessellationToleranceMM=.01;
const original=structuredClone(source);
const cfg={...indexedDefaults(source),length:64,width:58,height:48,offsetY:1.25,offsetZ:-2.5,clearance:5.37,fixtureRadius:28};
const vertices=m=>m.triangles.flatMap(t=>[t.slice(0,3),t.slice(3,6),t.slice(6,9)]);
const vertexList=vertices(source);
function spin(point,axis,angle){
 const p=point.slice(),i=(axis+1)%3,j=(axis+2)%3,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
 p[i]=point[i]*c-point[j]*s;
 p[j]=point[i]*s+point[j]*c;
 return p;
}
function expectedPositions(base,c,angle){
 // Rotate each original vertex separately, then translate the pivot to G54.
 // This does not use the planner's composed Euler angles or normalization.
 const initial=vertexList.map(v=>base.reduce((p,a,k)=>spin(p,k,a),v));
 const pivot=[0,c.offsetY,c.offsetZ].map((delta,k)=>{
  const all=initial.map(p=>p[k]);
  return (Math.max(...all)+Math.min(...all))/2+delta;
 });
 return initial.map(p=>spin(p.map((v,i)=>v-pivot[i]),0,c.reverse?-angle:angle));
}
const poses=[0,90,180,270,-90,37.123,-137.99,360,-360,0];
for(const rotation of [[0,0,0],[17,0,0],[26,31,-49],[-15,82,113],[47,0,90],[35,0,-90],[0,-90,0],[35,90,90],[360000,0,0],[-360000,0,0]]){
 for(const reverse of [false,true]){
  const c={...cfg,reverse},geo=createIndexedGeometry(source,rotation,c,rotateModel);
  const radius=Math.hypot(c.width,c.height)/2;
  assert.ok(geo.safety>=radius+c.clearance-1e-9&&geo.safety<radius+c.clearance+.001);
  for(const angle of poses){
   const pose=geo.pose(angle),m=pose.model,origin=resolveOrigin(m.size,pose.setup);
   assert.deepEqual(m.cadFaceRanges,source.cadFaceRanges);
   assert.equal(m.cadTessellationToleranceMM,source.cadTessellationToleranceMM);
   const expected=expectedPositions(rotation,c,angle);
   vertices(m).forEach((xyz,j)=>toWork(xyz,origin).forEach((v,i)=>close(v,expected[j][i])));
   // Corner projection, independent of the implementation's extent formula.
   const corners=[-1,1].flatMap(i=>[-1,1].map(j=>spin([0,i*c.width/2,j*c.height/2],0,reverse?-angle:angle)));
   const y=Math.max(...corners.map(p=>p[1])),z=Math.max(...corners.map(p=>p[2]));
   const frame=indexedEnvelope(c,angle);
   close(frame.y,y);close(frame.z,z);
   const setup=pose.setup;
   close(setup.top-origin.position[2],z);
   close(-m.size[2]-setup.bottomMargin-origin.position[2],-z);
   close(m.size[0]+2*setup.marginX,c.length);
   assert.ok(-setup.marginY-origin.position[1]<=-y+1e-7);
   assert.ok(m.size[1]+setup.marginY-origin.position[1]>=y-1e-7);
   const params=geo.parameters({operation:'parallel',rotaryAngle:angle,safe:1});
   assert.ok(params.safe>params.top);
   assert.ok(params.safe-origin.position[2]>=geo.safety-1e-8);
   assert.equal(geo.parameters({...params,safe:120}).safe,120);
   assert.equal(pose.safeZ,geo.safety);
   assert.equal(geo.pose(angle),pose,'cache only needs the active orientation');
  }
 }
}
assert.deepEqual(source,original,'indexing must never update the input mesh');

// Independent edge intersections for the rectangular stock profile.
for(const angle of [0,90,-90,180,45,12.345,126.123,-137.99,270,360]){
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([y,z])=>spin([0,y*cfg.width/2,z*cfg.height/2],0,angle));
 const half=Math.max(...corners.map(v=>v[1])),upper=indexedStockTop(cfg,angle);
 for(let i=-29;i<=29;i++){
  const y=i*half/30,candidates=[];
  corners.forEach(([,a,b],j)=>{
   const [,x,z]=corners[(j+1)%4];
   if(Math.abs(x-a)<1e-10)return;
   const t=(y-a)/(x-a);
   if(t>=-1e-10&&t<=1+1e-10)candidates.push(b+t*(z-b));
  });
  close(upper(y,-200),Math.max(...candidates));
 }
 assert.equal(upper(half+.02,-200),-200);
 assert.equal(upper(-half-.02,-200),-200);
}
const cylinder={...cfg,shape:'cylinder',width:50,height:50,fixtureRadius:55};
const cylGeometry=createIndexedGeometry(source,[0,0,0],cylinder,rotateModel);
close(cylGeometry.safety,55+cylinder.clearance);
for(const angle of poses){
 const top=indexedStockTop(cylinder,angle);
 close(top(0,-90),25);close(top(-15,-90),20);close(top(20,-90),15);
 assert.equal(top(25.1,-90),-90);
 const {model,setup}=cylGeometry.pose(angle);
 close(setup.top-setup.originZValue,25);
 close(setup.bottomMargin+model.size[2]+setup.originZValue,25);
}
const cube={...cfg,width:60,height:60,fixtureRadius:0,offsetY:0,offsetZ:0};
close(sweptRadius(cube),Math.hypot(30,30));
assert.ok(sweptRadius(cube)>30+5,'clearing only the face by 5 mm cannot safely clear a spinning corner');
const build=overrides=>createIndexedGeometry(source,[0,0,0],{...cfg,...overrides},rotateModel);
for(const patch of [{length:33.9},{width:18},{height:11},{offsetY:25},{offsetZ:-22},
 {shape:'cylinder',width:19,height:19,offsetY:0,offsetZ:0}])assert.throws(()=>build(patch),/outside/);
for(const patch of [{axis:'B'},{shape:'cylinder'},{clearance:0},{fixtureRadius:-1},{reverse:'yes'},
 {offsetY:NaN},{degreesPerMinute:0},{width:Infinity},{length:0}])assert.throws(()=>build(patch),/invalid/);
for(const extra of [{dxf:{}},{assemblyParts:[{id:'i1'}]}])
 assert.throws(()=>createIndexedGeometry({...source,...extra},[0,0,0],cfg,rotateModel),/single/);
const geom=build({});
assert.doesNotThrow(()=>geom.parameters({operation:'contours2d',areaMode:'cad-pocket',rotaryAngle:0}));
for(const a of [-360.001,360.001,45.0001,Infinity,'90',null,undefined,NaN])assert.throws(()=>geom.pose(a),/badAngle/);
for(const p of [{assemblyIds:['i1']},{operation:'trace'},{operation:'vcarve'},{operation:'photo'},
 {restMachining:true},{operation:'contours2d',contourHeight:'previous'},{areaMode:'dxf-profile'}])
 assert.throws(()=>geom.parameters({rotaryAngle:0,...p}),/unsupported/);
assert.throws(()=>geom.parameters({rotaryAngle:0},geom.pose(90)),/unsupported/);
console.log('PASS: indexed G54, arbitrary pre-alignment, angle signs, eccentric mounting, swept clearance and stock sections.');
