import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolveOrigin,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {postProcessors,getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {setupOffsetLines,setupProgramLines} from '../../../src/postprocessors/setup-program.js';

const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:6,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:1,originY:2,originZ:'custom',originZValue:.5};
const modelSize=[20,20,10];
function entry(toolNumber=1,params={}){
 const parameters={...p,...params};
 return {toolNumber,name:'G54 Project '+'A'.repeat(60)+' G54',result:{p:parameters,modelSize,origin:resolveOrigin(modelSize,parameters),paths:[[[2,2,-1],[4,2,-1],[4,3,-1]]]}};
}
function job(workOffset,toolNumber=1,params={}){
 return {name:'G54 Part )\nG0 X-999 (',workOffset,program:createProgram([entry(toolNumber,params)])};
}
const commands=lines=>lines.filter(s=>!s.startsWith('('));
const motion=lines=>commands(lines).filter(s=>/^(?:G[01234] |[XYZ]|S\d|M5$)/.test(s));

test('G54 is byte-stable, other work offsets preserve operator names, wrapped comments and motion',()=>{
 for(const {id:postProcessor} of postProcessors)for(const language of [undefined,'en','pt','de','es','it','fr','ru','tr']){
  const current=job('G54'),original=[...programGcodeLines(current.program,{postProcessor,language})];
  assert.deepEqual([...setupOffsetLines(original,'G54',language)],original);
  const adjusted=[...setupOffsetLines(original,'G59',language)];
  assert.deepEqual(motion(adjusted),motion(original));
  assert.deepEqual(commands(adjusted),commands(original).map(s=>s.replace('G54','G59')));
  assert.ok(adjusted.some(s=>s.includes('G54 Project')));
  assert.ok(adjusted.some(s=>s.includes('G59')&&s.startsWith('(')));
  assert.deepEqual(adjusted.filter(s=>s.includes('G54')),original.filter(s=>s.includes('G54 Project')||s.includes('AAAA')&&s.includes('G54')));
 }
 assert.deepEqual([...setupOffsetLines(['(OP 1 / A0 DEG / G54 part)','G54 G64'],'G59')],['(OP 1 / A0 DEG / G54 part)','G59 G64']);
});

