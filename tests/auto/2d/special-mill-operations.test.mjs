import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,gcode,normalize,fromWork} from '../../../src/cam/engine.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {toolSignature} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const tools=[
 {tool:'bull',name:'R0.5',diameter:4,cornerRadius:.5,flute:10,shankDiameter:4},
 {tool:'tapered-flat',name:'D2 5°',diameter:2,taperAngle:5,flute:10,shankDiameter:4},
 {tool:'face-mill',name:'D32 45°',diameter:32,leadAngle:45,flute:2,bodyLength:12,bodyDiameter:35,shankDiameter:12,flutes:4}
].map((tool,i)=>({id:'test-'+i,toolNumber:51+i,feed:800,plunge:120,rpm:8000,reach:28,flutes:2,notes:'',...tool}));

const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LINE',10,0,20,0,11,80,21,0,0,'CIRCLE',10,40,20,20,40,10,0,'ENDSEC',0,'EOF',''].join('\n');
const plate=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:6,name:'Teste.dxf'}));
const loop=dxfPaths(plate.dxf).find(l=>l.kind==='closed').id;
const box=normalize([0,-6].flatMap(z=>[[0,0,z,80,0,z,80,50,z],[0,0,z,80,50,z,0,50,z]]));
const setup={marginX:0,marginY:0,top:0,bottomMargin:0,originZ:'stock-top',originRef:'stock',originPoint:0};
const base={...setup,depth:1,direction:'x',safe:6,resolution:.25,step:1,meshMode:'adaptive',meshTolerance:.04,allowance:0,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-3,pathControl:'continuous'};
const profile={...base,operation:'profile2d',areaMode:'dxf-profile',silhouetteSide:'inside',dxfProfileIds:[loop],
 profileWidth:0,profileRampAngle:3,profilePassMode:'multiple',profileTabs:false};
const facing={...base,operation:'face',faceExtension:1,areaMode:'stock',facePattern:'zigzag',faceMultiPass:true,faceExtraPasses:2,depth:.5,step:1,top:1};

function roundTrip(model,parameters,tool,demo=false){
 const {toolNumber}=tool;
 const original=generate(model,parameters),name=tool.tool;
 const saved=serializeProject({name,modelName:model.dxf?'Teste.dxf':'Teste.stl',originalModel:model,rotation:[0,0,0],
  setup:{...setup,top:parameters.top},draft:{parameters,toolNumber},operations:[{id:1,name,toolNumber,parameters}],tools:[tool]});
 const loaded=parseProject(saved),after=generate(loaded.originalModel,loaded.operations[0].parameters);
 assert.equal(toolSignature(after.p),toolSignature(parameters));
 assert.deepEqual(after.paths,original.paths);
 assert.deepEqual(gcode(after),gcode(original));
 if(demo&&process.env.MILL_DEMOS)fs.writeFileSync(process.env.MILL_DEMOS+'/'+name+'.ofcam',saved);
 const {segments}=motionPlan(after);
 for(const post of postProcessors){
  const nc=gcode(after,{postProcessor:post.id,language:'en'});
  const lines=nc.split('\n');
  // Both controllers interpret IJ relative to the start of the XY arc.
  if(post.id==='estlcam'||post.id==='masso')lines.unshift('G91.1');
  const {moves}=ncMotionRecords(lines);
  assert.equal(moves.length,segments.length,post.id);
  for(const [i,[,x,y,z]] of moves.entries()){
   const dest=fromWork([x,y,z],after.origin);
   assert.ok(dest.every((v,k)=>Math.abs(v-segments[i].b[k])<=.000501),post.id+' #'+i);
  }
 }
 return after;
}
for(const t of tools.slice(0,2)){
 const radius=t.tool==='bull'?2:1+3.001*Math.tan(5*Math.PI/180);
 test(t.tool+' · circle compensation, line passes, trace and DXF roughing',()=>{
  const r=roundTrip(plate,{...profile,...t},t,true);
  for(const [x,y] of r.paths.flat())assert.ok(Math.abs(Math.hypot(x-40,y-20)-(10-radius-.004))<.002);
  const lines=roundTrip(plate,{...profile,...t,areaMode:'model-lines',profileLineSide:'left',
   profileLines:[drawingContourLines(plate.dxf)[0]],dxfProfileIds:undefined},t);
  assert.ok(lines.paths.flat().every(p=>Math.abs(p[1]-radius)<.001));
  roundTrip(plate,{...base,...t,operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0]},t);
  const rough=roundTrip(plate,{...base,...t,operation:'contours2d',areaMode:'dxf-profile',dxfProfileIds:[loop],
   contourHeight:'lower',contourMultiLayer:true,contourDepthMode:'fixed',contourDepth:3},t);
  for(const [x,y,z] of rough.paths.flat()){
   const envelope=t.tool==='bull'?2:1-z*Math.tan(5*Math.PI/180);
   assert.ok(Math.hypot(x-40,y-20)+envelope<=10);
  }
 });
}
for(const t of tools){
 test(t.tool+' · full stock face passes, external descent and NC replay',()=>{
  const r=roundTrip(box,{...facing,...t,step:t.tool==='face-mill'?12:1},t,t.tool==='face-mill');
  assert.equal(r.paths.length,3);
  for(const row of r.paths)assert.ok(row[0][0]<-Math.max(t.diameter,t.bodyDiameter??0)/2);
 });
 test(t.tool+' · prohibit unsupported strategies',()=>{
  for(const operation of ['adaptive2d','drill','photo','scallop','zContour','vcarve']){
   assert.throws(()=>generate(box,{...base,...t,operation}),/incompatível/);
  }
 });
}
test('insert body, tool changes, planar width and side clearance',()=>{
 const [bull,taper,face]=tools;
 assert.throws(()=>generate(box,{...facing,...face,areaMode:'faces'}),/bloco inteiro/);
 const clamp={id:'clamp',name:'Clamp',type:'cylinder',diameter:5,x:40,y:5,z:0,height:8,clearance:.5};
 // No splitting a full-width pass into segments with a plunge over stock.
 assert.throws(()=>generate(box,{...facing,...face},null,{fixtures:[clamp]}),/fixador|colisão/i);
 assert.throws(()=>generate(plate,{...profile,...face}),/incompatível/);
 assert.throws(()=>generate(box,{...facing,...bull,step:3.1}),/diâmetro plano/);
 assert.throws(()=>generate(plate,{...profile,...taper,flute:2}),/comprimento de corte/);
 for(const [tool,change] of [[bull,{cornerRadius:.7}],[taper,{taperAngle:7}],[face,{bodyDiameter:36}],[face,{leadAngle:90}]]){
  assert.notEqual(toolSignature(tool),toolSignature({...tool,...change}));
 }
});
