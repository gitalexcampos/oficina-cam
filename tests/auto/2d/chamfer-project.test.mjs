import {generate,gcode} from '../../../src/cam/engine.js';
import {defaultVBits} from '../../../src/tools/tool-library.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing,dxfTracePaths} from '../../../src/importers/dxf.js';
import test from 'node:test';
import assert from 'node:assert/strict';

function box(w=42,h=28,d=8){
 const corners=[[0,0],[w,0],[w,h],[0,h]];
 const v=[0,-d].flatMap(z=>corners.map(q=>[...q,z]));
 const quads=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
 return {size:[w,h,d],triangles:quads.flatMap(([a,b,c,e])=>[[a,b,c],[a,c,e]].map(tri=>tri.flatMap(i=>v[i])))};
}
const tool=defaultVBits().find(t=>t.vAngle===90);
const {name,id,notes,toolNumber,...shape}=tool;
const params={...shape,operation:'chamfer',areaMode:'silhouette',silhouetteSide:'outside',profileLineSide:'left',
 libraryToolId:id,chamferMode:'sharp',chamferWidth:.5,chamferDepth:.5,chamferDimension:'width',
 chamferPasses:2,millDirection:'climb',chamferTipOffset:.2,blankConfirmed:true,meshTolerance:.01,
 allowance:0,originPoint:0,originAxis:'x+',originRef:'stock',originZ:'model-top',resolution:.5,
 depth:1,step:1,direction:'x',safe:6,top:0,limitTopRef:'model-top',limitBottomRef:'model-bottom',
 limitTopOffset:0,limitBottomOffset:0,marginX:0,marginY:0,bottomMargin:0,meshMode:'adaptive',pathControl:'continuous'};
const machine=defaultMachineProfile();
function project(model,p){
 return {name:'Chanfro 2D',originalModel:model,modelName:model.dxf?'Plate.dxf':'Plate.stl',rotation:[0,0,0],
  setup:{top:0,bottomMargin:0,marginX:0,marginY:0,originRef:'stock',originZ:'model-top',originPoint:0,originAxis:'x+'},
  draft:{parameters:p,toolNumber},operations:[{id:1,parameters:p,toolNumber,name:'Chanfro 2D'}],tools:[tool],machine};
}
function pair(){
 return assemblyCamModel({size:[108,46,10],selectedId:'i1',
  sources:[{id:'s1',name:'Plate',model:box()}],
  instances:[[4,4,1],[57,4,1]].map((position,i)=>({id:'i'+(i+1),name:'Plate '+(i+1),sourceId:'s1',rotation:[0,0,0],position}))});
}

function drawingExample(){
 const source=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'LWPOLYLINE',90,4,70,1,10,0,20,0,10,64,20,0,10,64,20,40,10,0,20,40,
  0,'CIRCLE',10,17,20,19,40,7,0,'CIRCLE',10,45,20,19,40,7,
  0,'LINE',10,8,20,33,11,56,21,33,0,'ENDSEC',0,'EOF',''].join('\n'));
 const model=dxfStockModel(prepareDXFDrawing(source,{name:'Plate.dxf',unit:'mm',thickness:8}));
 return {model,paths:dxfPaths(model.dxf)};
}

test('Chanfro 2D preserves tool, heights, stock allowance and separate edges across project round trips',()=>{
 const {model,paths}=drawingExample();
 const circleIds=paths.filter(q=>q.circle).map(q=>q.id);
 const line=paths.find(q=>q.kind==='open');
 const segment=dxfTracePaths(model.dxf).segments[0];
 for(const ids of [circleIds,[line.id],[segment.id]]){
  const p={...params,chamferDimension:'depth',allowance:.1,chamferMode:'existing',
   millDirection:'conventional',profileLineSide:'right',areaMode:'dxf-profile',dxfProfileIds:ids,silhouetteSide:'inside',limitBottomRef:'stock-bottom'};
  const before=generate(model,p);
  const reopened=parseProject(serializeProject(project(model,p)));
  const saved=reopened.operations[0].parameters;
  for(const key of ['chamferDimension','chamferMode','chamferWidth','chamferDepth','chamferTipOffset','chamferPasses',
   'blankConfirmed','libraryToolId','allowance','millDirection','silhouetteSide','dxfProfileIds','profileLineSide'])
   assert.deepEqual(saved[key],p[key],key);
  const after=generate(reopened.originalModel,saved);
  assert.deepEqual(after.paths,before.paths);
  assert.equal(gcode(after),gcode(before));
  assert.equal(before.chamfer.edges.length,ids.length);
 }
});

test('outer edge finish removes a bevel in simulation and leaves the panel center intact',()=>{
 const result=generate(box(),params);
 const sim=new Simulation(result,{machine});
 assert.ok(sim.advance(sim.plan.duration,Infinity,Infinity));
 assert.equal(sim.kind,'done');
 const {nx,ny,heights,dx,dy}=sim.stock;
 const mid=Math.floor(nx/2);
 assert.ok(sim.stock.removed>0&&dy<.9);
 assert.ok(Math.abs(heights[mid]+.5-dy/2)<.002);
 assert.equal(heights[mid+Math.floor(ny/2)*nx],0);
 assert.ok(dx>0);
 for(const postProcessor of ['mach3','linuxcnc','grbl','estlcam']){
  const program=createProgram([{toolNumber,result}]);
  const output=programGcode(program,{postProcessor});
  assert.match(output,/G1\b/);assert.doesNotMatch(output,/NaN|Infinity|undefined/);
 }
 assert.throws(()=>generate(box(),{...params,blankConfirmed:false}),/Confirme/);
 assert.throws(()=>generate(box(),{...params,tool:'flat'}),/fresa/);
 assert.throws(()=>generate(box(),{...params,rotaryAngle:90}));
 assert.throws(()=>generate(box(),{...params,chamferPasses:1.5}));
});

test('two instances retain their selected edge, height and safe separation through NC preflight',()=>{
 const model=pair(),p={...params,reach:12,assemblyIds:['i1','i2']};
 const both=generate(model,p),one=generate(model,{...p,assemblyIds:['i1']});
 assert.equal(both.chamfer.edges.length,2);assert.equal(one.chamfer.edges.length,1);
 assert.equal(both.limits.top,-1);assert.deepEqual(both.chamfer.levels,[-1.45,-1.7]);
 assert.equal(both.paths.length,2*one.paths.length);
 assert.ok(one.paths.flat().every(([x])=>x<50));
 assert.equal(both.pathContinuations[one.paths.length],false);
 assert.match(gcode(both),/G1\b/);
});
