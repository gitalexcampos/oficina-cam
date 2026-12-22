import assert from 'node:assert/strict';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius,createRotaryVolume};
const engine={requiresToolChange,createFixtureCollisionQuery};
const machine=(minAngle=-215,maxAngle=215,continuous=false)=>({...defaultMachineProfile(),toolChangeSeconds:15,
 rotaryA:{side:'x-',maxFeed:2600,acceleration:220,minAngle,maxAngle,continuous}});
const free=machine(-180,180,true);
const seam={x0:-20,x1:-4,a0:330,span:60},back={x0:4,x1:22,a0:130,span:80};
const first=[[-19,345,18],[-10,360,17],[-5,375,14]],second=[[6,150,18],[6,190,16]];
function row(regions=[seam,back],paths=[first,second],f={},rough=false){
 const rotaryFinish={mode:'model',strategy:'circular',diameter:40,length:84,offsetX:2,offsetY:0,offsetZ:0,
  angle:350,clearance:4,reverse:false,step:1,scallop:.04,tolerance:.05,depth:1,prepared:!rough,
  ...(rough?{roughing:true,useRest:false,stepDown:1,allowance:.2}:{}),regions:structuredClone(regions),...f};
 const p={operation:'parallel',tool:rough?'flat':'ball',diameter:2,flute:14,reach:18,shankDiameter:2,
  feed:720,plunge:135,rpm:15000,top:0,safe:4,rotaryFinish};
 return {name:'Rotary',toolNumber:rough?1:2,parameters:structuredClone(p),result:{p,modelSize:[64,36,36],
  rotaryId:rough?'rough':'finish',rotarySources:[],paths,surfaceStats:{regions:structuredClone(regions)}}};
}
const post=(entries,m=machine(),lang='en')=>createCylindricalProgram(entries,m,kit,engine,lang);
const cuts=plan=>plan.moves.filter(m=>m.kind==='cut');
const angles=plan=>cuts(plan).map(m=>[m.a[3],m.b[3]]);
const expected=[[-15,0],[0,15],[150,190]];
const op=row(),plan=post([op]);
assert.deepEqual(angles(plan),expected);
assert.deepEqual(angles(post([row(undefined,undefined,{reverse:true})])),[[15,0],[0,-15],[-150,-190]]);
const nc=Array.from(plan.lines());
assert(nc.every(s=>s.length<=79&&/^[ -~]+$/.test(s)));
assert.equal(nc.filter(s=>s.startsWith('(REGION ')).length,2);
assert(nc.includes('(REGION 1 / X -20.000 TO -4.000 / PART A 330.00000 +60.00000 DEG)'));
assert.equal(nc.filter(s=>s==='G93').length,2);
assert.equal(nc.filter(s=>s.includes(' A')&&s.startsWith('G1 X')).length,3);
assert.equal(plan.moves.filter(m=>m.kind==='plunge').length,2);
for(const m of plan.moves){
 if(m.kind==='cut'||m.kind==='plunge')continue;
 if(m.a[0]!==m.b[0]||m.a[3]!==m.b[3])assert.equal(Math.min(m.a[2],m.b[2]),plan.safeZ);
}
op.result.p.rotaryFinish.regions[0].a0=1;
assert.deepEqual([...plan.lines()],nc); // A plan snapshots its annotations.

// Whole turns may be offset only while retracted. A bounded drive with
// travel [0,360] cannot execute a stroke straddling A0 in one pass.
const arc=[[7,-205,18],[7,-175,17]];
assert.deepEqual(angles(post([row([back],[arc])],machine(0,220))),[[155,185]]);
assert.deepEqual(angles(post([row([back],[arc],{reverse:true})],machine(-220,0))),[[-155,-185]]);
assert.throws(()=>post([row([seam],[first])],machine(0,360)),/travel/);
assert.throws(()=>post([row([back],[arc])],machine(-180,180)),/travel/);
const band={...seam,a0:-360,span:360};
const helix=[[-18,720,16],[-14,1090,17],[-6,2150,18]];
assert.deepEqual(angles(post([row([band],[helix],{strategy:'spiral'})],free)),[[0,370],[370,1430]]);
assert.throws(()=>post([row([seam],[first],{strategy:'spiral'})],free),/360/);
assert.throws(()=>post([row([band],[helix],{strategy:'spiral'})]),/continuous/);
assert.deepEqual(angles(post([row([seam],[first],{mode:'relief'})],free)),expected.slice(0,2));

