import assert from 'node:assert/strict';
import {generate,rotateModel,gcodeLines,postOperationLines} from '../../../src/cam/engine.js';
import {createProgram,requiresToolChange,programGcodeLines} from '../../../src/postprocessors/program.js';
import {createMCPApplication,prepareLocalProgram} from '../../../src/desktop/mcp-app.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';

const source=demoFaces(),deps={createProgram,requiresToolChange,gcodeLines};
const box={...indexedDefaults(source),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2,clearance:5,degreesPerMinute:360};
function build(entries,c=box,options={}){
 return createRotaryProgram(entries,{...c,sweepRadius:sweptRadius(c),postProcessor:'mach3',startAngle:0,...options},deps);
}
function operation(angle,c=box,overrides={},toolNumber=1){
 const geo=createIndexedGeometry(source,[0,0,0],c,rotateModel),pose=geo.pose(angle);
 const parameters=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,
  safe:6,depth:2,flute:50,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',pathControl:'continuous',rotaryAngle:angle,...overrides});
 return {name:'Part ('+angle+')',parameters,angle,toolNumber,result:generate(pose.model,parameters)};
}
const entries=[operation(0),operation(0,box,{pathControl:'exact'}),operation(90,box,{diameter:8}),operation(-90,box,{diameter:8},2),operation(0)];
const before=JSON.stringify(entries);
const plan=build(entries),lines=Array.from(plan.lines());
assert.deepEqual(plan.groups.map(g=>g.angle),[0,90,-90,0]);
assert.deepEqual(plan.groups.map(g=>g.indexSeconds),[0,15,30,15]);
assert.equal(plan.indexSeconds,60);
assert.equal(plan.toolChanges,3);
assert.equal(plan.safeZ,27.473);
assert.ok(plan.safeZ>=Math.hypot(box.height,box.width)/2+box.clearance);
assert.deepEqual(lines.filter(l=>l.startsWith('T')),['T1','T1 M6','T2 M6','T1 M6']);
assert.equal(lines.filter(l=>l==='M30').length,1);
assert.equal(lines.at(-1),'M30');
assert(!lines.some(l=>l.includes('SEM EIXOS ROTATIVOS')||l.includes('ZERO NO MODELO REPOSICIONADO')));
assert.equal(JSON.stringify(entries),before);

function xyzOnly({rotaryAngle,...p}){return p;}
function checkIndex(plan){
 const text=[...plan.lines()],nc=text.filter(l=>!l.startsWith('('));
 assert.deepEqual(nc.filter(l=>l.includes('A')),plan.groups.map(g=>'G1 A'+g.angle.toFixed(3)+' F360.000'));
 for(const [index,line] of nc.entries()){
  if(!line.includes('A'))continue;
  const z='G0 Z'+plan.safeZ.toFixed(3);
  assert.deepEqual(nc.slice(index-4,index),['G21 G17 G90 G94 G40 G49 G80','G54 G61','M5',z]);
  const rest=nc.slice(index+1),xy=rest.findIndex(l=>l.startsWith('G0 X'));
  assert(xy>=0);
  assert(rest.slice(0,xy).every(l=>!l.includes('Z')||l===z),'no approach before positioning XY');
  assert(rest.slice(0,xy).some(l=>/^G54 G6[14]$/.test(l)));
  const first=rest.find(l=>/^G[123] /.test(l));
  assert.match(first,/ F150\.000$/,'first linear cut states the plunge feed');
 }
 // Apart from headers, the XYZ motion must exactly match the existing Mach3
 // writer, including compaction, arcs, feeds and final retract at each pose.
 const xyz=l=>!l.startsWith('(')&&!l.includes('A')&&l!=='M30';
 const expected=plan.groups.flatMap(({program})=>program.operations.flatMap(entry=>
  Array.from(gcodeLines({...entry.result,p:xyzOnly(entry.result.p)})).filter(xyz)));
 const emitted=nc.filter((line,i)=>xyz(line)&&!line.startsWith('T')&&!nc.slice(i+1,i+5).some(v=>v.includes('A')));
 assert.deepEqual(emitted,expected);
}
checkIndex(plan);
assert(lines.some(l=>l==='G54 G61')&&lines.some(l=>l==='G54 G64'));
assert(lines.some(l=>l.includes('INDEX 4/4 / A0.000')));
assert.equal(lines.filter(l=>l.startsWith('(OP ')).length,5);
// A zigzag overrun outside an end plane now has to retract. Each new
// approach must land on its own operation's exact G54 face height.
const heights=['Z12.000','Z12.000','Z19.000','Z19.000','Z12.000'];
for(const [i,block] of lines.join('\n').split('(OP ').slice(1).entries()){
 const z=block.split('\n').filter(l=>l.startsWith('G1 Z')).map(l=>l.split(' ')[1]);
 assert.ok(z.length&&z.every(v=>v===heights[i]));
}

