import assert from 'node:assert/strict';
import {test} from 'node:test';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,gcodeLines,rotateModel} from '../../../src/cam/engine.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {guardRotarySetup,rotaryGuardText} from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {createIndexedSimulation,indexedTimingSummary} from '../../../src/cam/rotary/rotary-simulation.js';
import {createRotaryVolume} from '../../../src/cam/rotary/rotary-volume.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {Simulation,simulationMotionSegments,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const kit={...collisions,sweptRadius,createRotaryVolume};
const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery,
 Simulation,simulationMotionSegments,simulationTimingSummary,stoppedLinearMotionDuration};
const model=demoFaces(),custom={letter:'B',stopMs:1450,settleMs:525};
const commands=(plan,opts)=>[...plan.lines(opts)].filter(l=>!l.startsWith('('));
const closes=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);
const requested=[90,90,-90,360,-360,0],grouped=[90,-90,360,-360,0];

// Use actual toolpaths and the mounted chuck, jaw, tailstock and holder checks.
// The 80 mm chuck, rather than the 40 mm square stock, dictates the lift.
function build(postProcessor,{index=custom,angles=requested,reverse=false,mixed=false,maxAngle=360,x=0,overrides={}}={}){
 const machine=validateMachineProfile({...defaultMachineProfile(),holderDiameter:22,holderLength:20,rotaryA:{
  side:'x-',maxFeed:300.0009,acceleration:5,minAngle:-360,maxAngle,
  chuck:{diameter:80,length:24},jaws:{count:4,depth:8,width:8,height:10,phase:0,gripDiameter:40},
  tailstock:{diameter:42,length:26,tipLength:18,tipDiameter:20},...(index?{ddcsIndex:index}:{})}});
 const config={...indexedDefaults(model),length:50,width:40,height:40,reverse};
 const guard=guardRotarySetup(config,machine,kit,k=>rotaryGuardText(k,'en'));
 const geometry=createIndexedGeometry(model,[0,0,0],guard.effective,rotateModel);
 const entries=angles.map((angle,i)=>{
  const v=geometry.pose(angle);
  const parameters=geometry.parameters({operation:'drill',rotaryAngle:angle,areaMode:'stock',tool:'drill',
   diameter:6,flute:24,reach:46,shankDiameter:7,plunge:155,rpm:3000,feed:200,resolution:.25,depth:1,safe:7,step:1,
   drillAngle:118,drillCycle:'simple',drillPeck:4,drillRetract:2,limitBottomRef:'custom',limitBottomOffset:0,
   drillHoles:[{kind:'manual',xy:[v.setup.originX+x+i,v.setup.originY]}],allowance:0,direction:'x',pathControl:'continuous'});
  return {id:i+1,name:'Part A90 '+i,toolNumber:mixed&&i?2:1,parameters,angle,result:generate(v.model,parameters)};
 });
 const seq=createRotaryProgram(entries,{...config,guard,sweepRadius:guard.sweepRadius,degreesPerMinute:guard.degreesPerMinute,
  acceleration:guard.acceleration,postProcessor,language:'en',...overrides},engine);
 return {seq,machine,config};
}

