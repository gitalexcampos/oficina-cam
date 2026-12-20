import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generate,demo,resolveOrigin,gcodeLines} from '../../../src/cam/engine.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';

const options={postProcessor:'masso',language:'en',controllerTools:true,coolant:'flood'};
const params={operation:'parallel',tool:'ball',diameter:4,flute:18,feed:750,plunge:240,rpm:12000,safe:6,
 resolution:.5,depth:1,allowance:0,direction:'x',top:0,originRef:'custom',originX:3,originY:4,originZ:'custom',originZValue:1.5};
const modelSize=[50,30,16];
function entry(toolNumber,extra={}){
 const p={...params,...extra};
 return {toolNumber,name:'M6 )\nT99 M6 (',result:{p,origin:resolveOrigin(modelSize,p),modelSize,paths:[[[9,10,-1],[12,10,-1],[15,12,-1]]]}};
}
function job(workOffset,...rows){return {workOffset,program:createProgram(rows)};}
const commands=lines=>[...lines].filter(b=>!b.startsWith('('));
const modes=['G21','G17','G90','G94','G40','G80'];
const changes=nc=>nc.filter(l=>l.startsWith('T'));
const motion=nc=>nc.filter(l=>/^G[0123] /.test(l));
function checkChanges(nc,offsets){
 let count=0,on=false,spinning=false,lastMotion='';
 for(const [i,line] of nc.entries()){
  if(line==='M8'||line==='M7')on=true;
  if(line==='M9')on=false;
  if(line==='M5')spinning=false;
  if(/ M3$/.test(line))spinning=true;
  if(/^G[0123] /.test(line))lastMotion=line;
  if(!line.startsWith('T'))continue;
  if(count)assert.match(lastMotion,/^G0 Z/);
  else assert.equal(lastMotion,'','no Z move with an unknown tool');
  const wcs=offsets[count++];
  assert.ok(!spinning&&!on);
  assert.deepEqual(nc.slice(i-8,i),[...modes,wcs,'M5']);
  assert.equal(nc[i+1],'M5');
  const next=nc.findIndex((l,j)=>j>i&&/^G[0123] /.test(l));
  assert.match(nc[next],/^G0 Z/);
  assert.deepEqual(nc.slice(next-7,next),[...modes,wcs]);
 }
 assert.equal(count,offsets.length);
 assert.equal(nc.filter(l=>l==='M30').length,1);
 assert.deepEqual(nc.slice(-3),['M9','M5','M30']);
 assert.ok(!nc.some(l=>/\bG(?:43|49|53|92|10)\b/.test(l)));
}

test('MASSO XYZ · explicit M6, same tool retained, one T per assembly and no motion drift',()=>{
 const entries=[entry(1),entry(1,{rpm:9600}),entry(100,{diameter:3}),entry(1)],program=createProgram(entries);
 const before=structuredClone(program);
 const blocks=[...programGcodeLines(program,options)],nc=commands(blocks);
 assert.ok(blocks.some(l=>l.includes('AUTO TOOL ZERO')&&l.includes('F4')));
 assert.ok(!blocks.some(l=>l.includes('REQUIRES A MACRO')||l.includes('ONE TOOL PER FILE')));
 assert.deepEqual(changes(nc),['T1 M6','T100 M6','T1 M6']);
 assert.ok(!nc.includes('M0'));
 checkChanges(nc,['G54','G54','G54']);
 const original=entries.flatMap(e=>motion(commands(gcodeLines(e.result,{postProcessor:'masso'}))));
 assert.deepEqual(motion(nc),original);
 assert.deepEqual(program,before);
 assert.throws(()=>programGcodeLines(program,{postProcessor:'masso'}).next(),/uma ferramenta/);
 assert.deepEqual(changes(commands(programGcodeLines(createProgram([entry(1)]),{postProcessor:'masso'}))),[]);
});

