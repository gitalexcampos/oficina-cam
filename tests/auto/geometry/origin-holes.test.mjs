import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {generate,gcode,rotateModel,toWork,resolveOrigin,parseSTL} from '../../../src/cam/engine.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {originHoles,projectedOriginRims} from '../../../src/geometry/origin-holes.js';
import {createAssembly} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

const occt=await initializeOCCT();
function read(name){
 const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/'+name+'.step',import.meta.url)));
 const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={key:name,name:name+'.step',format:'step',size:bytes.length,lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM),
  solidcraft:{documentId:'doc1',documentName:'Fixture',bodyId:'A',bodyName:'Plate',revision:2}};
 return {model,source};
}
const plate=read('closed-profile-hole'),edited=read('closed-profile-hole-edited');
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,[a,b].join(' vs '));

test('one exact top entrance per displaced SolidCraft body in its current placement',()=>{
 assert.notDeepEqual(plate.source.step.translationMM,[0,0,0]);
 for(const [{model,source},radius] of [[plate,10],[edited,11]]){
  const [hole,...others]=originHoles(source,model,model);
  assert.deepEqual(others,[]);assert.deepEqual(hole.center,[27,17]);near(hole.radius,radius);
  const rotation=[0,0,90],oriented=rotateModel(model,rotation);
  const [turned]=originHoles(source,model,oriented);
  assert.deepEqual(turned.center,[23,27]);near(turned.radius,radius);
  assert.deepEqual(originHoles(source,model,rotateModel(model,[15,0,0])),[]);
  const layout=createAssembly({model,source,rotation,size:[95,100,20],position:[10,12,8]});
  const [placed]=originHoles(source,model,assemblyCamModel(layout),layout);
  near(placed.center[0],33);near(placed.center[1],39);near(placed.z,-4);near(placed.radius,radius);
 }
 const rounded=read('closed-profile-rounded');
 assert.deepEqual(originHoles(rounded.source,rounded.model,rounded.model),[]);
 const invalid={...plate.source,step:{...plate.source.step,data:''}};
 assert.deepEqual(originHoles(invalid,plate.model,plate.model),[],'broken CAD cannot fall back to tessellation');
});

test('mesh fitting needs closed walls, a circular top rim and a clear interior',()=>{
 const model=parseSTL(exportBinarySTL(plate.model));
 const [hole]=originHoles(null,model,model);
 near(hole.center[0],27);near(hole.center[1],17);near(hole.radius,10);
 const layout=createAssembly({model,name:'Plate.stl',rotation:[0,0,90],size:[95,100,20],position:[10,12,8]});
 const [placed]=originHoles(null,model,assemblyCamModel(layout),layout);
 near(placed.center[0],33);near(placed.center[1],39);near(placed.z,-4);
 const rotated=rotateModel(model,[0,0,27]),exact=originHoles(plate.source,plate.model,rotateModel(plate.model,[0,0,27]))[0];
 const [turned]=originHoles(null,model,rotated);
 turned.center.forEach((v,i)=>near(v,exact.center[i]));
 const mesh=triangles=>originHoles(null,model,{size:model.size,triangles});
 for(const scale of [.01,1,25.4]){
  const scaled={size:plate.model.size.map(v=>v*scale),triangles:plate.model.triangles.map(t=>t.map(v=>v*scale))};
  const [rim]=originHoles(null,scaled,scaled);
  near(rim.center[0],27*scale);near(rim.center[1],17*scale);near(rim.radius,10*scale);
  assert.deepEqual(originHoles(null,scaled,rotateModel(scaled,[.01,0,0])),[],'tilted mesh');
 }
 const wall=model.triangles.find(t=>t[2]!==t[5]&&Math.abs(Math.hypot(t[0]-27,t[1]-17)-10)<.001);
 assert.ok(wall);
 assert.deepEqual(mesh(model.triangles.filter(t=>t!==wall)),[],'partial wall');
 assert.deepEqual(mesh([...model.triangles,wall]),[],'nonmanifold seam');
 assert.deepEqual(mesh([...model.triangles,[26,17,0,28,17,0,27,19,0]]),[],'filled entrance');
 assert.deepEqual(mesh(model.triangles.map(t=>t.map((v,i)=>i%3===0?v*1.001:v))),[],'ellipse');
 assert.deepEqual(mesh(model.triangles.map(t=>[...t.slice(0,3),...t.slice(6),...t.slice(3,6)])),[],'reversed material side');
 // A complete circular silhouette with an outside wall and a filled top
 // is a boss, even when its samples fit a circle to machine precision.
 const ring=Array.from({length:32},(_,i)=>[8+3*Math.cos(i*Math.PI/16),8+3*Math.sin(i*Math.PI/16)]);
 const boss=ring.flatMap((a,i)=>{
  const b=ring[(i+1)%ring.length],u=[...a,0],v=[...b,0],w=[...a,-8],q=[...b,-8];
  return [[8,8,0,...u,...v],[8,8,-8,...q,...w],[...u,...w,...q],[...u,...q,...v]];
 });
 assert.deepEqual(mesh(boss),[]);
 assert.deepEqual(projectedOriginRims([hole],p=>p,1,0),[],'edge-on view');
 assert.deepEqual(projectedOriginRims([hole],p=>p,1,-1),[],'underside');
});

