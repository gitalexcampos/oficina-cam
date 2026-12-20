import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {stepParallelFaceAt,stepParallelFacesForModel,stepParallelJob} from '../../../src/importers/step-profiles.js';
import {generate,gcode,rotateModel} from '../../../src/cam/engine.js';
import {createSurfaceOracle} from '../../../src/cam/3d/surface-resolution.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {createCADRadialOracle} from '../../../src/cam/3d/cad-surface-contact.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {buildArea} from '../../../src/cam/2d/area.js';
import {cadFaceIdAt,createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {adaptive2DSTEPFootprint} from '../../../src/cam/adaptive/adaptive-2d-cad.js';

const occt=await initializeOCCT();
const holeText=fs.readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url),'utf8');
const capText=holeText.slice(0,holeText.indexOf('#20='))+[
 "#20=CARTESIAN_POINT('',(5.,3.,0.));",
 "#21=AXIS2_PLACEMENT_3D('',#20,#12,#11);",
 "#22=SPHERICAL_SURFACE('',#21,10.);",
 "#23=CARTESIAN_POINT('',(5.,3.,8.));",
 "#24=AXIS2_PLACEMENT_3D('',#23,#12,#11);",
 "#25=PLANE('',#24);",
 "#26=CIRCLE('',#24,6.);",
 "#27=CARTESIAN_POINT('',(11.,3.,8.));",
 "#28=VERTEX_POINT('',#27);",
 "#29=EDGE_CURVE('',#28,#28,#26,.T.);",
 "#30=ORIENTED_EDGE('',*,*,#29,.T.);",
 "#31=ORIENTED_EDGE('',*,*,#29,.F.);",
 "#32=EDGE_LOOP('',(#30));",
 "#33=EDGE_LOOP('',(#31));",
 "#34=FACE_OUTER_BOUND('',#32,.T.);",
 "#35=FACE_OUTER_BOUND('',#33,.T.);",
 "#36=ADVANCED_FACE('',(#34),#22,.T.);",
 "#37=ADVANCED_FACE('',(#35),#25,.F.);",
 "#38=CLOSED_SHELL('',(#36,#37));",
 "#39=MANIFOLD_SOLID_BREP('cap',#38);",
 "#40=ADVANCED_BREP_SHAPE_REPRESENTATION('cap',(#39,#13),#9);",
 "#41=SHAPE_REPRESENTATION_RELATIONSHIP('','',#18,#40);",
 'ENDSEC;','END-ISO-10303-21;'
].join('\n');
const read=(text,name,deflection=.05,includeFaceRanges=false)=>{
 const file=new TextEncoder().encode(text);
 const raw=occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:deflection,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,includeFaceRanges?{cadTessellationToleranceMM:deflection}:undefined);
 return {model,source:{key:'test',name,format:'step',lastModified:0,size:file.byteLength,step:encodeSTEPSource(file.buffer,translationMM)}};
};
const params={operation:'parallel',tool:'ball',diameter:2,flute:15,reach:40,step:.6,resolution:.18,meshMode:'adaptive',meshTolerance:.04,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:0,marginY:0,top:0,bottomMargin:0,direction:'x',areaMode:'faces',areaFaces:[]};
const fromTriangle=triangle=>{
 const vertices=[triangle.slice(0,3),triangle.slice(3,6),triangle.slice(6)];
 return {vertices,point:vertices[0].map((_,axis)=>vertices.reduce((sum,vertex)=>sum+vertex[axis]/3,0))};
};
const near=(actual,expected,tolerance=.0001)=>assert.ok(Math.abs(actual-expected)<=tolerance,actual+' ≠ '+expected);

