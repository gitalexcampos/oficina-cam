import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {generate,gcode,parseSTL,fromWork} from '../../../src/cam/engine.js';
import {zContourHighlight} from '../../../src/cam/3d/z-contour.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {convertCADMesh,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {INTERFACE_LANGUAGES,translateText} from '../../../src/i18n/i18n.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

// A 1 mm flat radius and two tangent arcs of different radii (1 and 2 mm).
// No spherical tool of this diameter gives the same support on both slopes.
const q=Math.SQRT1_2,bulge=Math.tan(Math.PI/16),radius=3-q,peak=1+q;
const custom=flute=>({reference:'tip',points:[{r:1,z:0,bulge},{r:1+q,z:1-q,bulge},{r:radius,z:peak},{r:radius,z:flute}]});
const config={operation:'zContour',tool:'form',diameter:2*radius,formProfile:custom(14),flute:14,reach:24,shankDiameter:4,
 step:.5,depth:.5,feed:800,plunge:150,rpm:15000,safe:4,top:0,marginX:0,marginY:0,bottomMargin:0,direction:'x',
 originRef:'stock',originZ:'stock-top',originPoint:0,resolution:.25,meshTolerance:.08,meshMode:'adaptive',
 pathControl:'continuous',allowance:.1,zPrecleared:true,limitTopRef:'stock-top',limitTopOffset:0,
 limitBottomRef:'stock-top',limitBottomOffset:-9.5,zSlopeMin:30,zSlopeMax:90,areaMode:'stock',zRegion:[[1,1],[59,59]]};
function pocket(run=0){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const ring=(a,z)=>[[a,a,z],[60-a,a,z],[60-a,60-a,z],[a,60-a,z]];
 const join=(a,b)=>a.forEach((point,i)=>quad(point,a[(i+1)%4],b[(i+1)%4],b[i]));
 join(ring(0,-13),ring(0,0));join(ring(0,0),ring(5,0));
 join(ring(5,0),ring(5+run,-10));
 if(run)quad(...ring(5+run,-10));
 else{
  join(ring(5,-10),ring(26,-10));join(ring(26,-10),ring(26,0));quad(...ring(26,0));
 }
 quad(...ring(0,-13).reverse());
 return parseSTL(exportBinarySTL({triangles}));
}
const wallDistance=(x,y)=>Math.min(x-5,y-5,55-x,55-y);

test('Z contour · real form flank, island and stock clearance hold in simulation and all NC posts',()=>{
 const model=pocket(),cavity=detectCavity(model,{x:16,y:16});
 assert.equal(cavity.loops.length,2);
 const p={...config,areaMode:'cavity',zRegion:undefined,areaCavities:[cavity]};
 const result=generate(model,p);
 assert.equal(result.zContour.layers[0],-2);
 assert.equal(result.zContour.layers.at(-1),-9.5);
 assert.ok(result.paths.every(path=>path.every(pt=>pt[2]===path[0][2]&&pt[2]+peak<=0)));
 const {segments}=motionPlan(result);
 let nearWall=false,nearIsland=false;
 for(const {a,b,kind} of segments){
  if(kind==='rapid'&&(a[0]!==b[0]||a[1]!==b[1]))assert.ok(Math.min(a[2],b[2])>=p.safe);
  if(kind!=='cut')continue;
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05));
  for(let i=0;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,y=a[1]+(b[1]-a[1])*i/n;
   const wall=wallDistance(x,y),island=Math.hypot(Math.max(26-x,x-34,0),Math.max(26-y,y-34,0));
   assert.ok(Math.min(wall,island)>=radius+p.allowance);
   nearWall||=wall<radius+.11;
   nearIsland||=island<radius+.11;
  }
 }
 assert.ok(nearWall&&nearIsland);
 const simulation=new Simulation(result);
 assert.ok(simulation.advance(simulation.plan.duration,100000,Infinity)&&simulation.stock.removed>0);
 for(const {id} of postProcessors){
  const {moves}=ncMotionRecords(gcode(result,{postProcessor:id}).split('\n'));
  assert.equal(moves.length,segments.length);
  for(const [i,[mode,x,y,z]] of moves.entries()){
   assert.equal(mode,segments[i].kind==='rapid'?'G0':'G1');
   assert.ok(fromWork([x,y,z],result.origin).every((v,k)=>Math.abs(v-segments[i].b[k])<=.000501),id+' #'+i);
  }
 }
});

