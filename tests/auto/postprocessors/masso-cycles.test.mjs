import assert from 'node:assert/strict';
import {test} from 'node:test';
import {generate,demo,gcodeLines} from '../../../src/cam/engine.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {massoDrillingLines} from '../../../src/postprocessors/masso-cycles.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const model=demo(),options={postProcessor:'masso',language:'en',massoCycles:true};
const holes=[[10,10],[30,20],[45,34]].map(xy=>({kind:'manual',xy}));
const plan=(drillCycle,changes={})=>generate(model,{
 ...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle,drillHoles:holes,
 drillRetract:2,drillPeck:4,drillChipLift:.25,drillDwell:.125,drillDwellUnit:'seconds',
 safe:10,top:0,originRef:'stock',areaMode:'stock',limitBottomRef:'custom',limitBottomOffset:-10,
 resolution:.5,step:1,feed:302.555,rpm:3000,...changes
});
const commands=lines=>[...lines].filter(line=>!line.startsWith('('));

// Independent MASSO mill replay. Restore the R approach, the feed stroke,
// any bottom dwell and the G98 return. G80 must disarm before the next XY.
function replay(nc){
 const expanded=[],dwells=[];
 let safe,xy,count=0;
 for(const [i,line] of nc.entries()){
  if(line.startsWith('G0 Z'))safe=Number(line.slice(4));
  if(line.startsWith('G0 X'))xy=line.slice(3);
  if(!line.startsWith('G98 ')){expanded.push(line);continue;}
  const match=/^G98 (G8[12]) (X-?\d+\.\d{3} Y-?\d+\.\d{3}) Z(-?\d+\.\d{3}) R(-?\d+\.\d{3})(?: P(\d+))? F(\d+\.\d{3})$/.exec(line);
  assert.ok(match);
  const [,cycle,position,z,r,p,f]=match;
  assert.equal(position,xy);
  assert.equal(nc[i-1],'G0 '+xy);
  assert.ok(safe>=Number(r)&&Number(r)>Number(z)&&Number(f)>0);
  assert.equal(nc[i+1],'G80');
  assert.equal(Number(nc[i+2].slice(4)),safe);
  assert.equal(cycle==='G82',p!==undefined);
  expanded.push('G0 Z'+r,'G1 Z'+z+' F'+f);
  if(p)dwells.push(Number(p));
  expanded.push('G0 Z'+safe);
  count++;
 }
 return {count,dwells,records:ncMotionRecords(expanded)};
}

test('MASSO G98 G81/G82 round-trip with safe XY, R at or below safe, rotated origins and millisecond pauses',()=>{
 for(const cycle of ['simple','dwell'])for(const drillRetract of [2,10])for(const originAxis of ['x+','x-','y+','y-']){
  const job=plan(cycle,{drillRetract,originRef:'custom',originAxis,originX:5.505,originY:16,originZ:'custom',originZValue:.345});
  const plain=commands(gcodeLines(job,{postProcessor:'masso'}));
  assert.doesNotMatch(plain.join('\n'),/\bG(?:8[12]|9[89])\b/);
  const lines=commands(gcodeLines(job,options));
  const {count,dwells,records}=replay(lines);
  assert.equal(count,holes.length);
  assert.deepEqual(records,ncMotionRecords(plain));
  assert.deepEqual(dwells,cycle==='dwell'?[125,125,125]:[]);
  assert.equal(lines.filter(l=>l==='G4 P3000').length,1);
  assert.equal(lines.filter(l=>l==='G80').length,1+holes.length);
  assert.ok(!lines.some(l=>l.startsWith('G04 ')));
 }
 const saved=process.env.OFICINA_NC_JS,job=plan('simple'),native=commands(gcodeLines(job,options));
 try{
  process.env.OFICINA_NC_JS='1';
  assert.deepEqual(commands(gcodeLines(job,options)),native);
 }finally{if(saved===undefined)delete process.env.OFICINA_NC_JS;else process.env.OFICINA_NC_JS=saved;}
});

