import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {generate,gcode,normalize,fromWork} from '../../../src/cam/engine.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {drawingContourLines} from '../../../src/cam/2d/profile-lines.js';
import {readDXF,prepareDXFDrawing,dxfStockModel,dxfPaths} from '../../../src/importers/dxf.js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {postProcessors} from '../../../src/postprocessors/post-processors.js';
import {toolSignature} from '../../../src/postprocessors/program.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

// A 45° chamfer, a circular quadrant and a cylindrical section.
const points=[{r:1,z:0},{r:2,z:1,bulge:Math.tan(Math.PI/8)},{r:5,z:4},{r:5,z:5}];
const tool={id:'test-form',name:'Moldura R3',tool:'form',diameter:10,flute:5,shankDiameter:6,
 formProfile:{points,reference:'tip'},reach:24,flutes:2,toolNumber:29,feed:700,plunge:120,rpm:10000,notes:''};
const drawing=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
 0,'LINE',10,0,20,0,11,80,21,0,0,'CIRCLE',10,40,20,20,40,10,
 0,'CIRCLE',10,55,20,20,40,4,0,'ENDSEC',0,'EOF',''].join('\n');
const plate=dxfStockModel(prepareDXFDrawing(readDXF(drawing),{unit:'mm',thickness:6,name:'Moldura.dxf'}));
const [circle,nearby]=dxfPaths(plate.dxf).filter(l=>l.kind==='closed').map(l=>l.id);
const setup={marginX:5,marginY:5,top:0,bottomMargin:0,originZ:'stock-top',originRef:'stock',originPoint:0};
const base={...setup,...tool,libraryToolId:tool.id,depth:1,direction:'x',safe:6,resolution:.25,step:1,meshMode:'adaptive',meshTolerance:.04,allowance:0,
 limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'stock-top',limitBottomOffset:-4,pathControl:'continuous',areaMode:'dxf-profile'};
const profile={...base,operation:'profile2d',silhouetteSide:'inside',dxfProfileIds:[circle],
 profileWidth:0,profileRampAngle:3,profilePassMode:'multiple',profileTabs:false};
const trace={...base,operation:'trace',depth:3,dxfProfileIds:[0],limitBottomRef:'stock-bottom',limitBottomOffset:0};
const lines={...profile,areaMode:'model-lines',profileLineSide:'left',profileLines:[drawingContourLines(plate.dxf)[0]],dxfProfileIds:undefined};
const point={r:2+3/Math.SQRT2,z:4-3/Math.SQRT2};
const pointRef={points,reference:'point',point};
const maxRef={points,reference:'max'};

test('Form mill · circle follows the selected reference on both sides, with unchanged tip depth',()=>{
 for(const [formProfile,radius] of [[{points,reference:'center'},0],[tool.formProfile,1],[pointRef,point.r],[maxRef,5]]){
  for(const sign of [-1,1]){
   const r=generate(plate,{...profile,formProfile,silhouetteSide:sign<0?'inside':'outside'});
   for(const [x,y] of r.paths.flat())assert.ok(Math.abs(Math.hypot(x-40,y-20)-(10+sign*radius))<.006);
   assert.deepEqual(r.profile2d.levels,[-1,-2,-3,-4]);
   assert.equal(r.paths.at(-1).at(-1)[2],-4);
  }
 }
 const shifted=generate(plate,{...profile,profileOffsetEnabled:true,profileOffset:.8,allowance:.2});
 assert.ok(shifted.paths.flat().every(([x,y])=>Math.abs(Math.hypot(x-40,y-20)-8)<.006));
});

test('Form mill · side compensation on lines, centerline trace and explicit raked entries',()=>{
 for(const [profileLineSide,sign] of [['left',1],['right',-1],['center',0]]){
  const r=generate(plate,{...lines,profileLineSide,formProfile:pointRef});
  assert.ok(r.paths.flat().every(pt=>Math.abs(pt[1]-sign*point.r)<=.000501));
  assert.equal(r.paths.at(-1).at(-1)[2],-4);
 }
 const center=generate(plate,{...trace,formProfile:maxRef,dxfProfileIds:[0,circle]});
 assert.equal(center.paths.length,4);
 assert.deepEqual(center.pathContinuations,[false,true,false,true]);
 assert.ok(center.paths[1].every(pt=>pt[1]===0&&pt[2]===-3));
 assert.ok(center.paths[3].every(([x,y,z])=>Math.abs(Math.hypot(x-40,y-20)-10)<.002&&z===-3));
});

test('Form mill · selected edge at stock top, stale lines and maximum envelope at adjacent edges',()=>{
 const box=normalize([0,-6].flatMap(z=>[[0,0,z,80,0,z,80,50,z],[0,0,z,80,50,z,0,50,z]]));
 const line={id:'mesh-1',a:[0,0,0],b:[80,0,0]};
 const edge=(l,s)=>generate(box,{...lines,profileLines:[l]},null,{profileLineSources:[s]});
 assert.ok(edge(line,line).paths.flat().every(pt=>pt[1]===1));
 const lower={...line,a:[0,0,-2],b:[80,0,-2]};
 assert.throws(()=>edge(lower,line),/linha selecionada/);
 assert.throws(()=>edge(lower,lower),/topo do bloco/);
 assert.throws(()=>generate(plate,{...profile,dxfProfileIds:[circle,nearby]}),/outra borda/);
 // A clamp clears the tip but intersects the cutting shoulder at the top.
 const clamp={id:'clamp',name:'Clamp',type:'cylinder',diameter:2,x:40,y:4.8,z:0,height:8,clearance:.1};
 assert.throws(()=>generate(plate,{...trace,depth:4},null,{fixtures:[clamp]}),/fixador|colisão/i);
});

