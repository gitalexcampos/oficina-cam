import assert from 'node:assert/strict';
import {requiresToolChange,validateControllerProgram} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';

const kit={...guards,...collisions,sweptRadius},engine={requiresToolChange,createFixtureCollisionQuery};
const axis={side:'x-',maxFeed:650,acceleration:82,minAngle:-180,maxAngle:250};
const machine={...defaultMachineProfile(),rotaryA:axis,toolChangeSeconds:25,
 axes:{x:{maxFeed:350,acceleration:45},z:{maxFeed:85,acceleration:12}}};
const continuous={...machine,rotaryA:{...axis,continuous:true}};
const setup={mode:'model',strategy:'longitudinal',diameter:40,length:60,offsetX:2,offsetY:1,offsetZ:-1,angle:5,
 clearance:3,reverse:false,step:.4,scallop:.02,tolerance:.03,depth:1,prepared:true};
const parameter={tool:'ball',diameter:2,operation:'parallel',flute:10,reach:14,shankDiameter:2,
 feed:920,plunge:35,rpm:13000,top:6,safe:11};
const paths=[
 [[-24.0012,-23,19.75001],[-10,-12.123456,19.5],[0,-12.123456,16.312],[0,-12.123456,17.313],[24,10,18]],
 [[23,20,20.003],[0,40,19.50113],[-12,50,17]]
];
function op(points=paths,c={},p={},toolNumber=3){
 const parameters={...parameter,...p,rotaryFinish:{...setup,...c}};
 return {name:'Surface (1)\nM30',toolNumber,parameters,result:{p:parameters,paths:points,modelSize:[53,34,34]}};
}
const build=(entries=[op()],m=machine,lang='en')=>createCylindricalProgram(entries,m,kit,engine,lang);
const near=(x,y)=>assert(Math.abs(x-y)<1e-7, x+' != '+y);
const cuts=plan=>plan.moves.filter(m=>m.kind==='cut');

