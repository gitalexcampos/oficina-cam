import assert from 'node:assert/strict';
import {generate,demo,gcodeLines,toWork} from '../../../src/cam/engine.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {operationTimeEstimate,machiningTimeSummary} from '../../../src/cam/time-estimate.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const bore={operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',
 boreMode:'helical',boreDiameter:12,pilotDiameter:0,diameter:4,flute:12,reach:16,depth:1,step:1,
 allowance:0,axialAllowance:0,meshTolerance:.01,millDirection:'climb',radialCorrection:0,finishPasses:1,
 safe:5,top:0,feed:800,plunge:300,rpm:10000,resolution:.5,limitBottomRef:'custom',limitBottomOffset:-8,
 originRef:'custom',originX:1.334,originY:3.666,originAxis:'y-'};
const thread={...bore,...threadToolDefaults,operation:'thread',threadSide:'internal',threadHand:'right',threadStarts:1,
 threadPasses:3,threadDiameter:8,threadPitch:1.25,pilotDiameter:6.8,blankConfirmed:true,holeClearance:.5,threadStandard:'custom'};

// MASSO and Estlcam always treat arc centres as incremental. Set this on the test decoder only.
const decode=(id,lines)=>['masso','estlcam'].includes(id)?['G91.1',...lines]:lines;
const machine=defaultMachineProfile();
const nativePosts=['mach3','grbl','mach4','linuxcnc','fluidnc','masso','estlcam'];
assert.equal(postProcessors.length,10);
function checkEstlcamHelices(lines){
 let start,helical=0;
 for(const line of lines){
  if(!line.startsWith('G'))continue;
  assert.match(line,/^G[0-3] (?:[XYZIJF]-?\d+(?:\.\d+)?\s?)+$/);
  const end={...start,...Object.fromEntries([...line.matchAll(/([XYZ])(-?[\d.]+)/g)].map(m=>[m[1],Number(m[2])]))};
  if(/^G[23] /.test(line)){
   assert.match(line,/ X-?[\d.]+ Y-?[\d.]+ Z-?[\d.]+ I-?[\d.]+ J-?[\d.]+/);
   assert.ok(Math.hypot(end.X-start.X,end.Y-start.Y)>=.002,'no full circles or coincident XY');
   if(end.Z!==start.Z)helical++;
  }
  start=end;
 }
 assert.ok(helical>0);
}
for(const params of [bore,{...thread,millDirection:'conventional'}]){
 const result=generate(demo(),params);
 const entries=[{id:1,toolNumber:4,result}],program=createProgram(entries);
 const key=params.operation==='bore'?'G3':'G2';
 const durations={};
 for(const {id} of postProcessors){
  const options={postProcessor:id,language:'en'},native=nativePosts.includes(id);
  const lines=[...gcodeLines(result,options)],nc=lines.join('\n');
  if(id==='estlcam')checkEstlcamHelices(lines);
  if(params.operation==='thread'&&id!=='estlcam'){
   assert.match(nc,/REQUIRES PRE-BORED HOLE D6\.800/);
   assert.match(nc,/THREAD D8\.000 \/ PITCH 1\.250 MM \/ STARTS 1 \/ RH/);
  }
  assert.equal(lines.some(line=>line.startsWith(key+' ')&&/ Z-.* I.* J/.test(line)),native,id);
  assert.equal(lines.some(line=>/^G[23] /.test(line)),native,id);
  assert.doesNotMatch(nc,/\bG(?:33|76|84)\b/);
  if(native)assert.doesNotMatch(nc,/SEGMENTED HELICES/);
  const motion=motionPlan({...result,motionPost:id}),record=ncMotionRecords(decode(id,lines));
  assert.ok(Math.abs(motion.duration-ncDuration(decode(id,lines)))<1e-8,id+' analytic XYZ length');
  assert.equal(record.moves.length,motion.segments.length,id);
  for(const [i,[mode,x,y,z,feed]] of record.moves.entries()){
   const segment=motion.segments[i],pt=toWork(segment.b,result.origin);
   assert.equal(segment.kind==='rapid'?'G0':'G1',mode);
   assert.equal(segment.feed,feed);
   assert.ok(Math.hypot(x-pt[0],y-pt[1],z-pt[2])<1e-8,id+' segment '+i);
  }
  const combined=[...programGcodeLines(program,options)];
  assert.deepEqual(ncMotionRecords(decode(id,combined)),record);
  if(id==='estlcam'){
   const equipped=[...programGcodeLines(program,{...options,estlcamChange:'v12',estlcamOutput:'both',estlcamRpmPause:true})];
   assert.ok(equipped.includes('M6 T4'));
   checkEstlcamHelices(equipped);
   assert.deepEqual(ncMotionRecords(decode(id,equipped)),record);
  }
  assert.equal(motion.segments.some(s=>s.arc&&Math.abs(s.b[2]-s.a[2])>1e-6),native);
  durations[id]=operationTimeEstimate(result,undefined,machine,id).duration;
  assert.ok(durations[id]>motion.duration+2.99);
  assert.equal(machiningTimeSummary(entries,{machine,motionPost:id}).duration,durations[id]);
  assert.equal(motionPlan({...program,motionPost:id},machine).duration,durations[id]);
 }
 assert.equal(durations.mach3,durations.estlcam,'both posts use the same validated helical motion');
 assert.notEqual(durations.estlcam,durations.ddcs41,'post change cannot reuse stale duration');
 const linear=[...gcodeLines(result,{postProcessor:'mach3',linearArcs:true})];
 assert.ok(!linear.some(line=>/^G[23] /.test(line)));
 assert.deepEqual(ncMotionRecords(linear),ncMotionRecords(gcodeLines(result,{postProcessor:'ddcs41',ddcsArcs:true})));
 assert.deepEqual(ncMotionRecords(linear),ncMotionRecords(gcodeLines(result,{postProcessor:'estlcam',linearArcs:true})));
 assert.deepEqual(ncMotionRecords(linear),ncMotionRecords(programGcodeLines(program,{postProcessor:'estlcam',linearArcs:true})));
 for(const mutate of [
  r=>r.paths[0][1][2]+=.1,
  r=>r.pathArcs[0].pop(),
  r=>r.pathArcs[0][0].clockwise=!r.pathArcs[0][0].clockwise,
  r=>r.pathSegmentFeeds[0][5]++
 ]){
  const bad=structuredClone(result);mutate(bad);
  for(const postProcessor of ['mach3','estlcam']){
   assert.throws(()=>gcodeLines(bad,{postProcessor}).next(),/helicoidal alterado/);
  }
 }
}