test('Form mill · STEP circle retains exact compensated finishing arcs and rejects the lower rim',async()=>{
 const occt=await initializeOCCT();
 const bytes=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(bytes).buffer,translationMM)};
 const edges=modelContourLines(model,{source});
 const front=edges.find(l=>[l.a,l.b].every(q=>q[1]===0&&q[2]===0));
 assert.ok(front.id.startsWith('step-'));
 const assembled={...lines,profileLines:[front],profilePassMode:'single',profileLineSide:'center',
  marginX:0,marginY:0,formProfile:{...tool.formProfile,reference:'bearing',bearing:{position:'lower',diameter:2,height:1}}};
 const cut=generate(model,assembled,null,{profileLineSources:edges});
 assert.equal(cut.paths.length,1);
 assert.deepEqual(cut.paths[0].map(q=>q[0]),[-7,0,50,57]);
 assert.ok(cut.paths[0].every(q=>q[1]===-1.002&&q[2]===-4));
 assert.match(gcode(cut),/G54 G61/);
 const circles=stepProfilesForModel(source,model,model).filter(c=>c.circle);
 const params={...profile,areaMode:'cad-profile',dxfProfileIds:undefined,cadProfile:circles.find(c=>c.z===0)};
 assert.throws(()=>generate(model,{...params,formProfile:assembled.formProfile}),/linha reta aberta/);
 const r=generate(model,params);
 for(const [i,arcs] of r.pathArcs.entries()){
  assert.equal(arcs.length,r.pathRampEnds[i]?0:4);
  for(const arc of arcs)assert.ok(Math.abs(arc.radius-8.996)<1e-6);
 }
 assert.throws(()=>generate(model,{...params,cadProfile:circles.find(c=>c.z<0)}),/arestas horizontais/);
});

test('Form mill · no unverified depths, hidden extra passes, unsuitable operations or rotary setup',()=>{
 for(const change of [{limitBottomOffset:-5.1},{limitTopOffset:-1},{profileTabs:true},{profileWidth:1},
  {limitBottomRef:'spoilboard',limitBottomOffset:.1}])assert.throws(()=>generate(plate,{...profile,...change}),/perfil personalizado/);
 for(const params of [profile,lines])assert.throws(()=>generate(plate,{...params,limitBottomOffset:-3,formProfile:maxRef}),/ponto de compensação/);
 assert.throws(()=>generate(plate,{...profile,dxfProfileIds:[nearby],formProfile:maxRef}),/não cabe/);
 assert.throws(()=>generate(plate,{...trace,depth:5.1}),/corte útil/);
 for(const operation of ['face','contours2d','adaptive2d','adaptive3d','scallop','vcarve'])
  assert.throws(()=>generate(plate,{...profile,operation}),/incompatível/);
 for(const operation of ['parallel','zContour'])
  assert.throws(()=>generate(plate,{...profile,operation}),/perfil convexo/);
 assert.throws(()=>generate(plate,{...trace,rotaryAngle:0}),/incompatível/);
});

test('Form mill · portable project snapshots and NC moves match the simulated ramps and finishing passes',()=>{
 for(const [name,parameters] of [['Contorno',{...profile,formProfile:pointRef}],['Gravacao',trace]]){
  const {toolNumber}=tool;
  const original=generate(plate,parameters);
  const saved=serializeProject({name,modelName:'Moldura.dxf',originalModel:plate,rotation:[0,0,0],
   setup,draft:{parameters,toolNumber},operations:[{id:1,name,toolNumber,parameters}],tools:[]});
  const restored=parseProject(saved),after=generate(restored.originalModel,restored.operations[0].parameters);
  assert.deepEqual(after.p.formProfile,parameters.formProfile);
  assert.equal(toolSignature(after.p),toolSignature(parameters));
  assert.deepEqual(after.paths,original.paths);
  const {segments}=motionPlan(after);
  for(const post of postProcessors){
   const nc=gcode(after,{postProcessor:post.id,language:'en'});
   const {moves}=ncMotionRecords(nc.split('\n'));
   assert.equal(moves.length,segments.length,post.id);
   for(const [i,[,x,y,z]] of moves.entries()){
    const dest=fromWork([x,y,z],after.origin);
    assert.ok(dest.every((v,k)=>Math.abs(v-segments[i].b[k])<=.000501),post.id+' #'+i);
    if(i&&z<0&&z<moves[i-1][3])assert.ok(x!==moves[i-1][1]||y!==moves[i-1][2],'no vertical plunge in stock');
   }
  }
  if(process.env.FORM_MILL_DEMOS)writeFileSync(process.env.FORM_MILL_DEMOS+'/Perfil-'+name+'.ofcam',saved);
 }
});
