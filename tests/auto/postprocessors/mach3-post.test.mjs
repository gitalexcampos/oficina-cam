import assert from 'node:assert/strict';
import {gcode,gcodeLines,resolveOrigin,toWork} from '../../../src/cam/engine.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {expandModalNC,ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

// Decode raw NC directly, independently of both the post and the test adapter.
// Each axis-only block must inherit the current G0/G1 and the last feed word.
function decode(lines,start){
 let position=start.slice(),mode=null,feed=null;const moves=[];
 for(const raw of lines){
  const line=raw.replace(/\([^)]*\)/g,'').trim();if(!line)continue;
  let axes=false;const next=position.slice();
  for(const [,word,value] of line.matchAll(/([A-Z])\s*([-+]?\d+(?:\.\d*)?)/g)){
   const n=Number(value);assert.ok(Number.isFinite(n));
   if(word==='G'&&[0,1,80].includes(n))mode=n===80?null:n;
   if(word==='F')feed=n;
   if('XYZ'.includes(word)){next['XYZ'.indexOf(word)]=n;axes=true;}
  }
  if(!axes)continue;
  assert.ok(mode===0||mode===1,'every coordinate block has a valid motion mode');
  if(mode===1)assert.ok(feed>0,'every feed movement inherits a positive F');
  if(next.some((v,i)=>Math.abs(v-position[i])>1e-9))moves.push({to:next,rapid:mode===0,feed:mode===0?3000:feed});
  position=next;
 }
 return moves;
}
function verify(result){
 const plan=motionPlan(result),lines=[...(result.operations?programGcodeLines(result):gcodeLines(result))],origin=result.origin;
 const moves=decode(lines,toWork(plan.start,origin).map(v=>Number(v.toFixed(3))));
 assert.equal(moves.length,plan.segments.length,'compact NC keeps every nonzero simulated movement');
 moves.forEach((move,i)=>{const expected=plan.segments[i];assert.equal(move.rapid,expected.kind==='rapid');assert.equal(move.feed,expected.feed);toWork(expected.b,origin).forEach((v,k)=>assert.ok(Math.abs(v-move.to[k])<1e-8,'coordinates and clearances are unchanged'));});
 assert.equal(lines.filter(line=>line==='M30').length,1);
 return lines;
}
const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const result={p,modelSize:[20,20,10],origin:resolveOrigin([20,20,10],p),paths:[[[2,2,0],[2,2,-1],[2,2,-1],[3,2,-1],[4,2,-1],[4,2,-1]],[[4,2,-1],[5,2,-1],[5,3,-1],[5,3,-1]],[[8,8,-2],[9,8,-2],[10,8,-2]]],pathFeeds:[500,1500,1500],pathEntryHeights:[.5,-1,-1.5],pathContinuations:[false,true,false]};
const before=structuredClone(result),lines=verify(result),text=lines.join('\n');
assert.deepEqual(result,before,'post-processing does not mutate toolpaths or feed settings');
assert.ok(lines.includes('G54 G64'),'new programs default to continuous velocity');
assert.ok(lines.includes('G21 G17 G90 G94 G40 G49 G80'),'feed remains millimetres per minute');
assert.ok(!/^G54 G61$/m.test(text));assert.ok(!/\bG64\s+P/.test(text),'do not emit unsupported tolerance parameters for Mach3');
assert.ok(lines.some(line=>/^X.* F1500\.000$/.test(line)),'feed switches on an axis-only continuation block');
const cutting=lines.filter(line=>/^(G1 |[XYZ])/.test(line));
assert.ok(cutting.filter(line=>line.startsWith('G1 ')).length<cutting.length/2,'G1 is emitted only on entering feed mode');
assert.ok(cutting.filter(line=>/\bF/.test(line)).length<cutting.length,'F is omitted when unchanged');
let lastFeed=null;for(const line of lines){if(/^\(/.test(line))continue;const match=line.match(/\bF([-+\d.]+)/);if(match){assert.notEqual(Number(match[1]),lastFeed,'single-operation F words are not repeated');lastFeed=Number(match[1]);}}
const exact={...result,p:{...p,pathControl:'exact'}},exactLines=verify(exact);
assert.ok(exactLines.includes('G54 G61'));assert.ok(!exactLines.includes('G54 G64'));
assert.throws(()=>gcode({...result,p:{...p,pathControl:'G64 P0.02'}}),/Modo de movimento/);
const program=createProgram([{name:'Desbaste',result,toolNumber:1},{name:'Conferência exata',result:exact,toolNumber:2}]),combined=verify(program);
assert.ok(combined.includes('G54 G64')&&combined.includes('G54 G61'),'each operation explicitly restores its selected path mode');
const pause=combined.indexOf('T2 M6');assert.ok(pause>0);assert.equal(combined[pause-1],'(MANTER X Y DO G54 E CONFIRMAR Z SEGURO ANTES DE RETOMAR)');
assert.ok(combined.slice(0,pause).includes('M5'),'manual change still stops the spindle');
// Tool changes are controller events, not simulated motion. Exercise the first
// selected cutter, repeated numbers with a different physical cutter, skipped
// operations, and the modal state immediately before/after every M6.
const first={name:'Primeira',result,toolNumber:1},same={name:'Outra passada',result:{...result,p:{...p,feed:900}},toolNumber:1},second={name:'Segunda',result:exact,toolNumber:2},reused={name:'Outra geometria T1',result:{...result,p:{...p,diameter:3}},toolNumber:1};
for(const [entries,expected] of [
 [[first],['T1']],[[first,same],['T1']],[[first,second],['T1','T2 M6']],
 [[first,reused],['T1','T1 M6']],[[first,second,reused],['T1','T2 M6','T1 M6']],
 [[second,reused],['T2','T1 M6']], // first operation unchecked
 [[first,second],['T1','T2 M6']], // last operation unchecked
 [[second],['T2']] // only a later operation selected
]){
 const selectedProgram=createProgram(entries),selectedLines=verify(selectedProgram),commands=selectedLines.filter(line=>line&&!line.startsWith('('));
 assert.deepEqual(commands.filter(line=>/^T/.test(line)),expected);
 assert.equal(commands.filter(line=>/\bM6$/.test(line)).length,selectedProgram.toolChanges);
 assert.ok(!commands.some(line=>/^M0$|\bG43\b|\bG53\b|\bG28\b|\bG92\b/.test(line)),'no alternate stop, length compensation or guessed machine return is injected');
 assert.ok(selectedLines.some(line=>line.includes(`CONFERIR FERRAMENTA ATUAL T${entries[0].toolNumber}`)),'initial T is only a preselection; operator confirms current tool');
 for(let i=0;i<commands.length;i++)if(/\bM6$/.test(commands[i])){
  assert.equal(commands[i-1],'M5','M5 must be a completed preceding block, not share an M6 block');
  assert.equal(commands[i-2],'G0 Z9.543','retract to shared G54 clearance precedes spindle stop');
  assert.equal(commands[i+1],'G21 G17 G90 G94 G40 G49 G80','restore manual-tip/G49 and absolute mode after the tool-change macro');
  const next=commands.slice(i+1),clearance=next.indexOf('G0 Z9.543'),spindle=next.findIndex(line=>/\bM3$/.test(line)),xy=next.findIndex(line=>/\b[XY][-+\d]/.test(line));
  assert.ok(next.slice(0,clearance).some(line=>/^G54 /.test(line)));
  assert.ok(clearance>0&&spindle>clearance&&xy>spindle,'new cutter returns to safe Z before spindle restart and XY traverse');
 }
 const withoutToolWords=selectedLines.filter(line=>!/^T\d+(?: M6)?$/.test(line));
 assert.deepEqual(ncMotionRecords(selectedLines),ncMotionRecords(withoutToolWords),'standalone T/M6 blocks contain no axis motion');
 assert.deepEqual([...expandModalNC(selectedLines)].filter(line=>!/^T\d+(?: M6)?$/.test(line)),[...expandModalNC(withoutToolWords)],'tool commands do not change modal motion/feed');
 const start=toWork(motionPlan(selectedProgram).start,selectedProgram.origin);
 assert.equal(ncDuration(selectedLines,start),ncDuration(withoutToolWords,start),'manual wait duration remains operator-dependent and is not invented');
}
// A legacy T256..999 project remains editable/simulatable, but Mach3 rejects
// that actual T word. Fail before even the first streamed NC line is delivered.
assert.ok(verify(createProgram([{...first,toolNumber:255}])).includes('T255'));
for(const toolNumber of [256,999])for(const entries of [[{...first,toolNumber}],[first,{...second,toolNumber}]]){
 const legacy=createProgram(entries),stream=programGcodeLines(legacy);
 assert.ok(motionPlan(legacy).segments.length>0);
 assert.throws(()=>stream.next(),new RegExp(`Mach3: número de ferramenta fora do intervalo 1 a 255: T${toolNumber} `));
}
// A zero-distance entry must not hide the first G1 or consume a changed feed.
verify({...result,paths:[[[2,2,10],[2,2,10],[3,2,10],[4,2,10]]],pathContinuations:[],pathEntryHeights:[],pathFeeds:[1500]});
console.log('PASS: Mach3 G64/G61, modal G1/F, unchanged simulated motion, initial T preselection, safe M6 sequence including reused T, selected operations, restore G49/G54 before safe Z/M3/XY, zero-axis tool words and pre-stream T1..255 validation.');