// A 4.06 mm hole with a 4 mm mill leaves just 0.03 mm of orbital radius.
// The native centre fit rejects this case and retains the certified G1 rows.
const tiny=generate(demo(),{...bore,boreDiameter:4.06});
const tinyLines=[...gcodeLines(tiny,{postProcessor:'estlcam'})];
assert.ok(!tinyLines.some(line=>/^G[23] /.test(line)));
assert.deepEqual(ncMotionRecords(tinyLines),ncMotionRecords(gcodeLines(tiny,{postProcessor:'ddcs41'})));
assert.ok(!motionPlan({...tiny,motionPost:'estlcam'}).segments.some(s=>s.arc));

// A mandrel slightly smaller than the minor diameter clears the analytic
// helix but touches an inward chord on the linear-only posts. Either unsafe
// variant must block calculation since controller changes keep the toolpath.
const external={...thread,threadPitch:1,limitBottomOffset:-7.85,threadSide:'external',pilotDiameter:8,
 threadMinorDiameter:6.6,threadPasses:1,finishPasses:0,holeClearance:4.5,holderDiameter:20,holderLength:30};
const cut=generate(demo(),external);
const mandrel={id:'mandrel',name:'Mandrel',type:'cylinder',diameter:6.6-2*.00215,x:15,y:15,z:-5,height:1,clearance:0};
function contacts(motionPost){
 return analyzeFixtureCollisions(cut,[mandrel],{segments:motionPlan({...cut,motionPost}).segments}).collisions;
}
assert.equal(contacts('mach3').length,0);
assert.equal(contacts('estlcam').length,0);
assert.equal(contacts('ddcs41')[0].component,'cutter');
assert.throws(()=>generate(demo(),external,null,{fixtures:[mandrel]}),e=>e.code==='FIXTURE_COLLISION');
const ok=generate(demo(),external,null,{fixtures:[{...mandrel,diameter:6.56}]});
assert.ok(ok.fixtureReport.linearCheckedSegments>0&&ok.fixtureReport.checkedSegments>0);
assert.match([...gcodeLines(ok,{language:'en'})].join('\n'),/REQUIRES PREPARED BOSS D8\.000/);

// Measure the lead on complete turns in decoded G-code, including linear
// controllers. Both endpoints of each full turn have identical work XY.
for(const depth of [7,8,10])for(const millDirection of ['climb','conventional']){
 const r=generate(demo(),{...thread,threadPasses:1,finishPasses:0,millDirection,limitBottomOffset:-depth});
 const a=r.pathArcs[0][0],start=toWork(r.paths[0][a.start],r.origin).map(x=>Number(x.toFixed(3)));
 for(const {id} of postProcessors){
  const {moves}=ncMotionRecords(decode(id,programGcodeLines(createProgram([{id:1,toolNumber:19,result:r}]),{postProcessor:id})));
  const turns=moves.filter(([kind,x,y])=>kind==='G1'&&Math.hypot(start[0]-x,start[1]-y)<1e-8);
  assert.ok(turns.length>3,id);
  for(let i=1;i<turns.length;i++)assert.ok(Math.abs(Math.abs(turns[i][3]-turns[i-1][3])-1.25)<1e-9,id+' pitch '+depth);
 }
}
