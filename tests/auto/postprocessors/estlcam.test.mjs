import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fromWork,gcodeLines,resolveOrigin} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {renderPostProcessorUI} from '../../../src/postprocessors/post-processor-ui.js';
import {I18N_ESTLCAM} from '../../../src/i18n/estlcam-i18n.js';
import {translateText} from '../../../src/i18n/i18n.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const options={postProcessor:'estlcam',language:'en'};
const modelSize=[60,40,20];
const p={operation:'parallel',direction:'x',tool:'flat',diameter:4,flute:15,feed:1100,plunge:230,
 rpm:14500,safe:7,depth:3,top:0,resolution:.25,originRef:'custom',originX:8.054,originY:3.472,
 originZ:'custom',originZValue:.125,originAxis:'y-'};
const origin=resolveOrigin(modelSize,p);
const paths=[[[2,3,-1],[3,4,-1],[4,4,-1],[4,4,-1],[5,4,-1]],[[6,8,-2],[9,8,-2],[9,13,-2]]];
const result={p,origin,modelSize,paths};
const entry={name:'Engrave )\nG0 X-999 (',toolNumber:2,result};

test('Estlcam · opt-in formats, one setup, safe tool changes, outputs and RPM alerts',()=>{
 const next={...entry,toolNumber:7,result:{...result,p:{...p,diameter:3,rpm:12000}}};
 const job=createProgram([entry,entry,next]);
 const read=opts=>[...programGcodeLines(job,{...options,...opts})];
 assert.throws(()=>read({}),/uma ferramenta/);
 for(const estlcamChange of ['v12','legacy']){
  const opts={...options,estlcamChange,estlcamRpmPause:true,estlcamOutput:'both'};
  const lines=read(opts),code=lines.filter(l=>!l.startsWith('('));
  assert.deepEqual(lines,[...setupProgramLines([{program:job,workOffset:'G54'}],opts)]);
  assert.throws(()=>setupProgramLines(['G54','G55'].map(workOffset=>({program:job,workOffset})),opts).next());
  assert.deepEqual(code.filter(l=>l.startsWith('M6 ')),estlcamChange==='legacy'?['M6 (T2)','M6 (T7)']:['M6 T2','M6 T7']);
  assert.deepEqual(lines.filter(l=>l.includes(' RPM BEFORE')),['(SET 14500 RPM BEFORE RESUMING)','(SET 12000 RPM BEFORE RESUMING)']);
  assert.ok(!code.some(l=>/X-999|G43|G49|G54|G61|G64|^M7$/.test(l)));
  for(const [i,line] of code.entries()){
   if(line.startsWith('M6 ')){
    assert.equal(code[i-1],'M5');
    assert.deepEqual(code.slice(i+1,i+4),['M5','M00','G0 Z6.875']);
   }
   if(line.endsWith(' M3'))assert.deepEqual(code.slice(i+1,i+3),['M8','M10']);
  }
  assert.deepEqual(code.slice(-4),['G0 Z6.875','M9','M11','M5']);
  const motion=lines=>lines.filter(s=>s.startsWith('G'));
  assert.deepEqual(motion(code),job.operations.flatMap(e=>motion([...gcodeLines(e.result,options)])));
  const bad=structuredClone(job);bad.operations[2].toolNumber=2;
  assert.throws(()=>programGcodeLines(bad,opts).next(),/geometria/);
  assert.throws(()=>gcodeLines(result,opts).next(),/M6/);
 }
});

