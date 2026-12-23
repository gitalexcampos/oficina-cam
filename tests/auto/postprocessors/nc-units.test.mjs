import test from 'node:test';
import assert from 'node:assert/strict';
import {gcodeLines,resolveOrigin,generate,demo,fromWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {cutterComment} from '../../../src/tools/cutter.js';
import {ncOutputFormat} from '../../../src/postprocessors/post-processors.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {tapToolDefaults} from '../../../src/tools/tap-tool.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {getPostProcessor,postProcessors,supportsInchOutput,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcodeLines,toolFilePrograms} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {customProgramLines,cpsJobLines} from '../../../src/postprocessors/custom-program.js';

const supported=['mach3','grbl','linuxcnc','mach4','fluidnc','masso'];
const modelSize=[60,60,25],p={operation:'parallel',tool:'flat',diameter:6.35,flute:20,resolution:.5,
 feed:1270,plunge:254,rpm:12000,safe:6.35,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'stock'};
const result={p,modelSize,origin:resolveOrigin(modelSize,p),paths:[[[2.54,2.54,-1],[25.4,12.7,-3.175],[28.9011,21.7713,-3.1115]]]};
const entry=(id,toolNumber=1)=>({id,name:'Slot '+id,toolNumber,result});
const program=createProgram([entry(1),entry(2)]);
const jobs=['G54','G55'].map(workOffset=>({workOffset,name:workOffset,program}));
const options=postProcessor=>({postProcessor,language:'en',outputUnit:'in'});

// Independent word-by-word replay in physical mm. Ignore comments, but
// compare all modal blocks, dwell durations, spindle RPM and tool numbers.
function compare(emit,opts){
 const mm=[...emit({...opts,outputUnit:'mm'})],inch=[...emit({...opts,outputUnit:'in'})];
 assert.deepEqual(mm,[...emit({...opts,outputUnit:undefined})]);
 const commands=lines=>lines.filter(line=>!line.startsWith('('));
 const metric=commands(mm),imperial=commands(inch);
 assert.equal(metric.length,imperial.length);
 assert.ok(imperial.some(line=>/^G20\b/.test(line)));
 assert.ok(!imperial.some(line=>/\bG21\b/.test(line)));
 const words=line=>Array.from(line.matchAll(/([A-Z])(-?\d+(?:\.\d+)?)/g),m=>[m[1],Number(m[2])]);
 for(const [i,line] of metric.entries()){
  const a=words(line),b=words(imperial[i]);
  assert.deepEqual(a.map(w=>w[0]),b.map(w=>w[0]));
  for(const [j,[letter,value]] of a.entries()){
   const actual=b[j][1];
   if(letter==='F'&&opts.postProcessor==='ddcs31')assert.equal(actual,value);
   else if('XYZIJKFR'.includes(letter)||letter==='P'&&line.includes('G64')){
    assert.ok(Math.abs(value-actual*25.4)<.00000026,line+' / '+imperial[i]);
    if(letter==='Z')assert.ok(actual*25.4>=value-1e-9);
    if(letter==='F'||letter==='P')assert.ok(actual>0&&actual*25.4<=value+1e-9);
   }else assert.equal(actual,letter==='G'&&value===21?20:value);
  }
 }
 if(opts.postProcessor==='grbl')assert.ok(inch.every(line=>line.length<=79));
 return inch;
}
test('G20 is explicit on every XYZ operation, setup and separate tool file, with identical physical moves',()=>{
 const before=structuredClone(result);
 for(const id of supported){
  assert.equal(supportsInchOutput(getPostProcessor(id)),true);
  const opts=options(id);
  const single=compare(o=>gcodeLines(result,o),opts);
  assert.ok(single.some(s=>s.includes('X1.00000000 Y0.50000000 Z-0.12500000 F50.00000000')));
  compare(o=>programGcodeLines(program,o),opts);
  const both=compare(o=>setupProgramLines(jobs,o),opts);
  assert.ok(both.includes('G0 Z0.25000000')&&both.some(s=>s.includes('Z0.25000000 IN')));
  const mixed=createProgram([entry(1),entry(2,2),entry(3)]);
  const files=toolFilePrograms(mixed,getPostProcessor(id),{separateTools:true});
  assert.equal(files.length,3);
  for(const group of files)compare(o=>programGcodeLines(group,o),opts);
  if(id!=='grbl'){
   const managed=['masso','linuxcnc','fluidnc'].includes(id);
   compare(o=>programGcodeLines(mixed,o),{...opts,controllerTools:managed});
   if(id==='masso'){
    const changing=[jobs[0],{...jobs[1],program:createProgram([entry(3,2)])}];
    compare(o=>setupProgramLines(changing,o),{...opts,controllerTools:true});
   }
  }
 }
 assert.deepEqual(result,before);
});

test('XYZ arcs in each plane, rotated origin, G64 P tolerance and G53 retract use the requested unit',()=>{
 const params={...p,originRef:'custom',originX:1,originY:2,originAxis:'y-',originZ:'custom',originZValue:.5,meshTolerance:.004};
 const origin=resolveOrigin(modelSize,params),paths=[],pathArcs=[];
 for(const [plane,[u,v,w]] of Object.entries({G17:[0,1,2],G18:[2,0,1],G19:[1,2,0]})){
  const path=Array.from({length:100},(_,i)=>{
   const point=[0,0,0],a=.123+i*.03;
   point[u]=6+4*Math.cos(a);point[v]=4+4*Math.sin(a);point[w]=1;
   return fromWork(point,origin);
  });
  const arcs=fitMach3Arcs(path,origin,.1,()=>true,{planes:[plane]});
  assert.ok(arcs.length);paths.push(path);pathArcs.push(arcs);
 }
 const example={p:params,modelSize,origin,paths,pathArcs};
 const machine={...defaultMachineProfile(),retractReference:{minZ:-150,maxZ:0,parkZ:-10,storedZ:-15,parkXY:{minX:-300,maxX:300,minY:-50,maxY:300,x:-20,y:150}}};
 for(const id of supported){
  const opts=options(id);
  const lines=compare(o=>gcodeLines(example,o),opts);
  assert.ok(lines.some(line=>/^G[23](?:X| )/.test(line)));
  const parked=compare(o=>gcodeLines(result,o),{...opts,retractMethod:'G53',machine,machineReturn:{end:'park',confirmed:true,zeroZ:-80}});
  assert.equal(parked.filter(s=>s.startsWith('G53 G0 Z')).length,2);
  assert.ok(parked.at(-2).startsWith('G53 G0 X'));
 }
 // The last inch digit would put X beyond the configured positive limit.
 machine.retractReference.parkXY.x=machine.retractReference.parkXY.maxX=10;
 const opts={...options('mach3'),retractMethod:'G53',machine,machineReturn:{end:'park',confirmed:true,zeroZ:-80}};
 assert.throws(()=>gcodeLines(result,opts).next(),/machine limits/i);
 assert.doesNotThrow(()=>[...gcodeLines(result,{...opts,outputUnit:'mm'})]);
});

test('special cutter comments use output units while preserving angles and tooth counts',()=>{
 const tool={tool:'dovetail',diameter:12.7,flute:6.35,dovetailAngle:14};
 assert.equal(cutterComment(tool,'en'),'(DOVETAIL / MAX D 12.7 / ANGLE PER SIDE 14 / FLUTE 6.35)');
 const inch=ncOutputFormat({outputUnit:'in'}).description;
 assert.equal(cutterComment(tool,'en',inch),'(DOVETAIL / MAX D 0.500000 / ANGLE PER SIDE 14 / FLUTE 0.250000)');
 const thread={tool:'threadMill',diameter:6.35,threadAngle:60,threadTeeth:5,threadPitchMin:1.27,threadPitchMax:2.54};
 assert.match(cutterComment(thread,'en',inch),/D0\.250000 \/ 60 DEG \/ N5 \/ P0\.050000-0\.100000/);
});

test('MASSO canned drilling converts R, depth and feed without scaling dwell time',()=>{
 const r=generate(demo(),{...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle:'dwell',
  drillHoles:[{kind:'manual',xy:[20,20]}],drillRetract:2,drillPeck:4,drillChipLift:.25,drillDwell:.125,drillDwellUnit:'seconds',
  safe:10,top:0,originRef:'stock',areaMode:'stock',limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:302.555,rpm:3000});
 const lines=compare(o=>gcodeLines(r,o),{...options('masso'),massoCycles:true});
 assert.ok(lines.some(line=>/^G98 G82 .* R[\d.]+ P125 F/.test(line)));
});

test('LinuxCNC synchronized tap uses inch/rev for G33.1 K while preserving rpm',()=>{
 const machine={...defaultMachineProfile(),tapping:{controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:800,overrun:.8}};
 const opts={...options('linuxcnc'),machine};
 const r=generate(demo(),{...tapToolDefaults,operation:'tap',tapLeadLength:2,blankConfirmed:true,drillHoles:[{kind:'manual',xy:[20,20]}],
  drillRetract:3,drillPilotDepth:10,feed:400,plunge:400,rpm:400,safe:6,areaMode:'stock',resolution:.4,step:1,
  top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:4,originAxis:'x+',originZ:'model-top',
  limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset:-8},undefined,opts);
 const lines=compare(o=>gcodeLines(r,o),opts);
 assert.ok(lines.some(line=>line.startsWith('G33.1 Z')&&line.includes(' K0.03937')));
});

test('DDCS 3.1 G20 changes linear coordinates and keeps linear F in mm/min',()=>{
 const opts=options('ddcs31');
 for(const emit of [o=>gcodeLines(result,o),o=>programGcodeLines(program,o),o=>setupProgramLines(jobs,o)]){
  const code=compare(emit,opts);
  assert.ok(code.some(s=>s.includes('X1.00000000 Y0.50000000 Z-0.12500000 F1270.000')));
  assert.ok(code.some(s=>/MM\/MIN/.test(s)));
 }
});

test('Estlcam requires matching external length and feed units for each inch export',()=>{
 const opts=options('estlcam'),confirmed={...opts,estlcamInchConfirmed:true};
 for(const emit of [o=>gcodeLines(result,o),o=>programGcodeLines(program,o),o=>setupProgramLines(jobs.slice(0,1),o)]){
  for(const estlcamInchConfirmed of [false,undefined,'true']){
   assert.throws(()=>emit({...opts,estlcamInchConfirmed}).next(),/Confirm Estlcam/);
  }
  const code=[...emit(confirmed)];
  assert.ok(code.some(s=>s.startsWith('(ESTLCAM XYZ - IN / IN/MIN')));
  assert.ok(code.some(s=>s.includes('X1.00000000 Y0.50000000 Z-0.12500000 F50.00000000')));
  assert.ok(!code.some(s=>/^G2[01]\b/.test(s)));
 }
 const mixed=createProgram([entry(1),entry(2,2),entry(3)]);
 const code=[...programGcodeLines(mixed,{...confirmed,estlcamChange:'v12'})].filter(s=>!s.startsWith('('));
 assert.equal(code.filter(s=>s.startsWith('M6 ')).length,3);
 for(const [i,line] of code.entries())if(line.startsWith('M6 ')){
  assert.deepEqual(code.slice(i+1,i+4),['M5','M00','G0 Z0.25000000']);
 }
});

test('no automatic metric fallback on unsupported, invalid or custom output modes',async()=>{
 for(const post of postProcessors){
  const enabled=[...supported,'ddcs31','estlcam'].includes(post.id);
  assert.equal(supportsInchOutput(post.id,{rotary:true}),enabled&&post.indexed===true);
  if(enabled)continue;
  assert.equal(supportsInchOutput(post.id),false);
  for(const emit of [o=>gcodeLines(result,o),o=>programGcodeLines(program,o),o=>setupProgramLines(jobs,o)])
   assert.throws(()=>emit(options(post.id)).next(),/millimeters/);
 }
 for(const outputUnit of ['',null,'project','inch','cm','MM'])assert.throws(()=>gcodeLines(result,{outputUnit}).next(),/millimeters/);
 const opts=options('mach3');
 assert.throws(()=>postRotaryLines(null,getPostProcessor('ddcs41'),[],null,options('ddcs41')).next(),/millimeters/);
 assert.throws(()=>customProgramLines(jobs,{},opts).next(),/millimeters/);
 await assert.rejects(()=>cpsJobLines(jobs,{},opts),/millimeters/);
});
