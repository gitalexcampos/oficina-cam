import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gcode,gcodeLines,resolveOrigin,fromWork} from '../../../src/cam/engine.js';
import {createProgram,programGcode,programGcodeLines} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postProcessors,postOutputLine,linuxCncBlendTolerance} from '../../../src/postprocessors/post-processors.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {ncMotionRecords,ncDuration} from '../../helpers/nc-test-parser.mjs';

const p={operation:'adaptive3d',tool:'flat',diameter:4,flute:20,resolution:.5,feed:1500,plunge:500,rpm:12000,safe:10,depth:5,allowance:0,marginX:0,marginY:0,top:0,direction:'x',originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};
const result={p,modelSize:[20,20,10],origin:resolveOrigin([20,20,10],p),paths:[[[2,2,0],[2,2,-1],[2,2,-1],[3,2,-1],[4,2,-1],[4,2,-1]],[[4,2,-1],[5,2,-1],[5,3,-1],[5,3,-1]],[[8,8,-2],[9,8,-2],[10,8,-2]]],pathFeeds:[500,1500,1500],pathEntryHeights:[.5,-1,-1.5],pathContinuations:[false,true,false]};
const exact={...result,p:{...p,pathControl:'exact'}},first={name:'Desbaste',result,toolNumber:1},second={name:'Conferência exata',result:exact,toolNumber:2},program=createProgram([first,second]);
// Recorded from the unmodified Mach3 post before implementing the dialects.
for(const [text,hash] of [[gcode(result),'63176a70cdbaf0c10351ac094442c6a59554cd717fc4803066ed101590d15a63'],[gcode(exact),'e03ee28c389b9234634c2fe3f88f39f6a42661c0bd36c8e9331f277eb0f9041e'],[programGcode(program),'b57fca23ba37e04de82108b2efd8a7eaf7a622e4100194246c138f5869926693']])assert.equal(createHash('sha256').update(text).digest('hex'),hash,'default Mach3 bytes remain unchanged');
assert.equal(gcode(result),gcode(result,{postProcessor:'mach3'}));
assert.equal(programGcode(program),programGcode(program,{postProcessor:'mach3'}));
assert.deepEqual(postProcessors.map(post=>[post.id,post.extension]),[['mach3','tap'],['grbl','nc'],['linuxcnc','ngc'],['mach4','tap'],['fluidnc','nc'],['ddcs31','nc'],['ddcs41','nc'],['ddcsexpert','nc'],['estlcam','nc'],['masso','nc']]);
assert.equal(getPostProcessor().id,'mach3');
for(const id of ['',null,'GRBL','foo','__proto__']){
 assert.throws(()=>getPostProcessor(id),/Pós-processador inválido/);
 assert.throws(()=>gcodeLines(result,{postProcessor:id}).next(),/Pós-processador inválido/);
 assert.throws(()=>programGcodeLines(program,{postProcessor:id}).next(),/Pós-processador inválido/);
}
function verifyDialect(r,id){
 const source=structuredClone(r),lines=[...gcodeLines(r,{postProcessor:id})],original=[...gcodeLines(r)],commands=lines.filter(line=>!line.startsWith('('));
 assert.deepEqual(r,source,'post never changes the final preview/simulation trajectory');
 assert.deepEqual(ncMotionRecords(lines),ncMotionRecords(original),'independent NC parser preserves all positions, arcs and modal feeds');
 assert.equal(ncDuration(lines),ncDuration(original),'ideal commanded movement time is unchanged');
 assert.ok(commands.includes('G21 G17 G90 G94 G40 G49 G80'));
 assert.ok(commands.includes('G91.1'));
 assert.ok(!commands.some(line=>/\bM[06]\b|\bG43(?:\s|$)|\bG90\.1\b/.test(line)));
 assert.ok(lines.every(line=>/^[\x20-\x7e]+$/.test(line)),'NC is ASCII without embedded control characters');
 if(id==='grbl'){
  assert.ok(commands.includes('G54'));
  assert.ok(!commands.some(line=>/\bG6[14]\b|\bG97\b/.test(line)));
  assert.ok(lines.every(line=>line.length<=79),'GRBL serial blocks fit its default 80-byte buffer including NUL');
  assert.equal(lines.at(-1),'M30');
 }else{assert.ok(commands.includes('G97'));assert.equal(lines.at(-1),'M2');}
 return lines;
}
for(const post of ['grbl','linuxcnc']){
 verifyDialect(result,post);verifyDialect(exact,post);
 const same=createProgram([first,{...first,name:'Furação çà 東京 ) M6 (\n!~? '+'á'.repeat(150),result:{...result,p:{...p,feed:900,rpm:16000}}}]);
 const lines=[...programGcodeLines(same,{postProcessor:post})],original=[...programGcodeLines(same)];
 assert.deepEqual(ncMotionRecords(lines),ncMotionRecords(original));
 assert.equal(lines.filter(line=>line===(post==='linuxcnc'?'M2':'M30')).length,1);
 assert.ok(!lines.some(line=>/^T|^M6$|^M0$/.test(line)),'tool identity is a comment, never a misleading change command');
 assert.ok(lines.every(line=>/^[\x20-\x7e]+$/.test(line)));
 if(post==='grbl')assert.ok(lines.every(line=>line.length<=79));
 for(const changed of [{toolNumber:2},{diameter:2},{flute:19},{reach:40},{flutes:3},{tool:'ball'},{shankDiameter:6},{holderDiameter:40},{holderLength:30}]){
  const entry={...first,result:{...result,p:{...p,...changed}},toolNumber:changed.toolNumber??1},combined=createProgram([first,entry]);
  assert.throws(()=>programGcodeLines(combined,{postProcessor:post}).next(),/exporte uma ferramenta por arquivo/,'an incompatible later tool fails before the first output line');
 }
 const tapered={...result,p:{...p,tool:'tapered-ball',diameter:1,taperAngle:4.18}},taperedChanged={...tapered,p:{...tapered.p,taperAngle:5}};
 assert.throws(()=>programGcodeLines(createProgram([{...first,result:tapered},{...first,result:taperedChanged}]),{postProcessor:post}).next(),/exporte uma ferramenta por arquivo/);
 // Errors that are only encountered late in motion generation must also be
 // caught by preflight, before any partial file can reach an NC controller.
 const invalid={...result,p:{...p,pathControl:'invalid'}};
 assert.throws(()=>programGcodeLines(createProgram([first,{...first,result:invalid}]),{postProcessor:post}).next(),/Modo de movimento/);
 const badPoint={...result,paths:[[[1,1,0],[2,2,NaN]]]};
 assert.throws(()=>programGcodeLines(createProgram([first,{...first,result:badPoint}]),{postProcessor:post}).next(),/comando ou valor inválido/);
 assert.throws(()=>gcodeLines(badPoint,{postProcessor:post}).next(),/comando ou valor inválido/);
 const huge={...result,paths:[[[1,1,0],[1e100,1,0]]]};
 assert.throws(()=>gcodeLines(huge,{postProcessor:post}).next(),/comando ou valor inválido/,'never emit exponential NC numbers');
}
assert.ok(gcode(result,{postProcessor:'linuxcnc'}).includes('G54 G64 P0.010000 Q0'));
assert.ok(gcode({...result,p:{...p,meshTolerance:.004}},{postProcessor:'linuxcnc'}).includes('G54 G64 P0.004000 Q0'));
assert.ok(gcode(exact,{postProcessor:'linuxcnc'}).includes('G54 G61'));
assert.equal(linuxCncBlendTolerance({meshTolerance:.0000019}),.000001);
assert.ok(gcode({...result,p:{...p,meshTolerance:1e-7}},{postProcessor:'linuxcnc'}).includes('G54 G61'),'sub-micron values cannot become unbounded G64 P0');

