import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {demoContours2D} from '../../../src/cam/2d/contours-2d.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';

const params={operation:'contours2d',tool:'flat',diameter:3,flute:12,reach:25,step:1.3,resolution:.45,meshMode:'adaptive',meshTolerance:.05,feed:1100,plunge:250,rpm:15000,safe:6,depth:1.5,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitBottomRef:'model-bottom'};
const model=demoContours2D();
const cavity={seed:[32,24],planeZ:0,loops:[[[24,18],[40,18],[40,30],[24,30]]],bounds:{min:[24,18],max:[40,30]}};
const stl={...params,areaMode:'cavity',areaCavities:[cavity],contourMultiLayer:true};
const stlResult=generate(model,stl);
assert.deepEqual(stlResult.contours.zs,[-1.5,-3,-4]);
assert.ok(stlResult.paths.flat().every(([x,y])=>x>=25.5&&x<=38.5&&y>=19.5&&y<=28.5),'cutter stays in the chosen cavity');
assert.throws(()=>generate(model,{...stl,depth:13}),/Corte útil/);

const raw=[0,'SECTION',2,'ENTITIES',0,'CIRCLE',10,15,20,15,40,10,0,'CIRCLE',10,42,20,15,40,8,0,'ENDSEC',0,'EOF',''].join('\n');
const drawing=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:6,name:'pockets.dxf'}));
const id=dxfPaths(drawing.dxf)[0].id;
const dxf={...params,areaMode:'dxf-profile',dxfProfileIds:[id],contourMultiLayer:true,contourDepthMode:'fixed',contourDepth:3.4};
const pocket=generate(drawing,dxf);
assert.deepEqual(pocket.contours.zs,[-1.5,-3,-3.4]);
assert.ok(pocket.paths.flat().every(([x,y])=>Math.hypot(x-10,y-10)<8.501),'only the selected vector is cut');
assert.match(gcode(pocket),/DESBASTE 2D \/ 3 CAMADAS/);
const plan=motionPlan(pocket);
for(const z of pocket.contours.zs)assert.ok(plan.segments.some(segment=>segment.kind==='cut'&&Math.abs(segment.b[2]-z)<1e-8));
const sim=new Simulation(pocket);
while(!sim.advance(sim.plan.duration,100000,Infinity)){}
assert.ok(sim.stock.heights.some(height=>height<=-3.399));
assert.throws(()=>generate(drawing,{...dxf,contourDepth:7}),/limite inferior/);
assert.deepEqual(generate(drawing,{...dxf,contourDepthMode:'model'}).contours.zs,[-1.5,-3,-4.5,-6]);
assert.deepEqual(generate(drawing,{...dxf,contourMultiLayer:false}).contours.zs,[-3.4]);
for(const [original,parameters] of [[model,stl],[drawing,dxf]]){
 const saved=serializeProject({name:'Layers',originalModel:original,rotation:[0,0,0],setup:{},draft:{parameters,toolNumber:1},operations:[{id:1,name:'2D Roughing',toolNumber:1,parameters}],tools:[]});
 const reopened=parseProject(saved);
 assert.equal(reopened.operations[0].parameters.contourMultiLayer,true);
 assert.equal(reopened.operations[0].parameters.depth,1.5);
 assert.deepEqual(generate(reopened.originalModel,reopened.operations[0].parameters).contours.zs,generate(original,parameters).contours.zs);
}
console.log('PASS: STL cavity to model bottom, selected DXF pocket at fixed or full depth, vertical steps, simulation, saved projects and input rejection.');
