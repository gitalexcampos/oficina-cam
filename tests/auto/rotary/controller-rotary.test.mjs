import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../../src/postprocessors/post-processors.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery};
const kit={...guards,...collisions,sweptRadius};
const simultaneous=['mach4','fluidnc','ddcs31','linuxcnc'];
const indexedOnly=['ddcs41','ddcsexpert'];
const commands=plan=>[...plan.lines()].filter(line=>!line.startsWith('('));
// Compare every rapid, feed block and modal axis word, not only the last position.
const motion=lines=>lines.filter(line=>/^(?:G0?[01]\b|[XYZA])/.test(line)).map(line=>line.replace(/\s/g,''));
function checkDialect(nc,postProcessor,operations){
 const ddcs=postProcessor.startsWith('ddcs');
 const linux=postProcessor==='linuxcnc';
 assert.equal(nc.filter(l=>/^(?:M2|M30)$/.test(l)).length,1);
 assert.equal(nc.at(-1),linux?'M2':'M30');
 const waits=nc.filter(l=>/^G0?4 P/.test(l));
 assert.equal(waits.filter(l=>l===(ddcs?'G4 P3000':'G4 P3')).length,operations,postProcessor);
 assert(!waits.includes(ddcs?'G4 P3':'G4 P3000'));
 if(linux){
  assert(!nc.some(l=>/\b(?:T\d+|M0?6)\b/.test(l)));
  assert(!waits.some(l=>/^G4 P0(?:\.0+)?$/.test(l)));
  let exact=false;
  for(const [i,line] of nc.entries()){
   if(/\bG6[14]\b/.test(line))exact=/\bG61\.1\b/.test(line);
   if(/^G1 A/.test(line)||line==='G93'){
    assert(exact,'LinuxCNC must be in exact-stop mode before '+line);
    for(const word of ['G97','G91.1','G54'])assert(nc.slice(0,i).some(l=>l.split(' ').includes(word)),word);
   }
  }
 }else if(postProcessor!=='mach4'){
  assert(!nc.some(l=>/\b(?:T\d+|M0?6|G61|G64)\b/.test(l)),postProcessor);
  // These dialects use a planner barrier at an index instead of Mach G61.
  for(const [i,line] of nc.entries())if(/^G1 A/.test(line)){
   const barrier=ddcs?'G4 P1':'G4 P0';
   assert.equal(nc[i-1],barrier,postProcessor+' before '+line);
   assert.equal(nc[i+1],barrier,postProcessor+' after '+line);
  }
 }
}
function reopen(state){
 const raw=serializeProject(state),opened=parseProject(raw);
 assert.equal(opened.postProcessor,state.postProcessor);
 assert.equal(serializeProject(opened),raw);
 return opened;
}

