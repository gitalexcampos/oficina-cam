import assert from 'node:assert/strict';
import {test} from 'node:test';
import {gcodeLines,resolveOrigin,fromWork} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createProgram,programGcodeLines} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {getPostProcessor,postProcessLines,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {drillDwellBlock} from '../../../src/postprocessors/drill-dwell.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {postProcessorNotes,renderPostProcessorUI,renderMassoMotionUI} from '../../../src/postprocessors/post-processor-ui.js';
import {I18N_MASSO} from '../../../src/i18n/masso.js';

const options={postProcessor:'masso',language:'en'},post=getPostProcessor('masso');
const params={operation:'parallel',tool:'ball',diameter:4,flute:18,feed:975,plunge:200,rpm:14200,safe:6,
 depth:1,allowance:0,direction:'x',top:0,originRef:'custom',originX:3,originY:4,originZ:'custom',originZValue:1.5,originAxis:'y+'};
const modelSize=[52,30,16],origin=resolveOrigin(modelSize,params);
const result={p:params,origin,modelSize,paths:[[[9,10,-1],[12,10,-1],[15,12,-1],[17,14,-2]]]};
const commands=lines=>[...lines].filter(line=>!line.startsWith('('));
const entry={name:'Part )\nM6 (',toolNumber:3,result};
const generateLines=(input,opt={})=>[...gcodeLines(input,{...options,...opt})];

test('MASSO G3 · active tool, explicit XYZ, safe retract, coolant and one work offset per setup',()=>{
 assert.equal(post.extension,'nc');
 assert.equal(post.supportsToolChanges,false);
 assert.equal(post.coolant,true);
 assert.ok(post.indexed&&post.inverseTime&&post.controllerTools&&!post.manualPause);
 for(const lang of ['en','es','de','it','fr','ru'])assert.ok(I18N_MASSO[postProcessorNotes.masso][lang].includes('MASSO G3'));
 for(const [coolant,code] of [['off',null],['flood','M8'],['mist','M7']]){
  const lines=generateLines(result,{coolant}),nc=commands(lines);
  assert.ok(lines.some(line=>line.includes('MASSO G3 XYZ')));
  assert.ok(lines.every(line=>/^[\x20-\x7e]+$/.test(line)&&!/\b(?:MACH3|G49|G91\.1|G61|G64)\b/i.test(line)));
  assert.deepEqual(nc.slice(0,9),['G21','G17','G90','G94','G40','G80','G54','G0 Z4.500','S14200 M3']);
  assert.equal(nc[code?10:9],'G4 P3000');
  if(code)assert.equal(nc[9],code);
  assert.deepEqual(nc.slice(code?-4:-3),['G0 Z4.500',...(code?['M9']:[]),'M5','M30']);
  assert.deepEqual(ncMotionRecords(nc),ncMotionRecords(gcodeLines(result)));
  assert.doesNotMatch(nc.join('\n'),/^[TXYZ]|^M6\b|^G(?:28|53)\b/m);
  const jobs=['G54','G59'].map(workOffset=>({workOffset,program:createProgram([entry])}));
  const setups=commands(setupProgramLines(jobs,{...options,coolant}));
  assert.equal(setups.filter(l=>l==='M30').length,1);
  assert.equal(setups.filter(l=>l==='M0').length,1);
  assert.ok(setups.includes('G59'));
  assert.deepEqual(setups.filter(l=>/^M[789]$/.test(l)),code?[code,'M9',code,'M9']:[]);
  for(const block of setups){
   // Independent allow-list on the final stream, including WCS, coolant and boundaries.
   assert.match(block,/^(?:G(?:21|17|40|80|90|94|5[4-9])|G90 G5[4-9]|M(?:0|5|7|8|9|30)|G4 P3000|S14200 M3|G[01] (?:[XYZF]-?\d+\.\d{3} ?)+)$/);
  }
 }
});

test('MASSO G3 · incremental IJK on all three planes, JS and native paths agree',()=>{
 const arcs={...result,paths:[],pathArcs:[]};
 for(const [plane,u,v] of [['G17',0,1],['G18',2,0],['G19',1,2]])for(const sign of [1,-1]){
  const row=Array.from({length:101},(_,i)=>{
   const point=[6,6,-2],a=sign*i*.035;
   point[u]=5+3*Math.cos(a);point[v]=3+3*Math.sin(a);
   return fromWork(point,origin);
  });
  const fitted=fitMach3Arcs(row,origin,.1,()=>true,{planes:[plane]});
  assert.ok(fitted.length>0);
  arcs.paths.push(row);arcs.pathArcs.push(fitted);
 }
 const lines=generateLines(arcs);
 assert.ok(!lines.includes('G91.1')&&!lines.includes('G90.1'));
 for(const pair of ['IJ','KI','JK'])for(const motion of ['G2','G3']){
  assert.ok(lines.some(l=>l.startsWith(motion+' ')&&l.replace(/[^IJK]/g,'')===pair),motion+' '+pair);
 }
 // Only the test decoder needs an explicit incremental-centre setting.
 assert.deepEqual(ncMotionRecords(['G91.1',...lines]),ncMotionRecords(gcodeLines(arcs)));
 const saved=process.env.OFICINA_NC_JS;
 try{
  process.env.OFICINA_NC_JS='1';
  assert.deepEqual(generateLines(arcs),lines);
 }finally{if(saved===undefined)delete process.env.OFICINA_NC_JS;else process.env.OFICINA_NC_JS=saved;}
});

test('MASSO G3 · malformed or unsupported blocks fail preflight and no M6 is inferred',()=>{
 const emit=blocks=>[...postProcessLines(blocks,post,params,'en')];
 assert.deepEqual(commands(emit(['G4 P3',drillDwellBlock(post.id,.003)])),['G4 P3000','G04 P3']);
 for(const line of ['G04 P60001','G04 P0','G4 P0.01','G1 X4.0 Y6.0 A0.0 F500.0','G91','M6','G33.1 Z-3 K1','G60','G61',
  'G2 X3.000 Y4.000 Z-2.000 I0.0 J0.0 F12.0','G1 Z-1.0 F0.0','G1 Z-1.0','G0 X2.0 Y3.0 F4.0','T3 M6','T101']){
  assert.throws(()=>emit([line]),/MASSO G3/);
 }
 for(const fields of [{rotaryAngle:0},{rotaryFinish:{}},{cylinderTrace:{}},{pathControl:'exact'}]){
  const bad={...result,p:{...params,...fields}};
  assert.throws(()=>gcodeLines(bad,options).next());
  assert.throws(()=>programGcodeLines(createProgram([entry,{...entry,result:bad}]),options).next());
 }
 for(const tool of ['dovetail','t-slot','keyhole'])assert.throws(()=>[...postProcessLines([],post,{tool},'en')],/parada exata/);
 const job=(e,wcs)=>({program:createProgram([e]),workOffset:wcs});
 const unsafe={...result,p:{...params,pathControl:'exact'}};
 const jobs=[job(entry,'G55'),job({...entry,result:unsafe},'G56')];
 assert.throws(()=>setupProgramLines(jobs,options).next(),/parada exata/);
 assert.throws(()=>setupProgramLines([job(entry,'G54'),job(entry,'G59.1')],options).next(),/G54.*G59/);
 for(const second of [{...entry,toolNumber:4},{...entry,result:{...result,p:{...params,shankDiameter:6}}}]){
  assert.throws(()=>setupProgramLines([job(entry,'G54'),job(second,'G57')],options).next(),/uma ferramenta por arquivo/);
 }
 const numbered=toolNumber=>[...programGcodeLines(createProgram([{...entry,toolNumber}]),options)];
 assert.doesNotThrow(()=>numbered(100));
 assert.throws(()=>numbered(101),/T1 a T100/);
 const two=createProgram([entry,{...entry,toolNumber:4}]);
 for(const opt of [{},{manualPause:true},{controllerTools:true,manualPause:true}])assert.throws(()=>programGcodeLines(two,{...options,...opt}).next());
 assert.throws(()=>gcodeLines(result,{...options,controllerTools:true}).next(),/Tn M6/);
 assert.throws(()=>gcodeLines(result,{...options,manualPause:true}).next(),/pausa manual/);
 const managed=commands(programGcodeLines(two,{...options,controllerTools:true}));
 assert.deepEqual(managed.filter(b=>/^T/.test(b)).map(b=>b.replace('M06','M6')),['T3 M6','T4 M6']);
 assert.throws(()=>postRotaryLines(null,post,[],null).next());
});

test('MASSO G3 · advanced export switches are explicit, translated and reset when switching projects or posts',()=>{
 const nodes=new Map(),getElementById=id=>{
  if(!nodes.has(id))nodes.set(id,{id});
  return nodes.get(id);
 };
 const select=id=>renderPostProcessorUI({getElementById},id);
 for(const next of ['grbl','linuxcnc','estlcam','masso']){
  select('masso');
  const cycles=getElementById('post-masso-cycles'),tools=getElementById('post-controller-tools');
  const note=getElementById('post-controller-tools-note');
  assert.equal(getElementById('post-manual-pause-field').hidden,true);
  assert.equal(getElementById('post-controller-tools-field').hidden,false);
  assert.equal(getElementById('post-masso-cycles-field').hidden,false);
  assert.equal(cycles.disabled,false);assert.equal(tools.disabled,false);
  assert.equal(cycles.checked,false);assert.equal(tools.checked,false);
  cycles.checked=true;tools.checked=true;tools.onchange();
  assert.equal(note.hidden,false);
  assert.match(note.textContent,/Auto Tool Zero/);
  for(const lang of ['en','es','de','it','fr','ru'])assert.match(I18N_MASSO[note.textContent][lang],/F4/);
  renderMassoMotionUI({getElementById},false);
  assert.equal(tools.checked,true);assert.equal(cycles.checked,true);
  renderMassoMotionUI({getElementById},true);
  assert.equal(getElementById('post-masso-rotary-note').hidden,false);
  assert.equal(tools.checked,false);assert.equal(cycles.checked,false);
  assert.equal(tools.disabled,true);assert.equal(cycles.disabled,true);
  renderMassoMotionUI({getElementById},false);
  assert.equal(tools.checked,false);assert.equal(cycles.checked,false);
  cycles.checked=true;tools.checked=true;
  select(next);
  assert.equal(getElementById('post-masso-rotary-note').hidden,true);
  assert.equal(tools.checked,false);assert.equal(cycles.checked,false);
  assert.equal(getElementById('post-masso-cycles-field').hidden,next!=='masso');
  assert.equal(cycles.disabled,next!=='masso');
 }
});