test('Z contour · custom tangency on both arc bands, stock allowance normal to tilted walls',()=>{
 for(const run of [12,4]){
  const slope=10/run,norm=Math.hypot(1,slope);
  const support=slope<1?slope-1+norm:slope*(1-q)-peak+2*norm;
  const result=generate(pocket(run),config);
  assert.ok(result.zContour.layers.length>10);
  for(const [x,y,z] of result.paths.flat()){
   const gap=(z+slope*wallDistance(x,y)-support)/norm;
   assert.ok(gap>=config.allowance&&gap<config.allowance+.01,'normal clearance '+gap);
  }
 }
});

test('Z contour · custom profile and pre-clear confirmation survive a project round trip',()=>{
 const setup={marginX:0,marginY:0,bottomMargin:0,top:0,originRef:'stock',originZ:'stock-top',originPoint:0};
 const model=pocket(4),name='Finishing',toolNumber=33;
 const saved=serializeProject({name,modelName:'Walls.stl',originalModel:model,rotation:[0,0,0],setup,
  draft:{parameters:config,toolNumber},operations:[{id:1,name,parameters:config,toolNumber}],tools:[]});
 const restored=parseProject(saved),p=restored.operations[0].parameters;
 assert.deepEqual(p.formProfile,config.formProfile);
 assert.equal(p.zPrecleared,true);
 assert.deepEqual(generate(restored.originalModel,p).paths,generate(model,config).paths);
});

test('Z contour · profile changes refresh the highlight and unsafe tools, stock and clamps block cutting',()=>{
 const model=pocket(),limits={top:-11.9,bottom:-12.5};
 assert.equal(zContourHighlight(model,config,limits).size,0);
 const taller={reference:'tip',points:[{r:radius-2,z:0,bulge:Math.tan(Math.PI/8)},{r:radius,z:2},{r:radius,z:14}]};
 assert.ok(zContourHighlight(model,{...config,formProfile:taller},limits).size>0);
 assert.throws(()=>generate(model,{...config,zPrecleared:false}),/Confirme o desbaste prévio/);
 const bearing={position:'lower',diameter:2,height:2};
 assert.throws(()=>generate(model,{...config,formProfile:{...config.formProfile,bearing}}),/incompatível|rolamento/);
 const ogee={reference:'tip',points:[{r:radius-2,z:0,bulge:Math.tan(Math.PI/8)},
  {r:radius-1,z:1,bulge:-Math.tan(Math.PI/8)},{r:radius,z:2},{r:radius,z:14}]};
 assert.throws(()=>generate(model,{...config,formProfile:ogee}),/incompatível|convexo/);
 const deep={...config,limitTopOffset:-5,flute:3,formProfile:custom(3)};
 assert.throws(()=>generate(model,{...deep,shankDiameter:18}),error=>{
  assert.match(error.message,/não alcança/);
  for(const language of INTERFACE_LANGUAGES)if(language!=='pt')
   assert.notEqual(translateText(error.message,language),error.message,language);
  return true;
 });
 assert.throws(()=>generate(model,{...deep,reach:3},undefined,{machine:{holderDiameter:18,holderLength:15}}),/não alcança|livre/);
 assert.throws(()=>generate(model,config,undefined,{fixtures:[{id:'box-1',name:'Clamp',type:'box',x:7.4,y:20,z:-1,width:3,depth:4,height:2}]}),/fixador/i);
});

test('Z contour · custom tools use only selected STEP face patches and reject reentrant walls',async()=>{
 const occt=await initializeOCCT();
 function read(name){
  const bytes=fs.readFileSync(new URL('../../fixtures/'+name+'.step',import.meta.url));
  return convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
   linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}),{cadTessellationToleranceMM:CAD_TOLERANCE_MM}).model;
 }
 const model=read('adaptive-rounded-island');
 const curved=model.cadFaceRanges.reduce((a,b)=>a.last-a.first>=b.last-b.first?a:b);
 const p={...config,meshTolerance:.15,areaMode:'faces',cadFaces:[curved.id],zRegion:undefined,limitBottomOffset:-Math.min(model.size[2]-.1,5)};
 const result=generate(model,p);
 assert.ok(result.zContour.cadPatches>100);
 const selected=zContourHighlight(model,p,result.limits);
 assert.ok([...selected].every(i=>i>=curved.first&&i<=curved.last));
 assert.equal(result.zContour.cadPatches,selected.size);
 assert.equal(result.zContour.rejected,0);
 const undercut=read('z-contour-undercut');
 const face=undercut.cadFaceRanges.find(({first})=>{
  const t=undercut.triangles[first];
  return Math.min(t[0],t[3],t[6])===6&&Math.max(t[2],t[5],t[8])===0&&Math.min(t[2],t[5],t[8])===-6;
 });
 assert.ok(face);
 assert.throws(()=>generate(undercut,{...p,cadFaces:[face.id]}),/reentrantes inacessíveis/);
});
