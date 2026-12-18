import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {readDXF,dxfDimensions,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {generate,rotateModel,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';

const line=(x,y,u,v)=>[0,'LINE',10,x,20,y,11,u,21,v];
const poly=(vertices,closed=true)=>[0,'LWPOLYLINE',90,vertices.length,70,Number(closed),...vertices.flatMap(([x,y,b])=>[10,x,20,y,...(b?[42,b]:[])])];
const wrap=(entities,unit=4)=>[0,'SECTION',2,'HEADER',...(unit===null?[]:[9,'$INSUNITS',70,unit]),0,'ENDSEC',0,'SECTION',2,'ENTITIES',...entities,0,'ENDSEC',0,'EOF',''].join('\n');
const sample=wrap([...poly([[0,0],[40,0],[40,40],[0,40]]),0,'CIRCLE',10,60,20,20,40,10,...line(55,5,67,5),0,'TEXT',10,3,20,5,1,'skip this text']);
if(process.env.OFCAM_DXF_FIXTURE)fs.writeFileSync(process.env.OFCAM_DXF_FIXTURE,sample);
const parsed=readDXF(sample);
assert.equal(parsed.unit,'mm');assert.deepEqual(parsed.skipped,{TEXT:1});
assert.deepEqual(dxfDimensions(parsed,'mm'),[70,40]);
const model=dxfStockModel(prepareDXFDrawing(parsed,{unit:'mm',thickness:3,name:'square-hole.dxf'}));
{
 const app=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
 const handler=app.match(/^async function importVectorFile\(file\)\{[\s\S]*?^\}\r?\nfunction commitVectorDrawing[\s\S]*?^\}/m)[0];
 const openings=[],messages=[],name={value:''};
 const context={
  activeProjectTabId:1,projectRevision:0,projectTabsBusy:false,projectTabCanLeave:()=>true,projectTabHasWork:()=>false,
  readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths,confirmDXFImport:async()=>({unit:'mm',thickness:3}),
  setModel(value){context.model=value;},startNewOperation(operation,onReady){context.operation=operation;context.draftPending=true;onReady();},
  dxfProfileIds:[],draftPending:false,yaw:1,pitch:1,roll:1,workAxisAngle:()=>0,
  $:()=>name,replaceableRotaryExample:()=>false,camWorkspace:{currentWorkbench:()=>'xyz',open:(panel,tab)=>openings.push([panel,tab])},draw(){},markProjectChanged(){},status:(...args)=>messages.push(args)
 };
 const importDXF=vm.runInNewContext(handler+'\nimportVectorFile',context);
 await importDXF({name:'square-hole.dxf',size:sample.length,text:async()=>sample});
 assert.deepEqual(context.model.size,[70,40,3]);
 assert.deepEqual(openings,[['setup','stock']]);
 assert.equal(name.value,'square-hole');
 assert.equal(context.draftPending,false);
 assert.equal(context.pitch,Math.PI/2);
 assert.equal(messages.at(-1)[1],'success');
}
const paths=dxfPaths(model.dxf),circle=paths.find(path=>path.circle);
assert.deepEqual(paths.map(path=>path.kind),['closed','closed','open']);
assert.deepEqual(circle.circle,{center:[60,20],radius:10});
assert.deepEqual(model.triangles,[]);
const p={operation:'profile2d',areaMode:'dxf-profile',dxfProfileIds:[circle.id],silhouetteSide:'inside',tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.3,meshMode:'adaptive',meshTolerance:.04,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const result=generate(model,p);
assert.equal(result.profile2d.targetCircle.radius,10);
assert.equal(result.profile2d.targetContours.length,1);
assert.ok(result.paths.flat().every(([x,y])=>Math.abs(Math.hypot(x-60,y-20)-7.996)<.002));
assert.equal(generate(model,{...p,profileOffsetEnabled:true,profileOffset:2,silhouetteSide:'outside'}).profile2d.targetCircle.radius,12);
const sim=new Simulation(result);
while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert.ok(sim.stock.heights.some(height=>height<-2.9));
assert.equal(sim.stock.heights[0],0,'unselected square stays uncut');
assert.throws(()=>generate(model,{...p,dxfProfileIds:[paths.at(-1).id]}),/aberto ou ramificado/);
assert.throws(()=>generate(model,{...p,operation:'parallel'}),/Contorno 2D/);
assert.throws(()=>rotateModel(model,[15,0,0]),/XY/);

// Margins expand the physical stock without moving the vector profiles.
const margins={marginX:8,marginY:5,top:2,bottomMargin:4};
const fullDepth={...p,...margins,limitBottomRef:'stock-bottom'};
const cut=generate(model,fullDepth);
assert.deepEqual(cut.origin.position,[-8,-5,2]);
assert.deepEqual(cut.profile2d.targetCircle,result.profile2d.targetCircle);
assert.deepEqual(cut.profile2d.levels,[0,-2,-4,-6,-7]);
const cutStock=new Simulation(cut).stock;
assert.equal(cutStock.nx*cutStock.dx,86);
assert.equal(cutStock.ny*cutStock.dy,50);
assert.equal(cutStock.top-cutStock.bottom,9);

const pocket={...fullDepth,operation:'contours2d',contourMultiLayer:true,contourDepthMode:'model'};
const cleared=generate(model,pocket);
assert.deepEqual(cleared.contours.zs,[0,-2,-4,-6,-7]);
assert.equal(generate(model,{...pocket,contourDepthMode:'fixed',contourDepth:8}).contours.targetZ,-6);
assert.throws(()=>generate(model,{...pocket,limitBottomOffset:-1}),/abaixo da base do bloco/);
assert.equal(resolveMachiningLimits(model.size,{...fullDepth,limitBottomRef:'model-bottom'}).bottom,-3);

const outline=[...line(0,0,20,0),...line(0,10,0,0),0,'ARC',10,20,20,5,40,5,50,270,51,90];
const mixedParsed=readDXF(wrap([...outline,...line(20,10,0,10),...poly([[40,0,1],[50,0,1]])],null));
assert.equal(mixedParsed.unit,'');assert.deepEqual(dxfDimensions(mixedParsed,'in'),[1270,381]);
assert.throws(()=>prepareDXFDrawing(mixedParsed,{unit:'',thickness:3,name:'mixed.dxf'}),/Escolha a unidade/);
const mixed=dxfStockModel(prepareDXFDrawing(mixedParsed,{unit:'mm',thickness:3,name:'mixed.dxf'}));
assert.equal(dxfPaths(mixed.dxf).filter(path=>path.kind==='closed').length,2);
assert.ok(generate(mixed,{...p,dxfProfileIds:[0]}).paths.length);
const legacy=[0,'POLYLINE',70,1,0,'VERTEX',10,0,20,0,42,1,0,'VERTEX',10,20,20,0,42,1,0,'SEQEND'];
const legacyDXF=prepareDXFDrawing(readDXF(wrap(legacy)),{unit:'mm',thickness:3,name:'legacy.dxf'});
assert.equal(dxfPaths(legacyDXF)[0].kind,'closed');
assert.equal(legacyDXF.segments[0].r,10);
assert.throws(()=>readDXF(wrap(legacy.slice(0,-2))),/inválido/);
const touching=prepareDXFDrawing(readDXF(wrap([...poly([[0,0],[5,0],[5,5],[0,5]]),...poly([[5,5],[11,5],[11,11],[5,11]])])),{unit:'mm',thickness:3,name:'touching.dxf'});
assert.deepEqual(dxfPaths(touching).map(path=>path.kind),['closed','closed'],'closed polyline entities that touch stay distinct');
assert.throws(()=>readDXF(wrap([...outline,0,'LINE',10,30,20,1,30,2,11,31,21,1,31,2])),/mais de um plano Z/);
const branched=prepareDXFDrawing(readDXF(wrap([...line(0,0,2,2),...line(0,0,4,0),...line(0,0,1,2)])),{unit:'mm',thickness:2,name:'branch.dxf'});
assert.equal(dxfPaths(branched)[0].kind,'branched');
const open=prepareDXFDrawing(readDXF(wrap([...outline,...line(20,10,0.001,10)])),{unit:'mm',thickness:3,name:'gap.dxf'});
assert.equal(dxfPaths(open)[0].kind,'open');
assert.throws(()=>readDXF('AutoCAD Binary DXF\r\n\x1a\0'),/ASCII/);

const project={name:'DXF',modelName:'square-hole.dxf',originalModel:model,rotation:[0,0,0],setup:{top:0},draft:{parameters:p,toolNumber:1},operations:[{id:1,name:'Circle',toolNumber:1,parameters:p}],tools:[]};
const saved=serializeProject(project),raw=JSON.parse(saved),reopened=parseProject(saved);
assert.equal(raw.model,null);assert.equal(raw.version,6);assert.deepEqual(raw.drawing.segments,model.dxf.segments);
assert.deepEqual(dxfPaths(reopened.originalModel.dxf),paths);
assert.deepEqual(reopened.operations[0].parameters.dxfProfileIds,[circle.id]);
assert.deepEqual(generate(reopened.originalModel,reopened.operations[0].parameters).paths,result.paths);
const withMargins=parseProject(serializeProject({...project,setup:{...project.setup,...margins},
 draft:{...project.draft,parameters:fullDepth},
 operations:[{...project.operations[0],parameters:fullDepth},{id:2,name:'Pocket',toolNumber:1,parameters:pocket}]}));
for(const [index,target] of [cut,cleared].entries()){
 const restored=generate(withMargins.originalModel,withMargins.operations[index].parameters);
 assert.equal(restored.limits.bottom,-7);
 assert.deepEqual(restored.paths,target.paths);
}
console.log('PASS: local DXF vectors, square/circle, open and branched paths, line/arc topology, both polyline types and bulges, scale, selected-only simulation and project reopening.');
