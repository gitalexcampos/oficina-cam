import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generate,gcode,parseSTL,fromWork} from '../../../src/cam/engine.js';
import {defaultBarrelTools} from '../../../src/tools/tool-library.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {toolSignature} from '../../../src/postprocessors/program.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';

const [tool]=defaultBarrelTools();
const setup={marginX:0,marginY:0,bottomMargin:0,top:0,originRef:'stock',originPoint:0,originZ:'stock-top'};
const config={...tool,...setup,operation:'zContour',step:.8,depth:1,libraryToolId:tool.id,
 direction:'x',resolution:.4,safe:6,meshTolerance:.05,meshMode:'adaptive',pathControl:'continuous',
 allowance:.1,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-19.5,
 zSlopeMin:70,zSlopeMax:90,zPrecleared:true,areaMode:'stock',zRegion:[[1,1],[59,59]]};
const peak=2+Math.sqrt(95);
function pocket(run=0,depth=20){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const ring=(a,z)=>[[a,a,z],[60-a,a,z],[60-a,60-a,z],[a,60-a,z]];
 const join=(a,b)=>a.forEach((point,i)=>quad(point,a[(i+1)%4],b[(i+1)%4],b[i]));
 join(ring(0,-depth-3),ring(0,0));join(ring(0,0),ring(5,0));
 join(ring(5,0),ring(5+run,-depth));quad(...ring(5+run,-depth));
 quad(...ring(0,-depth-3).reverse());
 return parseSTL(exportBinarySTL({triangles}));
}
const wallDistance=([x,y])=>Math.min(x-5,y-5,55-x,55-y);
test('Barrel · widest ring at 11.747 mm, cavity boundaries, vertical clearance and shallow wall rejection',()=>{
 const model=pocket(),cavity=detectCavity(model,{x:22,y:22});
 const p={...config,areaMode:'cavity',zRegion:undefined,areaCavities:[cavity]};
 const result=generate(model,p);
 assert.ok(result.zContour.layers.length>=7);
 for(const path of result.paths){
  assert.ok(path.every(pt=>pt[2]===path[0][2]));
  for(const pt of path){
   assert.ok(pt[2]+peak<=1e-5,'vertical contact must be below the rim');
   // In a corner, a neighboring wall can be closer than the target
   // wall. Check its allowance independently of the target offset.
   const [x,y]=pt;
   assert.ok(wallDistance(pt)>=5+config.allowance-1e-9);
   assert.ok([x-5,y-5,55-x,55-y].some(d=>Math.abs(d-5.108)<.001));
  }
 }
 assert.throws(()=>generate(pocket(0,9),{...config,limitBottomOffset:-8.5}),/não alcança/);
});
test('Barrel · tapered cavity, both support arcs, allowance and CAD face patches',()=>{
 for(const run of [2.5,8]){
  const model=pocket(run),slope=20/run;
  const expected=slope>47/Math.sqrt(95)?50*Math.hypot(1,slope)-45*slope-peak:2*slope+2*Math.hypot(1,slope)-2;
  for(const cad of [false,true]){
   const mesh=cad?{...model,cadTessellationToleranceMM:.003,cadFaceRanges:[0,1,2,3].map(i=>({first:16+i*2,last:17+i*2}))}:model;
   const result=generate(mesh,{...config,zSlopeMin:60});
   if(cad)assert.equal(result.zContour.cadPatches,8);
   assert.ok(result.paths.length>8);
   for(const pt of result.paths.flat()){
    const gap=(pt[2]+slope*wallDistance(pt)-expected)/Math.hypot(slope,1);
    assert.ok(gap>=.1&&gap<.12,'normal clearance '+gap);
   }
  }
 }
});
test('Barrel · original geometry, mounting and pre-clear confirmation survive .ofcam and all post processors',()=>{
 const model=pocket(2.5);
 for(const operation of ['zContour','parallel']){
  const p={...config,operation};
  if(operation==='parallel'){delete p.zRegion;delete p.zSlopeMin;delete p.zSlopeMax;}
  const toolNumber=tool.toolNumber,name=operation==='parallel'?'Barril-Paralelo':'Barril-Z';
  const saved=serializeProject({name,modelName:'Bolsão.stl',originalModel:model,rotation:[0,0,0],setup,
   draft:{parameters:p,toolNumber},operations:[{id:1,name,toolNumber,parameters:p}],tools:[tool]});
  const loaded=parseProject(saved),params=loaded.operations[0].parameters;
  assert.equal(params.zPrecleared,true);
  assert.equal(toolSignature(params),toolSignature(p));
  for(const key of ['barrelRadius','cornerRadius','tipDiameter'])assert.notEqual(toolSignature({...p,[key]:p[key]+.05}),toolSignature(p));
  const result=generate(loaded.originalModel,params);
  assert.deepEqual(result.paths,generate(model,p).paths);
  const {segments}=motionPlan(result);
  for(const post of postProcessors){
   const program=gcode(result,{postProcessor:post.id,language:'en'});
   const lines=program.split('\n');
   if(post.id==='masso')lines.unshift('G91.1'); // implicit controller mode for the test parser
   const {moves}=ncMotionRecords(lines);
   assert.match(program,/BARREL/);
   assert.equal(moves.length,segments.length);
   for(const [i,[,x,y,z]] of moves.entries()){
    const dest=fromWork([x,y,z],result.origin);
    assert.ok(dest.every((v,k)=>Math.abs(v-segments[i].b[k])<=.000501),post.id+' #'+i);
   }
  }
  if(process.env.BARREL_DEMOS)fs.writeFileSync(process.env.BARREL_DEMOS+'/'+name+'.ofcam',saved);
 }
});
test('Barrel · prohibit roughing, unconfirmed stock, rotary and unsupported operations',()=>{
 const model=pocket(2.5);
 for(const operation of ['parallel','zContour'])assert.throws(()=>generate(model,{...config,operation,zPrecleared:false}),/desbastada/);
 assert.throws(()=>generate(model,{...config,operation:'parallel',parallelMultiLayer:true}),/única camada/);
 for(const operation of ['rough','contours2d','profile2d','face','trace','scallop','adaptive3d','adaptive2d'])
  assert.throws(()=>generate(model,{...config,operation}),/incompatível/);
 assert.throws(()=>generate(model,{...config,rotaryAngle:0}),/incompatível|rotativ|eixo A/i);
});
