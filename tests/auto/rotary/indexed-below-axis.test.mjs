// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';
import {reference} from '../../../benchmarks/rotary/parts.mjs';
import {readMotion} from '../../../benchmarks/rotary/measure.mjs';
import {generate,rotateModel,gcodeLines,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {indexedBridge,hasAxialBridge} from '../../../src/cam/rotary/rotary-volume.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius,indexedBridge};
const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,resolveMachiningLimits,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery,simulationMotionSegments};
function setup({offset=14,orientation='A',reverse=false,params={},hardware={}}={}){
 const model=reference({offset,curved:true});
 const config={...indexedDefaults(model),length:80,shape:'cylinder',width:64,height:64,offsetZ:model.offsetZ,offsetY:0,clearance:5,reverse};
 const rotaryA={orientation,side:'x-',maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,continuous:true,
  chuck:{length:20,diameter:72},jaws:{count:4,phase:0,depth:5,width:5,height:7,gripDiameter:64},
  tailstock:{diameter:26,length:22,tipLength:12,tipDiameter:12}};
 const machine={...defaultMachineProfile(),holderDiameter:18,holderLength:25,rotaryA,...hardware};
 const guard=guards.guardRotarySetup(config,machine,kit,k=>guards.rotaryGuardText(k,'en'));
 const geo=createIndexedGeometry(model,[0,0,0],guard.effective,rotateModel);
 const angle=reverse?-180:180;
 const p=geo.parameters({operation:'parallel',rotaryAngle:angle,step:1,depth:3,resolution:.2,allowance:0,direction:'x',
  areaMode:'silhouette',pathControl:'continuous',tool:'ball',diameter:6,flute:47,reach:52,shankDiameter:6,
  feed:800,plunge:160,rpm:12000,safe:7,top:0,indexedDepth:1,limitBottomRef:'custom',limitBottomOffset:-offset+9,...params});
 const part=geo.pose(angle).model;
 const entry={id:1,angle,name:'Finish',toolNumber:1,parameters:{...p},result:generate(part,p)};
 const nc=(postProcessor='mach3',patch={})=>createRotaryProgram([entry],{...guard.effective,rotaryA:machine.rotaryA,
  guard,sweepRadius:guard.sweepRadius,degreesPerMinute:guard.degreesPerMinute,postProcessor,language:'en',...patch},engine);
 return {p,entry,part,nc};
}

test('3+1 · only new custom heights may cross the spindle plane',()=>{
 const {part,p}=setup();
 for(const change of [{indexedDepth:undefined},{indexedDepth:0},{limitBottomRef:'model-bottom',limitBottomOffset:0}]){
  const old={...p,...change};
  assert.equal(resolveMachiningLimits(part.size,old).bottom,p.originZValue);
  for(const row of generate(part,old).paths)assert.ok(row.every(q=>q[2]>=p.originZValue-1e-7));
 }
 assert.equal(resolveMachiningLimits(part.size,{...p,limitBottomOffset:-2.1234}).bottom,p.originZValue-2.123);
});

test('3+1 · check curved legs, mounted axes, NC minima, reverse, and supported posts',()=>{
 for(const offset of [12,14,20])for(const orientation of ['A','B']){
  const {nc,p,entry}=setup({offset,orientation,reverse:orientation==='B'});
  const zmin=Math.min(...entry.result.paths.flat().map(q=>q[2]))-p.originZValue;
  // At the centre of a section the cutter rests on the curved crown.
  // Off-centre rows descend farther, down to the selected custom stop.
  const [x,y,z]=entry.result.origin.position;
  const crown=entry.result.paths.flat().find(q=>Math.hypot(q[0]-x,q[1]-y)<1e-6);
  assert.ok(crown&&crown[2]-z>=10-offset&&crown[2]-z<10-offset+.25);
  assert.ok(Math.abs(zmin-p.limitBottomOffset)<1e-6);
  for(const post of ['mach3','mach4','linuxcnc','fluidnc','masso','ddcs31','ddcs41','ddcsexpert']){
   if(orientation==='B'&&post==='ddcs31'){
    assert.throws(()=>[...nc(post).lines()],/B output is unverified/);
    continue;
   }
   const lines=[...nc(post).lines()];
   assert.ok(lines.some(line=>line.includes('G54 Z MIN '+zmin.toFixed(3))));
   const moves=readMotion(lines,{orientation});
   const min=Math.min(...moves.map(m=>m.to[2]));
   assert.ok(min>=p.limitBottomOffset&&Math.abs(min-zmin)<.001,post);
  }
 }
});

test('3+1 · refuse stale depth, missing geometry, unverified stock and path edits',()=>{
 for(const mutate of [e=>delete e.parameters.indexedDepth,e=>e.parameters.limitBottomOffset=-9,
  e=>e.result.limits.bottom-=1,e=>e.result.paths[0][0][2]-=50]){
  const {entry,nc}=setup();
  mutate(entry);
  assert.throws(()=>[...nc().lines()]);
 }
 assert.throws(()=>setup({hardware:{holderLength:undefined}}).nc());
 assert.throws(()=>setup({params:{shankDiameter:undefined}}).nc());
 assert.throws(()=>setup({params:{flute:25}}).nc());
 assert.throws(()=>setup().nc('mach3',{guard:null}));
 assert.throws(()=>setup().nc('grbl'));
 for(const limitBottomOffset of [0,2,-4]){
  const seq=setup({params:{limitBottomOffset}}).nc();
  const r=seq.groups[0].program.operations[0].result;
  r.paths[0][0][2]=r.origin.position[2]+limitBottomOffset-1;
  assert.throws(()=>[...seq.lines()]);
 }
 const {entry}=setup();
 const broken={...entry.result,paths:[[[24,-25,-24],[24,50,-24]]]};
 const groups=[{angle:180,program:broken}];
 const cut={kind:'cut',a:broken.paths[0][0],b:broken.paths[0][1]};
 const field={shape:'cylinder',length:80,width:64,height:64};
 const row={...broken,operations:[{result:broken}]};
 groups[0].program=row;
 cut.a[2]=cut.b[2]=row.origin.position[2]-34;
 assert.equal(indexedBridge({groups},field,{cutterProfile,simulationMotionSegments:()=>[cut]}),false);
});

test('3+1 · face connectivity cannot jump rows, diagonal contacts or a severed section',()=>{
 const bridge=indices=>{
  const cells=new Uint8Array(27);
  for(const i of indices)cells[i]=1;
  return hasAxialBridge({cells,nx:3,ny:3,nz:3});
 };
 assert.equal(bridge([0,1,2]),true);
 assert.equal(bridge([0,1,4,13,14]),true);
 assert.equal(bridge([0,4,8]),false);
 assert.equal(bridge([2,3,4,6]),false);
 assert.equal(bridge([0,1,5,6,7]),false);
});
