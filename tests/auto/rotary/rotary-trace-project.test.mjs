import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readDXF,prepareDXFDrawing,dxfPaths,dxfStockModel} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject,hasCylinderTrace} from '../../../src/projects/project.js';
import {generate,gcode,gcodeLines,postOperationLines} from '../../../src/cam/engine.js';
import {createProgram,programGcode,programGcodeLines,requiresToolChange} from '../../../src/postprocessors/program.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {traceLettering} from '../../../src/cam/rotary/rotary-text.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';

const engine={requiresToolChange,cutterProfile,createFixtureCollisionQuery};
const kit={...guards,...collisions,sweptRadius};
const drawing=prepareDXFDrawing(readDXF(readFileSync(new URL('../../fixtures/trace.dxf',import.meta.url),'utf8')),
 {name:'trace.dxf',unit:'mm',thickness:3});
const originalModel=dxfStockModel(drawing),ids=dxfPaths(drawing).map(p=>p.id);
const axis={side:'x-',minAngle:-240,maxAngle:240,maxFeed:480,acceleration:90,
 chuck:{diameter:76,length:20},jaws:{count:3,width:8,height:6,depth:6,phase:15,gripDiameter:40},
 tailstock:{diameter:30,length:30,tipDiameter:16,tipLength:14}};
const machine={...defaultMachineProfile(),name:'Trace X/A',holderDiameter:22,holderLength:25,rotaryA:axis};
const geometry={diameter:40,length:100,offsetX:-4.125,angle:-45.375,reverse:true,clearance:4};
const tool={id:'v60',toolNumber:21,name:'V 60°',tool:'vbit',vAngle:60,tipDiameter:.15,diameter:6,flute:6,
 reach:12,shankDiameter:6,flutes:2,feed:600,plunge:120,rpm:12000,notes:''};
const setup={top:1,marginX:3,marginY:3,bottomMargin:0,originRef:'model',originZ:'stock-top',originPoint:0};
const p={...setup,...tool,operation:'trace',areaMode:'dxf-profile',direction:'x',resolution:.2,depth:.5,safe:6,
 allowance:0,step:1,limitTopRef:'stock-top',limitBottomRef:'stock-bottom',dxfProfileIds:[ids[0],ids[2]],cylinderTrace:geometry};
const second={...p,depth:.32,dxfProfileIds:[ids[1],'s6'],cylinderTrace:{...geometry,offsetX:6.725,angle:115.5}};
const job={name:'Cylindrical fixture',modelName:drawing.name,originalModel,postProcessor:'mach3',machine,
 rotation:[0,0,0],setup,tools:[tool],draft:{name:'Arc',parameters:second,toolNumber:21,editingId:2,editingDirty:false},
 operations:[p,second].map((parameters,i)=>({id:i+1,parameters,name:'Trace '+(i+1),toolNumber:21,selected:i===0}))};
function recalculate(state){
 const entries=state.operations.map(e=>({...e,result:generate(state.originalModel,e.parameters,undefined,{machine:state.machine})}));
 const plan=createCylindricalProgram(entries,state.machine,kit,engine);
 return {entries,nc:[...plan.lines()],duration:plan.duration,moves:plan.moves};
}
const raw=serializeProject(job),file=JSON.parse(raw),restored=parseProject(raw);
assert.equal(file.version,28);
const marked=parseProject(serializeProject({...job,workbench:'continuous'}));
assert.equal(marked.workbench,'continuous');assert.deepEqual(marked.operations,restored.operations);
assert.equal(file.modelVersion,16);
assert(hasCylinderTrace(restored));
assert(!raw.includes('"paths"')&&!raw.includes('"moves"'));
assert.deepEqual(restored.originalModel.dxf,originalModel.dxf);
assert.deepEqual(restored.machine,machine);
assert.deepEqual(restored.operations.map(e=>e.selected),[true,false]);
assert.deepEqual(restored.operations.map(e=>e.parameters.dxfProfileIds),[p.dxfProfileIds,second.dxfProfileIds]);
assert.deepEqual(restored.operations.map(e=>e.parameters.cylinderTrace),[geometry,second.cylinderTrace]);
assert.deepEqual(restored.draft.parameters.cylinderTrace,second.cylinderTrace);
assert.equal(restored.draft.editingId,2);
assert.equal(restored.tools[0].tipDiameter,.15);
assert.equal(serializeProject(restored),raw);
const before=recalculate(job),after=recalculate(restored);
assert.deepEqual(after.entries.map(e=>e.result.paths),before.entries.map(e=>e.result.paths));
assert.deepEqual(after.moves,before.moves);
assert.deepEqual(after.nc,before.nc);
assert.equal(after.duration,before.duration);
assert(after.nc.includes('G93'));
const edit=structuredClone(restored);
edit.operations[1].parameters.cylinderTrace.angle=60;
edit.operations[1].parameters.cylinderTrace.offsetX=2;
edit.operations[1].selected=true;
edit.operations[1].parameters.dxfProfileIds=['s6'];
const edited=parseProject(serializeProject(edit));
assert.deepEqual(edited.operations[1].parameters,edit.operations[1].parameters);
assert.notDeepEqual(recalculate(edited).nc,after.nc);
const draftOnly={...job,operations:[],draft:{...job.draft,editingId:null}};
assert.equal(JSON.parse(serializeProject(draftOnly)).version,28);
assert(hasCylinderTrace(parseProject(serializeProject(draftOnly))));

