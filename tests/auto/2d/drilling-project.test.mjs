import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {drillKindForCycle,drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {createProgram,programGcode,requiresToolChange} from '../../../src/postprocessors/program.js';
import {setupProgramLines} from '../../../src/postprocessors/setup-program.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';

const drawing=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,56,20,0,10,56,20,32,10,0,20,32,
 0,'CIRCLE',10,12,20,16,40,3,0,'ENDSEC',0,'EOF',''].join('\n'));
const model=dxfStockModel(prepareDXFDrawing(drawing,{name:'Plate.dxf',unit:'mm',thickness:12}));
const drillHoles=[drillHoleFromProfile('dxf',dxfPaths(model.dxf).find(path=>path.circle)),{kind:'manual',xy:[40,16]}];
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:4,originAxis:'y+',originZ:'model-top'};
const pilot={pilotDiameter:5.8,drillPilotDepth:8,blankConfirmed:true};
const settings={
 simple:{diameter:5.8},peck:{diameter:5.8},chipBreak:{diameter:5.8,drillChipLift:.3},
 dwell:{diameter:5.8,drillDwell:1.375,drillDwellUnit:'milliseconds'},
 center:{limitBottomOffset:-3.5},ream:{...pilot,limitBottomOffset:-7.5},
 countersink:{...pilot,limitBottomOffset:-4}
};
const cycle=(drillCycle,more={})=>({...setup,...defaultToolForOperation([],'drill',drillKindForCycle(drillCycle)),
 operation:'drill',areaMode:'stock',drillHoles,drillCycle,drillPeck:4,drillRetract:1.5,
 safe:6,feed:100,plunge:100,rpm:2300,reach:25,resolution:.25,step:1,depth:1,allowance:0,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'custom',limitBottomOffset:-10,...settings[drillCycle],...more});
const program=(...ps)=>createProgram(ps.map((p,i)=>({id:i+1,name:p.drillCycle,toolNumber:i+1,result:generate(model,p)})));

test('all seven cycles round-trip mixed DXF and manual centers, preparation and motion',()=>{
 for(const name of Object.keys(settings)){
  const p=cycle(name),op={id:1,name,parameters:p,toolNumber:1};
  const saved=parseProject(serializeProject({name:'Cycles',modelName:'Plate.dxf',originalModel:model,
   rotation:[0,0,0],setup,draft:op,operations:[op],tools:[]}));
  for(const item of [saved.draft,saved.operations[0]]){
   const q=item.parameters;
   for(const key of Object.keys(p).filter(k=>k.startsWith('drill')||['pilotDiameter','blankConfirmed'].includes(k)))
    assert.deepEqual(q[key],p[key],name+' / '+key);
   assert.equal(gcode(generate(saved.originalModel,q)),gcode(generate(model,p)));
  }
 }
});

test('drilling operations validate the actual preceding diameter and full-diameter pilot depth',()=>{
 const good=program(cycle('center'),cycle('chipBreak'),cycle('ream'));
 assert.match(programGcode(good,{language:'en'}),/REAMER/);
 const sim=new Simulation(good);
 assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));assert.equal(sim.kind,'done');
 for(const cycleName of ['ream','countersink']){
  const bad=program(cycle('simple',{diameter:5.9}),cycle(cycleName));
  assert.throws(()=>programGcode(bad),/pré-furo/);
  const short=program(cycle('simple',{limitBottomOffset:-9}),cycle(cycleName));
  assert.throws(()=>programGcode(short),/pré-furo/);
 }
 const a=program(cycle('simple',{diameter:6,drillAngle:90}),cycle('ream')).operations;
 assert.ok(requiresToolChange(a[0],{...a[1],toolNumber:a[0].toolNumber}));
});

test('machine and nominal time account for both bottom pauses, separate from the startup delay',()=>{
 const a=generate(model,cycle('simple')),b=generate(model,cycle('dwell'));
 for(const machine of [3000,defaultMachineProfile()]){
  const time=op=>simulationTimingSummary(op,machine).duration;
  assert.ok(Math.abs(time(b)-time(a)-2.75)<1e-6);
 }
 const combined=program(cycle('center'),cycle('dwell'));
 const blocks=programGcode(combined).split('\n').filter(line=>line.startsWith('G4 '));
 assert.deepEqual(blocks,['G4 P3000','G4 P3000','G4 P1375','G4 P1375']);
 assert.throws(()=>programGcode(program(cycle('dwell'),cycle('dwell',{drillDwellUnit:'seconds'}))),/mesma unidade/);
 assert.throws(()=>programGcode(combined,{postProcessor:'estlcam',manualPause:true}),/pausa|Estlcam/);
});
test('shared safe height and Mach3 dwell units are consistent across operations and work offsets',()=>{
 const p=program(cycle('center'),cycle('dwell',{safe:12}));
 assert.deepEqual(p.operations[0].result.pathRetractHeights,[12,12]);
 assert.match(programGcode(p),/G0 Z12/);
 const jobs=[{workOffset:'G54',program:program(cycle('simple'))},{workOffset:'G55',program:program(cycle('dwell'))}];
 assert.deepEqual([...setupProgramLines(jobs)].filter(s=>s.startsWith('G4 ')),['G4 P3000','G4 P3000','G4 P1375','G4 P1375']);
 jobs[0].program=program(cycle('dwell',{drillDwellUnit:'seconds'}));
 assert.throws(()=>setupProgramLines(jobs).next(),/mesma unidade/);
});
