import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {Simulation,simulationTimingSummary,simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius,rotaryDemoModel} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {createIndexedSimulation,rotaryViewPoint} from '../../../src/cam/rotary/rotary-simulation.js';
import {createCylindricalSimulation} from '../../../src/cam/rotary/rotary-trace-simulation.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,createRotaryVolume,sweptRadius,rotaryViewPoint};
const engine={requiresToolChange,createProgram,gcodeLines,Simulation,simulationTimingSummary,
 simulationMotionSegments,createFixtureCollisionQuery,stoppedLinearMotionDuration,cutterProfile};
function machines(gripDiameter,overrides={}){
 const longitudinal={maxFeed:460,acceleration:95},transverse={maxFeed:950,acceleration:125};
 return ['A','B'].map(orientation=>({
  ...defaultMachineProfile(),holderDiameter:12,holderLength:18,
  axes:orientation==='B'?{x:transverse,y:longitudinal}:{x:longitudinal,y:transverse},
  rotaryA:{orientation,minAngle:-360,maxAngle:360,side:'x-',maxFeed:720,acceleration:90,
   chuck:{length:20,diameter:72},jaws:{count:4,phase:0,depth:5,width:5,height:7,gripDiameter},
   tailstock:{diameter:26,length:22,tipLength:12,tipDiameter:12},...overrides}
 }));
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
function playPair([a,b],time=a.plan.duration){
 near(a.plan.duration,b.plan.duration);
 for(const s of [a,b]){
  for(let i=0;!s.advance(time,5000,250);i++)assert.ok(i<500,'playback did not converge');
  near(s.time,time);
 }
 assert.equal(a.angle,b.angle);
 assert.equal(a.stock.removed,b.stock.removed);
 assert.deepEqual(a.stock.cells,b.stock.cells);
 const displayed=s=>s.machinePoint(s.position.map((v,i)=>v-s.result.origin.position[i]));
 const [x,y,z]=displayed(a),[u,v,w]=displayed(b);
 near(u,-y);near(v,x);near(w,z);
}

test('offset STEP, four indexed faces, protected ends and jaw contact on either side',async()=>{
 const occt=await initializeOCCT();
 const file=readFileSync(new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url));
 const raw=occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
  linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const config={...indexedDefaults(model),length:80,width:50,height:50,offsetY:1.75,offsetZ:-2.5};
 const guardFor=m=>guards.guardRotarySetup(config,m,kit,k=>guards.rotaryGuardText(k,'en'));
 const [machineA,machineB]=machines(50);
 const geo=createIndexedGeometry(model,[0,0,0],guardFor(machineA).effective,rotateModel);
 const op=(angle,x,y)=>{
  const view=geo.pose(angle);
  const p=geo.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
   diameter:4,flute:48,reach:52,shankDiameter:4,plunge:125,rpm:3000,feed:200,resolution:.25,
   depth:1,safe:7,step:1,drillAngle:118,drillCycle:'simple',drillRetract:2,drillPeck:4,
   limitBottomRef:'custom',limitBottomOffset:1,rotarySides:{left:11,right:13},
   drillHoles:[{kind:'manual',xy:[view.setup.originX+x,view.setup.originY+y]}],
   allowance:0,direction:'x',pathControl:'continuous'});
  return {id:angle,name:'Drill',angle,toolNumber:1,parameters:p,result:generate(view.model,p)};
 };
 const entries=[op(0,-23,3),op(90,-6,1),op(-37,9,-1.25),op(180,22,-6)];
 const build=(m,ops=entries)=>{
  const guard=guardFor(m);
  return createRotaryProgram(ops,{...config,guard,sweepRadius:guard.sweepRadius,
   postProcessor:'mach3',acceleration:guard.acceleration},engine);
 };
 const pair=[machineA,machineB].map(machine=>{
  const rotaryNC=build(machine);
  const modified=structuredClone(entries[0]);
  modified.result.paths[0][0][0]=1;
  assert.throws(()=>build(machine,[modified]),/outside the side limits/);
  assert.throws(()=>guardFor(machine).angle(-361),/travel/);
  return createIndexedSimulation({rotaryNC},config,{machine,quality:'standard'},kit,engine);
 });
 for(const group of pair[0].plan.groups){
  playPair(pair,group.travelEnd);
  playPair(pair,group.end);
 }
 assert.ok(pair[0].stock.removed>0);
 for(const side of ['x-','x+']){
  const jaw={...machineA.rotaryA.jaws,depth:20};
  for(const machine of machines(50,{side,jaws:jaw})){
   assert.throws(()=>build(machine,[op(90,side==='x-'?-23:22,0)]),err=>
    err.rotaryHit?.part==='jaws'&&err.rotaryHit.angle===90);
   assert.equal(build(machine,[op(90,0,0)]).groups.length,1);
  }
 }
});

