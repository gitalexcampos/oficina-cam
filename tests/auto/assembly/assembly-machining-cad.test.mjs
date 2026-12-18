import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {stepProfilesForModel,stepHolesForModel,stepPocketFloorAt,stepPocketFloorsForModel,stepParallelFacesForModel,stepParallelJob} from '../../../src/importers/step-profiles.js';
import {adaptive2DSTEPFootprint} from '../../../src/cam/adaptive/adaptive-2d-cad.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {cadFaceSelection} from '../../../src/geometry/selection-geometry.js';
import {gcode,generate} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';

const occt=await initializeOCCT();
function loadSTEP(name){
 const file=readFileSync(new URL('../../fixtures/'+name,import.meta.url));
 const raw=occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={name,format:'step',size:file.length,key:name,lastModified:0,step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 return {model,source};
}
const plate=loadSTEP('closed-profile-hole.step'),island=loadSTEP('adaptive-rounded-island.step');

// Build the *worker* payload independently of the app's CAD adapter.
// The first two instances share a STEP source. The third is mesh-only.
function mixed(model){
 const [w,d,h]=model.size,triangles=[],assemblyParts=[],cadFaceRanges=[];
 for(const [i,[dx,dy]] of [[0,0],[w+8,0],[0,d+8]].entries()){
  const step=i!==2,id='i'+(i+1),start=triangles.length;
  assemblyParts.push({id,name:id,sourceId:step?'step':'stl',start,count:model.triangles.length,
   min:[dx,dy,-h],max:[dx+w,dy+d,0],step});
  if(step)for(const r of model.cadFaceRanges)cadFaceRanges.push({id:id+':'+r.id,first:start+r.first,last:start+r.last});
  for(const row of model.triangles)triangles.push(row.map((v,j)=>v+[dx,dy,0][j%3]));
 }
 return {size:[w*2+8,d*2+8,h],triangles,assemblyParts,cadFaceRanges,cadTessellationToleranceMM:CAD_TOLERANCE_MM};
}
const base={operation:'profile2d',areaMode:'cad-profile',assemblyIds:['i1','i2'],tool:'flat',
 diameter:4,flute:15,reach:40,shankDiameter:4,step:1.6,resolution:.45,depth:3,feed:1800,plunge:300,rpm:15000,
 marginX:0,marginY:0,top:0,direction:'x',safe:5,allowance:0,meshMode:'adaptive',meshTolerance:.125,
 originRef:'stock',originPoint:4,originZ:'stock-top',originAxis:'y+',limitBottomRef:'model-bottom'};
const scene=mixed(plate.model);
const circle=stepProfilesForModel(plate.source,plate.model,plate.model).find(p=>p.circle&&p.z===0);
const repeats=['i1','i2'].map((id,i)=>({...circle,matchKey:id+':'+circle.matchKey,
 points:circle.points.map(([x,y])=>[x+i*58,y]),circle:{center:[27+i*58,17],radius:circle.circle.radius}}));
const params={...base,cadProfiles:repeats,silhouetteSide:'inside'};
const profiles=generate(scene,params);
assert.deepEqual(profiles.p.cadProfiles,repeats);
assert.equal(profiles.p.cadProfile,undefined);
assert.equal(profiles.profile2d.targetCircles.length,2);
assert.equal(profiles.profile2d.cutLoops,2*profiles.profile2d.layers);
assert.match(gcode(profiles),/\bG0?[23]\s/);
for(const center of [[27,17],[85,17]]){
 assert([...simulationMotionSegments(profiles)].some(s=>s.arc&&Math.abs(Math.hypot(s.b[0]-center[0],s.b[1]-center[1])-8)<.01));
}
assert.throws(()=>generate(scene,{...params,assemblyIds:['i1']}),/assembly\.wrongArea/);
assert.throws(()=>generate(scene,{...params,cadProfiles:[{...repeats[1],matchKey:repeats[0].matchKey}]}),/assembly\.wrongArea/);
assert.throws(()=>generate(scene,{...params,assemblyIds:['i3'],cadProfiles:[{...circle,matchKey:'i3:'+circle.matchKey}]}),/assembly\.cadUnavailable/);
const [hole]=stepHolesForModel(plate.source,plate.model,plate.model);
const drillHoles=repeats.map(({circle,matchKey})=>drillHoleFromProfile('step',{...hole,circle,matchKey}));
const drill={...base,operation:'drill',tool:'drill',areaMode:'stock',drillHoles,
 drillAngle:118,drillCycle:'simple',drillRetract:2};
const drilling=generate(scene,drill);
assert.deepEqual(drilling.paths.map(row=>row.at(-1)),[[27,17,-8],[85,17,-8]]);
assert.match(gcode(drilling),/Z-8\b/);
assert.throws(()=>generate(scene,{...drill,assemblyIds:['i1']}),/assembly\.wrongArea/);

const pocketModel=mixed(island.model),source=island.source,model=island.model;
const rawFloor=stepPocketFloorAt(stepPocketFloorsForModel(source,model,model),model,[10,10]);
const floor={...rawFloor,matchKey:'i1:'+rawFloor.matchKey};
const obstacleTriangles=adaptive2DSTEPFootprint(source,model,model,floor.planeZ).triangles;
const pocket={...base,assemblyIds:['i1','i2'],operation:'contours2d',areaMode:'cad-pocket',cadPocket:floor,
 allowance:.4,contourMultiLayer:true};
const offsets=generate(pocketModel,pocket);
assert.equal(offsets.contours.targetZ,-9.6);
const adaptive={...pocket,operation:'adaptive2d'};
assert.throws(()=>generate(pocketModel,adaptive),/assembly\.cadUnavailable/);
assert.throws(()=>generate(pocketModel,{...pocket,assemblyIds:['i2']}),/assembly\.wrongArea/);
const path=generate(pocketModel,adaptive,undefined,{adaptiveCAD:{floor,obstacleTriangles}});
assert.equal(path.adaptive2d.geometrySource,'step');
assert.deepEqual(path.adaptive2d.layers,[-3,-6,-9,-9.6]);
for(const r of [offsets,path]){
 for(const {a,b,kind} of simulationMotionSegments(r)){
  if(kind!=='cut')continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
  const t=d?Math.max(0,Math.min(1,((30-a[0])*dx+(23-a[1])*dy)/d)):0;
  assert(Math.hypot(a[0]+t*dx-30,a[1]+t*dy-23)>=16.398,'island and allowance protected');
  assert(b[0]<60&&b[1]<46,'only the part owning the selected floor can be cut');
 }
}
console.log('STEP assembly: exact profile arcs, drilling, selected 2D floor with protected island.');

const floorRange=pocketModel.cadFaceRanges.find(({first,last})=>
 pocketModel.triangles.slice(first,last+1).every(t=>[2,5,8].every(i=>t[i]===-10)));
const selection={...base,operation:'parallel',tool:'ball',diameter:3,step:1,
 areaMode:'faces',areaFaces:[],cadFaces:[floorRange.id]};
const parallelCAD=stepParallelJob(source,model,model);
assert.throws(()=>generate(pocketModel,selection),/assembly\.cadUnavailable/);
assert.throws(()=>generate(pocketModel,{...selection,assemblyIds:['i2']}),/assembly\.wrongArea/);
assert.throws(()=>generate(pocketModel,{...selection,cadFaces:['i1:occt:stale']}),/assembly\.cadUnavailable/);
const finish=generate(pocketModel,selection,undefined,{parallelCAD});
assert(finish.area.cad);
assert(parallelCAD.planarFacets.length>0&&parallelCAD.contacts.length>0);
assert.equal(finish.mesh.geometry.cad.planarFacets,parallelCAD.planarFacets.length);
assert.equal(finish.mesh.geometry.cad.curvedSurfaces,parallelCAD.contacts.length);
assert(finish.paths.every(row=>row.every(([x,y])=>x<60&&y<46)));
const rough={...selection,operation:'adaptive3d',tool:'flat',adaptiveLoad:1.2,
 adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const roughResult=generate(pocketModel,rough);
assert(roughResult.paths.every(row=>row.every(([x,y])=>x<60&&y<46)));
const trimmed=stepParallelFacesForModel(source,model,model).find(f=>f.outline?.[0][0][2]===-10);
const trimJob=stepParallelJob(source,model,model,[trimmed.id]);
const preferred={...selection,cadParallelFaces:['i1:'+trimmed.id]};
delete preferred.cadFaces;
const trimResult=generate(pocketModel,preferred,undefined,{parallelCAD:trimJob});
assert(trimResult.area.cad);
assert.throws(()=>generate(pocketModel,preferred,undefined,{parallelCAD}),/assembly\.cadUnavailable/);
assert.throws(()=>generate(pocketModel,{...preferred,cadParallelFaces:['i2:'+trimmed.id]},undefined,{parallelCAD:trimJob}),/assembly\.wrongArea/);
const mesh={...base,operation:'adaptive2d',areaMode:'silhouette',silhouetteSide:'inside',assemblyIds:['i3'],
 limitBottomRef:'custom',limitBottomOffset:-3,allowance:.4};
assert.throws(()=>generate(pocketModel,{...mesh,assemblyIds:['i1']}),/assembly\.cadUnavailable/);
const triangles=adaptive2DSTEPFootprint(source,model,model).triangles;
const obstaclesAtDepth=adaptive2DSTEPFootprint(source,model,model,-3).triangles;

const meshPlan=generate(pocketModel,mesh,undefined,{adaptiveCAD:{triangles,obstacleTriangles:obstaclesAtDepth}});
assert.notEqual(meshPlan.adaptive2d.geometrySource,'step');
assert(meshPlan.paths.every(row=>row.every(([x,y])=>y>=54)));

const wall=scene.cadFaceRanges.find(r=>r.id.startsWith('i2:')&&r.last-r.first>80&&
 cadFaceSelection(scene,[r.id]).zeroAreaIds.length);
const zLevels=generate(scene,{...base,operation:'zContour',tool:'ball',diameter:2,step:.5,depth:.5,
 areaMode:'faces',cadFaces:[wall.id],zPrecleared:true,limitTopRef:'custom',limitTopOffset:-1.25,
 limitBottomRef:'custom',limitBottomOffset:-4.95,allowance:.05});
assert(zLevels.paths.length&&zLevels.paths.every(row=>row.every(([x,y])=>Math.hypot(x-85,y-17)<10)));
const scallop=generate(pocketModel,{...selection,operation:'scallop',scallopHeight:.09,zSlopeMin:0,zSlopeMax:45,zPrecleared:true});
assert(scallop.paths.length&&scallop.paths.every(row=>row.every(([x,y])=>x<60&&y<46)));

const box=loadSTEP('solidcraft-linked-other.step'),blank=mixed(box.model);
const shift=(t,dx,dy)=>t.map((v,i)=>v+[dx,dy,0][i%3]);
blank.size=[60,52,7];
blank.triangles=blank.triangles.map(t=>shift(t,10,10));
const projection=adaptive2DSTEPFootprint(box.source,box.model,box.model).triangles;
const mixedFootprint=[];
for(const part of blank.assemblyParts){
 part.min=shift(part.min,10,10);part.max=shift(part.max,10,10);
 for(const row of part.step?projection:box.model.triangles)mixedFootprint.push(shift(row,part.min[0],part.min[1]));
}
const outside={...mesh,assemblyIds:['i1','i2','i3'],silhouetteSide:'outside'};
const stepPlan=generate(blank,outside,undefined,{adaptiveCAD:{triangles:mixedFootprint}});
assert.equal(stepPlan.adaptive2d.geometrySource,'step');
for(const row of stepPlan.paths)for(const [x,y] of row)for(const part of blank.assemblyParts){
 const dx=Math.max(0,part.min[0]-x,x-part.max[0]),dy=Math.max(0,part.min[1]-y,y-part.max[1]);
 assert(Math.hypot(dx,dy)>=2.398);
}

console.log('STEP assembly: 3D original faces, trimmed and mapped parallel contact, protected island, mixed silhouettes and STL isolation.');