// The larger rotating fixture controls the index height. Cross the signed
// 360 boundary without choosing a shortcut that changes the actual command.
const cylinder={...box,width:50,height:50,shape:'cylinder',fixtureRadius:31.0001,reverse:true};
const full=build([operation(-360,cylinder),operation(360,cylinder)],cylinder);
assert.equal(full.safeZ,36.001);
assert.equal(full.indexSeconds,180);
checkIndex(full);
const angled=build([operation(25.375),operation(-11.625)]);
checkIndex(angled);
assert.equal(build(entries,box,{acceleration:6}).indexSeconds,63);
assert.equal(build([operation(0),operation(1)],box,{acceleration:4}).indexSeconds,1);
assert.equal(build([operation(90)],box,{startAngle:90}).indexSeconds,0);
const raised=build([operation(0,box,{safe:50}),operation(90)]);
assert.equal(raised.safeZ,58);
checkIndex(raised);
// The same G54 point remains on the spindle centreline despite four
// different local origins. The first peck restores the linear feed.
const drill=angle=>{
 const g=createIndexedGeometry(source,[0,0,0],box,rotateModel),{originX,originY}=g.pose(angle).setup;
 return operation(angle,box,{operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:38,
  drillCycle:'peck',drillPeck:4,drillRetract:2,areaMode:'stock',limitBottomRef:'custom',limitBottomOffset:0,
  feed:150,rpm:3000,drillHoles:[{kind:'manual',xy:[originX+3,originY]}]},4);
};
const holes=build([drill(0),drill(90),drill(180),drill(270)]);
checkIndex(holes);
assert.deepEqual([...holes.lines()].filter(l=>l.startsWith('G0 X')),Array(4).fill('G0 X3.000 Y0.000'));
assert.equal([...holes.lines()].filter(l=>l==='G1 Z0.000').length,4);
const genuine=build([operation(0),operation(90,box,{operation:'parallel',tool:'ball',diameter:4,step:1,areaMode:'silhouette'},2)]);
checkIndex(genuine);
const tooFast=build([entries[0]],box,{degreesPerMinute:300.00099});
assert([...tooFast.lines()].includes('G1 A0.000 F300.000'));