function cylindricalPair(entry,axis={}){
 const pair=machines(40,axis).map(machine=>{
  const rotaryNC=createCylindricalProgram([entry],machine,kit,engine);
  const b=machine.rotaryA.orientation==='B';
  const cuts=rotaryNC.moves.filter(m=>m.kind==='cut');
  const lines=[...rotaryNC.lines()].filter(line=>/^G1 [XY]/.test(line));
  assert.equal(lines.length,cuts.length);
  for(const [i,line] of lines.entries()){
   const v=Object.fromEntries([...line.matchAll(/([XYZABF])(-?[\d.]+)/g)].map(([,k,w])=>[k,+w]));
   const move=cuts[i];
   near(v[b?'Y':'X'],move.b[0]);near(v[b?'B':'A'],move.b[3]);
   if(entry.result.p.rotaryFinish)near(v.Z,move.b[2]);
   near(v.F,move.feed);
  }
  return createCylindricalSimulation({rotaryNC},rotaryNC.config,{machine,quality:'standard'},kit,engine);
 });
 assert.deepEqual(pair[0].source.rotaryNC.moves,pair[1].source.rotaryNC.moves);
 const mid=pair[0].source.rotaryNC.moves.find(m=>m.kind==='cut'&&m.a[0]!==m.b[0]&&m.a[3]!==m.b[3]);
 assert.ok(mid,'requires simultaneous longitudinal and angular travel');
 playPair(pair,(mid.start+mid.end)/2);
 playPair(pair);
 assert.ok(pair[0].stock.removed>0);
 return pair;
}
test('V-bit DXF on cylindrical stock, diagonals and reversed drive',()=>{
 const raw=readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
 const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
 const cells=[false,true].map(reverse=>{
  const p={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,tipDiameter:0,flute:6,
   reach:12,shankDiameter:6,feed:800,plunge:140,rpm:12000,step:1,depth:.8,safe:6,top:1,resolution:.2,
   marginX:0,marginY:0,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,allowance:0,
   direction:'x',limitTopRef:'stock-top',limitBottomRef:'stock-bottom',dxfProfileIds:dxfPaths(model.dxf).map(a=>a.id),
   // The phase here is an absolute motor command, so invert it too.
   cylinderTrace:{diameter:40,length:60,offsetX:2,angle:reverse?-13:13,reverse,clearance:3}};
  const result=generate(model,p);
  const pair=cylindricalPair({toolNumber:7,name:'Trace',result});
  // Both endpoints clear the jaws. The middle of the cut passes through one.
  const mark={...result,modelSize:[40,40,3],paths:[[[4,20-5*Math.PI,.2],[4,20+5*Math.PI,.2]]],
   p:{...result.p,cylinderTrace:{...p.cylinderTrace,offsetX:-10,angle:reverse?-90:90}}};
  for(const machine of machines(40)){
   const run=holderDiameter=>createCylindricalProgram([{toolNumber:7,name:'Test',result:mark}],
    {...machine,holderDiameter},kit,engine);
   assert.throws(()=>run(12),err=>err.rotaryHit?.part==='chuck'&&err.rotaryHit.tool==='holder');
   assert.throws(()=>run(7),
    err=>err.rotaryHit?.part==='jaws'&&err.rotaryHit.motion==='cut');
  }
  return pair[1].stock.cells;
 });
 assert.deepEqual(cells[0],cells[1]);
});

test('continuous spiral around a twisted grip with eccentric mounting and multiple revolutions',()=>{
 const model=rotaryDemoModel();
 const p={operation:'parallel',tool:'ball',diameter:4,flute:15,reach:18,shankDiameter:4,feed:880,
  plunge:125,rpm:13000,safe:8,top:2,rotaryFinish:{mode:'model',strategy:'spiral',diameter:40,length:110,
   offsetX:1.25,offsetY:.75,offsetZ:-.45,angle:19,clearance:5,reverse:false,step:2,scallop:.35,
   tolerance:.08,depth:1,prepared:true}};
 const result={...rotarySurfacePaths(model,p),p,modelSize:model.size};
 const entry={toolNumber:3,name:'Spiral',parameters:p,result};
 const pair=cylindricalPair(entry,{continuous:true});
 assert.ok(Math.abs(pair[1].angle)>720);
 for(const machine of machines(40,{continuous:false})){
  assert.throws(()=>createCylindricalProgram([entry],machine,kit,engine),/spiral/i);
 }
});
