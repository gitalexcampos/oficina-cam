import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {readFileSync} from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines,postOutputLine} from '../../../src/postprocessors/post-processors.js';
import {customRotaryLines} from '../../../src/postprocessors/custom-program.js';
import {customMotion,customRotaryEntries} from '../../../src/postprocessors/custom-motion.js';
import {genericProfile,customRevision} from '../../../src/postprocessors/custom-profiles.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery};
const kit={...guards,...collisions,sweptRadius};
const model=demoFaces(),setup={...indexedDefaults(model),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2};
const geo=createIndexedGeometry(model,[0,0,0],setup,rotateModel);
const entries=[90,-90].map((angle,i)=>{
 const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,
  depth:2,flute:50,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',rotaryAngle:angle});
 return {toolNumber:1,id:i+1,name:'A test',angle,parameters,result:generate(geo.pose(angle).model,parameters)};
});
const indexed=(postProcessor,rotaryA)=>createRotaryProgram(entries,{...setup,rotaryA,
 sweepRadius:sweptRadius(setup),postProcessor,language:'en'},engine);
const p={tool:'ball',diameter:2,operation:'parallel',flute:10,reach:14,shankDiameter:2,
 feed:920,plunge:35,rpm:13000,top:6,safe:11,rotaryFinish:{mode:'model',strategy:'longitudinal',diameter:40,length:60,
 offsetX:2,offsetY:1,offsetZ:-1,angle:5,clearance:3,reverse:false,step:.4,scallop:.02,tolerance:.03,depth:1,prepared:true}};
const paths=[[[-24,-23,19.75],[-10,-12,19.5],[0,-12,16.312],[0,-12,17.313],[24,10,18]],[[23,20,20],[0,40,19.5],[-12,50,17]]];
const surface={name:'A test',toolNumber:3,parameters:p,result:{p,modelSize:[53,34,34],paths}};
const wrapped=(postProcessor,config,axes={})=>createCylindricalProgram([surface],{...defaultMachineProfile(),axes,
 rotaryA:{side:'x-',maxFeed:650,acceleration:82,minAngle:-180,maxAngle:250,...config}},kit,engine,'en',postProcessor);
const code=(seq,outputUnit='mm')=>[...seq.lines({outputUnit,language:'en'})];
const B={orientation:'B'};
const simultaneous=['mach3','mach4','linuxcnc','fluidnc','masso'];

