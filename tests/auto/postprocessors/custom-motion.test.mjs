import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demo,generate,rotateModel,toWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs,stepCircleArcs} from '../../../src/cam/arc-motion.js';
import {customMotion,customRotaryEntries,customRotarySample} from '../../../src/postprocessors/custom-motion.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {customRotaryLines} from '../../../src/postprocessors/custom-program.js';
import {genericProfile,customRevision} from '../../../src/postprocessors/custom-profiles.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {demoFaces} from '../../../src/cam/2d/area.js';

const generic=genericProfile(),rotary={...generic,simultaneous:true,inverseTime:true,indexed:true};
const p={operation:'parallel',tool:'flat',rpm:9000,feed:600,plunge:150,safe:5,top:0,diameter:4,step:1};
const origin={position:[0,0,0]},modelSize=[50,50,10];
const events=(r,params={})=>[...customMotion(r,{...generic,...params})];

test('work coordinates, feed changes, ramp and retract come from the CAM motion traversal',()=>{
 const r={p,modelSize,origin:{position:[2,4,-1],axes:[[0,-1,0],[1,0,0],[0,0,1]]},
  paths:[[[2,4,0],[4,6,-1],[5,8,-1]]],pathRampEnds:[1]};
 assert.deepEqual(events(r),[
  {type:'retract',z:6},{type:'rapid',x:0,y:0},{type:'linear',z:1,feed:150},
  {type:'ramp',x:-2,y:2,z:0,feed:600},{type:'linear',x:-4,y:3,z:0,feed:600},{type:'retract',z:6}]);
 for(const edit of [
  {p:{...p,pathControl:'exact'}},{p:{...p,safe:.0001}},{p:{...p,plunge:0}},
  {paths:[[[2,4,-1],[Infinity,0,0]]]},{p:{...p,operation:'tap'}},
  {p:{...p,rotaryAngle:0}},{p:{...p,rotaryFinish:{}}},{customRotary:{safeZ:6,index:0}},
  {origin:{position:[0,0,0],axes:[[1,0,0],[0,1,0],[0,0,-1]]}}
 ])assert.throws(()=>events({...r,...edit},{exact:false}));
 assert.throws(()=>events(r,{decimals:2}));
});

test('G17, G18 and G19 preserve their handed basis and certified centres across dialects',()=>{
 for(const [plane,flag,u,v] of [['G17','xy',0,1],['G18','xz',2,0],['G19','yz',1,2]]){
  const row=Array.from({length:33},(_,i)=>{
   const q=[0,0,-1];q[u]=-10+5*Math.cos(i*Math.PI/64);q[v]=-10+5*Math.sin(i*Math.PI/64);return q;
  });
  const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
  assert.equal(arcs.length,1);
  const r={p,modelSize,origin,paths:[row],pathArcs:[arcs]};
  for(const arcMode of ['absolute','incremental','radius']){
   const out=events(r,{[flag]:true,arcMode}),arc=out.find(e=>e.type==='ccw');
   assert.equal(arc.plane,flag);assert.equal(arc.feed,600);
   assert.deepEqual([arc.x,arc.y,arc.z],arcs[0].endPoint);
   if(arcMode==='radius'){
    assert.ok(Math.abs(arc.radius-arcs[0].radius)<1e-6);assert.equal(arc.i,undefined);
   }else for(const [k,j] of [u,v].entries()){
    const value=arcs[0].center[k]-(arcMode==='absolute'?0:arcs[0].startPoint[j]);
    assert.ok(Math.abs(arc['ijk'[j]]-value)<1e-6);
   }
  }
  const segments=events(r,{[flag]:false});
  assert.ok(segments.length>20);assert.ok(segments.every(e=>e.type!=='ccw'));
  assert.throws(()=>events(r,{[flag]:false,linearize:false}));
  const split=events(r,{[flag]:true,maxSweep:45,decimals:6,linearize:false}).filter(e=>e.type==='ccw');
  assert.ok(split.length>=2);
  assert.deepEqual([split.at(-1).x,split.at(-1).y,split.at(-1).z],arcs[0].endPoint);
 }
});

test('only certified continuous STEP quadrants become a complete circle',()=>{
 const row=Array.from({length:257},(_,i)=>[8+5*Math.cos(i*Math.PI/128),12+5*Math.sin(i*Math.PI/128),-1]);
 const arcs=stepCircleArcs(row,origin,[8,12]);
 const r={p:{...p,operation:'profile2d',areaMode:'cad-profile'},modelSize,origin,
  paths:[row],pathArcs:[arcs],profile2d:{targetCircles:[{center:[8,12]}]}};
 const full={fullCircles:true,maxSweep:360};
 assert.equal(events(r).filter(e=>e.type==='ccw').length,4);
 const joined=events(r,full).filter(e=>e.type==='ccw');
 assert.equal(joined.length,1);
 assert.equal(joined[0].x,13);assert.equal(joined[0].y,12);
 assert.equal(events({...r,p:{...r.p,pathControl:'exact'}},full).filter(e=>e.type==='ccw').length,4);
});

test('helical bore uses the previously certified line row if helical interpolation is unavailable',()=>{
 const result=generate(demo(),{operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',
  boreMode:'helical',boreDiameter:12,pilotDiameter:0,diameter:4,flute:12,reach:16,depth:1,step:1,
  allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',radialCorrection:0,finishPasses:1,
  safe:5,top:0,feed:800,plunge:300,rpm:10000,resolution:.5,limitBottomRef:'custom',limitBottomOffset:-8,
  originRef:'custom',originX:1.334,originY:3.666,originAxis:'y-'});
 const linear=events(result),circular=events(result,{helical:true});
 assert.ok(linear.length>circular.length);
 assert.ok(circular.some(e=>e.type==='ccw'&&e.z<0));
 const last=toWork(result.paths.at(-1).at(-1),result.origin).map(n=>Number(n.toFixed(3)));
 for(const list of [linear,circular])assert.deepEqual([list.at(-2).x,list.at(-2).y,list.at(-2).z],last);
 assert.throws(()=>events(result,{helical:false,linearize:false}));
 result.paths[0][1][0]+=.05;
 assert.throws(()=>events(result,{helical:true}));
});

