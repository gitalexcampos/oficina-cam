import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {rotateModel} from '../../../src/cam/engine.js';
import {svgCircleData,svgTransform} from '../../../src/importers/svg-curves.js';
import {dxfPaths,dxfStockModel,readDXF,prepareDXFDrawing} from '../../../src/importers/dxf.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {chamferEdges} from '../../../src/cam/2d/chamfer-geometry.js';
import {generateChamfer} from '../../../src/cam/2d/chamfer.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';

const context={origin:{position:[0,0,0]},limits:{top:0,bottom:-5}};
const base={operation:'chamfer',tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:2.9,reach:20,feed:500,plunge:180,rpm:12000,
 top:0,safe:5,meshTolerance:.01,allowance:0,millDirection:'climb',areaMode:'silhouette',silhouetteSide:'outside',
 chamferMode:'sharp',chamferWidth:.6,chamferDimension:'width',chamferTipOffset:.2,chamferPasses:1,blankConfirmed:true};
function plan(model,parameters={},ctx=context){
 const p={...base,...parameters};
 return generateChamfer(model,p,ctx,chamferEdges(model,p,ctx));
}
const panel={size:[50,40,8],triangles:[[0,0,0,50,0,0,50,40,0],[0,0,0,50,40,0,0,40,0]]};

test('STL requires the whole projected rim to be exposed at the selected height',()=>{
 const contour=plan(panel);
 assert.equal(contour.chamfer.edges.length,1);
 assert.ok(contour.chamfer.edges[0].closed);
 assert.deepEqual(plan(panel,{areaMode:'faces',areaFaces:[0,1]}).paths,contour.paths);
 assert.throws(()=>plan(panel,{areaMode:'faces',areaFaces:[0]}),/borda horizontal/);
 assert.throws(()=>plan(panel,{silhouetteSide:'inside'}),/Sem folga/);
 assert.throws(()=>plan({...panel,triangles:[...panel.triangles,[0,0,-2,55,0,-2,50,40,-2]]}),/borda horizontal/);
});

test('model lines are rechecked against current endpoints and stock-side access',()=>{
 const edge=modelContourLines(panel).find(({a,b})=>a[1]===0&&b[1]===0);
 const job={profileLineSources:[edge]},ctx={...context,job};
 const p={areaMode:'model-lines',profileLines:[edge],profileLineSide:'right'};
 assert.equal(plan(panel,p,ctx).chamfer.edges[0].closed,false);
 assert.throws(()=>plan(panel,{...p,profileLineSide:'left'},ctx),/Sem folga/);
 assert.throws(()=>plan(panel,p),/linha selecionada/);
 assert.throws(()=>plan(panel,{...p,profileLines:[{...edge,b:[20,0,0]}]},ctx),/linha selecionada/);
});

test('DXF supports separate open strokes, arc segments, circles and mixed selections',()=>{
 const doc=readDXF([0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',
  0,'CIRCLE',10,20,20,20,40,4,0,'LINE',10,0,20,0,11,5,21,0,0,'ARC',10,5,20,5,40,5,50,270,51,360,
  0,'ENDSEC',0,'EOF',''].join('\n'));
 const model=dxfStockModel(prepareDXFDrawing(doc,{name:'test.dxf',unit:'mm',thickness:6}));
 const [circle,stroke]=dxfPaths(model.dxf);
 const p={areaMode:'dxf-profile',silhouetteSide:'inside',profileLineSide:'left',dxfProfileIds:[circle.id,stroke.id]};
 const edges=plan(model,p).chamfer.edges;
 assert.equal(edges[0].circle.radius,4);assert.equal(edges[1].closed,false);
 assert.ok(edges[1].points.length>4);
 assert.equal(chamferEdges(model,{...p,dxfProfileIds:['s1']})[0].points.length,2);
 assert.throws(()=>chamferEdges(model,{...p,dxfProfileIds:[stroke.id,'s2']}),/sem ramificações/);
 assert.throws(()=>chamferEdges(model,{...p,dxfProfileIds:[stroke.id,stroke.id]}),/distintos/);
});

