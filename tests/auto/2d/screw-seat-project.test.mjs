import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {screwSeatSuggestion} from '../../../src/cam/2d/screw-standards.js';
import {dxfPaths,dxfStockModel,prepareDXFDrawing,readDXF} from '../../../src/importers/dxf.js';
import {createProgram,programGcode,programGcodeLines} from '../../../src/postprocessors/program.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {Simulation} from '../../../src/simulation/simulation.js';

const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,52,20,0,10,52,20,28,10,0,20,28,
 0,'CIRCLE',10,12,20,14,40,3.3,0,'ENDSEC',0,'EOF',''].join('\n'));
const model=dxfStockModel(prepareDXFDrawing(doc,{name:'Plate.dxf',unit:'mm',thickness:12}));
const drillHoles=[drillHoleFromProfile('dxf',dxfPaths(model.dxf).find(path=>path.circle)),{kind:'manual',xy:[40,14]}];
const setup={top:0,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:4,originAxis:'x+',originZ:'model-top'};
const base={...setup,areaMode:'stock',drillHoles,resolution:.4,meshTolerance:.01,depth:1,step:1,
 safe:5,feed:600,plunge:120,rpm:12000,reach:20,flute:12,diameter:4,tool:'flat',millDirection:'climb',
 limitTopRef:'model-top',limitBottomRef:'model-bottom',limitTopOffset:0,limitBottomOffset:0};
const drill={...base,operation:'drill',tool:'drill',drillAngle:118,drillCycle:'simple',drillRetract:1,
 diameter:5,limitBottomRef:'custom',limitBottomOffset:-11};
const bore={...base,operation:'bore',boreDiameter:6.6,boreMode:'circular',pilotDiameter:5,blankConfirmed:true,
 allowance:0,axialAllowance:0,radialCorrection:0,finishPasses:0,limitBottomRef:'custom',limitBottomOffset:-8.5};
const seat=seatType=>({...base,operation:'screwSeat',seatType,seatSize:'M6',seatTipOffset:.1,
 seatPilotDepth:8,blankConfirmed:true,...screwSeatSuggestion(seatType,'M6'),
 ...(seatType==='countersink'?{tool:'vbit',diameter:10,vAngle:90,tipDiameter:.1,flute:4.95}:{})});
const seats=[seat('countersink'),seat('counterbore'),seat('spotface')];
const program=(...params)=>createProgram(params.map((p,i)=>({id:i+1,name:p.operation,
 toolNumber:{drill:4,flat:1,vbit:10}[p.tool],result:generate(model,p)})));
const at=(stock,x,y)=>stock.heights[Math.floor((y-stock.y0)/stock.dy)*stock.nx+Math.floor((x-stock.x0)/stock.dx)];
const run=sim=>{
 assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));
 assert.equal(sim.kind,'done');
 assert.ok(sim.stock.removed>0);
};

test('screw seats preserve DXF and manual centers, editable dimensions and NC output after reopen',()=>{
 for(const p of [...seats,{...seat('spotface'),seatSize:'custom',seatDiameter:14.2,seatDepth:.35}]){
  const op={id:1,name:p.seatType,parameters:p,toolNumber:p.tool==='vbit'?10:1};
  const data=serializeProject({name:'Seats',originalModel:model,modelName:'Plate.dxf',rotation:[0,0,0],
   setup,draft:op,operations:[op],tools:[]});
  const reopened=parseProject(data);
  const saved=reopened.operations[0].parameters;
  for(const key of ['operation','drillHoles','seatType','seatSize','seatAngle','seatDiameter','pilotDiameter',
   'seatDepth','seatTipOffset','seatPilotDepth','blankConfirmed','millDirection','tool'])
   assert.deepEqual(saved[key],p[key],key);
  const before=generate(model,p),after=generate(reopened.originalModel,saved);
  assert.deepEqual(after.screwSeat,before.screwSeat);
  assert.equal(gcode(after),gcode(before));
 }
});

test('a standalone seat seeds exactly the confirmed pilot, then removes only the seat',()=>{
 for(const p of seats){
  const sim=new Simulation(generate(model,p));
  const stock=sim.stock;
  for(const {xy:[x,y]} of drillHoles){
   assert.equal(at(stock,x,y),-8);
   assert.equal(at(stock,x+4.5,y),0);
  }
  run(sim);
  for(const {xy:[x,y]} of drillHoles){
   assert.equal(at(stock,x,y),-8);
   assert.equal(at(stock,x+8,y),0);
   const z=at(stock,x+4.5,y);
   if(p.seatType==='countersink'){
    const cx=stock.x0+(Math.floor((x+4.5-stock.x0)/stock.dx)+.5)*stock.dx;
    const cy=stock.y0+(Math.floor((y-stock.y0)/stock.dy)+.5)*stock.dy;
    assert.ok(Math.abs(z-(Math.hypot(cx-x,cy-y)-p.seatDiameter/2))<.03);
   }else assert.ok(Math.abs(z+p.seatDepth)<1e-8);
  }
 }
});

test('drilling, interpolation and M6 countersinking share the stock and one Mach3 program',()=>{
 const combined=program(drill,bore,seat('countersink'));
 const sim=new Simulation(combined);
 assert.equal(at(sim.stock,12,14),0);
 run(sim);
 assert.equal(sim.operationIndex,2);
 for(const {xy:[x,y]} of drillHoles){
  assert.ok(at(sim.stock,x,y)<-10);
  assert.ok(at(sim.stock,x+4.5,y)<-1);
  assert.equal(at(sim.stock,x+8,y),0);
 }
 const nc=programGcode(combined,{postProcessor:'mach3'});
 assert.match(nc,/T1 M6[\s\S]+T10 M6/);
 assert.doesNotMatch(nc,/NaN|Infinity|undefined/);
});

test('a conflicting pilot blocks export before the first block, including the drill point length',()=>{
 const recess=seat('counterbore');
 const exact={...drill,diameter:6.6};
 const first=prep=>programGcodeLines(program(prep,recess),{postProcessor:'mach3'}).next();
 assert.equal(first(exact).done,false);
 const fromSolid={...bore,pilotDiameter:0};
 assert.equal(first(fromSolid).done,false);
 for(const prep of [drill,{...exact,limitBottomOffset:-8},{...fromSolid,boreDiameter:7},
  {...fromSolid,allowance:.2},{...fromSolid,limitBottomOffset:-7.9}])
  assert.throws(()=>first(prep),/pré-furo programado/);
});