// Deliberately malformed post inputs must fail before any line is returned.
for(const bad of [{postProcessor:'estlcam'},{postProcessor:'grbl'},{sweepRadius:10},{sweepRadius:NaN},
 {fixtureRadius:45},{degreesPerMinute:0},{degreesPerMinute:360001},{degreesPerMinute:Infinity},
 {shape:'cylinder'},{axis:'B'},{length:20},{startAngle:NaN},{clearance:0},{width:-4},{acceleration:0}]){
 assert.throws(()=>build(entries,box,bad));
}
const e=entries[0],r=e.result;
for(const item of [{angle:90},{angle:NaN},{angle:370},{angle:.0001},{toolNumber:0},{toolNumber:256},
 {result:null},{result:{...r,assemblyParts:[]}},{result:{...r,origin:{...r.origin,position:[0,0,0]}}},
 {result:{...r,origin:{...r.origin,axisX:'y+'}}},{needsAreaReview:true},
 {result:{...r,p:{...r.p,rotaryAngle:undefined}}},{parameters:{...e.parameters,rotaryAngle:1}},
 {result:{...r,p:{...r.p,assemblyIds:['one']}}},{result:{...r,p:{...r.p,restMachining:true}}}]){
 assert.throws(()=>build([e,{...e,...item}]));
}
for(const wrong of [[0,0,0,90],[0,0,NaN]]){
 assert.throws(()=>build([e,{...e,result:{...r,paths:[[[10,0,0],wrong]]}}]).lines().next());
}
// Neither a standalone writer nor the normal program writer can drop A,
// including zero degrees or an indexed operation late in a mixed list.
const plain={...e,id:1,parameters:xyzOnly(e.parameters),result:{...r,p:xyzOnly(r.p)}};
const onlyParameters={...plain,parameters:e.parameters};
const onlyResult={...plain,result:r};
for(const postProcessor of ['mach3','grbl','linuxcnc']){
 const options={postProcessor};
 for(const writer of [gcodeLines,postOperationLines]){
  for(const {result} of [e,entries[2]])assert.throws(()=>writer(result,options).next(),/3\+1/);
  assert(!writer(plain.result,options).next().done);
 }
 for(const late of [onlyParameters,onlyResult]){
  const mixed=createProgram([plain,late]);
  assert.throws(()=>programGcodeLines(mixed,options).next(),/3\+1/);
  assert.throws(()=>gcodeLines(mixed,options).next(),/3\+1/);
 }
 assert.throws(()=>programGcodeLines(plan.groups[0].program,options).next(),/3\+1/);
}
assert.equal(JSON.stringify(entries),before);
assert.deepEqual(Array.from(plan.lines()),lines);
assert.equal(plan.groups[1].program.operations[0].result.p.rotaryAngle,90);

// MCP can read an inactive tab even while a normal 3-axis tab is active.
// Refuse before allocating an artifact, including a manually chosen subset.
const hidden={id:'hidden',name:'indexed',active:false,fixtures:[],machine:defaultMachineProfile(),postProcessor:'mach3',revision:123};
let artifacts=0;
const mcp=createMCPApplication({activeProjectId:()=>'three-axis',state:id=>id==='hidden'?hidden:null,busy:()=>null},{uuid:()=>String(++artifacts)});
for(const entry of [e,entries[2],onlyParameters,onlyResult]){
 hidden.entries=[{...entry,id:2}];
 const response=await mcp.call('export_gcode',{projectId:'hidden',operationIds:[2]});
 assert.equal(response.isError,true);
 assert.equal(response.structuredContent.error.code,'NC_ACCESS_DENIED');
 assert.throws(()=>prepareLocalProgram(hidden,{operationIds:[2]}),{code:'INDEXED_POST_REQUIRED'});
}
hidden.entries=[plain,{...e,id:2,selected:false}];
assert.throws(()=>prepareLocalProgram(hidden,{operationIds:[1]}),{code:'INDEXED_POST_REQUIRED'});
assert.equal(artifacts,0);
hidden.entries=[plain];
const standard=await mcp.call('export_gcode',{projectId:'hidden'});
assert.equal(standard.structuredContent.error.code,'NC_ACCESS_DENIED');
assert.equal(prepareLocalProgram(hidden).postProcessorId,'mach3');
assert.equal(artifacts,0);

assert.throws(()=>build([]));
assert.throws(()=>build(Array(21).fill(e)));
assert.throws(()=>build(entries,box,{postProcessor:'grbl',language:'pt'}),/pós-processador Mach3/);
console.log('PASS: indexed Mach3 3+1, asymmetric poses, box/cylinder, safe sweep, signed angles, tool changes, XYZ equivalence and fail-closed preflight.');