const plate=read(holeText,'plate.step');
const plateFaces=stepParallelFacesForModel(plate.source,plate.model,plate.model);
const planarHit=plate.model.triangles.map(fromTriangle).find(hit=>hit.point[2]===0&&stepParallelFaceAt(plateFaces,hit));
const plateFace=stepParallelFaceAt(plateFaces,planarHit);
assert.equal(plateFace.kind,'plane');
assert.equal(plateFace.outline.length,2,'a circular through hole remains a void in the original trim');
const plateSelected={...params,cadParallelFaces:[plateFace.id]};
const plateJob=stepParallelJob(plate.source,plate.model,plate.model,plateSelected.cadParallelFaces);
const mask=buildArea(plate.model,plateSelected,false,plateJob.regions);
assert.equal(mask.cad,true);
assert.equal(mask.mask[Math.floor(17/mask.h)*mask.nx+Math.floor(27/mask.h)],0);
assert.equal(mask.mask[Math.floor(10/mask.h)*mask.nx+Math.floor(10/mask.h)],1);
const solidRectangle=(x0,x1)=>({loops:[[[x0,0],[x1,0],[x1,10],[x0,10]]],bounds:{min:[x0,0],max:[x1,10]},planeZ:0});
const seamParams={...params,resolution:.2,cadParallelFaces:['left','right']};
const union=buildArea(plate.model,seamParams,false,[solidRectangle(0,5),solidRectangle(5,10)]);
assert.equal(union.mask[25*union.nx+25],1,'adjacent CAD faces share the machining area without an artificial gap');
const wall=plateJob.contacts.find(face=>face.kind==='cylinder');
near(wall.radius,10);near(wall.top,0);
const exactWall=createSurfaceOracle(plate.model,params,()=>{},plateJob);
const fromRim=[wall.center[0]+wall.radius-1,wall.center[1]];
const radialWall=createCADRadialOracle([wall],cutterProfile(params),.004);
near(radialWall.contact(...fromRim,{height:-Infinity}).height,-1+.004);
assert.ok(exactWall.contact(...fromRim).height>=-1+.004,'mesh and CAD protection are both retained');
const side=rotateModel(plate.model,[90,0,0]);
const sideFaces=stepParallelFacesForModel(plate.source,plate.model,side);
const horizontal=sideFaces.find(face=>face.kind==='horizontal-cylinder');
assert.ok(horizontal);
const horizontalHit=side.triangles.map(fromTriangle).find(hit=>stepParallelFaceAt(sideFaces,hit)?.id===horizontal.id);
assert.ok(horizontalHit,'can select the original curved cylindrical face when it has a projected cutting region');