test('STEP circles and straight lines stay in the rotated setup, not the original CAD frame',async()=>{
 const occt=await initializeOCCT();
 const file=fs.readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const {model:original,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'test',name:'hole.step',format:'step',lastModified:0,size:file.byteLength,step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const rotated=rotateModel(original,[0,0,90]);
 const profiles=stepProfilesForModel(source,original,rotated);
 const circle=profiles.find(profile=>profile.circle&&Math.abs(profile.z)<.0001);
 const p={areaMode:'cad-profile',cadProfile:circle,silhouetteSide:'inside',profileOffsetEnabled:true,profileOffset:3};
 const result=plan(rotated,p);
 assert.deepEqual(result.chamfer.edges[0].circle,circle.circle);
 assert.deepEqual(circle.circle.center,[23,27]);
 const moved={...circle,points:circle.points.map(([x,y])=>[x+1,y]),circle:{center:[24,27],radius:10}};
 assert.throws(()=>plan(rotated,{...p,cadProfile:moved}),/borda horizontal/);
 const line=modelContourLines(rotated,{source,original}).find(({a,b})=>Math.abs(a[1])<1e-5&&Math.abs(b[1])<1e-5&&Math.abs(a[2])<1e-5);
 const params={areaMode:'model-lines',profileLines:[line],profileLineSide:'right'};
 const row=plan(rotated,params,{...context,job:{profileLineSources:[line]}}).chamfer.edges[0];
 assert.deepEqual(row.points,[line.a.slice(0,2),line.b.slice(0,2)]);
 assert.throws(()=>plan(rotated,{...p,cadProfile:{...circle,z:-1}}),/horizontais/);
 assert.throws(()=>plan(rotated,{...p,cadProfile:{...circle,circle:{...circle.circle,radius:2}}}),/arestas válidas/);
});

test('SVG circle survives rotation and reflection without converting its segments to a polygon',()=>{
 const {edges}=svgCircleData(10,8,4,svgTransform('translate(22 20) rotate(90) scale(-1 1)'));
 const vectorPaths=[{first:0,count:2,closed:true,group:0,rule:'nonzero'}];
 const dxf={sourceFormat:'svg',segments:edges,vectorPaths};
 const result=plan({size:[50,50,8],triangles:[],dxf},{areaMode:'dxf-profile',silhouetteSide:'inside',dxfProfileIds:[0]});
 assert.deepEqual(result.chamfer.edges[0].circle,{center:[14,10],radius:4});
});

function pocket(depth=3,islandX=13){
 const triangles=[],loop=(lo,hi,z)=>[[lo,lo,z],[hi,lo,z],[hi,hi,z],[lo,hi,z]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 function bridge(a,b){
  for(let i=0;i<4;i++){
   const j=(i+1)%4;quad(a[i],a[j],b[j],b[i]);
  }
 }
 const outer=loop(0,32,0),bottom=loop(0,32,-6),mouth=loop(4,28,0),floor=loop(4,28,-depth);
 const island=[ [islandX,12,0],[islandX+4,12,0],[islandX+4,17,0],[islandX,17,0] ];
 const base=island.map(([x,y])=>[x,y,-depth]);
 bridge(outer,bottom);quad(...bottom);bridge(outer,mouth);bridge(mouth,floor);bridge(floor,base);bridge(base,island);quad(...island);
 return {size:[32,32,6],triangles};
}

test('a cavity selects its outer lip only, rejects a shallow floor or a neighboring unselected island',()=>{
 for(const [depth,x,ok] of [[3,13,true],[.6,13,false],[3,5.05,false]]){
  const model=pocket(depth,x);
  const cavity=detectCavity(model,{x:9,y:8});
  assert.equal(cavity.loops.length,2);
  const p={areaMode:'cavity',areaCavities:[cavity],silhouetteSide:'inside'};
  if(ok)assert.equal(plan(model,p).chamfer.edges.length,1);
  else assert.throws(()=>plan(model,p),/Sem folga/);
  assert.throws(()=>plan(model,{...p,areaCavities:[{...cavity,clippedToModelBounds:true}]}),/borda horizontal/);
 }
});

test('modeled 60° circular STEP bevel accepts the matching flank and blocks a steeper cut',async()=>{
 const occt=await initializeOCCT();
 const file=fs.readFileSync(new URL('../../fixtures/z-contour-cone.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'cone',format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const cadProfile=stepProfilesForModel(source,model,model).find(q=>Math.abs(q.circle?.radius-12)<.001);
 const p={areaMode:'cad-profile',cadProfile,silhouetteSide:'inside',chamferMode:'existing',vAngle:60,flute:5.1};
 assert.equal(plan(model,p).chamfer.edges.length,1);
 assert.throws(()=>plan(model,{...p,vAngle:45,flute:7.1}),/Sem folga/);
});

test('automatic sides keep the pocket, island and perimeter separate, even in a shuffled selection',()=>{
 const model=pocket(),top=modelContourLines(model).filter(e=>!e.a[2]);
 assert.equal(top.length,12);
 const profileLines=top.filter((_,i)=>i%2).concat(top.filter((_,i)=>!(i%2)));
 const p={areaMode:'model-lines',chamferAutoSide:true,chamferAutoChain:true,profileLines};
 const result=plan(model,p,{...context,job:{profileLineSources:top}});
 assert.equal(result.chamfer.edges.length,3);
 for(const edge of result.chamfer.edges){
  const minX=Math.min(...edge.points.map(q=>q[0]));
  assert.equal(edge.side,minX===4?'inside':'outside');
  assert.equal(edge.members.length,4);
 }
 const cavity=detectCavity(model,{x:9,y:8});
 const mouth=plan(model,{...p,areaMode:'cavity',areaCavities:[cavity]});
 assert.equal(mouth.chamfer.edges.length,1);
 assert.equal(mouth.chamfer.edges[0].side,'inside');
 const blocked=pocket(.6),opening=detectCavity(blocked,{x:9,y:8});
 assert.throws(()=>plan(blocked,{...p,areaMode:'cavity',areaCavities:[opening]}),/Sem folga/);
});

test('a tangent STEP fillet does not have clearance for a sharp-edge chamfer',async()=>{
 const occt=await initializeOCCT();
 const file=fs.readFileSync(new URL('../../fixtures/adaptive-rounded-island.step',import.meta.url));
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const cadProfiles=stepProfilesForModel(source,model,model).filter(c=>Math.abs(c.z)<1e-7);
 const p={areaMode:'cad-profile',cadProfiles,chamferAutoSide:true,chamferAutoChain:true};
 assert.equal(chamferEdges(model,p,context)[0].side,'outside');
 assert.throws(()=>plan(model,p),/Sem folga/);
});