const model=demoFaces(),rotary={...indexedDefaults(model),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2};
const face={operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,safe:6,
 depth:2,flute:50,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag'};
const indexed={originalModel:model,rotation:[0,0,0],rotary,setup:{top:0},tools:[],postProcessor:'mach3',
 draft:{name:'Side',toolNumber:1,parameters:{...face,rotaryAngle:90}},
 operations:[90,-90].map((rotaryAngle,i)=>({id:i+1,name:'Side '+i,toolNumber:1,selected:true,
  parameters:{...face,rotaryAngle,pathControl:'continuous'}}))};
function buildIndex(state){
 const {originalModel,rotation,rotary,operations,postProcessor}=state;
 const geo=createIndexedGeometry(originalModel,rotation,rotary,rotateModel);
 const entries=operations.map(op=>{
  const angle=op.parameters.rotaryAngle,parameters=geo.parameters(op.parameters);
  return {...op,parameters,angle,result:generate(geo.pose(angle).model,parameters)};
 });
 return createRotaryProgram(entries,{...rotary,sweepRadius:sweptRadius(rotary),postProcessor},engine);
}
const reference=buildIndex(indexed),baseline=motion(commands(reference));
const estlcamIndex={...indexed,postProcessor:'estlcam'};
assert.throws(()=>buildIndex(estlcamIndex));
assert.throws(()=>serializeProject(estlcamIndex));
assert.deepEqual(baseline.filter(l=>l.includes('A')),['G1A90.000F360.000','G1A-90.000F360.000']);
function checkAuxiliary(plan,nc,postProcessor){
 if(!['linuxcnc','fluidnc'].includes(postProcessor))return;
 if(postProcessor==='linuxcnc')assert.throws(()=>plan.lines({controllerTools:true}).next(),/M6.*XYZ/);
 const wet=[...plan.lines({coolant:'mist'})].filter(l=>!l.startsWith('('));
 assert.deepEqual(wet.filter(l=>l!=='M7'&&l!=='M9'),nc);
 assert.ok(wet.includes('M7'));
 for(const [i,l] of wet.entries()){
  if(l==='M7')assert.match(wet[i-1],/ M3$/);
  if(l==='M9')assert.equal(wet[i+1],'M5');
 }
 assert.equal(wet.filter(l=>l==='M7').length,wet.filter(l=>l==='M9').length);
}
for(const postProcessor of [...simultaneous,...indexedOnly]){
 const state={...indexed,postProcessor},plan=buildIndex(state),nc=commands(plan);
 checkAuxiliary(plan,nc,postProcessor);
 checkDialect(nc,postProcessor,2);
 assert.equal(plan.safeZ,reference.safeZ);
 assert.equal(plan.indexSeconds,reference.indexSeconds);
 assert.deepEqual(motion(nc),baseline,postProcessor);
 assert(!nc.some(l=>/\bG93\b/.test(l)));
 if(postProcessor==='linuxcnc'){
  const tight=structuredClone(state);
  tight.operations[0].parameters.meshTolerance=.004;
  tight.operations[1].parameters.meshTolerance=.05;
  const bounded=commands(buildIndex(tight));
  checkDialect(bounded,postProcessor,2);
  const blends=bounded.filter(l=>/\bG64\b/.test(l));
  assert.deepEqual(blends.map(l=>Number(l.match(/\bG64 P([\d.]+) Q0$/)?.[1])),[.004,.01]);
  assert.deepEqual(motion(bounded),baseline);
 }
 assert.deepEqual(commands(buildIndex(reopen(state))),nc);
 // The second tool is in another angular group. Preflight must inspect all groups
 // before returning even a comment, without preventing calculation or simulation.
 const mixed=structuredClone(state);
 mixed.operations[1].toolNumber=2;
 const changed=buildIndex(mixed);
 if(postProcessor==='mach4')assert(commands(changed).some(l=>/\bM0?6\b/.test(l)));
 else{
  assert.throws(()=>changed.lines().next(),/ferramenta|tool/i);
  const combined=[...changed.lines({manualPause:true})].filter(l=>!l.startsWith('('));
  assert.equal(combined.filter(l=>l==='M0').length,1);
  assert.equal(combined[combined.indexOf('M0')-1],'M5');
  checkDialect(combined,postProcessor,2);
  assert.deepEqual(motion(combined),baseline);
 }
 mixed.operations[1].toolNumber=1;
 mixed.operations[1].parameters.diameter=8;
 const reused=buildIndex(mixed);
 assert.throws(()=>reused.lines().next(),/ferramenta|tool/i);
 assert.throws(()=>reused.lines({manualPause:true}).next(),/ferramenta|tool|geometria/i);
}

const drawing=prepareDXFDrawing(readDXF(readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8')),
 {name:'trace.dxf',unit:'mm',thickness:3});
const machine={...defaultMachineProfile(),rotaryA:{side:'x-',minAngle:-360,maxAngle:360,maxFeed:300,acceleration:60}};
const setup={top:1,marginX:0,marginY:0,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0};
const parameters={...setup,operation:'trace',areaMode:'dxf-profile',tool:'vbit',vAngle:60,tipDiameter:0,diameter:6,
 flute:6,reach:12,shankDiameter:6,feed:800,plunge:140,rpm:12000,step:1,depth:.5,safe:6,resolution:.2,
 allowance:0,direction:'x',limitTopRef:'stock-top',limitBottomRef:'stock-bottom',dxfProfileIds:dxfPaths(drawing).map(p=>p.id),
 cylinderTrace:{diameter:40,length:60,offsetX:0,angle:0,reverse:false,clearance:3}};
const op={id:1,parameters,name:'Trace',toolNumber:7,selected:true};
const wrapped={originalModel:dxfStockModel(drawing),modelName:drawing.name,machine,setup,rotation:[0,0,0],
 tools:[],draft:{name:op.name,parameters,toolNumber:7},operations:[op],postProcessor:'mach3'};
function buildTrace(state){
 const entries=state.operations.map(e=>({...e,result:generate(state.originalModel,e.parameters,undefined,{machine:state.machine})}));
 return createCylindricalProgram(entries,state.machine,kit,engine,'en',state.postProcessor);
}
const trace=buildTrace(wrapped),original=motion(commands(trace));
// Replay every word. Only XYZ, IJK, linear F and blend tolerance are dimensional.
// G93 is inverse minutes, and an isolated A index uses degrees/minute.
function checkInch(plan,id){
 const read=outputUnit=>[...plan.lines({outputUnit,language:'en'})].filter(s=>!s.startsWith('('));
 const mm=read('mm'),inch=read('in');
 assert.equal(mm.length,inch.length,id);
 assert.ok(inch.some(s=>/^G20\b/.test(s)),id);
 const words=line=>Array.from(line.matchAll(/([A-Z])([-+]?\d+(?:\.\d+)?)/g),m=>[m[1],Number(m[2])]);
 let inverse=false;
 for(const [i,line] of mm.entries()){
  const a=words(line),b=words(inch[i]);
  assert.deepEqual(a.map(w=>w[0]),b.map(w=>w[0]),line+' / '+inch[i]);
  if(/\bG93\b/.test(line))inverse=true;
  if(/\bG94\b/.test(line))inverse=false;
  for(const [j,[letter,value]] of a.entries()){
   const actual=b[j][1],feed=letter==='F'&&id!=='ddcs31'&&!inverse&&!/^G1 A/.test(line);
   if('XYZIJK'.includes(letter)||feed||letter==='P'&&line.includes('G64')){
    assert.ok(Math.abs(actual*25.4-value)<.00000026,id+' '+line+' / '+inch[i]);
    if(letter==='Z')assert.ok(actual*25.4>=value-1e-9);
    if(feed)assert.ok(actual>0&&actual*25.4<=value+1e-9);
   }else assert.equal(actual,letter==='G'&&value===21?20:value,id+' '+line+' / '+inch[i]);
  }
 }
}
for(const postProcessor of ['mach3',...simultaneous,'masso']){
 checkInch(buildIndex({...indexed,postProcessor}),postProcessor);
 checkInch(buildTrace({...wrapped,postProcessor}),postProcessor);
}
for(const postProcessor of indexedOnly){
 const plan=buildIndex({...indexed,postProcessor});
 assert.throws(()=>plan.lines({language:'en',outputUnit:'in'}).next(),/millimeters/);
}
// Default Mach3 retains its M6 policy. An explicit M0 suppresses any tool
// selector and does not affect the same plan's next default export.
const mixedIndex=structuredClone(indexed);mixedIndex.operations[1].toolNumber=2;
for(const plan of [buildIndex(mixedIndex),buildTrace({...wrapped,operations:[op,{...op,id:2,toolNumber:8}]})]){
 const legacy=commands(plan),paused=[...plan.lines({manualPause:true})].filter(l=>!l.startsWith('('));
 assert.equal(legacy.filter(l=>/ M6$/.test(l)).length,1);
 assert.equal(legacy.includes('M0'),false);
 assert.deepEqual(commands(plan),legacy);
 assert.equal(paused.filter(l=>l==='M0').length,1);
 assert.equal(paused[paused.indexOf('M0')-1],'M5');
 assert(!paused.some(l=>/^T|\bM6\b/.test(l)));
 assert.deepEqual(motion(paused),motion(legacy));
 assert.equal(paused.at(-1),'M30');
}
const cuts=trace.moves.filter(m=>m.kind==='cut');
assert(cuts.some(m=>m.a[0]!==m.b[0]&&m.a[3]!==m.b[3]));
for(const postProcessor of simultaneous){
 const state={...wrapped,postProcessor},plan=buildTrace(state),nc=commands(plan);
 checkAuxiliary(plan,nc,postProcessor);
 checkDialect(nc,postProcessor,1);
 assert.deepEqual(plan.moves,trace.moves);
 assert.deepEqual(motion(nc),original,postProcessor);
 assert.deepEqual(commands(buildTrace(reopen(state))),nc);
 let inverse=false,count=0;
 for(const l of nc){
  if(l==='G93')inverse=true;
  if(l==='G94')inverse=false;
  if(inverse&&l!=='G93'&&!/^G4 P[01]$/.test(l))assert.match(l,/^G1 X.* A.* F[\d.]+$/);
  if(!/^G0?[01]\b/.test(l))continue;
  assert.equal(inverse,l.includes('X')&&l.includes('A'),l);
  if(!inverse)continue;
  const feed=Number(l.match(/\bF([\d.]+)$/)?.[1]),cut=cuts[count++];
  assert.equal(feed,cut.feed);
  assert(Math.abs(60/feed-(cut.end-cut.start))<1e-7,l);
 }
 assert.equal(count,cuts.length);
 assert.equal(inverse,false);
 const mixed=buildTrace({...state,operations:[op,{...op,id:2,toolNumber:8}]});
 if(postProcessor==='mach4')assert(commands(mixed).some(l=>/\bM0?6\b/.test(l)));
 else{
  assert.throws(()=>mixed.lines().next(),/ferramenta|tool/i);
  const combined=[...mixed.lines({manualPause:true})].filter(l=>!l.startsWith('('));
  const at=combined.indexOf('M0');assert(at>0);
  assert.equal(combined[at-1],'M5');
  assert.equal(combined.slice(0,at).filter(l=>/^G9[34]$/.test(l)).at(-1),'G94');
  checkDialect(combined,postProcessor,2);
  assert.equal(combined.filter(l=>l==='M0').length,1);
  assert.equal(combined.filter(l=>/^G1 X.* A/.test(l)).length,2*cuts.length);
  if(postProcessor!=='linuxcnc')for(const [i,l] of combined.entries())if(/^G1 X.* A/.test(l))assert.match(combined[i+1],/^G4 P[01]$/);
 }
}
for(const postProcessor of [...indexedOnly,'grbl','estlcam']){
 const state={...wrapped,postProcessor};
 assert.throws(()=>buildTrace(state).lines().next(),postProcessor);
 assert.throws(()=>serializeProject(state),postProcessor);
 const file={...JSON.parse(serializeProject(wrapped)),postProcessor};
 assert.throws(()=>parseProject(JSON.stringify(file)),postProcessor);
}
// MASSO uses the ordinary XYZ post at each index plus its own G94/G93
// transitions. Recheck the complete programmed motion and modal boundaries.
function massoNC(plan){
 const nc=commands(plan);
 assert.ok(nc.includes('G4 P3000'));
 assert(!nc.some(l=>/\b(?:T\d+|M0?6|G49|G61|G64|G91\.1)\b/.test(l)));
 assert(!nc.some(l=>/^G4 P(?:0|3)$/.test(l)));
 assert.equal(nc.at(-1),'M30');
 for(const [i,line] of nc.entries())if(/^G1 A/.test(line)){
  assert.equal(nc[i-1],'G4 P1');
  assert.equal(nc[i+1],'G4 P1');
 }
 const wet=[...plan.lines({coolant:'flood'})].filter(l=>!l.startsWith('('));
 assert.deepEqual(wet.filter(l=>l!=='M8'&&l!=='M9'),nc);
 for(const [i,l] of wet.entries()){
  if(l==='M8')assert.match(wet[i-1],/ M3$/);
  if(l==='M9')assert.equal(wet[i+1],'M5');
 }
 assert.ok(wet.includes('M8')&&wet.includes('M9'));
 assert.throws(()=>plan.lines({controllerTools:true}).next());
 return nc;
}
for(const [build,job] of [[buildIndex,indexed],[buildTrace,wrapped]]){
 const state={...job,postProcessor:'masso'},plan=build(state),nc=massoNC(plan);
 const original=commands(build(job));
 const positions=rows=>motion(rows).map(l=>l.replace(/^G1(?=[XYZ])/,''));
 assert.deepEqual(positions(nc),positions(original));
 assert.deepEqual(commands(build(reopen(state))),nc);
 const mixed=structuredClone(state);
 mixed.operations.push({...mixed.operations.at(-1),id:8,toolNumber:10});
 assert.throws(()=>build(mixed).lines().next(),/ferramenta|tool/i);
 assert.throws(()=>build(mixed).lines({manualPause:true}).next(),/ferramenta|tool|pausa/i);
 const bad=structuredClone(state);
 bad.operations.at(-1).toolNumber=101;
 assert.throws(()=>build(bad).lines().next(),/T1 a T100/);
 if(build===buildIndex){
  assert.equal(nc.includes('G93'),false);
  for(const [i,line] of nc.entries())if(/^G1 A/.test(line)){
   assert.equal(nc[i-2],'G0 Z'+plan.safeZ.toFixed(3));
   assert.equal(nc[i-3],'M5');
  }
  const exact=structuredClone(state);
  exact.operations.at(-1).parameters.pathControl='exact';
  assert.throws(()=>build(exact).lines().next(),/MASSO G3.*parada exata/);
 }else{
  let n=0,inverse=false;
  for(const l of nc){
   if(l==='G93'){inverse=true;continue;}
   if(l==='G94'){inverse=false;continue;}
   if(inverse){
    assert.match(l,/^G1 X.* A.* F[\d.]+$/);
    assert.equal(Number(l.split(' F')[1]),cuts[n++].feed);
   }
  }
  assert.equal(inverse,false);
  assert.equal(n,cuts.length);
 }
}
console.log('PASS: rotary controller dialects, indexed clearance, inverse-time feeds, project round trips and tool preflight.');