// Independently replay every emitted block including G94/G93 transitions.
// Interpolation peak rates and ramps must fit the X, A, Z and plunge limits.
function replay(plan,m){
 const lines=[...plan.lines()],moves=plan.moves.filter(m=>m.kind!=='dwell');
 assert(lines.every(l=>l.length<=79&&/^[ -~]+$/.test(l)));
 assert(lines.some(l=>l.includes('PRE-ROUGHED')));
 assert.deepEqual(lines.slice(-3),['G94','M5','M30']);
 let mode=94,last=[0,0,plan.safeZ,0],idx=0;
 for(const l of lines){
  if(/^G9[34]$/.test(l))mode=Number(l.slice(1));
  if(l.includes(' M6'))assert.equal(last[2],plan.safeZ);
  if(!/^G[01] /.test(l))continue;
  const v=Object.fromEntries([...l.matchAll(/([XYZAF])(-?[\d.]+)/g)].map(([,k,w])=>[k,+w]));
  const next=['X','Y','Z','A'].map((k,j)=>v[k]??last[j]);
  if(next.every((w,j)=>w===last[j]))continue;
  const move=moves[idx++];
  assert.deepEqual(last,move.a);assert.deepEqual(next,move.b);
  assert.equal(mode,move.kind==='cut'?93:94);
  if(l.startsWith('G1 '))assert.equal(v.F,move.feed);
  if(mode===93){
   assert.match(l,/^G1 X-?[\d.]+ Z[\d.]+ A-?[\d.]+ F[\d.]+$/);
   const [dx,,dz,da]=next.map((w,j)=>Math.abs(w-last[j]));
   const p=plan.operations[move.operationIndex].result.p;
   const d=move.end-move.start,r=move.rampSeconds;
   assert(r>0&&r<=d/2+1e-8);
   near(d,60/v.F);
   const peak=60/(d-r),accel=1/((d-r)*r);
   const allowed=next[2]<last[2]?Math.min(p.plunge,m.axes.z.maxFeed):m.axes.z.maxFeed;
   assert(dx*peak<=m.axes.x.maxFeed+1e-6);
   assert(dz*peak<=allowed+1e-6);
   assert(da*peak<=m.rotaryA.maxFeed+1e-6);
   assert(Math.hypot(dx,dz,da*Math.PI/180*plan.config.width/2)*peak<=p.feed+1e-6);
   assert(dx*accel<=m.axes.x.acceleration+1e-6);
   assert(dz*accel<=m.axes.z.acceleration+1e-6);
   assert(da*accel<=m.rotaryA.acceleration+1e-6);
  }else if(last[3]!==next[3]||last[0]!==next[0]){
   assert.equal(last[2],plan.safeZ);assert.equal(next[2],plan.safeZ);
  }
  last=next;
 }
 assert.equal(idx,moves.length);assert.equal(last[2],plan.safeZ);
}
const basic=build();
assert(basic.rotaryFinish&&basic.cylindrical);
assert.equal(basic.safeZ,25);
assert.equal(basic.moves.filter(m=>m.kind==='plunge').length,2);
assert.deepEqual(cuts(basic)[0].a,[-24.001,0,19.751,-23]);
assert.deepEqual(cuts(basic)[0].b,[-10,0,19.5,-12.12346]);
assert.equal(cuts(basic).length,6);
replay(basic,machine);
const profile=op(paths,{mode:'relief',reverse:true,offsetY:0,offsetZ:0});
const back=build([profile]);replay(back,machine);
assert.equal(cuts(back)[0].a[3],23);
assert.equal(cuts(back)[0].b[3],12.12346);
const second=op([[[5,-150,19],[5,90,15],[5,210,17]]],{strategy:'circular'},{diameter:4,safe:15},7);
const both=build([op(),second]);
assert.equal(both.toolChanges,1);
assert.equal(both.safeZ,29);
assert(both.moves.some(m=>m.kind==='dwell'&&m.end-m.start===25));
replay(both,machine);
const helix=op([Array.from({length:81},(_,i)=>[-22+.5*i,45*i,16+Math.sin(i/4)])],{strategy:'spiral'});
const spiral=build([helix],continuous);replay(spiral,continuous);
// Index, feed, reversal, axial/rotary acceleration, tip depth, full turns
// and every G93 duration must survive MASSO export. No dwell may break a cut.
for(const [entry,profile] of [[op(),machine],[helix,continuous],[op(paths,{reverse:true}),machine]]){
 const plan=createCylindricalProgram([entry],profile,kit,{...engine,getPostProcessor,postRotaryLines,validateControllerProgram},'en','masso');
 replay(plan,profile);
 const nc=[...plan.lines()];
 assert.ok(nc.includes('G4 P3000'));
 let inverse=false;
 for(const l of nc){
  if(l==='G93'){inverse=true;continue;}
  if(l==='G94')inverse=false;
  if(inverse)assert.match(l,/^G1 X.* Z.* A.* F[\d.]+$/);
 }
 const cutsByUnit=lines=>lines.filter(l=>/^G1 X.* Z.* A.* F/.test(l));
 const metric=cutsByUnit(nc),inch=cutsByUnit([...plan.lines({outputUnit:'in'})]);
 assert.ok(metric.length);
 assert.equal(metric.length,inch.length);
 for(const [i,l] of metric.entries()){
  const [x,z,a,f]=l.split(' ').slice(1),[ix,iz,ia,ifn]=inch[i].split(' ').slice(1);
  assert.equal(a,ia);assert.equal(f,ifn);
  for(const [mm,imperial] of [[x,ix],[z,iz]])assert.ok(Math.abs(Number(mm.slice(1))-Number(imperial.slice(1))*25.4)<.00000026);
 }
 if(entry===helix)assert.ok(nc.some(line=>line.includes(' A3600.00000 ')));
}
assert.equal(cuts(spiral).at(-1).b[3],3600);
assert.equal(spiral.moves.filter(m=>m.kind==='rapid').length,2);
assert(cuts(spiral).every(m=>m.b[3]>m.a[3]&&m.b[0]>m.a[0]));
assert.throws(()=>build([helix]),/continuous/);
assert.throws(()=>build([helix],machine,'pt'),/rotação contínua/);
assert.throws(()=>build([op(paths,{strategy:'spiral'})]),/continuous/);
assert.throws(()=>build([op([[[0,0,19],[1,251,19]]])]),/travel/);
assert.throws(()=>build([op([[[0,0,19],[1,185,19]]],{reverse:true})]),/travel/);
assert.throws(()=>build([op([[[0,0,18],[1,1e7+.1,19]]])],continuous),/10 million/);
for(const end of [-1e7,1e7]){
 const limit=build([op([[[0,0,18],[1,end,19]]])],continuous);
 assert.equal(cuts(limit)[0].b[3],end);
}
for(const patch of [{prepared:false},{prepared:undefined},{prepared:1},{step:0},{mode:'other'},{strategy:'none'},
 {scallop:0},{tolerance:NaN},{angle:Infinity},{offsetY:'1'},{mode:'relief'},{mode:'relief',offsetY:0,offsetZ:0,depth:0}]){
 assert.throws(()=>build([op(paths,patch)]));
}
for(const p of [{tool:'flat'},{flute:1},{diameter:0},{reach:5},{safe:5},{plunge:0},{rpm:0},{feed:NaN},{restMachining:true},{areaMode:'faces'},
 {cylinderTrace:{...setup}},{operation:'trace'},{rotaryAngle:0}])assert.throws(()=>build([op(paths,{},p)]));