// Independent parser compares the generated arcs in every supported plane,
// both senses, and all four G54 axis orientations, including mixed-plane rows.
const bases={G17:[0,1,2],G18:[2,0,1],G19:[1,2,0]};let arcCases=0;
for(const axis of ['x+','y+','x-','y-'])for(const clockwise of [false,true]){
 const params={...p,operation:'parallel',safe:40,originAxis:axis},origin=resolveOrigin([60,60,30],params),paths=[],pathArcs=[];
 for(const [plane,[u,v,w]] of Object.entries(bases)){
  const row=Array.from({length:151},(_,i)=>{const angle=.2+(clockwise?-1:1)*Math.PI*1.3*i/150,point=[0,0,0];point[u]=12+10*Math.cos(angle);point[v]=8+10*Math.sin(angle);point[w]=3;return fromWork(point,origin);});
  row.push(row.at(-1).map((value,i)=>value+[1.1,1.2,1.3][i]));
  const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});assert.ok(arcs.length>=2);
  paths.push(row);pathArcs.push(arcs);arcCases++;
 }
 const multi={p:params,origin,modelSize:[60,60,30],paths,pathArcs};
 for(const post of ['grbl','linuxcnc']){
  const lines=verifyDialect(multi,post);assert.ok(lines.includes('G18')&&lines.includes('G19'));
  assert.ok(lines.lastIndexOf('G17')>lines.findLastIndex(line=>/^G[23] /.test(line)));
  assert.equal(lines.filter(line=>/^G[23] /.test(line)).length,pathArcs.flat().length,'no post-specific arc fitting or dropped arcs');
 }
}
const grbl=getPostProcessor('grbl'),long='G2 X-12345678.123 Y-12345678.123 Z-12345678.123 I-1234.123456 J-1234.123456 F1800.000',compact=postOutputLine(long,grbl);
assert.ok(long.length>79&&compact.length<=79);
assert.equal(compact.replace(/\s/g,''),long.replace(/\s/g,''),'overlong GRBL line may lose only insignificant spaces');
assert.throws(()=>postOutputLine('G1 X'+'1'.repeat(40)+' Y'+'2'.repeat(40),grbl),/limite de 79 caracteres/);
const overlong={...result,p:{...p,feed:1e20},paths:[[[0,0,0],[1e20,1e20,1e20]]]};
assert.throws(()=>gcodeLines(overlong,{postProcessor:'grbl'}).next(),/limite de 79 caracteres/,'oversized motion fails before its header is streamed');
console.log('PASS: three Mach3 pre-change byte hashes, GRBL/LinuxCNC modal/endpoint/feed parity, same-tool sequence, pre-stream rejection, ASCII/79-byte blocks and '+arcCases+' bidirectional arc-plane/orientation fixtures. No hardware test.');
