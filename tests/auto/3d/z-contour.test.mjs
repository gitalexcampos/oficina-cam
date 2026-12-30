import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import initializeOCCT from 'occt-import-js';
import {generate,gcode,parseSTL,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {exportBinarySTL} from '../../../src/importers/stl-export.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {wallCandidate} from '../../../src/ui/wall-preview.js';
import {zContourHighlight,zContourHighlightView} from '../../../src/cam/3d/z-contour.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {cadFaceIdAt,cadFaceSelection} from '../../../src/geometry/selection-geometry.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {motionPlan,Simulation,simulationTimingSummary} from '../../../src/simulation/simulation.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';

function zContourTestPocket(){
 const triangles=[];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const ring=(lo,hi,z)=>[[lo,lo,z],[hi,lo,z],[hi,hi,z],[lo,hi,z]];
 const join=(a,b)=>a.forEach((vertex,i)=>quad(vertex,a[(i+1)%4],b[(i+1)%4],b[i]));
 join(ring(0,40,0),ring(0,40,-8));
 join(ring(0,40,0),ring(5,35,0));
 join(ring(5,35,0),ring(5,35,-4));
 join(ring(5,35,-4),ring(5.25,34.75,-4.65));
 join(ring(5.25,34.75,-4.65),ring(5.85,34.15,-5.15));
 join(ring(5.85,34.15,-5.15),ring(7,33,-5.4));
 join(ring(7,33,-5.4),ring(17,23,-5.4));
 join(ring(17,23,-5.4),ring(17,23,0));
 quad(...ring(17,23,0));quad(...ring(0,40,-8).reverse());
 return parseSTL(exportBinarySTL({triangles}));
}
const zContourTestParameters={operation:'zContour',tool:'ball',diameter:2,flute:12,reach:26,step:.5,depth:.5,
 feed:800,plunge:150,rpm:15000,safe:4,top:0,marginX:0,marginY:0,direction:'x',originRef:'model',originZ:'model-top',
 resolution:.25,meshTolerance:.1,meshMode:'adaptive',pathControl:'continuous',allowance:.05,zPrecleared:true,
 limitTopRef:'custom',limitTopOffset:-1.25,limitBottomRef:'custom',limitBottomOffset:-4.95};

const mesh=zContourTestPocket(),cavity=detectCavity(mesh,{x:12,y:12});
assert.equal(cavity.loops.length,2);
const parameters={...zContourTestParameters,areaMode:'cavity',areaCavities:[cavity]};
const limits=resolveMachiningLimits(mesh.size,parameters),highlight=zContourHighlight(mesh,parameters,limits);
assert.ok(highlight.size>0);
assert.ok(![...highlight].some(i=>i<8),'external walls and stock top are excluded');
const shallowFilter=zContourHighlight(mesh,{...parameters,zSlopeMin:45,zSlopeMax:75},limits);
assert.ok(shallowFilter.size>0&&shallowFilter.size<highlight.size);
const result=generate(mesh,parameters);
assert.ok(result.zContour.layers.length>3);
assert.ok(result.zContour.layers.slice(1).every((z,i)=>result.zContour.layers[i]-z<=parameters.depth+.00001));
assert.ok(result.paths.every(row=>row.every(point=>point[2]===row[0][2])));
assert.ok(result.paths.some(row=>JSON.stringify(row[0])!==JSON.stringify(row.at(-1))));
assert.ok(result.paths.flat().every(([x,y])=>x>5&&x<35&&y>5&&y<35&&!(x>=17&&x<=23&&y>=17&&y<=23)));
const moves=motionPlan(result).segments;
assert.ok(moves.filter(m=>m.kind==='rapid'&&(m.a[0]!==m.b[0]||m.a[1]!==m.b[1])).every(m=>m.a[2]>=parameters.safe&&m.b[2]>=parameters.safe));
for(const {a,b} of moves.filter(move=>move.kind==='cut')){
 const count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05));
 for(let i=0;i<=count;i++){
  const x=a[0]+(b[0]-a[0])*i/count,y=a[1]+(b[1]-a[1])*i/count;
  const wall=Math.min(x-5,35-x,y-5,35-y);
  const island=Math.hypot(Math.max(17-x,x-23,0),Math.max(17-y,y-23,0));
  assert.ok(Math.min(wall,island)>=1.05-.001);
 }
}
const nc=gcode(result,{postProcessor:'mach3'});
assert.match(nc,/G54 G64/);
assert.deepEqual(ncMotionRecords(nc.split('\n')).moves.map(move=>move.slice(0,4)),moves.map(move=>[
 move.kind==='rapid'?'G0':'G1',...move.b.map((value,i)=>Number((value-result.origin.position[i]).toFixed(3)))
]));
const simulation=new Simulation(result);
assert.ok(simulation.advance(simulation.plan.duration,100000,Infinity)&&simulation.stock.removed>0);
assert.throws(()=>generate(mesh,{...parameters,zPrecleared:false}),/aba Geometria.*Região já desbastada/);
assert.throws(()=>generate(mesh,{...parameters,tool:'flat'}),/fresa esférica/);
assert.throws(()=>generate(mesh,{...parameters,areaMode:'stock',areaCavities:[]}),/cavidade|delimite/);
assert.throws(()=>generate(mesh,{...parameters,areaMode:'faces',areaFaces:[8]}),/faces STEP/);
assert.throws(()=>generate(mesh,{...parameters,areaCavities:[{...cavity,clippedToModelBounds:true}]}),/Delimite uma região/);
assert.throws(()=>generate(mesh,parameters,undefined,{fixtures:[{id:'box-1',name:'Clamp',type:'box',x:6.5,y:12,z:-1,width:3,depth:4,height:2}]}),/fixador/i);
assert.throws(()=>generate(mesh,{...parameters,limitTopOffset:-4,flute:3,shankDiameter:32}),/Nenhum contorno/);
assert.throws(()=>generate(mesh,{...parameters,limitTopOffset:-4,flute:3,reach:3},undefined,{machine:{holderDiameter:32,holderLength:15}}),/Nenhum contorno/);
const widerShank=generate(mesh,{...parameters,flute:3,shankDiameter:32});
assert.ok(widerShank.zContour.checkedShank&&widerShank.zContour.layers.length<result.zContour.layers.length);
const rect=generate(mesh,{...parameters,areaMode:'stock',areaCavities:[],zRegion:[[4,4],[14,36]]});
assert.ok(rect.paths.flat().every(([x])=>x<14));
const rectPreview=zContourHighlightView(mesh,rect.p,limits);
assert.ok([...rectPreview.indices].every(i=>rectPreview.model.triangles[i].every((value,j)=>j%3!==0||value<=14)));
const rotated=rotateOperationRegions(mesh,mesh,rect.p);
assert.ok(rotated.needsAreaReview&&!rotated.parameters.zRegion&&!rotated.parameters.zPrecleared);
const state={name:'Z wall',modelName:'pocket.stl',originalModel:mesh,rotation:[0,0,0],setup:{},draft:{parameters,toolNumber:2},
 operations:[{id:1,name:'Z wall',toolNumber:2,parameters}],tools:[]};
