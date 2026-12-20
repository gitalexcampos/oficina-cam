import {demoFaces} from '../../../src/cam/2d/area.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode,toWork} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {machineHolderResultMatches} from '../../../src/machines/machine-tool.js';
import {tapToolDefaults} from '../../../src/tools/tap-tool.js';

const drawing=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,52,20,0,10,52,20,28,10,0,20,28,
 0,'CIRCLE',10,12,20,14,40,2.5,0,'ENDSEC',0,'EOF',''].join('\n'));
const model=dxfStockModel(prepareDXFDrawing(drawing,{name:'Plate.dxf',unit:'mm',thickness:12}));
const holes=[drillHoleFromProfile('dxf',dxfPaths(model.dxf).find(path=>path.circle)),{kind:'manual',xy:[40,14]}];
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:4,originAxis:'x+',originZ:'model-top'};
const params={...setup,...tapToolDefaults,operation:'tap',tapLeadLength:2,blankConfirmed:true,drillHoles:holes,
 drillRetract:3,drillPilotDepth:10,feed:400,plunge:400,rpm:400,safe:6,areaMode:'stock',resolution:.4,step:1,
 limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset:-8};
const tapping={controller:'linuxcnc',synchronized:true,positionFeedback:true,reversible:true,minRPM:100,maxRPM:800,overrun:.8};
const machine={...defaultMachineProfile(),id:'rigid-test',tapping},job={machine,postProcessor:'linuxcnc'};
const plan=(changes={},context=job)=>generate(model,{...params,...changes},undefined,context);
const program=(...results)=>createProgram(results.map((result,i)=>({id:i+1,name:result.p.operation,result,toolNumber:i+1})));

const left={tapKind:'form',threadHand:'left',pilotDiameter:5.5,threadPitch:.75,feed:300,plunge:300};
const blocks=nc=>nc.split(/\r?\n/).map(line=>line.replace(/\([^)]*\)/g,'').trim()).filter(Boolean);

test('each pilot gets a synchronized downstroke and return, with XY travel only at safe Z',()=>{
 for(const change of [{},left,{threadPitch:.752345,feed:300.938,plunge:300.938}]){
  const result=plan(change),{p}=result;
  assert.equal(result.tapping.fullDepth,6);
  assert.equal(result.tapping.lower,-8.8);
  assert.equal(result.tapping.upper,3.8);
  assert.deepEqual(result.paths,holes.map(({xy})=>[3,-8,3].map(z=>[...xy,z])));
  const segments=motionPlan(result).segments;
  const synchronized=segments.filter(s=>s.kind==='cut');
  assert.equal(synchronized.length,4);
  for(const [i,s] of synchronized.entries()){
   assert.deepEqual([s.a,s.b],result.paths[Math.floor(i/2)].slice(i%2,i%2+2));
   assert.ok(Math.abs(s.feed-p.rpm*p.threadPitch)<1e-8);
  }
  for(const {a,b,kind} of segments.filter(s=>s.kind!=='cut')){
   assert.equal(kind,'rapid');
   assert.ok(Math.min(a[2],b[2])>=3);
   if(a[0]!==b[0]||a[1]!==b[1])assert.deepEqual([a[2],b[2]],[6,6]);
  }
  for(const nc of [gcode(result,job),programGcode(program(result),job)]){
   const lines=blocks(nc);
   assert.ok(lines.includes('G97'));
   assert.deepEqual(lines.filter(line=>/\bM[34]\b/.test(line)),['S400 '+(p.threadHand==='left'?'M4':'M3')]);
   assert.ok(lines.indexOf('M5')>lines.findLastIndex(line=>line.startsWith('G33.1')));
   const movements=lines.filter(line=>/^G(?:0+|0?[123]|33(?:\.1)?|74|84)\b/.test(line));
   const expected=['G0 Z6.000'];
   for(const x of [-14,14])expected.push('G0 X'+x.toFixed(3)+' Y0.000','G0 Z3.000',
    'G33.1 Z-8.000 K'+p.threadPitch,'G0 Z6.000');
   assert.deepEqual(movements,expected,'positive lead per revolution, no emulation and no commanded overrun');
  }
 }
});

test('tapping in a rotated work frame respects the declared stock top and rounds clearance outwards',()=>{
 const context={...job,machine:{...machine,tapping:{...tapping,overrun:.8004}}};
 const change={originAxis:'y+',top:1,limitTopRef:'stock-top',drillPilotDepth:9.802,drillRetract:3.0003};
 const r=plan(change,context);
 assert.ok(Math.abs(r.tapping.entry-4.001)<1e-8);
 assert.ok(Math.abs(r.tapping.lower+8.801)<1e-8);
 assert.ok(Math.abs(r.tapping.upper-4.802)<1e-8);
 assert.equal(r.tapping.fullDepth,7);
 const coords=blocks(gcode(r,context)).filter(line=>/^G0 X/.test(line));
 assert.deepEqual(coords,r.paths.map(([point])=>{
  const [x,y]=toWork(point,r.origin);
  return 'G0 X'+x.toFixed(3)+' Y'+y.toFixed(3);
 }));
 assert.throws(()=>plan({...change,drillPilotDepth:9.801},context),/pré-furo/);
 assert.throws(()=>plan({...change,safe:4.801},context),/Z seguro/);
});