for(const postProcessor of ['linuxcnc','fluidnc']){
 const linux=postProcessor==='linuxcnc',options={postProcessor,language:'en'};
 test(postProcessor+' | M6 uses a verified tool identity, restores modes and keeps all planned motion',()=>{
  const entries=[entry(1),entry(1,{rpm:9000}),entry(8,{diameter:3}),entry(1)],program=createProgram(entries);
  const before=structuredClone(program);
  const managed={...options,controllerTools:true,coolant:'flood'};
  const manual=commands([...programGcodeLines(program,{...options,manualPause:true})]);
  const lines=[...programGcodeLines(program,managed)],nc=commands(lines);
  const path=lines=>motion(lines).filter(l=>l!=='M5');
  assert.deepEqual(path(nc),path(manual));
  assert.deepEqual(nc.filter(l=>/^T/.test(l)),['T1 M6','T8 M6','T1 M6']);
  assert.deepEqual(nc.filter(l=>/^G43/.test(l)),linux?['G43 H1','G43 H8','G43 H1']:[]);
  assert.ok(!lines.some(l=>/\b(?:G49|M0)\b/.test(l)));
  assert.deepEqual(nc.filter(l=>/^M[789]$/.test(l)),Array(4).fill(['M8','M9']).flat());
  for(const [i,l] of nc.entries()){
   if(l==='M8')assert.match(nc[i-1],/ M3$/);
   if(l==='M9')assert.deepEqual(nc.slice(i-(linux?1:2),i+2),['G0 Z5.500',...(linux?[]:['G4 P0']),'M9','M5']);
   if(!l.startsWith('T'))continue;
   assert.deepEqual(nc.slice(i-3,i),['M5','G21 G17 G90 G94 G40 G80','G54']);
   const resume=nc.slice(i+1,nc.indexOf('G0 Z5.500',i+1));
   assert.deepEqual(resume,['M5','G21 G17 G90 G94 G40 G80','G91.1',...(linux?['G97','G54 G64 P0.010000 Q0','G43 H'+l.slice(1,-3)]:['G54'])]);
  }
  assert.deepEqual(program,before);
  const setup=[{program,workOffset:'G59.2'}];
  const joint=commands([...setupProgramLines(setup,managed)]);
  assert.deepEqual(joint,nc.map(l=>l.replace('G54','G59.2')));
  assert.throws(()=>programGcodeLines(program,options).next(),/uma ferramenta/);
  assert.throws(()=>programGcodeLines(program,{...managed,manualPause:true}).next(),/M6.*M0/);
  assert.throws(()=>gcodeLines(entries[0].result,managed).next(),/M6.*XYZ/);
  assert.throws(()=>setupProgramLines([...setup,job('G55')],managed).next(),/M6.*XYZ/);
  for(const params of [{diameter:2},{holderDiameter:18,holderLength:19},{shankDiameter:4.1}]){
   const bad=createProgram([...entries,entry(1,params)]);
   assert.throws(()=>programGcodeLines(bad,managed).next(),/número de ferramenta diferente/);
  }
 });
 test(postProcessor+' | coolant is opt-in and independent of tool selection, setups and feeds',()=>{
  const result=entry().result,base=[...gcodeLines(result,options)];
  assert.deepEqual([...gcodeLines(result,{...options,coolant:'off'})],base);
  for(const [coolant,word] of [['mist','M7'],['flood','M8']]){
   const code=commands([...gcodeLines(result,{...options,coolant})]);
   assert.deepEqual(code.filter(l=>l!==word&&l!=='M9'),commands(base));
   assert.equal(code[code.indexOf(word)-1],'S12000 M3');
   assert.equal(code[code.indexOf('M9')+1],'M5');
   const jobs=['G59.1','G59.2','G59.3'].map(offset=>job(offset));
   const combined=commands([...setupProgramLines(jobs,{...options,coolant})]);
   assert.deepEqual(combined.filter(l=>/^M[0789]$/.test(l)),[word,'M9','M0',word,'M9','M0',word,'M9']);
   assert.ok(!combined.some(l=>/\bG54\b/.test(l)));
   for(const {workOffset} of jobs)assert.ok(combined.some(l=>l.split(' ').includes(workOffset)));
  }
  assert.throws(()=>gcodeLines(result,{...options,coolant:'M8\nG0 Z0'}).next(),/Refrigeração/);
 });
}
test('Unsupported profiles cannot inherit controller options or extended offsets',()=>{
 for(const {id:postProcessor} of postProcessors.filter(p=>!p.controllerTools)){
  const {program}=job('G54');
  assert.throws(()=>programGcodeLines(program,{postProcessor,controllerTools:true}).next(),/M6/);
  if(!getPostProcessor(postProcessor).coolant)assert.throws(()=>programGcodeLines(program,{postProcessor,coolant:'mist'}).next(),/Refrigeração/);
  assert.throws(()=>setupOffsetLines(['G54'],'G59.3','en',postProcessor).next(),/G54.*G59/);
 }
});
test('Estlcam uses one manual zero, even if two setups repeat the same offset',()=>{
 const options={postProcessor:'estlcam',language:'en'};
 for(const offset of ['G54','G59']){
  const lines=[...setupProgramLines([job(offset)],options)];
  assert.ok(lines.some(line=>line.startsWith('(')&&line.includes(offset)));
  assert.ok(!commands(lines).some(line=>/\bG5[4-9]\b/.test(line)));
  assert.equal(commands(lines).at(-1),'M5');
  assert.throws(()=>setupProgramLines([job('G54'),job(offset)],options).next(),/Estlcam/);
 }
});
for(const {id:postProcessor,ddcs} of postProcessors.filter(post=>post.id!=='estlcam'))test(postProcessor+' G54 through G59 keep local coordinates, offsets, stops and clearance',()=>{
 const options={postProcessor,language:'en'};
 const jobs=Array.from({length:6},(_,i)=>job('G'+(54+i),1,{safe:6+i,originX:i+1,originZValue:3*i+.5}));
 const snapshot=structuredClone(jobs);
 const lines=[...setupProgramLines(jobs,options)],code=commands(lines);
 assert.deepEqual(jobs,snapshot);
 assert.equal(lines.filter(line=>line.includes('COMPLETE PROGRAM')).length,1);
 assert.ok(!lines.some(line=>line.includes('THROUGHOUT')));
 assert.deepEqual(code.filter(s=>s==='M30'||s==='M2'),[postProcessor==='linuxcnc'?'M2':'M30']);
 assert.equal(code.filter(s=>s==='M0').length,5);
 assert.equal(code.filter(s=>s==='M5').length,6);
 assert.ok(!code.some(s=>/\bG(?:28|53|92|10)\b|X-999/.test(s)));
 assert.equal(lines.filter(s=>s.includes('G54 Part')).length,jobs.length);
 if(postProcessor==='grbl')assert.ok(lines.every(s=>s.length<=79));
 if(postProcessor==='ddcs31')assert.ok(!code.some(s=>s.includes('G49')));
 if(ddcs||postProcessor==='grbl'||postProcessor==='fluidnc')assert.ok(!code.some(s=>s.includes('G64')));
 const expected=jobs.flatMap(job=>motion([...programGcodeLines(job.program,options)]));
 assert.deepEqual(motion(lines),expected);
 const changes=code.flatMap((line,index)=>line==='M0'?[index]:[]);
 for(const [i,stop] of changes.entries()){
  const next=jobs[i+1],offset=next.workOffset;
  const before=code.slice(0,stop),after=code.slice(stop+1);
  assert.equal(before.at(-1),'G90 '+offset+(['ddcs31','masso'].includes(postProcessor)?'':' G49'));
  assert.equal(before.at(-2),'M5');
  assert.equal(before.findLast(s=>/^G0 /.test(s)),'G0 Z'+(5.5-2*i).toFixed(3));
  const safe=(5.5-2*(i+1)).toFixed(3);
  assert.ok(lines.some(s=>s.includes('SAFE Z IN '+offset+' / Z'+safe)));
  const z=after.indexOf('G0 Z'+safe),xy=after.findIndex(s=>/[XY]-?\d/.test(s)),spindle=after.indexOf('S12000 M3');
  assert.ok(z>0&&spindle>z&&xy>spindle);
  assert.ok(after.slice(0,z).some(s=>s.startsWith(offset)));
  if(postProcessor==='mach3'||postProcessor==='mach4')assert.ok(after.slice(0,z).includes(offset+' G64'));
  if(postProcessor==='linuxcnc')assert.ok(after.slice(0,z).includes(offset+' G64 P0.010000 Q0'));
 }
});

