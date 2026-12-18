import assert from 'node:assert/strict';
import {generate,gcode,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {Simulation,motionPlan,sweptHeight} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const model={size:[40,30,10],triangles:[
 [0,0,0,40,0,0,40,30,0],[0,0,0,40,30,0,0,30,0],
 [0,0,-10,40,0,-10,40,30,-10],[0,0,-10,40,30,-10,0,30,-10]
]};
const setup={marginX:8,marginY:8,top:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top'};
const p={...setup,operation:'profile2d',areaMode:'silhouette',tool:'flat',diameter:4,flute:15,reach:40,
 step:1,resolution:.5,meshMode:'adaptive',meshTolerance:.05,feed:1800,plunge:300,rpm:15000,safe:10,
 depth:2,allowance:0,direction:'x',profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'spoilboard',limitBottomOffset:.2};
const limits=changes=>resolveMachiningLimits(model.size,{...p,...changes});

// Include modal continuations emitted by the Mach3 post, excluding comments.
function ncFloor(text){
 const code=text.replace(/\([^)]*\)/g,'');
 return Array.from(code.matchAll(/\bZ(-?\d+(?:\.\d+)?)/g),m=>Number(m[1])).reduce((z,v)=>Math.min(z,v),Infinity);
}
function checkCut(result,modelZ,workZ){
 near(result.limits.bottom,modelZ);
 near(result.profile2d.levels.at(-1),modelZ);
 const moves=motionPlan(result).segments.filter(s=>s.kind==='cut');
 near(moves.reduce((z,s)=>Math.min(z,s.a[2],s.b[2]),Infinity),modelZ);
 near(ncFloor(gcode(result)),workZ);
}

const cut=generate(model,p);
checkCut(cut,-10.2,-10.2);
assert.equal(cut.p.bottomMargin,0);
assert.deepEqual(cut.profile2d.levels,[-2,-4,-6,-8,-10,-10.2]);
const sim=new Simulation(cut);
near(sim.stock.bottom,-10);
assert.ok(sim.advance(sim.plan.duration,100000,Infinity));
assert.ok(sim.stock.heights.some(z=>z===-10),'the profile cuts through the workpiece');
assert.ok(sim.stock.heights.every(z=>z>=-10),'stock removal stops at the physical stock bottom');
const standard=generate(model,{...p,limitBottomRef:'model-bottom',limitBottomOffset:0});
const combined=createProgram([standard,cut].map(result=>({result,toolNumber:1})));
near(ncFloor(programGcode(combined)),-10.2);
near(ncFloor(gcode(standard)),-10);

// The sacrificial layer begins below all stock allowances. The origin changes
// only the NC coordinates, and rounding in G54 must never cut deeper.
checkCut(generate(model,{...p,top:1,bottomMargin:2}),-12.2,-13.2);
checkCut(generate(model,{...p,bottomMargin:2,originZ:'stock-bottom'}),-12.2,-.2);
checkCut(generate(model,{...p,originZ:'custom',originZValue:.4567}),-10.1993,-10.656);
near(limits({limitBottomOffset:.001}).bottom,-10.001);
assert.throws(()=>generate(model,{...p,profilePassMode:'single',flute:10}),/Corte útil/);
// A small step-down does not increase the available tool reach.
assert.throws(()=>generate(model,{...p,flute:8,reach:10.1}),/alcance/);

const circle=readDXF([0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,20,20,20,40,15,0,'ENDSEC',0,'EOF',''].join('\n'));
const vector=dxfStockModel(prepareDXFDrawing(circle,{unit:'mm',thickness:10,name:'circle.dxf'}));
const inside={...p,areaMode:'dxf-profile',dxfProfileIds:[0],silhouetteSide:'inside',profilePassMode:'single'};
checkCut(generate(vector,inside),-10.2,-10.2);
assert.throws(()=>generate(vector,{...inside,limitBottomRef:'stock-bottom',limitBottomOffset:-.2}));

// A 1 mm tab must preserve 1 mm of the part, not .8 mm plus .2 mm of board.
const tabs={...p,profileTabs:true,profileTabWidth:4,profileTabHeight:1,
 profileTabShape:'rectangular',profileTabPosition:'manual',profileTabPoints:[[20,0]]};
assert.throws(()=>generate(model,{...tabs,profileTabHeight:10}),/altura da guia/);
const tabbed=generate(model,tabs);
assert.equal(tabbed.profile2d.tabs,1);
const moves=motionPlan(tabbed).segments.filter(s=>s.kind!=='rapid');
const floorAt=x=>moves.reduce((z,s)=>Math.min(z,sweptHeight(x,-2,s.a,s.b,2,false)),0);
assert.ok(floorAt(20)>=-9-1e-8);
near(floorAt(10),-10.2);

// Existing reference modes do not gain an implicit permission to overcut.
near(limits({limitBottomRef:'model-bottom',limitBottomOffset:0}).bottom,-10);
near(limits({limitBottomRef:'model-bottom',bottomMargin:1,limitBottomOffset:-.2}).bottom,-10.2);
assert.throws(()=>limits({limitBottomRef:'model-bottom',limitBottomOffset:-.2}));
assert.throws(()=>limits({limitBottomRef:'custom',limitBottomOffset:-10.2}));
assert.throws(()=>limits({limitTopRef:'spoilboard'}));
assert.throws(()=>limits({limitTopRef:'model-bottom',limitTopOffset:-.1}),'no entry inside the board');
for(const limitBottomOffset of [undefined,null,0,.0009,-.2,NaN,Infinity,'0.2'])assert.throws(()=>limits({limitBottomOffset}));
for(const operation of ['contours2d','adaptive3d','parallel','trace','face','drill'])assert.throws(()=>limits({operation}));
for(const rotaryAngle of [0,90])assert.throws(()=>limits({rotaryAngle}));
for(const mode of ['rotaryFinish','cylinderTrace'])assert.throws(()=>limits({[mode]:{}}));

const op={id:1,toolNumber:1,name:'Perfil',parameters:p};
const saved=serializeProject({name:'Teste',modelName:'Placa.stl',originalModel:model,setup,draft:op,operations:[op],tools:[]});
const opened=parseProject(saved);
assert.equal(opened.setup.bottomMargin,0);
assert.equal(opened.draft.parameters.limitBottomRef,'spoilboard');
const restored=opened.operations[0].parameters;
assert.equal(restored.limitBottomRef,'spoilboard');
assert.equal(restored.limitBottomOffset,.2);
checkCut(generate(opened.originalModel,restored),-10.2,-10.2);
checkCut(generate(opened.originalModel,{...restored,limitBottomOffset:.4}),-10.4,-10.4);
const incompatible=JSON.parse(saved);
incompatible.operations[0].parameters.operation='parallel';
assert.throws(()=>parseProject(JSON.stringify(incompatible)));
console.log('PASS: explicit 2D profile spoilboard penetration, G54 and NC rounding, stock simulation, tabs, DXF, legacy limits and project round-trip.');