// A malicious or stale path may have individually valid points but
// traverse a gap. A single unwrapped window must cover every segment.
const reject=path=>assert.throws(()=>post([row([seam,back],[path])],free),/outside the rotary region/);
reject([first[0],second[1]]);
reject([first[0],[-5,15,14]]);
reject([first[0],[-5,735,14]]);
reject([first[0],[-4.7,365,18]]);
reject([[-19.00051,345,18],first[1]]);
assert.doesNotThrow(()=>post([row([seam],[[[-19.00049,345,18],first[1]]])]));
reject([[-8,-27,18],first[1]]);
reject([[-8,-26.1,18],[-8,-24,10]]); // The smaller Z controls both ends.
reject([[-8,0,18],[-8,29.5,15]]);
assert.doesNotThrow(()=>post([row([seam],[[[-8,-24,10],[-8,24,10]]])]));
const opposite={...seam,a0:150};
assert.throws(()=>post([row([seam,opposite],[[[-9,0,16],[-9,180,16]]])]),/outside/);

// Reject malformed, stale, overlapping and incompatible angle windows.
for(const bad of [null,[],{},Array(17).fill(seam),[null],[{}],[{...seam,x0:NaN}],
 [{...seam,x0:-31}],[{...seam,x1:35}],[{...seam,x1:-18}],[{...seam,a0:-361}],
 [{...seam,a0:Infinity}],[{...seam,span:0}],[{...seam,span:360.01}],[{...seam,span:'60'}]])
 assert.throws(()=>post([row(bad,[first])]),/regions/);
for(const patch of [{a0:29},{a0:-31},{a0:-360},{a0:250,span:81},{a0:60,span:360}]){
 assert.throws(()=>post([row([seam,{...seam,...patch}],[first])]),/overlap/);
}
for(const adjacent of [{...seam,a0:30},{...seam,a0:270},{...seam,x0:-4,x1:10}]){
 assert.doesNotThrow(()=>post([row([seam,adjacent],[first])]));
}
for(const change of [
 e=>e.parameters.rotaryFinish.regions.reverse(),
 e=>e.result.surfaceStats.regions[1].span=120,
 e=>delete e.parameters.rotaryFinish.regions,
 e=>delete e.result.p.rotaryFinish.regions,
 e=>delete e.result.surfaceStats,
 e=>e.parameters.diameter=4
]){
 const bad=row();change(bad);assert.throws(()=>post([bad]),/regions/);
}
const errors=new Set();
for(const lang of ['pt','en','es','de','it','fr','ru','tr'])assert.throws(
 ()=>post([row([seam],[second])],free,lang),err=>{errors.add(err.message);return true;});
assert.equal(errors.size,8);

// Different windows on successive operations are legal. Stock dependency
// on the exact source still applies. Replay against one physical grid.
const rough=row(undefined,undefined,{},true);
const finish=row([seam],[[[-14,-10,16],[-14,10,15]]],{useRest:true,restLimit:1,prepared:false});
Object.assign(finish.result.surfaceStats,{restApplied:true,restOperations:1,restMaxMM:.4});
finish.result.rotarySources=['rough'];
assert.throws(()=>post([finish]),/roughing/);
const both=post([rough,finish],free);
assert.equal(both.toolChanges,1);
assert.equal([...both.lines()].filter(s=>s.includes(' M6')).length,1);
const sim=createCylindricalSimulation({rotaryNC:both},both.config,{quality:'detail'},kit,engine);
while(!sim.advance(both.duration,10000,100)){}
const s=sim.stock,removed=[0,0];
for(let k=0;k<s.nz;k++)for(let j=0;j<s.ny;j++){
 const y=s.y0+(j+.5)*s.dy,z=s.z0+(k+.5)*s.dz;
 if(y*y+z*z>=400)continue;
 const a=Math.atan2(y,z)*180/Math.PI;
 for(let i=0;i<s.nx;i++){
  if(s.cells[i+s.nx*(j+s.ny*k)])continue;
  const x=s.x0+(i+.5)*s.dx;
  const id=[seam,back].findIndex(r=>x>=r.x0&&x<=r.x1&&((a-r.a0)%360+360)%360<=r.span);
  assert(id>=0,'Unexpected material removal beyond the two selected sectors.');
  removed[id]++;
 }
}
assert(removed.every(v=>v>100));
console.log('PASS: rotary region preflight, seam and whole-turn travel, NC reversal, rest dependencies, safe transfers, voxels removed in the selected sectors',removed);