test('MASSO preserves explicit pecks, chip lifts and special drill feeds with cycles enabled',()=>{
 for(const [cycle,changes] of [
  ['peck',{}],['chipBreak',{}],
  ['center',{...defaultToolForOperation([],'drill','center'),limitBottomOffset:-4}],
  ['ream',{...defaultToolForOperation([],'drill','reamer'),blankConfirmed:true,pilotDiameter:5.8,drillPilotDepth:12}],
  ['countersink',{...defaultToolForOperation([],'drill','countersink'),blankConfirmed:true,pilotDiameter:5,drillPilotDepth:12,limitBottomOffset:-3}]
 ]){
  const job=plan(cycle,changes);
  const before=[...gcodeLines(job,{...options,massoCycles:false})],after=[...gcodeLines(job,options)];
  assert.deepEqual(after,before);
  assert.doesNotMatch(after.join('\n'),/^G(?:98|99|73|8[123])\b/m);
  if(cycle==='peck')assert.deepEqual(ncMotionRecords(after).moves.filter(m=>m[0]==='G1').map(m=>m[3]),
   [-4,-8,-10,-4,-8,-10,-4,-8,-10]);
 }
});

test('MASSO rejects changed cycle plans and altered NC before converting the motion',()=>{
 for(const cycle of ['simple','dwell']){
  for(const mutate of [
   r=>r.paths[2][1][0]+=2,r=>r.paths[2][1][2]-=.1,r=>r.pathEntryHeights[1]=1,
   r=>r.pathRetractHeights[1]=2,r=>r.p.drillHoles[2].xy[1]++,r=>r.p.drillRetract++
  ]){
   const altered=structuredClone(plan(cycle));
   mutate(altered);
   assert.throws(()=>gcodeLines(altered,options).next(),/furação alterado/);
  }
 }
 const job=plan('dwell'),raw=commands(gcodeLines(job,{postProcessor:'masso'}));
 for(const [before,after] of [['G80','G99'],['G90','G91'],['G0 Z2.000','G0 Z1.999'],['G0 X10.000 Y10.000','G0 X20.000 Y10.000'],
  ['G1 Z-10.000 F302.555','G1 Z-10.000 F350.000'],['G04 P125','G04 P1'],['G0 Z10.000','G0 Z9.999'],['M5','G1 Z-8.000']]){
  const modified=[...raw],i=modified.lastIndexOf(before);
  assert.notEqual(i,-1);
  modified[i]=after;
  assert.throws(()=>[...massoDrillingLines(modified,job)],/furação alterado/);
 }
});

test('MASSO cancels all cycles around Tn M6, coolant shutdown and work-offset changes',()=>{
 const entry=(toolNumber,drillCycle,safe)=>({name:'Drill',result:plan(drillCycle,{safe}),toolNumber});
 const job=createProgram([entry(2,'simple',10),entry(3,'dwell',12)]);
 const managed={...options,controllerTools:true,coolant:'flood'};
 const nc=commands(programGcodeLines(job,managed));
 const out=replay(nc);
 assert.deepEqual(out.records,ncMotionRecords(programGcodeLines(job,{...managed,massoCycles:false})));
 assert.equal(out.count,6);
 assert.deepEqual(out.dwells,[125,125,125]);
 assert.deepEqual(nc.filter(l=>/^T/.test(l)),['T2 M6','T3 M6']);
 assert.equal(nc.filter(l=>l==='M9').length,2);
 const peck=plan('peck',{safe:2,drillRetract:2}),jobPeck=createProgram([{toolNumber:8,result:peck},entry(8,'simple',12)]);
 assert.deepEqual(jobPeck.operations[0].result.pathRetractHeights,[12,2,2,12,2,2,12,2,2]);
 assert.deepEqual(peck.pathRetractHeights,[2,2,2,2,2,2,2,2,2]);
 assert.equal(replay(commands(programGcodeLines(jobPeck,options))).count,3);
 const setups=['G54','G59'].map(workOffset=>({program:createProgram([entry(1,'simple',10)]),workOffset}));
 const combined=commands(setupProgramLines(setups,options));
 assert.ok(combined.includes('G59'));
 assert.equal(replay(combined).count,6);
 assert.equal(combined.filter(l=>l==='M30').length,1);
});