for(const post of ['ddcs41','ddcsexpert']){
 test(post+' indexes a physical X-parallel axis with no modulo shortcut, only at safe Z',()=>{
  const {seq}=build(post,{reverse:true});
  assert.equal(seq.safeZ,45);
  assert.deepEqual(seq.groups.map(g=>g.angle),grouped);
  assert.deepEqual(seq.ddcsIndex,{...custom,postProcessor:post,rate:300,safeZ:45,angles:grouped,reverse:true});
  assert.ok(Object.isFrozen(seq.ddcsIndex)&&Object.isFrozen(seq.ddcsIndex.angles));
  const english=[...seq.lines({language:'en'})];
  assert.ok(english.some(l=>l.includes('B ABOUT X')));
  assert.ok(!english.some(l=>l.includes('A ABOUT X')));
  assert.ok(english.some(l=>l.includes('Part A90 0')),'do not remap the user name');
  assert.ok(english.some(l=>l.includes(post==='ddcs41'?'039':'443')));
  const lines=commands(seq),indexes=lines.filter(l=>/^G1 B/.test(l));
  assert.deepEqual(indexes,grouped.map(a=>'G1 B'+a.toFixed(3)+' F300.000'));
  for(const [i,line] of lines.entries()){
   if(!/^G1 B/.test(line))continue;
   assert.deepEqual(lines.slice(i-4,i+2),['M5','G4 P1450','G0 Z45.000','G4 P1',line,'G4 P525']);
   assert.match(lines.slice(i+2).find(l=>/^G1 /.test(l)),/^G1 Z.* F200\.000$/,'restore drilling feed after angular F');
  }
  assert.equal(lines.filter(l=>/\b[AB][-+\d]/.test(l)).length,grouped.length);
  assert.equal(lines.filter(l=>l==='G4 P3000').length,requested.length);
  assert.ok(!lines.some(l=>/\b(?:G93|G94|G61|G64|M6)\b/.test(l)));
  assert.equal(lines.at(-1),'M30');
  const normal=commands(build(post,{index:null,reverse:true}).seq);
  const xyz=nc=>nc.filter(l=>/^(?:G[01] [XYZ]|[XYZ])/.test(l));
  assert.deepEqual(xyz(lines),xyz(normal),'B only renames the index word');
  assert.deepEqual(normal.filter(l=>/^G1 A/.test(l)),indexes.map(l=>l.replace(' B',' A')));
  for(const [i,l] of normal.entries())if(/^G1 A/.test(l)){
   assert.deepEqual(normal.slice(i-3,i+2),['M5','G0 Z45.000','G4 P1',l,'G4 P1']);
  }
  // From +360 to -360 at 5 degrees/s and 5 degrees/s² takes 145 seconds.
  closes(seq.groups[3].indexSeconds,145);
 });

 test(post+' rejects an unsafe emitted sequence before exposing the first comment',()=>{
  const {seq}=build(post,{angles:[90]});
  const {operations}=seq.groups[0].program,profile=getPostProcessor(post);
  const attempt=(blocks,ddcsIndex=seq.ddcsIndex)=>postRotaryLines(
   ()=>['(OFICINA CAM - SAMPLE)','G21 G17 G90 G94 G40 G49 G80','G54 G61',...blocks,'M30'],
   profile,operations,engine,{ddcsIndex}).next();
  const lift=['M5','G0 Z45.000'],turn='G1 A90.000 F300.000';
  for(const blocks of [
   ['G0 Z45.000',turn],['M5','G0 Z44.999',turn],[...lift,'G1 A90.000 F301.000'],
   [...lift,'G1 A90.000 X2.000 F300.000'],[...lift,'G1 B90.000 F300.000'],lift,
   [...lift,turn,turn],[...lift,turn,'G1 X1.000 B12.000 F100.000']
  ])assert.throws(()=>attempt(blocks));
  for(const change of [{postProcessor:'ddcs31'},{letter:'C'},{stopMs:-1},{settleMs:0},{angles:[90,-90]}]){
   assert.throws(()=>attempt([...lift,turn],{...seq.ddcsIndex,...change}));
  }
 });

 test(post+' timing separates stopped waits from actual rotation and groups consecutive operations',()=>{
  const params={angles:[90,90,-90],reverse:true};
  const {seq,config,machine}=build(post,params);
  const ref=build('mach3',params).seq;
  const timing=s=>indexedTimingSummary(s,machine,engine);
  const baseline=timing(ref),withDelays=timing(seq);
  const waits=(custom.stopMs+1+custom.settleMs)/1000;
  closes(seq.indexSeconds,ref.indexSeconds);
  closes(withDelays.duration-baseline.duration,2*waits);
  closes(timing(build(post,{...params,index:null}).seq).duration-baseline.duration,.004);
  for(const [i,row] of withDelays.perOperation.entries())closes(row.duration-baseline.perOperation[i].duration,i===1?0:waits);
  const sim=createIndexedSimulation({rotaryNC:seq},config,{quality:'standard',machine},kit,engine);
  closes(sim.plan.duration,withDelays.duration);
  const seek=t=>assert.ok(sim.advance(t,100000,Infinity));
  const start=(custom.stopMs+1)/1000,end=start+seq.groups[0].indexSeconds;
  seek(start-.0005);closes(sim.angle,0);
  seek((start+end)/2);closes(sim.angle,45);closes(sim.rotation,-Math.PI/4);
  seek(end+custom.settleMs/2000);closes(sim.angle,90);assert.equal(sim.kind,'dwell');
  assert.equal(sim.stock.removed,0);
  seek(sim.plan.duration);closes(sim.angle,-90);
  assert.ok(sim.stock.removed>0);
 });

 test(post+' guards travel, mounting, manual changes and late changes to an indexed program',()=>{
  assert.throws(()=>build(post,{maxAngle:180}),/travel/i);
  assert.throws(()=>build(post,{overrides:{degreesPerMinute:301}}));
  assert.throws(()=>build(post,{overrides:{sweepRadius:39}}));
  assert.throws(()=>build(post,{x:-16.5,angles:[90]}),e=>e.rotaryHit?.part==='jaws');
  const {seq}=build(post,{mixed:true,angles:[90,-90]});
  assert.throws(()=>seq.lines().next(),/tool|ferramenta/i);
  const code=commands(seq,{manualPause:true}),pause=code.indexOf('M0');
  assert.equal(code.filter(l=>l==='M0').length,1);
  assert.equal(code[pause-1],'M5');
  assert.ok(code.indexOf('G1 B-90.000 F300.000')>pause);
  assert.ok(!code.some(l=>/^(?:M6|T)/.test(l)));
  const changed=build(post,{angles:[90,-90]}).seq;
  if(Object.isFrozen(changed.groups.at(-1)))assert.throws(()=>{changed.groups.at(-1).angle=40;});
  else{
   changed.groups.at(-1).angle=40;
   assert.throws(()=>changed.lines().next(),'reject an unverified last angle before the header');
  }
 });
}

test('DDCS indexing options never change other XYZ+A controller programs',()=>{
 for(const post of ['mach3','mach4','fluidnc','ddcs31']){
  const opts={angles:[90,-90]};
  assert.deepEqual(commands(build(post,opts).seq),commands(build(post,{...opts,index:null}).seq),post);
 }
});