const cap=read(capText,'sphere-cap.step',.12);
const capFaces=stepParallelFacesForModel(cap.source,cap.model,cap.model);
const sphere=capFaces.find(face=>face.kind==='sphere');
assert.ok(sphere,'STEP cap orientation and trim are explicit');
const fineCap=read(capText,'sphere-cap-fine.step',.005);
const capSurface=stepParallelFacesForModel(fineCap.source,fineCap.model,fineCap.model).find(face=>face.kind==='sphere').contact;
const cutoff=-.05,section=adaptive2DSTEPFootprint(fineCap.source,fineCap.model,fineCap.model,cutoff);
const sectionGeometry=createSelectionGeometry(section,{areaMode:'silhouette'});
const sectionRadius=Math.sqrt(capSurface.radius**2-(cutoff-capSurface.center[2])**2);
near(sectionGeometry.query(...capSurface.center.slice(0,2)).distance,sectionRadius,.001001);
const sphereHit=cap.model.triangles.map(fromTriangle).find(hit=>stepParallelFaceAt(capFaces,hit)?.id===sphere.id);
assert.ok(sphereHit);
assert.equal(stepParallelFaceAt([...capFaces,sphere],sphereHit),null,'overlapping CAD faces are ambiguous');
const selected={...params,cadParallelFaces:[sphere.id]};
const capJob=stepParallelJob(cap.source,cap.model,cap.model,selected.cadParallelFaces);
const renumbered=read(capText.replace(/#(\d+)/g,(_,id)=>'#'+(Number(id)+1200)),'renumbered-cap.step',.12);
assert.equal(stepParallelJob(renumbered.source,renumbered.model,renumbered.model,selected.cadParallelFaces).regions.length,1,'STEP entity renumbering preserves the face identity');
const altered=read(capText.replace("#25=PLANE('',#24);","#25=PLANE('metadata only',#24);"),'metadata.step',.12);
assert.equal(stepParallelJob(altered.source,altered.model,altered.model,selected.cadParallelFaces).regions.length,1);
const oracle=createSurfaceOracle(cap.model,params,()=>{},capJob),mesh=createSurfaceOracle(cap.model,params);
const [cx,cy,cz]=sphere.contact.center;
const reference=(x,y)=>cz+Math.sqrt(121-(x-cx)**2-(y-cy)**2)-1+.004;
let improvement=0;
for(let k=0;k<32;k++){
 const theta=k*Math.PI/16,x=cx+4.5*Math.cos(theta),y=cy+4.5*Math.sin(theta);
 near(oracle.height(x,y),reference(x,y),.00004);
 improvement=Math.max(improvement,oracle.height(x,y)-mesh.height(x,y));
}
assert.ok(improvement>.001,'CAD protects a surface between the coarse display triangles');
const level=reference(cx+3.1,cy)-.02,a=[cx-3.1,cy,level],b=[cx+3.1,cy,level];
assert.ok(oracle.violation(a,b)>=reference(cx,cy)-level-1e-8,'the interior crest is checked continuously');
const taperParameters={...params,tool:'tapered-ball',diameter:1,flute:12,taperAngle:4.18};
const taper=cutterProfile(taperParameters),taperCAD=createCADRadialOracle([sphere.contact],taper,.004);
for(const d of [0,2.7,5.5,6.3]){
 let referenceHeight=-Infinity;
 for(let i=0;i<=20000;i++){
  const r=6*i/20000,gap=Math.abs(d-r);if(gap<=taper.radius)referenceHeight=Math.max(referenceHeight,cz+Math.sqrt(100-r*r)-taper.offset(gap)+.004);
 }
 const hit=taperCAD.contact(cx+d,cy,{height:-Infinity});
 assert.ok(hit.height>=referenceHeight-1e-9&&hit.height-referenceHeight<.001,'taper contact agrees with independent spherical sampling');
}
const moved=generate(cap.model,selected,()=>{},{parallelCAD:capJob});
const meshOnly=generate(cap.model,selected,()=>{},{parallelCAD:{...capJob,contacts:[],planarFacets:[]}});
assert.equal(moved.area.cad,true);
assert.equal(moved.mesh.geometry.cad.curvedSurfaces,1);
let checked=0;
for(const move of motionPlan(moved).segments.filter(move=>move.kind==='cut')){
 for(const t of [0,.25,.5,.75,1]){
  const [x,y,z]=move.a.map((value,i)=>value+t*(move.b[i]-value));
  assert.ok(z>=reference(x,y)-.0011,'simulated cutter stays on or above original sphere');
  checked++;
 }
}
assert.ok(checked>50);
const mappedCap=read(capText,'mapped-sphere-cap.step',.05,true);
const mappedFaces=stepParallelFacesForModel(mappedCap.source,mappedCap.model,mappedCap.model);
const capTriangle=mappedCap.model.triangles.findIndex(t=>stepParallelFaceAt(mappedFaces,fromTriangle(t))?.kind==='sphere');
const mappedID=cadFaceIdAt(mappedCap.model,capTriangle);
assert.ok(mappedID);
const mappedPath=generate(mappedCap.model,{...params,cadFaces:[mappedID]},undefined,{
 parallelCAD:stepParallelJob(mappedCap.source,mappedCap.model,mappedCap.model),
});
assert.equal(mappedPath.area.cad,true);
assert.equal(mappedPath.mesh.geometry.cad.curvedSurfaces,1,'the new selector retains exact CAD contact where supported');
for(const move of motionPlan(mappedPath).segments.filter(move=>move.kind==='cut')){
 for(const t of [0,.5,1]){
  const [x,y,z]=move.a.map((value,i)=>value+t*(move.b[i]-value));
  assert.ok(z>=reference(x,y)-.0011,'the selected sphere remains protected by the analytic surface');
 }
}
for(const postProcessor of ['mach3','grbl','linuxcnc'])assert.match(gcode(moved,{postProcessor}),/G[01]/);
const project={name:'CAD parallel',modelName:cap.source.name,originalModel:cap.model,rotation:[0,0,0],source:cap.source,setup:{},draft:{parameters:selected,toolNumber:1},operations:[{id:1,name:'Cap finish',toolNumber:1,parameters:selected}],tools:[]};
const reopened=parseProject(serializeProject(project));
assert.deepEqual(reopened.operations[0].parameters.cadParallelFaces,selected.cadParallelFaces);
const oriented=rotateModel(reopened.originalModel,[0,0,90]),rotated=rotateOperationRegions(reopened.originalModel,oriented,selected);
assert.equal(rotated.needsAreaReview,false);
assert.equal(stepParallelJob(reopened.source,reopened.originalModel,oriented,rotated.parameters.cadParallelFaces).regions.length,1);
assert.equal(rotateOperationRegions(reopened.originalModel,rotateModel(reopened.originalModel,[5,0,0]),selected).needsAreaReview,true);
assert.throws(()=>stepParallelJob(null,cap.model,cap.model,selected.cadParallelFaces),/STEP original/);
assert.throws(()=>generate(cap.model,{...selected,cadParallelFaces:[]},()=>{},{parallelCAD:capJob}),/Selecione/);
const shell=fs.readFileSync('src/app/app.js','utf8');
const realPicker=shell.slice(shell.indexOf('function pickFaceAt('),shell.indexOf('\nfunction parallelCADJob('));
const feedback=[],editor={model:cap.model,originalModel:cap.model,projectSource:cap.source,operation:'parallel',faceProjection:true,selectedFaces:new Set(),parallelCADSelection:null,draftNeedsAreaReview:false,stepParallelFaceAt,stepParallelFacesForModel,visibleMeshHitAt:()=>sphereHit,status:(text,kind)=>feedback.push({text,kind}),invalidate(){}};
vm.createContext(editor);vm.runInContext(realPicker,editor);
editor.pickFaceAt(0,0);assert.deepEqual(structuredClone(editor.parallelCADSelection),[sphere.id]);
editor.pickFaceAt(0,0);assert.equal(editor.parallelCADSelection.length,0,'clicking the same CAD face toggles it');
editor.visibleMeshHitAt=()=>null;editor.pickFaceAt(0,0);assert.equal(feedback.at(-1).kind,'error');
assert.equal(editor.selectedFaces.size,0,'an invalid STEP click never selects mesh facets');
const start=shell.indexOf('function replaceProjectModel('),end=shell.indexOf('\nfunction ',start+1);
const refreshed={...editor,rotateModel,remapConfigurationRegions,remapProjectRegions,appliedRotation:[0,0,0],entries:[{id:1,parameters:selected,result:moved}],
 operationParameters:entry=>entry.parameters,captureProjectDraft:()=>({parameters:selected}),cavitySelections:[],linkedSTLHandle:null,editingId:null,projectRestoring:false,$:()=>({})};
for(const name of ['setZeroPicking','applyParameterInputs','clearSimulation','updateModelLabels','updateMeshUI','updateToolUI','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','renderProgram','draw','markProjectChanged'])refreshed[name]=()=>{};
vm.createContext(refreshed);vm.runInContext(shell.slice(start,end),refreshed);
refreshed.replaceProjectModel(renumbered.model,renumbered.source.name,renumbered.source,null);
assert.deepEqual(structuredClone(refreshed.entries[0].parameters.cadParallelFaces),selected.cadParallelFaces);
assert.equal(refreshed.entries[0].needsAreaReview,false);
refreshed.replaceProjectModel(plate.model,plate.source.name,plate.source,null);
assert.equal(refreshed.entries[0].result,null);
assert.equal(refreshed.entries[0].needsAreaReview,true,'replacing a CAD face requires review before exports');

const ncLines=result=>gcode(result).trimEnd().split('\n').length;
console.log('Mach3 comparison on the same selected cap: mesh '+ncLines(meshOnly)+' lines, analytic plus mesh '+ncLines(moved)+' lines.');
console.log('STEP 3D Parallel: maximum coarse-mesh height deficit protected by CAD = '+improvement.toFixed(5)+' mm; '+checked+' simulated cut samples; '+moved.paths.reduce((n,row)=>n+row.length,0)+' toolpath points.');
