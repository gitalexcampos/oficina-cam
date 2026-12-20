import assert from 'node:assert/strict';
import {gcodeLines,fromWork,resolveOrigin} from '../../../src/cam/engine.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {getPostProcessor,postOutputLine} from '../../../src/postprocessors/post-processors.js';

const ids=['mach4','fluidnc','ddcs31','ddcs41','ddcsexpert'];
const p={operation:'parallel',tool:'flat',diameter:6,flute:30,feed:1450,plunge:456,rpm:14900,safe:24,depth:3,top:0,
 originRef:'custom',originX:1.234,originY:2.545,originZ:'custom',originZValue:.125,originAxis:'y-',direction:'x'};
const modelSize=[64,48,20],origin=resolveOrigin(modelSize,p);
const paths=[],pathArcs=[];
for(const [plane,u,v] of [['G17',0,1],['G18',2,0],['G19',1,2]])for(const sign of [-1,1]){
 const row=Array.from({length:151},(_,i)=>{
  const q=[4,5,-1],theta=sign*Math.PI*1.3*i/150+.2;
  q[u]=7+8*Math.cos(theta);q[v]=3+8*Math.sin(theta);
  return fromWork(q,origin);
 });
 const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
 assert.ok(arcs.length>=2);paths.push(row);pathArcs.push(arcs);
}
const base={p,modelSize,origin,paths,pathArcs};
function moves(lines){return ncMotionRecords(lines).moves;}
const reference=moves(gcodeLines(base));
const entries=[5,5,9,5].map(toolNumber=>({name:'Op '+toolNumber,toolNumber,result:base}));
const program=createProgram(entries);
const old=[...programGcodeLines(program)],m0=[...programGcodeLines(program,{manualPause:true})];
assert.equal(old.filter(l=>/ M6$/.test(l)).length,2);
assert.deepEqual(moves(old),moves(m0));
assert.equal(m0.filter(l=>l==='M0').length,2);
assert(!m0.some(l=>/^T|\bM6\b/.test(l)));
const code=m0.filter(l=>!l.startsWith('('));
for(const [i,l] of code.entries())if(l==='M0')assert.deepEqual(code.slice(i-2,i),['G0 Z23.875','M5']);
assert.throws(()=>programGcodeLines(program,{postProcessor:'grbl',manualPause:true}).next(),/uma ferramenta/);
const linuxManual=[...programGcodeLines(program,{postProcessor:'linuxcnc',manualPause:true})];
assert.deepEqual(moves(linuxManual),moves(m0));
assert.equal(linuxManual.filter(l=>l==='M0').length,2);
assert(!linuxManual.some(l=>/^T|\bM6\b/.test(l)));
for(const postProcessor of ids){
 const opts={postProcessor},post=getPostProcessor(postProcessor);
 assert.throws(()=>postOutputLine('G1 A90 F60',post));
 const lines=[...gcodeLines(base,opts)],commands=lines.filter(l=>!l.startsWith('('));
 assert.ok(lines.some(l=>l.includes(post.name.toUpperCase())));
 assert.ok(lines.every(l=>/^[\x20-\x7e]+$/.test(l)&&!l.includes('MACH3')));
 assert.equal(lines.at(-1),'M30');
 assert.ok(commands.includes('S14900 M3'));
 assert.ok(commands.includes(post.ddcs?'G4 P3000':'G4 P3'));
 assert.equal(commands.some(l=>/\bG94\b/.test(l)),!!post.inverseTime);
 assert.equal(commands.some(l=>/\bG97\b/.test(l)),postProcessor==='mach4');
 assert.equal(commands.some(l=>/\bG64\b/.test(l)),postProcessor==='mach4');
 assert.equal(commands.some(l=>/^G[23] /.test(l)),!post.ddcs);
 if(post.ddcs)assert.ok(!commands.some(l=>/\bG(?:91\.1|80|18|19)\b/.test(l)));
 const actual=moves(lines);
 assert.equal(actual.length,reference.length);
 for(const [i,[mode,x,y,z,feed]] of actual.entries()){
  const [m,a,b,c,f]=reference[i];
  assert.equal(mode,m);assert.equal(feed,f);
  assert.ok(Math.hypot(a-x,b-y,c-z)<.00087,'Within XYZ rounding at each certified sample');
 }
 const entry={toolNumber:5,name:'Teste ) \nM6 (',result:base};
 const exact={...entry,result:{...base,p:{...p,pathControl:'exact'}}};
 const program=createProgram([entry,exact]);
 const nc=[...programGcodeLines(program,opts)];
 assert.equal(nc.filter(l=>l==='M30').length,1);
 assert.equal(nc.filter(l=>/ M3$/.test(l)).length,2);
 assert.equal(nc.includes('G54 G61'),postProcessor==='mach4');
 assert.ok(!nc.some(l=>/^M6$/.test(l)));
 if(postProcessor!=='mach4'){
  assert.ok(!nc.some(l=>/^(?:T|M6|G6[14])/.test(l)));
  assert.ok(nc.includes(post.ddcs?'G4 P1':'G4 P0'));
  const alternate={...entry,toolNumber:6,result:{...base,p:{...p,diameter:4}}};
  const all=createProgram([entry,exact,alternate,entry]);
  const combined=[...programGcodeLines(all,{...opts,manualPause:true})];
  const blocks=combined.filter(l=>!l.startsWith('('));
  assert.equal(blocks.filter(l=>l==='M0').length,2);
  assert.equal(blocks.filter(l=>l==='M30').length,1);
  assert.equal(blocks.filter(l=>l.endsWith(' M3')).length,4);
  assert.equal(blocks.at(-1),'M30');
  assert.ok(!blocks.some(l=>/\b(?:M6|T\d+|G43|G10|G92|G28)\b/.test(l)));
  for(const [i,line] of blocks.entries())if(line==='M0'){
   assert.equal(blocks[i-1],'M5');
   assert.match(blocks[i-3],/^G0 Z23\.875$/);
   assert.match(blocks[i+1],/^G21 /);
  }
  assert.throws(()=>programGcodeLines(createProgram([entry,alternate,{...alternate,toolNumber:5}]),{...opts,manualPause:true}).next(),/geometria/);
  assert.throws(()=>programGcodeLines(all,{...opts,manualPause:'true'}).next(),/uma ferramenta/);
  for(const second of [{...entry,toolNumber:2},{...entry,result:{...base,p:{...p,holderDiameter:26}}}]){
   assert.throws(()=>programGcodeLines(createProgram([entry,second]),opts).next(),/uma ferramenta por arquivo/);
  }
 }
 const corrupt={...entry,result:{...base,paths:[[[2,4,-1],[4,Infinity,-1]]]}};
 assert.throws(()=>programGcodeLines(createProgram([entry,corrupt]),opts).next(),/inválido/);
 const previous=process.env.OFICINA_NC_JS;
 try{
  process.env.OFICINA_NC_JS='1';
  assert.deepEqual([...gcodeLines(base,opts)],lines,postProcessor+' native/reference parity');
 }finally{if(previous===undefined)delete process.env.OFICINA_NC_JS;else process.env.OFICINA_NC_JS=previous;}
}
console.log('PASS: five planar posts, XYZ and feeds across arc planes, dwell units, tool restrictions, JS parity and preflight.');