test('custom XY survives reopening and matches simulation and metric/inch G54 without moving Z',()=>{
 const {source,model}=plate,rotation=[0,0,90],working=rotateModel(model,rotation);
 const [{center}]=originHoles(source,model,working);
 for(const [originZ,z] of [['stock-top',2],['model-top',0],['stock-bottom',-11],['bottom',-8],['custom',.375]]){
  const setup={originRef:'custom',originX:center[0],originY:center[1],originZ,originZValue:.375,originAxis:'y-',originPoint:8,marginX:3,marginY:4,top:2,bottomMargin:3};
  const p={...setup,operation:'drill',tool:'drill',areaMode:'stock',drillCycle:'simple',diameter:4,drillRetract:1,drillAngle:118,
   flute:20,reach:40,resolution:.5,safe:8,feed:900,plunge:200,rpm:8000,limitTopRef:'stock-top',limitBottomRef:'model-bottom',
   drillHoles:[{kind:'manual',xy:center},{kind:'manual',xy:[center[0]+4,center[1]-5]}]};
  const doc={name:'Datum',modelName:source.name,source,originalModel:model,rotation,setup,units:{display:'in',output:'project'},
   draft:{parameters:p,toolNumber:1},operations:[{id:1,name:'Drill',toolNumber:1,parameters:p}],tools:[]};
  const reopened=parseProject(serializeProject(doc)),view=rotateModel(reopened.originalModel,reopened.rotation);
  assert.equal(reopened.source.solidcraft.bodyId,'A');assert.equal(reopened.units.display,'in');
  assert.deepEqual(resolveOrigin(view.size,reopened.setup).position,[23,27,z]);
  const result=generate(view,reopened.operations[0].parameters);
  assert.deepEqual(result.origin.position,[23,27,z]);
  assert.deepEqual(toWork([23,27,0],result.origin),[0,0,-z].map(v=>v||0));
  const simulation=motionPlan(result).segments.map(move=>toWork(move.b,result.origin));
  for(const [x,y] of [[0,0],[5,4]]){
   assert.ok(simulation.some(p=>p[0]===x&&p[1]===y&&Math.abs(p[2]+8+z)<1e-6));
   for(const outputUnit of ['mm','in']){
    const code=gcode(result,{postProcessor:'mach3',outputUnit});
    assert.match(code,/\bG54\b/);assert.match(code,outputUnit==='in'?/\bG20\b/:/\bG21\b/);
    const {moves}=ncMotionRecords(code.split('\n')),scale=outputUnit==='in'?25.4:1;
    assert.ok(moves.some(([mode,u,v,w])=>mode==='G1'&&Math.hypot(u*scale-x,v*scale-y,w*scale+8+z)<1e-6));
   }
  }
 }
});