// Compare every printed coordinate (also in compact/modal blocks), angular
// feed, safe lift and inverse-time move. Comments and headers aren't moves.
function compare(a,b,letter='B',rotate=true){
 const read=lines=>lines.filter(l=>/^(?:G0?[01] |[XYZAB])/.test(l)).map(line=>
  Object.fromEntries([...line.matchAll(/([GXYZABF])([-+\d.]+)/g)].map(([,k,v])=>[k,Number(v)||0])));
 const reference=read(a),actual=read(b);
 assert.ok(reference.some(v=>v.A!==undefined)&&reference.some(v=>v.X));
 assert.equal(reference.length,actual.length);
 for(const [i,{X,Y,A,...expected}] of reference.entries()){
  if(X!==undefined)expected[rotate?'Y':'X']=X;
  if(Y!==undefined)expected[rotate?'X':'Y']=rotate?(-Y||0):Y;
  if(A!==undefined)expected[letter]=A;
  assert.deepEqual(actual[i],expected,'motion block '+i);
 }
}
test('3+1 transforms the stock frame at the writer for both wire addresses and all indexed posts',()=>{
 for(const id of [...simultaneous,'ddcs41','ddcsexpert']){
  const a=indexed(id),b=indexed(id,B);
  assert.equal(a.safeZ,b.safeZ);
  for(const unit of id.startsWith('ddcs')?['mm']:['mm','in'])compare(code(a,unit),code(b,unit));
  compare(code(a),code(indexed(id,{...B,outputAxis:'A'})),'A');
  compare(code(a),code(indexed(id,{outputAxis:'B'})),'B',false);
 }
 assert.match(code(indexed('mach3',B)).join('\n'),/B ABOUT Y/);
 assert.throws(()=>indexed('mach3',{orientation:'C'}));
 assert.throws(()=>indexed('mach3',{outputAxis:'C'}));
});
test('G93 preserves each commanded time with equivalent limits, using Y caps on a Y-mounted spindle',()=>{
 for(const id of simultaneous){
  const a=wrapped(id),b=wrapped(id,B);
  assert.deepEqual(b.moves,a.moves);
  for(const unit of ['mm','in']){
   const nc=code(b,unit);
   compare(code(a,unit),nc);
   assert.ok(nc.includes('G93')&&nc.includes('G94'));
   assert.ok(nc.some(line=>/^G1 Y.* Z.* B.* F/.test(line)));
  }
  compare(code(a),code(wrapped(id,{...B,outputAxis:'A'})),'A');
 }
 const slow={maxFeed:80,acceleration:4};
 const y=wrapped('mach3',B,{y:slow});
 assert.ok(y.duration>wrapped('mach3',B,{x:slow}).duration+2);
 assert.deepEqual(y.moves,wrapped('mach3',{}, {x:slow}).moves);
});
test('unverified or mixed wire addresses fail before output',()=>{
 for(const build of [indexed,wrapped]){
  assert.throws(()=>build('ddcs31',B).lines().next(),/DDCS 3.1.*B/);
  compare(code(build('ddcs31')),code(build('ddcs31',{...B,outputAxis:'A'})),'A');
 }
 const post=getPostProcessor('linuxcnc');
 for(const [block,axis] of [['G1 B5',false],['G1 B5','A'],['G1 A5','B'],['G1 A5 B5','B']])
  assert.throws(()=>postOutputLine(block,post,axis));
});
test('wrapped DXF Trace never adds Z or the transverse X word in G93, including with reversed motion',()=>{
 const raw=readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8');
 const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:3,name:'trace.dxf'}));
 for(const reverse of [false,true]){
  const parameters={operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,
   flute:6,reach:12,shankDiameter:6,feed:800,plunge:140,rpm:12000,step:1,depth:.5,safe:6,top:1,resolution:.2,
   allowance:0,direction:'x',limitTopRef:'stock-top',limitBottomRef:'stock-bottom',dxfProfileIds:dxfPaths(model.dxf).map(d=>d.id),
   cylinderTrace:{diameter:40,length:60,offsetX:2,angle:13,reverse,clearance:3}};
  const entry={toolNumber:7,name:'Trace',parameters,result:generate(model,parameters)};
  const build=(id,orientation)=>createCylindricalProgram([entry],{...defaultMachineProfile(),
   rotaryA:{orientation,side:'x-',maxFeed:650,acceleration:82,minAngle:-360,maxAngle:360}},kit,engine,'en',id);
  for(const id of simultaneous){
   const a=build(id,'A'),b=build(id,'B'),nc=code(b);
   compare(code(a),nc);
   const cuts=nc.filter(line=>/^G1 Y/.test(line));
   assert.ok(cuts.length>0);
   assert.equal(cuts.length,b.moves.filter(m=>m.kind==='cut').length);
   for(const line of cuts)assert.match(line,/^G1 Y[-\d.]+ B[-\d.]+ F[\d.]+$/);
  }
 }
});
test('.ofpost consumes the same mounted XYZ and rotary events without changing the saved dialect',()=>{
 const profile=axisA=>{
  const id='custom-'+axisA.toLowerCase().repeat(32);
  return customRevision({...genericProfile(),axisA,id,simultaneous:true,inverseTime:true,indexed:true},id);
 };
 const profileA=profile('A'),profileB=profile('B');
 for(const build of [indexed,wrapped]){
  const a=build(profileA.id),b=build(profileB.id,B);
  compare([...customRotaryLines(a,profileA)],[...customRotaryLines(b,profileB)]);
  assert.throws(()=>customRotaryLines(build(profileA.id,B),profileA).next(),/OFPOST.*rotary/);
  assert.throws(()=>customRotaryEntries(b,{...profileB,templates:{...profileB.templates,index:'G1 C{a} F{feed}'}}));
 }
});
test('the mounted work frame rotates certified arc centres, directions and planes',()=>{
 const origin={position:[0,0,0]},profile={...genericProfile(),indexed:true,xz:true,yz:true};
 const p={operation:'parallel',tool:'flat',rpm:9000,feed:600,plunge:150,safe:5,top:0,diameter:4,step:1,rotaryAngle:90};
 for(const [plane,u,v,output,kind] of [['G17',0,1,'xy','ccw'],['G18',2,0,'yz','cw'],['G19',1,2,'xz','ccw']]){
  const row=Array.from({length:33},(_,i)=>{
   const q=[0,0,-1];q[u]=-10+5*Math.cos(i*Math.PI/64);q[v]=-12+5*Math.sin(i*Math.PI/64);return q;
  });
  const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
  assert.equal(arcs.length,1);
  const result={p,origin,modelSize:[50,50,10],paths:[row],pathArcs:[arcs]};
  const seq={safeZ:5,rate:300,groups:[{angle:90,program:{operations:[{result}]}}],rotaryFrame:{...B,letter:'A'}};
  const [entry]=customRotaryEntries(seq,profile);
  const arc=[...customMotion(entry.result,profile)].find(e=>e.type===kind);
  assert.equal(arc.plane,output);
  const [x,y,z]=arcs[0].endPoint;
  assert.deepEqual([arc.x||0,arc.y||0,arc.z],[-y||0,x||0,z]);
  const offsets=[0,0,0];
  offsets[u]=arcs[0].center[0]-arcs[0].startPoint[u];
  offsets[v]=arcs[0].center[1]-arcs[0].startPoint[v];
  const [i,j,k]=offsets;
  for(const [axis,value] of Object.entries({i:-j,j:i,k}))assert.ok(Math.abs((arc[axis]??0)-value)<1e-6);
  const {rotaryAngle,...params}=p;
  const nc=[...gcodeLines({...result,p:params},{postProcessor:'mach3',indexed:true,rotaryOrientation:'B'})];
  const command=nc.find(line=>/^G[23] /.test(line));
  assert.ok(command?.startsWith(kind==='cw'?'G2 ':'G3 '));
  assert.equal(nc.slice(0,nc.indexOf(command)).findLast(l=>/^G1[89]$/.test(l))??'G17',{xy:'G17',xz:'G18',yz:'G19'}[output]);
  const words=Object.fromEntries([...command.matchAll(/([IJK])([-\d.]+)/g)].map(([,k,v])=>[k,+v]));
  for(const [axis,value] of Object.entries({I:-j,J:i,K:k}))assert.ok(Math.abs((words[axis]??0)-value)<1e-6);
 }
});