test('Estlcam · output channels are independent and settings never leak to another post',()=>{
 for(const [estlcamOutput,on,off] of [['1','M8','M9'],['2','M10','M11']]){
  const code=[...gcodeLines(result,{...options,estlcamOutput,estlcamRpmPause:true})];
  assert.deepEqual(code.filter(s=>s.startsWith('M')),['M5','M00',on,off,'M5']);
  assert.equal(code[code.indexOf('S14500 M3')-1],'M00');
 }
 const program=createProgram([entry]);
 for(const opts of [{estlcamOutput:'foo'},{estlcamRpmPause:'true'},{estlcamChange:'v13'},
  {estlcamChange:'v12',manualPause:true},{estlcamChange:'legacy',controllerTools:true},
  {postProcessor:'mach3',estlcamChange:'v12'},{postProcessor:'linuxcnc',estlcamOutput:'2'}]){
  assert.throws(()=>programGcodeLines(program,{...options,...opts}).next());
 }
 const nodes={},doc={getElementById:id=>nodes[id]??={}};
 renderPostProcessorUI(doc,'estlcam');
 const change=nodes['post-estlcam-change'],rpm=nodes['post-estlcam-rpm'],output=nodes['post-estlcam-output'];
 assert.equal(nodes['post-estlcam-field'].hidden,false);
 change.value='v12';change.onchange();rpm.checked=true;output.value='2';
 assert.equal(nodes['post-estlcam-change-note'].hidden,false);
 for(const post of ['mach3','estlcam']){
  renderPostProcessorUI(doc,post);
  assert.equal(change.disabled,post!=='estlcam');
  assert.deepEqual([change.value,rpm.checked,output.value],['off',false,'off']);
 }
 for(const [pt,row] of Object.entries(I18N_ESTLCAM))for(const [lang,value] of Object.entries(row))
  assert.equal(translateText(pt,lang),value);
});

// Estlcam silently ignores unknown words. Check the complete emitted language
// independently before interpreting any motion in the implicit XY/IJ mode.
function check(lines){
 const blocks=lines.filter(line=>!/^\([^()\r\n]+\)$/.test(line));
 assert.ok(lines.every(line=>/^[\x20-\x7e]+$/.test(line)));
 assert.ok(lines.some(line=>/ESTLCAM/i.test(line)));
 assert.match(blocks[0],/^G0 Z/);
 assert.equal(blocks.at(-1),'M5');
 assert.match(blocks.at(-2),/^G0 Z/);
 let xy=[null,null];
 for(const line of blocks){
  if(/^S[1-9]\d* M3$|^M5$/.test(line))continue;
  assert.match(line,/^G[0-3](?: [XYZIJF]-?\d+(?:\.\d+)?)+$/,line);
  const words=[...line.matchAll(/ ([XYZIJF])(-?\d+(?:\.\d+)?)/g)];
  const axes=new Map(words.map(([,letter,value])=>[letter,Number(value)]));
  assert.equal(axes.size,words.length,'no repeated axis or feed');
  assert.ok(/[XYZ]/.test(line),'no bare feed or modal block');
  if(axes.has('F'))assert.ok(axes.get('F')>0);
  const next=[axes.get('X')??xy[0],axes.get('Y')??xy[1]];
  if(/^G[23] /.test(line)){
   assert.ok(axes.has('I')&&axes.has('J'),'XY center offsets are explicit');
   assert.notDeepEqual(xy,next,'a full circle must be split');
   const i=axes.get('I'),j=axes.get('J');
   assert.ok(Math.abs(Math.hypot(i,j)-Math.hypot(next[0]-xy[0]-i,next[1]-xy[1]-j))<.000003);
  }else assert.ok(!axes.has('I')&&!axes.has('J'));
  xy=next;
 }
 return blocks;
}
function compare(lines,reference){
 // Prefix the parser only. G91.1 must never be written to an Estlcam file.
 const actual=ncMotionRecords(['G91.1',...check(lines)]);
 const expected=ncMotionRecords(reference);
 assert.deepEqual(actual.start,expected.start);
 assert.equal(actual.moves.length,expected.moves.length);
 for(const [i,[mode,x,y,z,feed]] of actual.moves.entries()){
  const [command,u,v,w,f]=expected.moves[i];
  assert.equal(mode,command);
  assert.equal(feed,f);
  assert.ok(Math.hypot(x-u,y-v,z-w)<.00087,'within XYZ rounding at sample '+i);
 }
}
test('Estlcam XYZ emits explicit motion on every line and preserves feeds and grouped operations',()=>{
 const post=getPostProcessor('estlcam');
 assert.equal(post.name,'Estlcam');
 assert.ok(!post.supportsToolChanges&&!post.indexed&&!post.inverseTime);
 const source=structuredClone(result),single=[...gcodeLines(result,options)];
 compare(single,gcodeLines(result));
 assert.ok(single.includes('S14500 M3'));
 assert.ok(single.filter(line=>/^G1 X/.test(line)).length>=5);
 const second={...entry,result:{...result,p:{...p,rpm:17000,feed:798,plunge:184}}};
 const program=createProgram([entry,second]);
 const lines=[...programGcodeLines(program,options)];
 compare(lines,programGcodeLines(program));
 assert.deepEqual(lines.filter(line=>line.endsWith(' M3')),['S14500 M3','S17000 M3']);
 assert.equal(lines.filter(line=>line==='M5').length,2);
 assert.ok(!lines.includes('G0 X-999'),'operation names cannot inject motion');
 assert.deepEqual(result,source);
});