const open=parseProject(serializeProject(state));
assert.ok(open.operations[0].parameters.zPrecleared);
assert.deepEqual(generate(open.originalModel,open.operations[0].parameters).paths,result.paths);

const occt=await initializeOCCT(),fixture=new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url);
const configured=process.env.Z_CONTOUR_STEP_FIXTURE;
const file=configured??fixture;
if(!fs.existsSync(file))throw Error('Missing STEP fixture: '+file);
const bytes=Uint8Array.from(fs.readFileSync(file));
const {model:cad,translationMM}=convertCADMesh(occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}),{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
const source={name:'wall.step',format:'step',key:'z-wall-test',size:bytes.length,lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
const face=cad.cadFaceRanges.find(range=>cadFaceSelection(cad,[range.id]).zeroAreaIds.length&&
 cad.triangles[range.first].some((v,i)=>i%3===2&&v<-.01));
assert.ok(face);
const cadParameters={...zContourTestParameters,tool:'ball',meshTolerance:.15,areaMode:'faces',cadFaces:[face.id],limitBottomOffset:-Math.min(cad.size[2]-.1,5)};
const cadState={...state,modelName:'wall.step',originalModel:cad,source,draft:{parameters:cadParameters,toolNumber:2},
 operations:[{id:2,name:'CAD wall',toolNumber:2,parameters:cadParameters}]};
const opened=parseProject(serializeProject(cadState));
assert.deepEqual(opened.operations[0].parameters.cadFaces,[face.id]);
assert.ok(generate(opened.originalModel,opened.operations[0].parameters).paths.length);
if(!configured){
 const curved=cad.cadFaceRanges.reduce((a,b)=>a.last-a.first>=b.last-b.first?a:b);
 const rounded=generate(cad,{...cadParameters,cadFaces:[curved.id]});
 assert.ok(rounded.zContour.cadPatches>100,'the offset uses the original curved face membership');
 assert.ok(rounded.paths.length<=rounded.zContour.layers.length+2,'a wall stays nearly continuous at each fixed Z');
 assert.equal(rounded.zContour.rejected,0);
}

const undercutBytes=fs.readFileSync(new URL('../../fixtures/z-contour-undercut.step',import.meta.url));
const {model:undercutCAD}=convertCADMesh(occt.ReadStepFile(undercutBytes,{
 linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25
}),{cadTessellationToleranceMM:.05});
const wallFaces=undercutCAD.cadFaceRanges;
const tilted=wallFaces.find(range=>{
 const t=undercutCAD.triangles[range.first],xs=[t[0],t[3],t[6]],zs=[t[2],t[5],t[8]];
 return Math.min(...xs)===6&&Math.max(...zs)===0&&Math.min(...zs)===-6;
});
const straight=wallFaces.find(range=>{
 const t=undercutCAD.triangles[range.first];
 return [t[0],t[3],t[6]].every(x=>x===20)&&Math.min(t[2],t[5],t[8])===-6;
});
assert.ok(tilted&&straight);
const angledTriangle=undercutCAD.triangles[tilted.first];
const wallAngle=90+Math.atan((Math.max(angledTriangle[0],angledTriangle[3],angledTriangle[6])-6)/6)*180/Math.PI;
assert.ok(Math.abs(wallAngle-110)<1e-6);
assert.throws(()=>generate(undercutCAD,{...cadParameters,cadFaces:[tilted.id]}),/reentrantes inacessíveis/);
const accessibleOnly=generate(undercutCAD,{...cadParameters,cadFaces:[straight.id]});
const mixedWalls=generate(undercutCAD,{...cadParameters,cadFaces:[straight.id,tilted.id]});
assert.ok(mixedWalls.zContour.undercuts>0);
assert.equal(mixedWalls.paths.length,mixedWalls.zContour.layers.length);
assert.deepEqual(mixedWalls.paths,accessibleOnly.paths,'adding a reentrant wall must preserve the accessible path exactly');
const exportedWalls=ncMotionRecords(gcode(mixedWalls,{postProcessor:'mach3'}).split('\n'));
assert.ok(exportedWalls.moves.filter(([mode])=>mode==='G1').every(([,x])=>x>18&&x<20));
const undercutSTL=parseSTL(exportBinarySTL(undercutCAD));
const stlWall={...zContourTestParameters,areaMode:'stock'};
assert.throws(()=>generate(undercutSTL,{...stlWall,zRegion:[[5.4,2],[14,18]]}),/Nenhum contorno pôde ser certificado/);
const stlVertical=generate(undercutSTL,{...stlWall,zRegion:[[15,2],[22,18]]});
assert.equal(stlVertical.paths.length,stlVertical.zContour.layers.length);
console.log('110° wall: blocked in STEP and STL. The 90° control wall gives '+mixedWalls.paths.length+' STEP chains.');

const slope=1/Math.sqrt(3),lip=8-6*slope;
const troughProfile=[[0,-8],[25,-8],[25,0],[20,0],[20,-6],[8,-6],[lip,0],[0,0]];
const troughTriangles=[];
const addQuad=(a,b,c,d)=>troughTriangles.push([...a,...b,...c],[...a,...c,...d]);
const atY=([x,z],y)=>[x,y,z];
for(let i=0;i<troughProfile.length;i++){
 const a=troughProfile[i],b=troughProfile[(i+1)%troughProfile.length];
 addQuad(atY(a,0),atY(a,20),atY(b,20),atY(b,0));
}
for(const y of [0,20])for(const cap of [[[0,-8],[25,-8],[25,-6],[0,-6]],[[0,-6],[8,-6],[lip,0],[0,0]],[[20,-6],[25,-6],[25,0],[20,0]]]){
 const points=(y?cap.slice().reverse():cap).map(point=>atY(point,y));
 addQuad(...points);
}
const trough=parseSTL(exportBinarySTL({triangles:troughTriangles}));
const wall=generate(trough,{...zContourTestParameters,areaMode:'stock',zRegion:[[2,2],[13,18]],
 limitTopOffset:-.75,limitBottomOffset:-5.75});
assert.equal(wall.paths.length,11);
assert.equal(wall.paths.length,wall.zContour.layers.length);
assert.ok(wall.paths.every(row=>Math.abs(row.at(-1)[1]-row[0][1])>13.8));
for(const row of wall.paths)for(const [x,,z] of row)
 assert.ok(Math.abs(x-(lip-(z+1)*slope+1.058/Math.sin(Math.PI/3)))<.002);
assert.throws(()=>generate(trough,{...wall.p,zSlopeMin:65}),/intervalo de inclinação/);

const coneFixture=new URL('../../fixtures/z-contour-cone.step',import.meta.url);
const coneBytes=Uint8Array.from(fs.readFileSync(coneFixture));
const {model:cone,translationMM:coneTranslation}=convertCADMesh(occt.ReadStepFile(coneBytes,{
 linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:.05,angularDeflection:.25
}),{cadTessellationToleranceMM:.05});
const coneFace=cone.cadFaceRanges.find(({first,last})=>{
 const ts=cone.triangles.slice(first,last+1),heights=ts.flatMap(t=>[t[2],t[5],t[8]]);
 return Math.min(...heights)===-8&&Math.max(...heights)===0;
});
assert.ok(coneFace);
const coneParameters={...cadParameters,cadFaces:[coneFace.id],limitTopOffset:-.75,limitBottomOffset:-7.75};
const coneResult=generate(cone,coneParameters),center=coneTranslation.slice(0,2);
assert.equal(coneResult.paths.length,15);
assert.ok(coneResult.paths.every(row=>row[0].join()===row.at(-1).join()));
assert.equal(coneResult.zContour.rejected,0);
assert.throws(()=>generate(cone,{...coneParameters,zSlopeMax:55}),/intervalo de inclinação/);
const coneSTL=parseSTL(exportBinarySTL(cone));
const coneCavity=detectCavity(coneSTL,{x:center[0],y:center[1]});
const coneMeshResult=generate(coneSTL,{...coneParameters,cadFaces:undefined,areaMode:'cavity',areaCavities:[coneCavity]});
assert.deepEqual(coneMeshResult.zContour.layers,coneResult.zContour.layers);
function auditCone(result){
 const nc=gcode(result,{postProcessor:'mach3'}),records=ncMotionRecords(nc.split('\n'));
 assert.match(nc,/G54 G64/);
 assert.deepEqual(records.moves.map(move=>move.slice(0,4)),motionPlan(result).segments.map(({kind,b})=>[
  kind==='rapid'?'G0':'G1',...b
 ]));
 let clearance=Infinity;
 for(const [mode,x,y,z] of records.moves)if(mode==='G1'){
  // The cone opens upward, and radial distance along a straight move is
  // convex. At fixed Z the greater radius of the two endpoints is limiting.
  const distance=(12+(z+1)*slope-Math.hypot(x-center[0],y-center[1]))*Math.sin(Math.PI/3);
  clearance=Math.min(clearance,distance-1,z+8);
 }
 assert.ok(clearance>result.p.allowance-.004);
 const sim=new Simulation(result);
 assert.ok(sim.advance(sim.plan.duration,100000,Infinity)&&sim.stock.removed>0);
 return {layers:result.zContour.layers.length,chains:result.paths.length,clearance,
  rejected:result.zContour.rejected,duration:simulationTimingSummary(result,defaultMachineProfile()).duration};
}
console.log('60° wall:',{chains:wall.paths.length,layers:wall.zContour.layers.length,duration:simulationTimingSummary(wall,defaultMachineProfile()).duration});
console.log('60° conical cavity:',{step:auditCone(coneResult),stl:auditCone(coneMeshResult)});
const coneSource={...source,name:'Cavidade-Conica-60.step',size:coneBytes.length,step:encodeSTEPSource(coneBytes.buffer,coneTranslation)};
const sampleProject={...state,name:'Cavidade cônica 60°',modelName:coneSource.name,source:coneSource,originalModel:cone,
 draft:{parameters:coneParameters,toolNumber:2},operations:[{id:1,name:'Acabamento da parede cônica',toolNumber:2,parameters:coneParameters}]};
const savedCone=serializeProject(sampleProject),openedCone=parseProject(savedCone);
assert.deepEqual(generate(openedCone.originalModel,openedCone.operations[0].parameters).paths,coneResult.paths);

const app=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
const first=app.indexOf('function pickMappedCADFace('),last=app.indexOf('function pickParallelCADFace(',first);
const context=vm.createContext({model:cad,wallCandidate,readParameters:()=>cadParameters,
 currentLimits:()=>resolveMachiningLimits(cad.size,cadParameters),cadSelectedIds:[face.id],cadFaceIdAt,cadFaceSelection,parallelCADSelection:null,
 selectedFaces:new Set(),draftNeedsAreaReview:false,operation:'zContour',invalidate(){},status(){}});
vm.runInContext(app.slice(first,last),context);
context.pickMappedCADFace({index:face.first});
assert.equal(context.cadSelectedIds.length,0);
context.pickMappedCADFace({index:face.first});
assert.equal(context.cadSelectedIds[0],face.id);

if(process.env.Z_CONTOUR_VISUAL_JSON){
 const output=path.resolve(process.env.Z_CONTOUR_VISUAL_JSON);
 fs.writeFileSync(output,JSON.stringify({mesh,cavity,paths:result.paths,highlight:[...highlight],levels:result.zContour.layers}));
 fs.writeFileSync(path.join(path.dirname(output),'Bolsao-Contorno-Z.ofcam'),serializeProject(state));
 fs.writeFileSync(path.join(path.dirname(output),'Cavidade-Conica-60.ofcam'),savedCone);
 fs.writeFileSync(path.join(path.dirname(output),'cone-60.json'),JSON.stringify({
  mesh:cone,paths:coneResult.paths,levels:coneResult.zContour.layers,highlight:[...zContourHighlight(cone,coneParameters,coneResult.limits)]
 }));
}
console.log('Z contour: STL cavity and XY region, slopes, openings, STEP selection, edit, project and Mach3 passed.');