test('a stock-bottom zero produces a positive tip Z and a positive start Z above the stock',()=>{
 const r=plan({originZ:'stock-bottom',limitBottomOffset:4,threadStarts:1,threadSide:'internal'});
 const lines=blocks(gcode(r,job));
 assert.equal(r.tapping.fullDepth,6);
 assert.equal(lines.filter(l=>l==='G33.1 Z4.000 K1').length,2);
 assert.equal(lines.filter(l=>l==='G0 Z15.000').length,2);
 assert.equal(lines.filter(l=>l==='G0 Z18.000').length,3);
});

test('simulation preserves the pilot cylinder without pretending to model thread crests or forming',()=>{
 for(const change of [{},left]){
  const sim=new Simulation(plan(change),{quality:'finish'});
  const {heights,nx,x0,y0,dx,dy}=sim.stock;
  const at=(x,y)=>heights[Math.floor((y-y0)/dy)*nx+Math.floor((x-x0)/dx)];
  const before=heights.slice();
  for(const {xy:[x,y]} of holes){
   assert.equal(at(x,y),-10);
   assert.equal(at(x+3.5,y),0);
  }
  assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));
  assert.equal(sim.kind,'done');
  assert.deepEqual(heights,before);
 }
});

test('tap parameters, DXF and manual centers, machine and LinuxCNC survive a project round trip',()=>{
 for(const edit of [{},left]){
  const parameters={...params,...edit};
  const op={id:1,name:'Tap',toolNumber:11,parameters};
  const opened=parseProject(serializeProject({name:'Taps',originalModel:model,modelName:'Plate.dxf',
   rotation:[0,0,0],setup,draft:op,operations:[op],tools:[],...job}));
  const saved=opened.operations[0].parameters;
  for(const key of Object.keys(parameters))assert.deepEqual(saved[key],parameters[key],key);
  assert.equal(opened.postProcessor,'linuxcnc');
  assert.deepEqual(opened.machine.tapping,tapping);
  const context={machine:opened.machine,postProcessor:opened.postProcessor};
  const restored=generate(opened.originalModel,saved,undefined,context);
  assert.equal(gcode(restored,context),gcode(plan(edit),job));
 }
});

test('blocked machines, unsupported posts, wrong tools, invalid geometry and unsafe clearances fail closed',()=>{
 const result=plan();
 assert.throws(()=>plan({},{}),/máquina|sincronizado/i);
 assert.throws(()=>plan({},{...job,machine:defaultMachineProfile()}),/máquina|sincronizado/i);
 assert.throws(()=>gcode(result),/LinuxCNC/);
 for(const {id:postProcessor} of postProcessors){
  if(postProcessor==='linuxcnc')continue;
  const context={...job,postProcessor};
  assert.throws(()=>plan({},context),/LinuxCNC/,postProcessor);
  assert.throws(()=>gcode(result,context),/LinuxCNC/,postProcessor);
  assert.throws(()=>programGcode(program(result),context),/LinuxCNC/,postProcessor);
 }
 for(const change of [
  {rpm:801,feed:801,plunge:801},{feed:399},{plunge:399},{threadPitch:0},{threadPitch:.1234567,feed:49.38268,plunge:49.38268},
  {threadStarts:2},{threadStarts:0},{threadSide:'external'},{threadHand:'unknown'},{tapKind:'mill'},{tool:'drill'},{operation:'drill'},{rotaryAngle:0},
  {blankConfirmed:false},{pilotDiameter:6},{pilotDiameter:0},{tapLeadLength:0},{tapLeadLength:8},
  {flute:8.799},{drillPilotDepth:8.8},{drillPilotDepth:12.001},{drillRetract:.1},{safe:3.799},
  {drillHoles:[]},{drillHoles:[holes[0],holes[0]]},{drillHoles:[{kind:'manual',xy:[1,1]}]},
  {drillHoles:[holes[0],{kind:'manual',xy:[16,14]}]}
 ])assert.throws(()=>plan(change),undefined,JSON.stringify(change));
 const fixtures=[{id:'clamp',name:'Clamp',type:'box',x:12,y:14,z:0,width:4,depth:4,height:4}];
 assert.throws(()=>plan({},{...job,fixtures}),/fixador|colis/i);
});

test('the measured overshoot can bring a clear holder into a clamp during reversal',()=>{
 const fixtures=[{id:'clamp',name:'Clamp',type:'box',x:20,y:14,z:0,width:2,depth:2,height:16.45,clearance:0}];
 const run=overrun=>plan({},{...job,fixtures,machine:{...machine,holderDiameter:20,holderLength:12,
  tapping:{...tapping,overrun}}});
 // Holder starts at Z17 at nominal depth. Its worst-case low point is
 // 16.8 with the smaller bound, but only 16.2 with the larger one.
 const ok=run(.2);
 assert.equal(ok.fixtureReport.status,'clear');
 assert.ok(ok.p.safe>fixtures[0].height);
 assert.throws(()=>run(.8),/porta-ferramenta/);
});