test('Estlcam keeps split XY circles in both directions and linearizes only the vertical planes',()=>{
 const paths=[],pathArcs=[];
 for(const [plane,u,v] of [['G17',0,1],['G18',2,0],['G19',1,2]])for(const sign of [-1,1]){
  const row=Array.from({length:257},(_,i)=>{
   const q=[5,6,-1],a=sign*2*Math.PI*i/256;
   q[u]=4+3*Math.cos(a);q[v]=-6+3*Math.sin(a);
   return fromWork(q,origin);
  });
  const arcs=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
  assert.ok(arcs.length>=2);
  paths.push(row);pathArcs.push(arcs);
 }
 const r={...result,paths,pathArcs};
 const lines=[...gcodeLines(r,options)];
 compare(lines,gcodeLines(r));
 assert.equal(lines.filter(line=>/^G[23] /.test(line)).length,pathArcs[0].length+pathArcs[1].length);
 for(const direction of ['G2','G3'])assert.ok(lines.some(line=>line.startsWith(direction+' ')));
 const saved=process.env.OFICINA_NC_JS;
 try{
  process.env.OFICINA_NC_JS='1';
  assert.deepEqual([...gcodeLines(r,options)],lines);
 }finally{if(saved===undefined)delete process.env.OFICINA_NC_JS;else process.env.OFICINA_NC_JS=saved;}
});

test('Estlcam preserves a sampled helical entry, including its lower feed, without inventing arcs',()=>{
 const helix=Array.from({length:121},(_,i)=>{
  const a=4*Math.PI*i/120;
  return [8+2*Math.cos(a),7+2*Math.sin(a),-2*i/120];
 });
 const r={...result,paths:[helix,[helix.at(-1),[12,7,-2],[16,7,-2]]],pathFeeds:[333,1100],pathContinuations:[false,true]};
 const lines=[...gcodeLines(r,options)];
 compare(lines,gcodeLines(r));
 assert.ok(!lines.some(line=>/^G[23] /.test(line)));
 const moves=ncMotionRecords(lines).moves;
 assert.equal(moves.filter(m=>m[4]===333).length,120);
 assert.equal(moves.at(-2)[4],1100);
});

test('Estlcam rejects rotary, exact-stop and incompatible or corrupt later operations before streaming',()=>{
 for(const unsupported of [{rotaryAngle:0},{cylinderTrace:{}},{rotaryFinish:{}},{pathControl:'exact'}]){
  const r={...result,p:{...p,...unsupported}};
  assert.throws(()=>gcodeLines(r,options).next());
  assert.throws(()=>programGcodeLines(createProgram([entry,{...entry,result:r}]),options).next());
 }
 for(const second of [{...entry,toolNumber:5},{...entry,result:{...result,p:{...p,diameter:3}}}]){
  const program=createProgram([entry,second]);
  assert.throws(()=>programGcodeLines(program,{...options,manualPause:true}).next(),/Estlcam/);
 }
 for(const bad of [[3,4,5,90],[2,3,NaN],[2,Infinity,3],[1e100,0,0]]){
  const r={...result,paths:[...paths,[[1,2,3],bad]]};
  assert.throws(()=>gcodeLines(r,options).next());
  assert.throws(()=>programGcodeLines(createProgram([entry,{...entry,result:r}]),options).next());
 }
});
