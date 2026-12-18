import assert from 'node:assert/strict';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcodeLines,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const options={postProcessor:'mach4'},post=getPostProcessor(options.postProcessor);
assert.equal(post.supportsToolChanges,true);
assert.equal(post.extension,'tap');
const p={operation:'parallel',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:6,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:1,originY:2,originZ:'custom',originZValue:.5};
const modelSize=[20,20,10],origin=resolveOrigin(modelSize,p);
function entry(toolNumber,params={}){
 return {toolNumber,name:'Furação ç ) M6 (\nG0 Z-100',result:{p:{...p,...params},modelSize,origin,paths:[[[2,2,-1],[4,2,-1],[4,3,-1]]]}};
}
const first=entry(1),same=entry(1,{rpm:14000,feed:1000}),other=entry(255,{diameter:3,safe:10,pathControl:'exact'});
for(const [entries,tools] of [
 [[first],['T1']],[[other],['T255']],[[first,same],['T1']],
 [[first,same,other,first],['T1','T255 M6','T1 M6']],
]){
 const program=createProgram(entries),snapshot=structuredClone(program);
 const lines=[...programGcodeLines(program,options)],reference=[...programGcodeLines(program)];
 assert.deepEqual(program,snapshot);
 assert.deepEqual(ncMotionRecords(lines),ncMotionRecords(reference));
 assert.equal(ncDuration(lines),ncDuration(reference));
 assert.ok(lines.every(line=>/^[\x20-\x7e]+$/.test(line)));
 const commands=lines.filter(line=>!line.startsWith('('));
 assert.deepEqual(commands.filter(line=>/^T/.test(line)),tools);
 assert.equal(commands.filter(line=>line==='M0').length,tools.length-1);
 assert.equal(commands.filter(line=>line==='M30').length,1);
 assert.equal(commands.at(-1),'M30');
 assert.equal(commands.filter(line=>line==='G97').length,entries.length);
 assert.ok(!commands.some(line=>/\bG(?:43|28|53|92)\b/.test(line)));
 assert.ok(lines.some(line=>line.includes('MACH4')));
 assert.ok(!lines.some(line=>/MACH3|M6START|M6END/i.test(line)));
 for(const [i,line] of commands.entries())if(/\bM6$/.test(line)){
  assert.deepEqual(commands.slice(i-2,i),['G0 Z9.500','M5'],'retracted at shared clearance before stopping the spindle');
  assert.deepEqual(commands.slice(i+1,i+4),['G90 G54 G49','M0','G21 G17 G90 G94 G40 G49 G80']);
  const after=commands.slice(i+3),z=after.indexOf('G0 Z9.500'),spindle=after.findIndex(s=>/\bM3$/.test(s)),xy=after.findIndex(s=>/\b[XY][-+\d]/.test(s));
  assert.ok(z>0&&spindle>z&&xy>spindle);
  assert.ok(after.slice(0,z).includes(line==='T255 M6'?'G54 G61':'G54 G64'));
 }
}

// A partially streamed program cannot be taken back: even a later invalid
// operation must fail before the first line of the combined file.
const preflight=entries=>programGcodeLines(createProgram(entries),options).next();
for(const diff of [{diameter:3},{flute:21},{reach:25},{flutes:3},{tool:'ball'},{holderDiameter:22},{holderLength:40},{shankDiameter:6}]){
 for(const entries of [[first,entry(1,diff)],[first,other,entry(1,diff)]]){
  assert.throws(()=>preflight(entries),/n.+mero de ferramenta diferente.*geometria/);
 }
}
const v={tool:'vbit',vAngle:60,tipDiameter:.1};
assert.throws(()=>preflight([entry(2,v),entry(2,{...v,tipDiameter:.2})]),/n.+mero de ferramenta diferente.*geometria/);
assert.throws(()=>validateMach4Tools([{toolNumber:2,parameters:v},{toolNumber:2,parameters:{...v,vAngle:90}}]),/n.+mero de ferramenta diferente.*geometria/);
assert.throws(()=>preflight([first,entry(256)]),/Mach4: .*255/);
const invalid=entry(2);invalid.result.paths[0][2][2]=NaN;
assert.throws(()=>preflight([first,invalid]),/inválido/);
console.log('PASS: Mach4 tool preselection, M6 with explicit G49 and M0, safe restart, motion parity, repeated tool identity and full preflight.');