test('tool identity and post restrictions span setup boundaries even when the WCS repeats',()=>{
 for(const post of postProcessors){
  const options={postProcessor:post.id,language:'en'};
  const changed=[job('G55'),job('G55',2,{diameter:3})],conflict=[job('G54'),job('G59',1,{diameter:3})];
  if(post.supportsToolChanges){
   const code=commands([...setupProgramLines(changed,options)]);
   assert.deepEqual(code.filter(s=>s.startsWith('T')),['T1','T2 M6']);
   const change=code.indexOf('T2 M6');
   assert.equal(code[change-1],'M0');
   assert.deepEqual(code.slice(change+1,change+4),['M5','G90 G55 G49','M0']);
   if(post.id==='mach3')assert.ok([...setupProgramLines(conflict,options)].includes('T1 M6'));
   else assert.throws(()=>setupProgramLines(conflict,options).next());
  }else{
   assert.throws(()=>setupProgramLines(changed,options).next());
   assert.throws(()=>setupProgramLines(conflict,options).next());
  }
  if(post.manualPause){
   const manual={...options,manualPause:true};
   const lines=[...setupProgramLines(changed,manual)],code=commands(lines);
   assert.ok(!code.some(s=>s.startsWith('T')||s.includes('M6')));
   assert.equal(code.filter(s=>s==='M0').length,1);
   assert.ok(lines.some(s=>s.includes('SAME GAUGE LENGTH')&&s.includes('T2')));
   assert.throws(()=>setupProgramLines(conflict,manual).next());
  }
 }
});

test('internal changes use the current WCS, with only one start and program end',()=>{
 const jobs=[job('G54'),{...job('G58'),program:createProgram([entry(2),entry(3)])}];
 const code=commands([...setupProgramLines(jobs,{postProcessor:'mach4'})]);
 assert.deepEqual(code.filter(s=>s.startsWith('T')),['T1','T2 M6','T3 M6']);
 assert.equal(code.filter(s=>s==='M0').length,3);
 assert.equal(code.at(-1),'M30');
 assert.ok(!code.slice(code.indexOf('T2 M6')).some(s=>s.includes('G54')));
 const internal=code.indexOf('T3 M6');
 assert.deepEqual(code.slice(internal+1,internal+3),['G90 G58 G49','M0']);
});

test('all sections are validated before a preview receives even its first line',()=>{
 for(const offset of ['G53','G59.1','G54 G0 X100','g55','G54\n','',null,55]){
  assert.throws(()=>setupOffsetLines(['G54'],offset,'en').next(),/G54.*G59/);
  assert.throws(()=>setupProgramLines([job('G54'),job(offset)]).next(),/G54.*G59/);
 }
 assert.throws(()=>setupProgramLines([]).next());
 assert.throws(()=>setupProgramLines([job('G55'),{...job('G56'),postProcessor:'grbl'}]).next());
 assert.throws(()=>setupProgramLines([job('G55'),job('G56',256)]).next());
 assert.throws(()=>setupProgramLines([job('G55'),job('G56',1,{safe:0})]).next());
 assert.throws(()=>setupProgramLines([job('G55'),job('G56',1,{safe:.00001})]).next());
 for(const rotary of [{rotaryAngle:90},{rotaryFinish:{}},{cylinderTrace:{}}]){
  assert.throws(()=>setupProgramLines([job('G55'),job('G56',1,rotary)]).next());
 }
 const broken=job('G58');
 broken.program.operations[0].result.paths[0][2][1]=NaN;
 for(const {id:postProcessor} of postProcessors)assert.throws(()=>setupProgramLines([job('G54'),broken],{postProcessor}).next());
 assert.throws(()=>setupProgramLines(Array(21).fill(job('G56'))).next(),/20/);
 const huge=job('G57',1,{operation:'facing'});
 huge.program.operations[0].result.paths=[Array(1000001)];
 assert.throws(()=>setupProgramLines([huge,huge]).next(),/milh/);
});

test('Turkish setup warnings follow the UI even with ASCII English NC comments',()=>{
 const options={postProcessor:'mach3',language:'en',uiLanguage:'tr'};
 assert.throws(()=>setupProgramLines([],options).next(),/tüm kurulumlardaki operasyonları hesaplayın/);
 assert.throws(()=>setupProgramLines([job('G60')],options).next(),/G54 ile G59 arasında/);
 const jobs=[job('G54'),job('G55')];
 assert.deepEqual([...setupProgramLines(jobs,options)],[...setupProgramLines(jobs,{...options,uiLanguage:'en'})]);
});