test('validated drilling events preserve peck retractions and dwell in seconds, and reject a stale rapid',()=>{
 const options={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe:10,areaMode:'stock',originRef:'stock',
  limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:300,rpm:3000,
  drillHoles:[[10,10],[30,20]].map(xy=>({kind:'manual',xy})),...defaultToolForOperation([],'drill','twist')};
 const peck=generate(demo(),{...options,drillCycle:'peck'});
 const moves=events(peck);
 assert.deepEqual(moves.filter(e=>e.type==='linear').map(e=>e.z),[-4,-8,-10,-4,-8,-10]);
 assert.deepEqual(moves.filter(e=>e.type==='retract').map(e=>e.z),[10,2,2,10,2,2,10]);
 const paused=generate(demo(),{...options,drillCycle:'dwell',drillDwell:.125});
 assert.deepEqual(events(paused).filter(e=>e.type==='dwell').map(e=>e.dwell),[.125,.125]);
 peck.pathRetractHeights[3]=2;
 assert.throws(()=>events(peck));
});

test('indexed and simultaneous samples require compatible modes, exact stops and safe rotary precision',()=>{
 for(const kind of ['indexed','simultaneous']){
  const seq=customRotarySample(kind);
  assert.throws(()=>customRotaryEntries(seq,generic));
  assert.throws(()=>customRotaryEntries(seq,{...rotary,exact:false}));
  const [e]=customRotaryEntries(seq,rotary);
  const moves=events(e.result,rotary);
  assert.equal(moves.at(-1).z,seq.safeZ);
  if(kind==='indexed')assert.ok(moves.some(m=>m.type==='index'&&m.a===90));
  else {
   assert.throws(()=>customRotaryEntries(seq,{...rotary,angleDecimals:3}));
   assert.ok(moves.some(m=>m.type==='linear'&&m.a===65&&m.feed===12.345678));
   seq.moves.at(-1).b[2]=14;
   assert.throws(()=>events(e.result,rotary));
  }
 }
});

test('real signed 3+1 groups and wrapped DXF use the guarded planner, not parsed controller text',()=>{
 const engine={createProgram,requiresToolChange,cutterProfile,createFixtureCollisionQuery,getPostProcessor,postRotaryLines};
 const id='custom-'+'f'.repeat(32),profile=customRevision({...rotary,id,axisA:'B'},id);
 const kit={...guards,...collisions,sweptRadius};
 const model=demoFaces(),config={...indexedDefaults(model),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2};
 const geo=createIndexedGeometry(model,[0,0,0],config,rotateModel);
 const entries=[90,-90].map((angle,i)=>{
  const parameters=geo.parameters({...p,operation:'face',diameter:6,step:3,resolution:1,
   depth:2,flute:50,allowance:0,direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',rotaryAngle:angle});
  return {toolNumber:1,id:i+1,name:'Face',angle,parameters,result:generate(geo.pose(angle).model,parameters)};
 });
 const seq=createRotaryProgram(entries,{...config,sweepRadius:sweptRadius(config),postProcessor:id},engine);
 assert.throws(()=>seq.lines().next());
 const text=[...customRotaryLines(seq,profile)].join('\n');
 assert.match(text,/G1 B90\.00000 F/);
 assert.match(text,/G1 B-90\.00000 F/);
 const indexes=customRotaryEntries(seq,rotary).flatMap(e=>events(e.result,rotary));
 assert.deepEqual(indexes.filter(m=>m.type==='index').map(m=>m.a),[90,-90]);
 for(const [i,m] of indexes.entries())if(m.type==='index')assert.equal(indexes[i-1].z,seq.safeZ);
 const raw=readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
 const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
 const trace=generate(drawing,{...p,operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,diameter:6,
  tipDiameter:0,flute:6,reach:12,shankDiameter:6,step:1,depth:.5,safe:6,top:1,resolution:.2,marginX:0,marginY:0,
  bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0,allowance:0,direction:'x',
  limitTopRef:'stock-top',limitBottomRef:'stock-bottom',cylinderTrace:{diameter:40,length:60,offsetX:0,angle:0,reverse:false,clearance:3},
  dxfProfileIds:dxfPaths(drawing.dxf).map(d=>d.id)});
 const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-360,maxAngle:360,maxFeed:300,acceleration:60}};
 const wrapped=createCylindricalProgram([{result:trace,toolNumber:7,name:'Trace'}],machine,kit,engine,'en',id);
 const nc=[...customRotaryLines(wrapped,profile)].join('\n');
 assert.match(nc,/G93\nG1 X.* B.* F\d+\.\d{6}/);
 assert.match(nc,/G94\nG0 Z/);
 const moves=customRotaryEntries(wrapped,rotary).flatMap(e=>events(e.result,rotary));
 const cuts=moves.filter(m=>m.type==='linear'&&'a' in m);
 assert.deepEqual(cuts.map(m=>[m.x,m.a,m.feed]),wrapped.moves.filter(m=>m.kind==='cut').map(m=>[m.b[0],m.b[3],m.feed]));
 assert.equal(moves.at(-1).z,wrapped.safeZ);
});