const stale=op();stale.parameters=structuredClone(stale.parameters);stale.parameters.rotaryFinish.prepared=false;
assert.throws(()=>build([stale]),/roughed/);
for(const point of [[31,0,18],[0,NaN,17],[0,7,0],[0,1,20.1],[2,0,9],[1,3,Infinity]])
 assert.throws(()=>build([op([[[0,0,18],point]])]));
assert.throws(()=>build([op(),profile]),/same part/);
assert.throws(()=>build([op(),op(paths,{offsetZ:0})]),/same part/);
assert.throws(()=>build([op(),op(paths,{depth:2})]),/same part/);
assert.throws(()=>build([op(),{result:{p:{operation:'trace',cylinderTrace:setup}}}]),/same part/);

// Validate the continuous stream against a jaw halfway through the 11th
// turn, then move away in X early enough to clear that same jaw.
const hardware={...continuous,holderDiameter:8,holderLength:25,rotaryA:{...continuous.rotaryA,
 chuck:{diameter:80,length:20},jaws:{count:2,width:4,height:8,gripDiameter:40,depth:6,phase:0}}};
const cross=x=>op([[[-24,3600,19],[x,3780,18.25]]],{strategy:'spiral'});
assert.throws(()=>build([cross(-23.75)],hardware),
 e=>e.rotaryHit?.motion==='cut'&&e.rotaryHit.part==='jaws'&&e.rotaryHit.angle>3600&&e.rotaryHit.angle<3780);
const safe=build([cross(0)],hardware);
assert.equal(safe.safeZ,43);replay(safe,hardware);
assert.throws(()=>build([cross(0)],{...hardware,holderLength:null}),/holder/);
assert.equal(collisions.checkCylindricalCollisions(safe,safe.config,{...hardware,rotaryA:{...hardware.rotaryA,continuous:false}},engine).kind,'invalid');
assert.equal(collisions.checkCylindricalCollisions({...safe,rotaryFinish:false},safe.config,hardware,engine).kind,'invalid');
console.log('PASS: rotary finish XZA inverse-time Mach3 replay, ball tool, prior roughing, feed and acceleration, safe tool change, variable Z, continuous A and jaw collisions across turns.');
