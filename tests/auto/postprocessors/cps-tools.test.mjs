import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {importCpsProfile,runCpsSandbox} from '../../../src/postprocessors/cps-profile.js';
import {cpsTargetLines} from '../../../src/postprocessors/custom-program.js';
import {generate} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';

const face={operation:'face',toolType:'face-mill',flute:5,flutes:3,shankDiameter:40,reach:50,bodyLength:20,
 values:{tool:1,diameter:50,rpm:5000,workOffset:'G54',operationName:'Facing'},events:[]};
async function inspectTools(sections,body){
 const source='function onOpen(){} function onClose(){} function onSection(){'+body+'}';
 const text=await runCpsSandbox({source,config:{sections}});
 return text.trim().split('\n').map(row=>JSON.parse(row));
}

test('CPS · face mill matches the Fusion tool record and never inherits a bullnose radius',async()=>{
 const [record]=await inspectTools([{...face,cornerRadius:1.5,toolDescription:'myToolDescription',toolComment:'myToolComment',
  coolant:'flood'}],[
  'validate(tool.type===TOOL_MILLING_FACE && tool.unit===MM && tool.isClockwise() && !tool.isDrill(),"tool");',
  'validate(getToolTable().getTool(0)===tool && currentSection.getTool()===tool,"table");',
  'writeln(JSON.stringify([tool.getType(),getToolTypeName(tool.type),tool.getToolId(),tool.getNumber(),',
  'tool.getDiameter(),tool.getCornerRadius(),tool.getTaperAngle(),tool.getTipDiameter(),tool.getThreadPitch(),',
  'tool.getNumberOfFlutes(),tool.getFluteLength(),tool.shaftDiameter,tool.getShoulderLength(),tool.getBodyLength(),',
  'tool.getSpindleRPM(),tool.getRampingSpindleRPM(),tool.getCoolant(),tool.getLengthOffset(),tool.getDiameterOffset(),',
  'tool.getDescription(),tool.getComment()]));'
 ].join(''));
 assert.deepEqual(record,[9,'face mill','1',1,50,0,0,0,0,3,5,40,20,50,5000,5000,1,1,1,'myToolDescription','myToolComment']);
});

test('CPS · actual CAM export passes insert head dimensions and explicit tool metadata only',async()=>{
 const training=readFileSync(new URL('../../../examples/postprocessors/cps/uccnc-xyz.cps',import.meta.url),'utf8');
 const source=training.replace('function onSection() {','function onSection() {'+
  'validate(tool.type===TOOL_MILLING_FACE && tool.cornerRadius===0 && tool.shaftDiameter===40,"head");'+
  'validate(tool.bodyLength===50 && tool.shoulderLength===20 && tool.fluteLength===5 && tool.numberOfFlutes===3,"assembly");'+
  'validate(tool.description==="Face50" && tool.comment==="Insert A" && tool.notes===undefined,"metadata");'+
  'writeln("("+getToolTypeName(tool.type)+" D="+tool.diameter+" CR="+tool.cornerRadius+")");');
 const profile=await importCpsProfile(source);
 const result=generate(demoFaces(),{operation:'face',tool:'face-mill',diameter:50,flute:5,flutes:3,leadAngle:90,
  bodyDiameter:50,bodyLength:20,shankDiameter:40,reach:50,step:14,resolution:1,feed:800,plunge:150,rpm:5000,
  safe:6,depth:2,allowance:0,direction:'x',faceZ:0,faceExtension:1,facePattern:'zigzag',top:0,marginX:0,marginY:0,
  toolDescription:'Face50',toolComment:'Insert A',notes:'Private library notes'});
 const lines=await cpsTargetLines(result,profile,{toolNumber:1,operationName:'Machine top'});
 assert.ok(lines.includes('(face mill D=50 CR=0)'));
 assert.ok(!lines.some(line=>line.includes('Private library notes')));
});

test('CPS · mill and drill metadata use actual cutter geometry and CPS radians',async()=>{
 const kinds=[
  ['flat',{},5,'flat end mill',0],['ball',{},6,'ball end mill',3],['bull',{cornerRadius:.5},7,'bullnose end mill',.5],
  ['tapered-flat',{taperAngle:3},13,'tapered mill',0,3],['tapered-ball',{taperAngle:4},13,'tapered mill',3,4],
  ['vbit',{vAngle:60,tipDiameter:.1},8,'chamfer mill',0,30,.1],
  ['roundover',{cornerRadius:2},11,'radius mill',2],['barrel',{cornerRadius:2,tipDiameter:4},43,'circle segment barrel',2,0,4],
  ['threadMill',{threadPitch:1.25},38,'thread mill',0],['form',{},33,'form mill',null],
  ['drill',{},1,'drill',0],['drill',{drillKind:'center',drillTipDiameter:2},2,'center drill',0,0,2],
  ['drill',{drillKind:'reamer'},17,'reamer',0],['drill',{drillKind:'boring'},18,'boring bar',0],
  ['drill',{drillKind:'countersink'},20,'countersink',0],['unmapped',{},0,'unknown tool type',null],
  ['constructor',{},0,'unknown tool type',null],['drill',{drillKind:'__proto__'},0,'unknown tool type',null]
 ];
 const sections=kinds.map(([toolType,geometry],i)=>({...face,toolType,...geometry,values:{...face.values,tool:i+1,diameter:6}}));
 const output=await inspectTools(sections,'writeln(JSON.stringify([tool.type,getToolTypeName(tool.type),tool.cornerRadius,'+
  'Math.round(toDeg(tool.taperAngle)),tool.tipDiameter,tool.threadPitch,tool.isDrill()]));');
 assert.deepEqual(output,kinds.map(([,props,id,name,corner,taper=0,tip=0])=>[id,name,corner,taper,tip,props.threadPitch??0,id===1||id===2]));
});

test('CPS · no inferred tool comments, operation names or notes and no multiline injection',async()=>{
 const read='writeln(JSON.stringify([tool.description,tool.comment]));';
 const records=await inspectTools([{...face,name:'Job title',notes:'private'},{...face,values:{...face.values,toolName:'MILL_A'}}],read);
 assert.deepEqual(records,[['',''],['MILL_A','']]);
 for(const toolComment of ['name\nG0 Z-100','end) G0 X5 (','bad\u0000comment']){
  await assert.rejects(inspectTools([{...face,toolComment}],read),/Invalid tool text/);
 }
});

test('CPS · coolant is an explicit section property. Unsupported requests fail before callbacks',async()=>{
 const read='writeln(JSON.stringify([tool.coolant===COOLANT_OFF,tool.coolant===COOLANT_FLOOD,tool.coolant===COOLANT_MIST]));';
 const sections=[face,...['off','flood','mist'].map(coolant=>({...face,coolant}))];
 assert.deepEqual(await inspectTools(sections,read),[[true,false,false],[true,false,false],[false,true,false],[false,false,true]]);
 for(const coolant of [null,2,'unknown','air','constructor'])await assert.rejects(inspectTools([{...face,coolant}],read),/Unsupported: coolant/);
 await assert.rejects(inspectTools([{...face,toolType:'tap'}],read),/tapping cycle/);
});