function corrupt(change){
 const data=structuredClone(file);
 change(data);
 assert.throws(()=>parseProject(JSON.stringify(data)));
}
for(const key of Object.keys(geometry))corrupt(d=>delete d.operations[0].parameters.cylinderTrace[key]);
for(const [key,v] of [['diameter',0],['diameter',10001],['length',-2],['length','60'],['reverse',0],
 ['clearance',.09],['angle',360.001],['offsetX',null],['offsetX',-10001]]){
 corrupt(d=>d.draft.parameters.cylinderTrace[key]=v);
}
for(const change of [{version:16},{modelVersion:28},{modelVersion:26},{modelVersion:15},{modelVersion:22},
 {postProcessor:'linuxcnc'},{postProcessor:'grbl'},{assembly:{}},{rotary:{}},{fixtures:[{}]},
 {rotation:[0,0,90]},{drawing:null}])corrupt(d=>Object.assign(d,change));
for(const key of ['length','clearance','diameter','reverse']){
 corrupt(d=>{const c=d.operations[1].parameters.cylinderTrace;c[key]=key==='reverse'?!c[key]:c[key]+1;});
}
corrupt(d=>delete d.operations[0].parameters.cylinderTrace);
corrupt(d=>delete d.operations[1].parameters.cylinderTrace);
corrupt(d=>d.operations[1].parameters.operation='vcarve');
corrupt(d=>d.operations[0].parameters.dxfProfileIds=['s99999']);
corrupt(d=>d.operations[0].parameters.rotaryAngle=0);
corrupt(d=>d.machine.rotaryA.maxFeed=-1);
corrupt(d=>{for(const e of [d.draft,...d.operations])delete e.parameters.cylinderTrace;});

// The lettering tool produces ordinary SVG-like vector paths. Store those
// exact points, including the detached accent, without using a local font.
const label=traceLettering('AÇÃO 24',6),vectors=dxfStockModel(label);
const labelParameters={...p,dxfProfileIds:dxfPaths(label).map(path=>path.id)};
const letterJob={...job,originalModel:vectors,modelName:label.name,
 draft:{...job.draft,parameters:labelParameters,editingId:1},
 operations:[{...job.operations[0],parameters:labelParameters}]};
const labelRaw=serializeProject(letterJob),labelFile=JSON.parse(labelRaw);
assert.deepEqual([labelFile.version,labelFile.modelVersion],[28,15]);
const labelOpened=parseProject(labelRaw);
assert.deepEqual(labelOpened.originalModel.dxf.vectorPaths,label.vectorPaths);
assert.deepEqual(recalculate(letterJob).nc,recalculate(labelOpened).nc);
assert.equal(recalculate(labelOpened).moves.filter(m=>m.kind==='plunge').length,label.vectorPaths.length);

// A wrapped operation must not stream even one line via a legacy XYZ
// writer. Include a normal first operation to catch late-entry bypasses.
const flat=structuredClone(job);
for(const e of [flat.draft,...flat.operations])delete e.parameters.cylinderTrace;
const old=JSON.parse(serializeProject(flat));
assert.equal(old.version,16);
assert(!hasCylinderTrace(parseProject(JSON.stringify(old))));
const normal={...flat.operations[0],result:generate(originalModel,flat.operations[0].parameters)};
assert.match(gcode(normal.result),/G21/);
const wrapped=after.entries[1],multi=createProgram([normal,wrapped]);
for(const postProcessor of ['mach3','linuxcnc','grbl']){
 const options={postProcessor};
 assert.throws(()=>gcode(wrapped.result,options),/X\/A/);
 assert.throws(()=>gcodeLines(wrapped.result,options).next(),/X\/A/);
 assert.throws(()=>postOperationLines(wrapped.result,options).next(),/X\/A/);
 assert.throws(()=>programGcode(multi,options),/X\/A/);
 assert.throws(()=>programGcodeLines(multi,options).next(),/X\/A/);
}
console.log('PASS: Trace X/A v28, original drawing and selected IDs, machine snapshot, editing, malformed setups, identical NC and fail-closed legacy XYZ posts.');
