import assert from 'node:assert/strict';
import {generate,demo,gcode,toWork} from '../../../src/cam/engine.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {drillHoleFromProfile,drillPointLength,pickDrillingProfile} from '../../../src/cam/2d/drilling.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {defaultLibraryTools,defaultToolForOperation,parseToolLibrary,serializeToolLibrary,validateLibraryTool} from '../../../src/tools/tool-library.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const drawing=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',
 0,'SECTION',2,'ENTITIES',0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,50,20,0,10,50,20,40,10,0,20,40,
 ...[[10,10],[25,18],[40,30]].flatMap(([x,y])=>[0,'CIRCLE',10,x,20,y,40,3]),0,'ENDSEC',0,'EOF',''].join('\n'));
const model=dxfStockModel(prepareDXFDrawing(drawing,{name:'holes.dxf',unit:'mm',thickness:14}));
const circles=dxfPaths(model.dxf).filter(path=>path.circle);
const holes=circles.map(profile=>pickDrillingProfile([{kind:'dxf',profile,distance:0}]));
assert.deepEqual(holes.map(hole=>hole.xy),[[10,10],[25,18],[40,30]]);
assert.throws(()=>drillHoleFromProfile('dxf',dxfPaths(model.dxf)[0]),/circular/);
assert.throws(()=>pickDrillingProfile(circles.slice(0,2).map(profile=>({kind:'dxf',profile,distance:0}))),/mais de um perfil/);
const arcDrawing=readDXF([0,'SECTION',2,'ENTITIES',0,'LWPOLYLINE',90,2,70,1,10,5,20,10,42,1,10,15,20,10,42,1,0,'ENDSEC',0,'EOF',''].join('\n'));
const arcPath=dxfPaths(prepareDXFDrawing(arcDrawing,{name:'arcs.dxf',unit:'mm',thickness:14}))[0];
assert.deepEqual(drillHoleFromProfile('dxf',arcPath).xy,[5,5],'closed analytic semicircles share one center');
assert.equal(arcPath.circle,undefined,'the existing 2D Contour representation is unchanged');
const tool={id:'a-drill',name:'Ø4 drill',toolNumber:4,tool:'drill',diameter:4,drillAngle:118,flute:15};
const oldTools=defaultLibraryTools(),library=[...oldTools,tool],parsedTools=parseToolLibrary(serializeToolLibrary(library));
assert.deepEqual(parsedTools.slice(0,3).map(t=>t.id),oldTools.map(t=>t.id));
assert.deepEqual(parsedTools.at(-1),{...tool,flutes:2,notes:''});
assert.equal(defaultToolForOperation(parsedTools,'drill').id,tool.id);
assert.notEqual(defaultToolForOperation([{...tool,toolNumber:1}],'face').toolNumber,1,'milling fallback does not reuse an occupied drill number');
assert.equal(validateLibraryTool({...tool,feed:300,rpm:3000}).feed,300);
const params={operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'peck',drillPeck:4,drillRetract:2,
 top:0,safe:10,areaMode:'stock',originRef:'stock',limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:300,rpm:3000,drillHoles:holes};
const project={name:'Drilling',modelName:'holes.dxf',originalModel:model,rotation:[0,0,0],setup:{},draft:{parameters:params,toolNumber:4},
 operations:[{id:1,name:'Drilling',toolNumber:4,parameters:params}],tools:[tool]};
const text=serializeProject(project),opened=parseProject(text),p=opened.operations[0].parameters;
assert.equal(JSON.parse(text).version,8);
assert.deepEqual(p.drillHoles,holes);
assert.equal(p.drillPeck,4);
assert.deepEqual(opened.originalModel.dxf,model.dxf);
const result=generate(opened.originalModel,p),motion=motionPlan(result);
assert.deepEqual(result.paths.map(row=>row.at(-1)[2]),[-4,-8,-10,-4,-8,-10,-4,-8,-10]);
assert.deepEqual(result.pathRetractHeights,[10,2,2,10,2,2,10,2,2]);
const expected=motion.segments.map(segment=>[segment.kind==='rapid'?'G0':'G1',...toWork(segment.b,result.origin),segment.feed]);
for(const postProcessor of ['mach3','grbl','linuxcnc','estlcam']){
 const nc=gcode(result,{postProcessor});
 assert.doesNotMatch(nc,/\bG8[13]\b/);
 const {moves}=ncMotionRecords(nc.split('\n'));
 assert.deepEqual(moves,expected,postProcessor+' follows simulated motions');
 let previous=toWork(motion.start,result.origin);
 for(const [mode,x,y,z] of moves){
  if(x!==previous[0]||y!==previous[1])assert.deepEqual([mode,previous[2],z],['G0',10,10]);
  else if(mode==='G0')assert.ok(Math.min(z,previous[2])>0||z>0&&previous[2]<0,'a rapid descent stays above the opening');
  previous=[x,y,z];
 }
}
const simple=generate(demo(),{...p,drillCycle:'simple',drillHoles:[{kind:'manual',xy:[8,6]}]});
assert.equal(motionPlan(simple).segments.filter(segment=>segment.kind==='cut').length,1);
assert.deepEqual(simple.paths[0].at(-1),[8,6,-10]);
assert.equal(generate(model,{...p,limitBottomOffset:-15}).paths.at(-1).at(-1)[2],-15,'only a programmed depth can go below the stock');
const sim=new Simulation(simple,{quality:'finish'});
while(!sim.advance(sim.plan.duration)){}
assert.ok(sim.stock.removed>0);
assert.ok(Math.abs(drillPointLength(4,118)-1.202)<.002);
for(const change of [{tool:'flat'},{drillHoles:[]},{drillPeck:0},{safe:1},{drillRetract:0},{flute:8},{feed:null},{limitTopOffset:-1},{limitBottomOffset:-16}]){
 assert.throws(()=>generate(model,{...p,...change}),undefined,JSON.stringify(change));
}
assert.throws(()=>gcode({...result,p:{...result.p,drillHoles:[]}}),/centros/);
assert.throws(()=>generate(demo(),{...p,operation:'parallel'}),/Brocas só podem/);
assert.throws(()=>gcode({...result,p:{...result.p,operation:'parallel'}}),/Brocas só podem/);
assert.throws(()=>generate(model,{...p,areaMode:'faces'}),/Seleção de furação inválida/);
assert.throws(()=>generate(model,p,undefined,{fixtures:[{id:'clamp',name:'Clamp',type:'box',x:10,y:10,z:0,width:4,depth:4,height:4}]}),/fixador|colis/i);
console.log('PASS: three DXF holes, exact peck depths, local and safe retractions, four posts, simulation, OFCAM, tool-library compatibility and invalid parameters.');