test('MASSO XYZ · joint setups honor G54–G59, no duplicated T on entry, pre/post checks at actual changes',()=>{
 const jobs=[job('G55',entry(1),entry(2)),job('G56',entry(2,{safe:8})),job('G59',entry(4),entry(7)),job('G59',entry(8))];
 const lines=[...setupProgramLines(jobs,options)],nc=commands(lines);
 assert.ok(!nc.some(s=>s.includes('G54')));
 assert.deepEqual(changes(nc),['T1 M6','T2 M6','T4 M6','T7 M6','T8 M6']);
 checkChanges(nc,['G55','G55','G59','G59','G59']);
 assert.equal(nc.filter(s=>s==='M0').length,5);
 assert.ok(!lines.some(s=>s.includes('ZERO THE TIP')||s.includes('M6 MACRO')));
 assert.ok(lines.some(s=>s.includes('VERIFY T4 AND TOOL LENGTH IN G59')));
 assert.ok(lines.some(s=>s.includes('SAFE Z IN G56 / Z6.500')));
 for(const cmd of ['T4 M6','T8 M6']){
  const i=nc.indexOf(cmd);
  assert.equal(nc[i-9],'M0');
  assert.deepEqual(nc.slice(i+1,i+4),['M5','G90 G59','M0']);
 }
 assert.deepEqual(motion(nc),jobs.flatMap(j=>motion(commands(programGcodeLines(j.program,options)))));
 assert.throws(()=>setupProgramLines(jobs,{postProcessor:'masso'}).next(),/uma ferramenta/);
});

test('MASSO XYZ · late unsafe height, tool mismatches, corrupt motion and ineligible outputs fail before preview',()=>{
 const head=job('G54',entry(1));
 for(const tail of [job('G55',entry(101)),job('G55',entry(2,{safe:.00001})),job('G59.1',entry(2)),
  job('G56',entry(3,{pathControl:'exact'})),job('G57',entry(3,{rotaryAngle:90})),
  ...[{shankDiameter:6},{flute:20},{diameter:3},{holderDiameter:40,holderLength:30}].map(extra=>job('G58',entry(3),entry(1,extra)))]){
   assert.throws(()=>setupProgramLines([head,tail],options).next());
 }
 const broken=job('G57',entry(2),entry(3));
 broken.program.operations[1].result.paths[0][1][1]=NaN;
 assert.throws(()=>setupProgramLines([head,broken],options).next());
 assert.throws(()=>programGcodeLines(createProgram([entry(3,{safe:.00001})]),options).next(),/MASSO/);
 assert.throws(()=>setupProgramLines([head],{...options,manualPause:true}).next());
});

test('MASSO XYZ · common program safe Z is mirrored in simple/peck metadata, not substituted on peck re-entry',()=>{
 const model=demo(),holes=[[10,10],[30,20]].map(xy=>({kind:'manual',xy}));
 function drill(drillCycle,safe,toolNumber){
  const p={operation:'drill',drillPeck:4,drillRetract:2,top:0,safe,areaMode:'stock',originRef:'stock',
   limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:300,rpm:3000,drillHoles:holes,
   ...defaultToolForOperation([],'drill','twist'),drillCycle};
  return {toolNumber,result:generate(model,p)};
 }
 for(const cycle of ['simple','peck']){
  const first=drill(cycle,2,1),second=drill('simple',8,2),program=createProgram([first,second]);
  const expected=cycle==='simple'?[8,8]:[8,2,2,8,2,2];
  assert.deepEqual(program.operations[0].result.pathRetractHeights,expected);
  assert.ok(first.result.pathRetractHeights.every(z=>z===2),'no change to the original operation');
  const assumed=createProgram([drill(cycle,8,1),second]);
  assert.deepEqual(motionPlan(program).segments,motionPlan(assumed).segments);
  const transfers=motionPlan(program).segments.filter(m=>m.a[0]!==m.b[0]);
  assert.ok(transfers.length&&transfers.every(m=>m.a[2]===8&&m.b[2]===8));
  for(const post of [{postProcessor:'mach3'},options,{...options,massoCycles:true}]){
   const nc=commands(programGcodeLines(program,post));
   assert.deepEqual(nc,commands(programGcodeLines(assumed,post)));
   if(post.massoCycles){
    assert.equal(nc.filter(s=>s.startsWith('G98 G81')).length,cycle==='simple'?4:2);
    assert.deepEqual(changes(nc),['T1 M6','T2 M6']);
    checkChanges(nc,['G54','G54']);
   }
  }
  const combined=commands(setupProgramLines([{program,workOffset:'G56'},job('G57',entry(3))],{...options,massoCycles:true}));
  assert.equal(combined.filter(s=>s.startsWith('G98 G81')).length,cycle==='simple'?4:2);
  checkChanges(combined,['G56','G56','G57']);
 }
});