test('NC generation revalidates the calculated path, synchronization and machine identity',()=>{
 for(const mutate of [
  r=>r.paths[0][1][2]-=.1,r=>r.paths[1].pop(),r=>r.tapping.lower=-8,r=>r.tapping.machine.tapping.overrun=1,
  r=>r.p.threadHand='left',r=>r.p.drillHoles[0].xy[0]++,r=>r.p.feed++,r=>r.p.blankConfirmed=false,r=>r.p.shankDiameter++,r=>r.p.flute++,r=>r.p.reach++,r=>r.pathDirectLinks=[false,true],
  r=>r.pathEntryHeights[1]=0,r=>r.pathRetractHeights=[1,1]
 ]){
  const altered=structuredClone(plan());
  mutate(altered);
  assert.throws(()=>gcode(altered,job),undefined,String(mutate));
  assert.throws(()=>programGcode(program(altered),job),undefined,String(mutate));
 }
 const first=plan();
 assert.ok(machineHolderResultMatches(first,machine));
 for(const changed of [defaultMachineProfile(),{...machine,id:'other'},{...machine,tapping:{...tapping,overrun:.9}}]){
  assert.equal(machineHolderResultMatches(first,changed),false);
  assert.equal(machineHolderResultMatches(program(first),changed),false);
  const context={...job,machine:changed};
  assert.throws(()=>gcode(first,context),/máquina|habilite/i);
  assert.throws(()=>programGcode(program(first),context),/máquina|habilite/i);
 }
 const other=plan({drillHoles:[{kind:'manual',xy:[25,14]}]},{...job,machine:{...machine,id:'different-machine'}});
 assert.throws(()=>programGcode(program(plan(),other),{...job,controllerTools:true}),/máquina/i);
});

test('a confirmed pilot cannot override a conflicting drilling operation in the same NC program',()=>{
 const drill=(diameter,limitBottomOffset)=>generate(model,{...setup,operation:'drill',tool:'drill',drillAngle:118,
  drillCycle:'simple',drillRetract:1,diameter,flute:15,reach:25,drillHoles:holes,feed:300,plunge:300,rpm:2000,
  safe:6,areaMode:'stock',resolution:.4,step:1,limitTopRef:'model-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset});
 const write=(diameter,z)=>programGcode(program(drill(diameter,z),plan()),{...job,controllerTools:true});
 assert.throws(()=>programGcode(program(plan(),plan()),{...job,controllerTools:true}),/repetidos/);
 const lines=blocks(write(5,-12));
 assert.equal(lines.filter(l=>l.startsWith('G33.1')).length,2);
 assert.ok(lines.indexOf('G43 H2')>lines.indexOf('T2 M6')&&lines.indexOf('G43 H2')<lines.indexOf('S400 M3'));
 assert.throws(()=>write(5,-11),/pré-furo/,'the drill point does not provide usable cylindrical depth');
 for(const diameter of [4,5.1])assert.throws(()=>write(diameter,-12),/pré-furo/);
});

test('two selected parts can be tapped without cutting an unselected neighbor',()=>{
 const drawing=assemblyCamModel({size:[96,88,12],selectedId:'i1',sources:[{id:'s1',name:'Plate',model:demoFaces()}],
  instances:[[3,3,0],[48,3,0],[22,46,0]].map((position,i)=>({id:'i'+(i+1),name:'Plate '+i,position,rotation:[0,0,0],sourceId:'s1'}))});
 const settings={...params,limitBottomRef:'stock-top',assemblyIds:['i1','i2'],drillHoles:[{kind:'manual',xy:[23,19]},{kind:'manual',xy:[68,19]}]};
 const run=p=>generate(drawing,p,undefined,job);
 const result=run(settings);
 assert.equal(result.paths.length,2);
 assert.equal(blocks(gcode(result,job)).filter(l=>l.startsWith('G33.1')).length,2);
 assert.throws(()=>run({...settings,assemblyIds:['i1']}),/assembly/);
});

test('LinuxCNC offsets, spindle direction and optional coolant survive setup export',()=>{
 const group=(workOffset,r)=>({name:workOffset,program:program(r),postProcessor:'linuxcnc',workOffset});
 const other=plan(left,{...job,machine:{...machine,id:'different'}});
 assert.throws(()=>[...setupProgramLines([group('G55',plan(left)),group('G58',other)],{postProcessor:'linuxcnc'})],/máquina/);
 const lines=blocks([...setupProgramLines([group('G55',plan(left)),group('G58',plan(left))],{...job,coolant:'flood'})].join('\n'));
 for(const word of ['G55 G61.1','G58 G61.1'])assert.ok(lines.includes(word));
 for(const word of ['M8','M9','S400 M4'])assert.equal(lines.filter(l=>l===word).length,2);
 assert.equal(lines.filter(l=>l.startsWith('G33.1 Z-8.000 K0.75')).length,4);
 assert.equal(lines.at(-1),'M2');
});
