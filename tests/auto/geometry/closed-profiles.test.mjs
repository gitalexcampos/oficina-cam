import {remapConfigurationRegions} from '../../../src/projects/configuration-cad-update.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import initializeOCCT from 'occt-import-js';
import {gcode,generate,rotateModel,toWork} from '../../../src/cam/engine.js';
import {validatedPathArcs} from '../../../src/cam/arc-motion.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {curvedFace} from '../../../src/geometry/curved-faces.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {matchSTEPProfile,readSTEPProfiles,stepContourFacesForModel,stepContourFaceAt,stepHolesForModel,stepPocketFloorAt,stepPocketFloorsForModel,stepProfilesForModel} from '../../../src/importers/step-profiles.js';
import {remapProjectRegions} from '../../../src/projects/project-regions.js';
import {rotateOperationRegions} from '../../../src/projects/setup-update.js';
import {resolveProfileGeometry,selectedCADProfiles,cadProfileParameters} from '../../../src/cam/2d/profile-2d.js';
import {parseProject,serializeProject} from '../../../src/projects/project.js';
import {motionPlan} from '../../../src/simulation/simulation.js';
import {detectedDrillProfile,drillHoleFromProfile,suggestDrillingHeights} from '../../../src/cam/2d/drilling.js';
import {adaptive2DSTEPFloor,adaptive2DSTEPFootprint} from '../../../src/cam/adaptive/adaptive-2d-cad.js';
import {createSelectionGeometry} from '../../../src/geometry/selection-geometry.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {sweptIndex} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';

const occt=await initializeOCCT();
const read=(name,file=fs.readFileSync(new URL('../../fixtures/'+name,import.meta.url)))=>{
 const {model,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={key:'test',name,format:'step',lastModified:0,size:file.byteLength,step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 return {model,source,profiles:stepProfilesForModel(source,model,model)};
};
const {model,source,profiles}=read('closed-profile-hole.step');
const updated=read('closed-profile-hole-edited.step'),removed=read('closed-profile-hole-removed.step');
const circle=profiles.find(profile=>profile.z===0&&profile.circle);
const near=(actual,expected,tol=1e-6)=>assert.ok(Math.abs(actual-expected)<=tol,actual+' ≠ '+expected);
assert.deepEqual(model.size,[50,40,8]);
assert.deepEqual(circle.circle.center,[27,17]);
near(circle.circle.radius,10);
assert.equal(profiles.filter(profile=>profile.circle).length,2);
const cadHoles=stepHolesForModel(source,model,model),[through]=cadHoles;
assert.equal(cadHoles.length,1);
assert.deepEqual(through.drilling,{type:'through',entryZ:0,bottomZ:-8});
const throughHole=drillHoleFromProfile('step',through);
const heights=suggestDrillingHeights([throughHole],cadHoles,2,-8);
assert.deepEqual({...heights,diameter:Math.round(heights.diameter)},{type:'through',diameter:20,entryZ:8,bottomZ:0,depth:8,topOffset:0,travelTop:10});
assert.throws(()=>suggestDrillingHeights([{kind:'manual',xy:[5,5]}],cadHoles,0,0),/profundidade identificada/);
const realStep=Buffer.from(source.step.data,'base64').toString('utf8').replaceAll('\r\n','\n');
const blindBytes=Buffer.from(realStep.replace('(#228,#249),#144','(#228),#144')
 .replace("#257=EDGE_CURVE('',#230,#99","#257=EDGE_CURVE('',#272,#99")
 .replace("#261=ORIENTED_EDGE('',*,*,#246","#261=ORIENTED_EDGE('',*,*,#276")
 .replace('#222,#250,#264));','#222,#250,#264,#281));')
 .replace('ENDSEC;\nEND-ISO-10303-21;',[
 "#271=CARTESIAN_POINT('',(13.179257296297665,0.7532382256396621,4.0));",
 "#272=VERTEX_POINT('',#271);",
 "#273=CARTESIAN_POINT('',(5.0,-5.0,4.0));",
 "#274=AXIS2_PLACEMENT_3D('',#273,#12,#101);",
 "#275=CIRCLE('',#274,10.0);",
 "#276=EDGE_CURVE('',#272,#272,#275,.T.);",
 "#277=ORIENTED_EDGE('',*,*,#276,.T.);",
 "#278=EDGE_LOOP('',(#277));",
 "#279=FACE_OUTER_BOUND('',#278,.T.);",
 "#280=PLANE('',#274);",
 "#281=ADVANCED_FACE('',(#279),#280,.T.);",
 'ENDSEC;','END-ISO-10303-21;'].join('\n')));
const blind=read('closed-profile-blind.step',blindBytes);
const blindProfiles=stepHolesForModel(blind.source,blind.model,blind.model);
assert.equal(blindProfiles.length,1);
assert.deepEqual(blindProfiles[0].drilling,{type:'blind',entryZ:0,bottomZ:-4});
blindProfiles[0].circle.center.forEach((value,i)=>near(value,through.circle.center[i]));
const blindHole=drillHoleFromProfile('step',blindProfiles[0]);
const deeperBlind={...blindProfiles[0],matchKey:'deeper',circle:{...blindProfiles[0].circle,center:[10,12]},drilling:{type:'blind',entryZ:0,bottomZ:-5}};
assert.throws(()=>suggestDrillingHeights([blindHole,drillHoleFromProfile('step',deeperBlind)],[...blindProfiles,deeperBlind],0,0),/Separe os furos/);
const interrupted=readSTEPProfiles(realStep.replace("#264=ADVANCED_FACE('',(#263),#253,.F.)","#264=ADVANCED_FACE('',(#263),#253,.T.)"),source.step.translationMM,model,model,{detectHoles:true});
assert.deepEqual(interrupted,[],'an external cylinder is not a hole');
const ambiguous=readSTEPProfiles(realStep.replace("#250=ADVANCED_FACE('',(#228,#249),#144,.T.)","#250=ADVANCED_FACE('',(#228),#144,.T.)"),source.step.translationMM,model,model,{detectHoles:true});
assert.equal(ambiguous[0].drilling.type,null,'an exit without a verified face cannot suggest depth');
assert.equal(ambiguous[0].drilling.bottomZ,null);
assert.ok(circle.points.every(([x,y])=>Math.abs(Math.hypot(x-27,y-17)-10)<1e-7));
assert.ok(profiles.some(p=>!p.circle&&p.points.length===4),'original line loop');
const rounded=read('closed-profile-rounded.step');
const roundedText=fs.readFileSync(new URL('../../fixtures/closed-profile-rounded.step',import.meta.url),'utf8');
const roundedTop=rounded.profiles.find(p=>p.z===0&&p.matchKey.includes('A:')&&p.matchKey.includes('L:'));
assert.ok(roundedTop&&roundedTop.points.length>40,'one mixed analytic line and arc chain');
const joined=readSTEPProfiles(roundedText.replace(/EDGE_LOOP\('[^']*',\([^)]*\)\)/g,'UNSUPPORTED()'),rounded.source.step.translationMM,rounded.model,rounded.model);
assert.ok(joined.find(p=>p.matchKey===roundedTop.matchKey),'a closed mixed chain is joined through original shared vertices');
const open=readSTEPProfiles(roundedText.replace(/EDGE_LOOP\('[^']*',\([^)]*\)\)/g,'UNSUPPORTED()').replace(/EDGE_CURVE\([^;]*?\)/,'UNSUPPORTED()'),rounded.source.step.translationMM,rounded.model,rounded.model);
assert.ok(open.length<joined.length,'an open chain is skipped');

const model90=rotateModel(model,[0,0,90]);
const rotated=stepProfilesForModel(source,model,model90).find(p=>p.matchKey===circle.matchKey);
const rotatedHoles=stepHolesForModel(source,model,model90);near(rotatedHoles[0].circle.center[0],23);near(rotatedHoles[0].circle.center[1],27);assert.equal(rotatedHoles[0].drilling.bottomZ,-8);
assert.equal(stepHolesForModel(source,model,rotateModel(model,[15,0,0])).length,0);
near(rotated.circle.center[0],23);near(rotated.circle.center[1],27);
const drillBefore=drillHoleFromProfile('step',circle),drillAfter=drillHoleFromProfile('step',rotated);
near(drillAfter.xy[0],23);near(drillAfter.xy[1],27);
const remappedDrill=rotateOperationRegions(model,model90,{operation:'drill',areaMode:'stock',drillHoles:[drillBefore]});
assert.equal(remappedDrill.needsAreaReview,false);
near(remappedDrill.parameters.drillHoles[0].xy[0],23);near(remappedDrill.parameters.drillHoles[0].xy[1],27);
assert.equal(rotateOperationRegions(model,rotateModel(model,[15,0,0]),{operation:'drill',drillHoles:[drillBefore]}).needsAreaReview,true);
assert.equal(stepProfilesForModel(source,model,rotateModel(model,[15,0,0])).length,0);
near(matchSTEPProfile(circle,updated.profiles).circle.radius,11);
assert.equal(matchSTEPProfile(circle,[{...circle,matchKey:circle.matchKey.replace(':hole:',':rim:')}]),null,'a concentric boss is not the original opening');
assert.equal(matchSTEPProfile(circle,removed.profiles),null);
assert.equal(matchSTEPProfile(circle,[...updated.profiles,{...updated.profiles.find(p=>p.matchKey===circle.matchKey)}]),null);

const base={operation:'profile2d',tool:'flat',diameter:4,flute:15,reach:40,step:1,resolution:.3,meshMode:'adaptive',meshTolerance:.04,feed:1800,plunge:300,rpm:15000,safe:10,depth:2,allowance:0,marginX:10,marginY:10,top:0,bottomMargin:0,direction:'x',profilePassMode:'multiple',profileRampAngle:2,profileWidth:0,profileTabs:false,originRef:'stock',originPoint:0,originZ:'stock-top',limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0};
const params={...base,areaMode:'cad-profile',cadProfile:circle,silhouetteSide:'outside',profileOffsetEnabled:true,profileOffset:2};
for(const [side,diameter,centerline] of [['inside',16,5.996],['outside',24,14.004]]){
 const operation={...params,silhouetteSide:side},result=generate(model,operation);
 near(2*result.profile2d.targetCircle.radius,diameter);
 near(Math.hypot(result.paths[1][0][0]-27,result.paths[1][0][1]-17),centerline);
 let arcCount=0;
 for(let i=0;i<result.paths.length;i++){
  const arcs=validatedPathArcs(result,i,result.origin);
  assert.equal(arcs.length,result.pathRampEnds[i]?0:4,'only flat-depth rows use quarter-circle commands');
  for(const arc of arcs){
   assert.equal(arc.kind,'step-circle');
   near(arc.radius,centerline);
   near(arc.sweep,Math.PI/2);
  }
  arcCount+=arcs.length;
 }
 const simulatedArcs=motionPlan(result).segments.filter(move=>move.arc);
 assert.ok(simulatedArcs.length>arcCount);
 for(const {a,b} of simulatedArcs){
  near(a[2],b[2]);
  for(const [x,y] of [a,b])near(Math.hypot(x-27,y-17),centerline);
 }
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const nc=gcode(result,{postProcessor});
  assert.equal(nc.split('\n').filter(line=>/^(G[23])(?=\s|[XYZIJ])/.test(line)&&line.includes('I')&&line.includes('J')).length,arcCount,postProcessor);
 }
 const nc=gcode(result),linear=gcode({...result,pathArcs:[]});
 const ncLines=nc.split('\n').length,linearLines=linear.split('\n').length;
 assert.ok(ncLines<linearLines&&Buffer.byteLength(nc)<Buffer.byteLength(linear));
 console.log('STEP '+side+' Ø'+diameter+' target: '+linearLines+' → '+ncLines+' Mach3 lines, '+Buffer.byteLength(linear)+' → '+Buffer.byteLength(nc)+' bytes, '+arcCount+' quarter circles.');
}
const alternateZero=generate(model,{...params,originRef:'custom',originAxis:'y-',originX:.1234,originY:-.2345});
assert.equal(validatedPathArcs(alternateZero,1,alternateZero.origin).length,4,'fractional G54 origins and rotated axes keep exact I/J radii');
const tabs=generate(model,{...params,profileTabs:true,profileTabPosition:'count',profileTabCount:4});
assert.equal(tabs.profile2d.tabs,4);
assert.ok(tabs.pathArcs.every(arcs=>arcs.length===0),'tabs retain segmented machining');
const mixed=generate(rounded.model,{...params,cadProfile:roundedTop,profileOffsetEnabled:false});
assert.ok(mixed.pathArcs.some(arcs=>arcs.length>0),'eligible curves in a STEP line-and-arc chain can be fitted');
assert.ok(mixed.pathArcs.flat().every(arc=>arc.kind!=='step-circle'&&arc.maxDeviation<=arc.tolerance));
assert.ok(motionPlan(mixed).segments.some(move=>move.arc));
near(resolveProfileGeometry(model,{...params,profileOffsetEnabled:false}).circle.radius,10);
assert.throws(()=>generate(model,{...params,silhouetteSide:'inside',profileOffset:10}),/eliminou/);

const cavity=detectCavity(model,{x:27,y:17});
const face=curvedFace(model,model.triangles.findIndex(t=>t[2]===0&&t[5]===0&&t[8]===0));
assert.ok(face.length>1);
for(const geom of [{areaMode:'silhouette'},{areaMode:'faces',areaFaces:face},{areaMode:'cavity',areaCavities:[cavity]}]){
 const result=generate(model,{...base,...geom,silhouetteSide:'inside'});
 assert.ok(result.paths.length>0&&motionPlan(result).duration>0);
 assert.ok(result.pathArcs.every(arcs=>arcs.length===0),'mesh-derived selections retain their existing segmented paths');
}
// The same connected face picker can capture a curved roof triangulated into
// two low-angle slopes and use its single projected outline for machining.
const ridge=[2,0,-.3],crest=[4,0,0],edge=[6,0,-.3],strip=[];
for(const [a,b] of [[ridge,crest],[crest,edge]]){
 const c=[b[0],6,b[2]],d=[a[0],6,a[2]];
 strip.push([...a,...b,...c],[...a,...c,...d]);
}
const roof={size:[8,6,2],triangles:strip},roofFace=curvedFace(roof,0);
assert.equal(roofFace.length,4);
assert.ok(generate(roof,{...base,areaMode:'faces',areaFaces:roofFace,silhouetteSide:'outside'}).paths.length);

for(const side of ['inside','outside']){
 const target=resolveProfileGeometry(model,{...base,areaMode:'faces',areaFaces:face,silhouetteSide:side,profileOffsetEnabled:true,profileOffset:2});
 const xs=target.loops[0].map(p=>p[0]);
 near(Math.max(...xs)-Math.min(...xs),side==='inside'?46:54,.06);
}
assert.throws(()=>resolveProfileGeometry(model,{...base,areaMode:'cad-profile',cadProfile:{points:[[1,1],[7,6],[1,7],[8,1],[8,8]]},silhouetteSide:'outside',profileOffsetEnabled:true,profileOffset:2}),/cruz|interse|sobrepo/i);

const draft={parameters:{...params,cadProfile:rotated},toolNumber:1};
const serialized=serializeProject({name:'CAD hole',modelName:source.name,originalModel:model,rotation:[0,0,90],setup:{},draft,operations:[{id:1,name:'Hole',toolNumber:1,parameters:draft.parameters}],tools:[],source});
const restored=parseProject(serialized);
assert.equal(JSON.parse(serialized).version,5);
assert.deepEqual(restored.source.step,source.step);
assert.deepEqual(restored.draft.parameters.cadProfile,rotated);
assert.equal(restored.operations[0].parameters.profileOffset,2);
assert.equal(restored.operations[0].parameters.silhouetteSide,'outside');
const reopened=generate(rotateModel(restored.originalModel,restored.rotation),restored.operations[0].parameters);
near(reopened.profile2d.targetCircle.radius,12);
assert.equal(validatedPathArcs(reopened,1,reopened.origin).length,4,'the saved STEP profile regenerates the arcs after reopening');

const outline=profiles.find(profile=>profile.z===0&&!profile.circle);
const both={...base,areaMode:'cad-profile',cadProfiles:[outline,circle],silhouetteSide:'inside',profileOffsetEnabled:true,profileOffset:1};
const multi=generate(model,both);
assert.equal(multi.profile2d.targetContours.length,2);
near(multi.profile2d.targetCircles[1].radius,9);
assert.equal(multi.pathContinuations.filter(continued=>!continued).length,2,'each CAD profile should have its own entry');
assert.ok(motionPlan(multi).segments.some(move=>move.kind==='rapid'&&Math.hypot(move.b[0]-move.a[0],move.b[1]-move.a[1])>10&&move.a[2]===base.safe&&move.b[2]===base.safe),'transfer between profiles stays at safe Z');
assert.throws(()=>generate(model,{...both,silhouetteSide:'outside'}),/invade outro contorno/);
assert.throws(()=>generate(model,{...both,profileOffset:10}),/eliminou/);
const rotatedBoth=rotateOperationRegions(model,model90,both);
assert.equal(rotatedBoth.keptCount,2);
assert.deepEqual(rotatedBoth.parameters.cadProfiles[1].circle,rotated.circle);
assert.equal(rotateOperationRegions(model,rotateModel(model,[15,0,0]),both).lostCount,2);
const bothProject={name:'Two CAD profiles',modelName:source.name,originalModel:model,rotation:[0,0,90],setup:{},draft:{...draft,parameters:rotatedBoth.parameters},operations:[{id:1,name:'Profiles',toolNumber:1,parameters:rotatedBoth.parameters}],tools:[],source};
assert.deepEqual(parseProject(serializeProject(bothProject)).operations[0].parameters.cadProfiles,rotatedBoth.parameters.cadProfiles);
assert.throws(()=>serializeProject({...bothProject,draft:{...draft,parameters:{...both,cadProfiles:[circle,circle]}}}),/repetida/);

// Separate face groups produce separate toolpaths; each retains its own tabs.
const topQuad=x=>[[x,1,0,x+12,1,0,x+12,11,0],[x,1,0,x+12,11,0,x,11,0]];
const faceModel={size:[32,14,2],triangles:[...topQuad(1),...topQuad(18)]};
const faceParams={...base,areaMode:'faces',areaFaces:[0,1,2,3],silhouetteSide:'inside',profileOffsetEnabled:true,profileOffset:1,profileTabs:true,profileTabHeight:.5,profileTabPosition:'count',profileTabCount:2};
const twoFaces=generate(faceModel,faceParams);
assert.equal(twoFaces.profile2d.targetContours.length,2);
assert.equal(twoFaces.profile2d.tabs,4);
assert.equal(twoFaces.pathContinuations.filter(continued=>!continued).length,2);

// Run the app's real model-replacement path without starting a desktop window.
// The three input files are three revisions exported from the same SolidCraft body.
const app=fs.readFileSync(new URL('../../../src/app/app.js',import.meta.url),'utf8');
const replace=app.slice(app.indexOf('function replaceProjectModel('),app.indexOf('\nfunction ',app.indexOf('function replaceProjectModel(')+1));
const context={rotateModel,remapProjectRegions,remapConfigurationRegions,stepProfilesForModel,stepHolesForModel,stepPocketFloorAt,stepPocketFloorsForModel,drillHoleFromProfile,detectedDrillProfile,matchSTEPProfile,selectedCADProfiles,cadProfileParameters,model,appliedRotation:[0,0,0],
 originalModel:model,entries:[{id:1,parameters:params,result:{paths:[[[0,0,0]]]}}],operationParameters:entry=>entry.parameters,
 captureProjectDraft:()=>({parameters:params}),selectedFaces:new Set(),cavitySelections:[],linkedSTLHandle:null,projectSource:source,editingId:null,
 draftNeedsAreaReview:false,result:null,projectRestoring:false,$:()=>({}),WeakMap};
for(const name of ['invalidate','setZeroPicking','applyParameterInputs','clearSimulation','updateModelLabels','updateMeshUI','updateToolUI','updateOriginPreview','updateLimitsPreview','updateFacePreview','updateAreaUI','renderProgram','draw','markProjectChanged'])context[name]=()=>{};
vm.createContext(context);vm.runInContext(replace,context);
context.replaceProjectModel(updated.model,updated.source.name,updated.source,null);
assert.equal(context.entries[0].result,null);
assert.equal(context.entries[0].needsAreaReview,false);
near(context.entries[0].parameters.cadProfile.circle.radius,11);
context.replaceProjectModel(removed.model,removed.source.name,removed.source,null);
assert.equal(context.entries[0].needsAreaReview,true);
assert.ok(!context.entries[0].parameters.cadProfile);
assert.throws(()=>generate(removed.model,context.entries[0].parameters),/escolha o perfil CAD na lista ou na linha azul/);
context.entries=[{id:2,parameters:both,result:{paths:[[[0,0,0]]]}}];
context.replaceProjectModel(updated.model,updated.source.name,updated.source,null);
assert.equal(context.entries[0].needsAreaReview,false);
near(context.entries[0].parameters.cadProfiles[1].circle.radius,11);
context.replaceProjectModel(removed.model,removed.source.name,removed.source,null);
assert.equal(context.entries[0].needsAreaReview,true);
assert.equal(context.entries[0].result,null);
assert.equal(context.entries[0].parameters.cadProfile.matchKey,outline.matchKey,'keep the surviving closed profile during review');
console.log('PASS: original SolidCraft STEP circle Ø20, offset targets Ø16 and Ø24, separate cutter compensation, setup transform, legacy and mesh profiles, saved reopening, linked-model edit invalidation and removal review.');

const drillParameters={...base,operation:'drill',tool:'drill',diameter:5,drillAngle:118,areaMode:'stock',drillCycle:'simple',drillRetract:2,
 drillHoles:[throughHole],limitBottomRef:'custom',limitBottomOffset:-8};
const holeProject={...bothProject,rotation:[0,0,0],draft:{...draft,parameters:drillParameters},operations:[{id:1,name:'Hole',toolNumber:4,parameters:drillParameters}]};
const reopenedHoles=parseProject(serializeProject(holeProject));
const restoredProfiles=stepHolesForModel(reopenedHoles.source,reopenedHoles.originalModel,reopenedHoles.originalModel);
assert.equal(suggestDrillingHeights(reopenedHoles.operations[0].parameters.drillHoles,restoredProfiles,0,0).bottomZ,-8);
Object.assign(context,{model,originalModel:model,projectSource:source,entries:[{id:1,parameters:drillParameters,result:{paths:[[[0,0,0]]]}}]});
context.replaceProjectModel(blind.model,blind.source.name,blind.source,null);
assert.equal(context.entries[0].result,null);
assert.equal(context.entries[0].needsAreaReview,true,'a through-to-blind change requires reviewing the existing heights');
assert.equal(context.entries[0].parameters.drillHoles.length,1,'the surviving entrance remains selected');
assert.equal(context.entries[0].parameters.limitBottomOffset,-8,'a model refresh never silently applies the new depth');
console.log('PASS: STEP through/blind classification, G54 heights, rotated and tilted setups, ambiguous exclusions, project reopening and stale-depth review.');

const floors=stepPocketFloorsForModel(blind.source,blind.model,blind.model);
assert.equal(floors.length,1);
const pickedFloor=stepPocketFloorAt(floors,blind.model,[27,17]);
assert.ok(pickedFloor);near(pickedFloor.planeZ,-4);assert.equal(pickedFloor.loops.length,1);
assert.ok(pickedFloor.loops[0].every(([x,y])=>Math.abs(Math.hypot(x-27,y-17)-10)<1e-7),'boundary points come from the CAD circle');
assert.equal(stepPocketFloorAt(floors,blind.model,[2,2]),null);
const cadFootprint=(part,z)=>createSelectionGeometry(adaptive2DSTEPFootprint(part.source,part.model,part.model,z),{areaMode:'silhouette'});
const throughFootprint=cadFootprint({model,source});
near(throughFootprint.query(27,17).distance,-10,.005);
assert.ok(throughFootprint.query(5,5).distance>0);
assert.ok(cadFootprint(blind,-3).query(27,17).distance<0,'CAD projection above a blind floor retains the open pocket');
assert.ok(cadFootprint(blind,-5).query(27,17).distance>0,'the blind floor fills the exact CAD projection below it');
assert.deepEqual(adaptive2DSTEPFootprint(blind.source,blind.model,blind.model,1),{triangles:[],boundarySegments:[]});
assert.deepEqual(adaptive2DSTEPFloor(blind.source,blind.model,blind.model,{...pickedFloor,loops:[]}),pickedFloor,'calculation resolves original STEP boundaries again');
assert.throws(()=>adaptive2DSTEPFloor(blind.source,blind.model,blind.model,{...pickedFloor,matchKey:'unknown'}),/Selecione novamente/);
const staleCAD={...source,step:{...source.step,translationMM:source.step.translationMM.map((v,i)=>i===0?v+1:v)}};
assert.throws(()=>adaptive2DSTEPFootprint(staleCAD,model,model),/confirmar a silhueta/);
for(const angles of [[0,0,37],[15,0,0],[90,0,0]]){
 const oriented=rotateModel(model,angles);
 assert.ok(adaptive2DSTEPFootprint(source,model,oriented).boundarySegments.length,'STEP outlines follow the setup transform');
}
const box=read('solidcraft-linked-other.step'),inclinedBox=rotateModel(box.model,[15,0,0]);
const yExtent=({boundarySegments})=>{
 const y=boundarySegments.flat().map(point=>point[1]);
 return Math.max(...y)-Math.min(...y);
};
const inclinedWhole=adaptive2DSTEPFootprint(box.source,box.model,inclinedBox);
const inclinedAtDepth=adaptive2DSTEPFootprint(box.source,box.model,inclinedBox,-inclinedBox.size[2]/2);
assert.ok(yExtent(inclinedAtDepth)<yExtent(inclinedWhole)-.25,'inclined planar CAD faces are clipped at machining depth');
assert.equal(stepPocketFloorsForModel(source,model,model).length,0,'a through hole has no floor');
assert.equal(stepPocketFloorsForModel(blind.source,blind.model,rotateModel(blind.model,[10,0,0])).length,0);
const pocket={...base,operation:'contours2d',areaMode:'cad-pocket',cadPocket:pickedFloor,allowance:0,resolution:.4,meshTolerance:.05};
const floorResult=generate(blind.model,pocket);
assert.equal(floorResult.contours.cadPocketFloorZ,-4);assert.equal(floorResult.contours.z,-4);
assert.ok(floorResult.paths.every(row=>row.every(point=>Math.hypot(point[0]-27,point[1]-17)<=8+1e-8)));
const layered=generate(blind.model,{...pocket,contourMultiLayer:true,allowance:.3});
assert.deepEqual(layered.contours.zs,[-2,-3.7]);assert.equal(layered.contours.targetZ,-3.7);
assert.equal(generate(blind.model,{...pocket,limitBottomRef:'custom',limitBottomOffset:-3}).contours.z,-3);
assert.ok(motionPlan(layered).segments.some(move=>move.kind==='cut'&&move.b[2]===-3.7));
const floorProject={...bothProject,originalModel:blind.model,modelName:blind.source.name,source:blind.source,rotation:[0,0,0],draft:{...draft,parameters:pocket},operations:[{id:1,name:'Pocket',toolNumber:1,parameters:pocket}]};
const serializedFloor=serializeProject(floorProject),reopenedFloor=parseProject(serializedFloor);
assert.equal(JSON.parse(serializedFloor).version,9);
assert.deepEqual(reopenedFloor.operations[0].parameters.cadPocket,pickedFloor);
assert.throws(()=>serializeProject({...floorProject,source:null}),/STEP original/);
const rotatedPocketModel=rotateModel(blind.model,[0,0,90]),rotatedPocket=rotateOperationRegions(blind.model,rotatedPocketModel,pocket);
assert.equal(rotatedPocket.needsAreaReview,false);assert.equal(generate(rotatedPocketModel,rotatedPocket.parameters).contours.z,-4);
assert.equal(rotateOperationRegions(blind.model,rotateModel(blind.model,[10,0,0]),pocket).needsAreaReview,true);
const legacy={...pocket,areaMode:'silhouette',contourHeight:'surface'};delete legacy.cadPocket;
assert.equal(generate(blind.model,legacy).contours.z,0,'legacy mesh mode stays at the STL surface reference');
Object.assign(context,{model:blind.model,originalModel:blind.model,projectSource:blind.source,entries:[{id:1,parameters:pocket,result:floorResult}]});
context.replaceProjectModel(model,source.name,source,null);
assert.equal(context.entries[0].needsAreaReview,true);assert.equal(context.entries[0].parameters.cadPocket,undefined);
console.log('PASS: original STEP pocket floor, exact Z, allowance, stock layers, height limits, rotation, project roundtrip, missing-floor review and legacy mesh mode.');

const islandBytes=Buffer.from(blindBytes.toString('utf8').replace("#281=ADVANCED_FACE('',(#279)","#281=ADVANCED_FACE('',(#279,#290)")
 .replace('#250,#264,#281));','#250,#264,#281,#301,#311));')
 .replace('ENDSEC;\nEND-ISO-10303-21;',[
 "#282=CARTESIAN_POINT('',(8.0,-5.0,4.0));","#283=VERTEX_POINT('',#282);",
 "#285=AXIS2_PLACEMENT_3D('',#273,#12,#11);","#286=CIRCLE('',#285,3.0);",
 "#287=EDGE_CURVE('',#283,#283,#286,.T.);","#288=ORIENTED_EDGE('',*,*,#287,.F.);",
 "#289=EDGE_LOOP('',(#288));","#290=FACE_BOUND('',#289,.T.);",
 "#291=CARTESIAN_POINT('',(8.0,-5.0,6.0));","#292=VERTEX_POINT('',#291);","#293=CARTESIAN_POINT('',(5.0,-5.0,6.0));",
 "#294=AXIS2_PLACEMENT_3D('',#293,#12,#11);","#295=CIRCLE('',#294,3.0);","#296=EDGE_CURVE('',#292,#292,#295,.T.);",
 "#297=ORIENTED_EDGE('',*,*,#296,.T.);","#298=EDGE_LOOP('',(#297));","#299=FACE_OUTER_BOUND('',#298,.T.);",
 "#300=PLANE('',#294);","#301=ADVANCED_FACE('',(#299),#300,.T.);",
 "#302=CYLINDRICAL_SURFACE('',#285,3.0);","#303=LINE('',#282,#255);","#304=EDGE_CURVE('',#283,#292,#303,.T.);",
 "#305=ORIENTED_EDGE('',*,*,#304,.T.);","#306=ORIENTED_EDGE('',*,*,#296,.F.);",
 "#307=ORIENTED_EDGE('',*,*,#304,.F.);","#308=ORIENTED_EDGE('',*,*,#287,.T.);",
 "#309=EDGE_LOOP('',(#305,#306,#307,#308));","#310=FACE_OUTER_BOUND('',#309,.T.);",
 "#311=ADVANCED_FACE('',(#310),#302,.T.);",'ENDSEC;','END-ISO-10303-21;'].join('\n')));
const islandPart=read('pocket-island.step',islandBytes),islandFloors=stepPocketFloorsForModel(islandPart.source,islandPart.model,islandPart.model);
assert.equal(islandFloors.length,1,'the top of a raised island is not a pocket floor');
assert.equal(stepPocketFloorAt(islandFloors,islandPart.model,[27,17]),null,'the click cannot select through the island');
const islandFloor=stepPocketFloorAt(islandFloors,islandPart.model,[33,17]);
assert.equal(islandFloor.loops.length,2);
assert.ok(islandFloor.loops[1].every(([x,y])=>Math.abs(Math.hypot(x-27,y-17)-3)<1e-7));
const islandFootprint=cadFootprint(islandPart,-3);
assert.ok(islandFootprint.query(27,17).distance>0,'the STEP island remains protected above the selected depth');
assert.ok(islandFootprint.query(33,17).distance<0,'the open pocket excludes only its island');
{
 const parameters={...pocket,operation:'adaptive2d',step:1.6,meshTolerance:.16,marginX:0,marginY:0};
 const planFloor=(original,source,p)=>{
  const floor=adaptive2DSTEPFloor(source,original,original,p.cadPocket);
  const obstacleTriangles=adaptive2DSTEPFootprint(source,original,original,floor.planeZ).triangles;
  return generate(original,p,undefined,{adaptiveCAD:{floor,obstacleTriangles}});
 };
 const validateCircle=(result,layers)=>{
  assert.equal(result.adaptive2d.geometrySource,'step');
  assert.deepEqual(result.adaptive2d.layers,layers);
  const cuts=motionPlan(result).segments.filter(move=>move.kind==='cut');
  assert.ok(cuts.some(move=>move.b[2]===layers.at(-1)));
  const radial=cuts.flatMap(({a,b})=>[a,b]).map(([x,y])=>Math.hypot(x-27,y-17));
  assert.ok(radial.every(radius=>radius<=8+1e-8),'the cutter cannot cross the original Ø20 CAD wall');
  assert.ok(radial.some(radius=>radius>7.7),'the path reaches the original CAD wall within the clearing tolerance');
  return cuts;
 };
 const floorPlan=planFloor(blind.model,blind.source,parameters);
 assert.equal(floorPlan.adaptive2d.floorZ,-4);
 validateCircle(floorPlan,[-2,-4]);
 const narrowLoad={...parameters,step:.9,meshTolerance:.49};
 const refined=planFloor(blind.model,blind.source,narrowLoad);
 const explicit=planFloor(blind.model,blind.source,{...narrowLoad,meshTolerance:.45});
 assert.equal(refined.adaptive2d.planningTolerance,.45);
 assert.equal(refined.p.meshTolerance,.49);
 assert.equal(refined.p.step,.9);
 assert.equal(refined.adaptive2d.engagementTargetDegrees,explicit.adaptive2d.engagementTargetDegrees);
 assert.deepEqual(motionPlan(refined).segments,motionPlan(explicit).segments);
 assert.equal(gcode(refined),gcode(explicit),'the adjusted tolerance matches an explicit setting, from helix through export');
 assert.throws(()=>planFloor(blind.model,blind.source,{...narrowLoad,step:.04}),/Carga ótima mínima · 0\.044 mm/);
 assert.throws(()=>planFloor(blind.model,blind.source,{...narrowLoad,meshTolerance:0}),/Tolerância adaptativa: use um valor entre 0,005 e 5 mm/);
 console.log('PASS: STEP adaptive refinement preserves load, settings, simulated motion and exported G-code.');
 const roundTrip=parseProject(serializeProject({...floorProject,draft:{...draft,parameters},
  operations:[{...floorProject.operations[0],parameters}]}));
 assert.equal(gcode(planFloor(roundTrip.originalModel,roundTrip.source,roundTrip.operations[0].parameters)),gcode(floorPlan));
 const withIsland=planFloor(islandPart.model,islandPart.source,{...parameters,cadPocket:islandFloor});
 for(const {a,b} of validateCircle(withIsland,[-2,-4])){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
  const t=length?Math.min(1,Math.max(0,((27-a[0])*dx+(17-a[1])*dy)/length)):0;
  assert.ok(Math.hypot(a[0]+t*dx-27,a[1]+t*dy-17)>=5-1e-8,'the full cutting sweep preserves the Ø6 CAD island');
 }
 const silhouette={...parameters,areaMode:'silhouette',silhouetteSide:'inside',limitBottomRef:'custom',limitBottomOffset:-3};
 delete silhouette.cadPocket;
 const {triangles}=adaptive2DSTEPFootprint(blind.source,blind.model,blind.model);
 const {triangles:obstacleTriangles}=adaptive2DSTEPFootprint(blind.source,blind.model,blind.model,-3);
 const inside=generate(blind.model,silhouette,undefined,{adaptiveCAD:{triangles,obstacleTriangles}});
 validateCircle(inside,[-2,-3]);
 console.log('PASS: Adaptive 2D original STEP floor, island clearance, Inside silhouette at depth, simulation and exact G-code after reopening.');
}
const pocketWithIsland=generate(islandPart.model,{...pocket,cadPocket:islandFloor,diameter:3,contourMultiLayer:true});
assert.deepEqual(pocketWithIsland.contours.zs,[-2,-4]);
for(const move of motionPlan(pocketWithIsland).segments.filter(move=>move.kind==='cut')){
 const [ax,ay]=move.a,[bx,by]=move.b,dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
 const t=len?Math.max(0,Math.min(1,((27-ax)*dx+(17-ay)*dy)/len)):0;
 assert.ok(Math.hypot(ax+t*dx-27,ay+t*dy-17)>=4.5-1e-7,'cutting sweep stays clear of the CAD island');
}
assert.match(gcode(pocketWithIsland),/FUNDO CAD G54 Z-4.000/);
console.log('PASS: actual STEP with a round internal island, preserved original boundary and cutter clearance on both layers.');


// Exercise the real visible-face click path and compare with the independently
// located profiles and floors used by the old controls.
const faceBindings=['visibleMeshHitAt','cadContourFacePrompt','sameCADContourProfile','pickCADProfileAt','pickCADPocketAt','profileNearestPoint'];
const faceCode=faceBindings.map(name=>{
 const start=app.indexOf('function '+name+'(');
 return app.slice(start,app.indexOf('\n}',start)+2);
}).join('\n');
const messages=[];
const faceUI={
 ...context,operation:'profile2d',stepContourFacesForModel,stepContourFaceAt,originalModel:model,model,projectSource:source,
 cadFaceLoops:[],cadProfileSelections:[],pickingArea:true,pitch:Math.PI/2,
 $:()=>({dataset:{}}),
 faceProjection:([x,y,z])=>[12*x,12*y,z],status:(message,kind)=>messages.push({message,kind})
};
vm.createContext(faceUI);vm.runInContext(faceCode,faceUI);
const click=(name,[x,y])=>faceUI[name](12*x,12*y);
{
 const part=read('adaptive-rounded-island.step'),[cx,cy]=[30,23];
 const floors=stepPocketFloorsForModel(part.source,part.model,part.model);
 const floor=stepPocketFloorAt(floors,part.model,[10,10]);
 assert.equal(floor?.planeZ,-10,'a rising inner wire identifies the open CAD floor');
 assert.equal(floor.loops.length,2);
 assert.equal(stepPocketFloorAt(floors,part.model,[cx,cy]),null,'the raised island cap is not a pocket floor');
 assert.ok(floor.loops[1].every(([x,y])=>Math.abs(Math.hypot(x-cx,y-cy)-14)<1e-7));
 for(const [z,radius] of [[-10,14],[-2,10+Math.sqrt(12)]]){
  const shape=cadFootprint(part,z);
  assert.ok(shape.query(cx+radius-.03,cy).distance>0);
  assert.ok(shape.query(cx+radius+.03,cy).distance<0,'the rounded island protection follows the original STEP at depth');
 }
 const parameters={...base,operation:'adaptive2d',areaMode:'cad-pocket',cadPocket:floor,step:1.6,depth:3,allowance:.4,marginX:0,marginY:0,meshTolerance:.125};
 const obstacleTriangles=adaptive2DSTEPFootprint(part.source,part.model,part.model,floor.planeZ).triangles;
 const path=generate(part.model,parameters,undefined,{adaptiveCAD:{floor,obstacleTriangles}});
 assert.equal(path.adaptive2d.geometrySource,'step');
 assert.equal(path.adaptive2d.entryMode,'stock-edge');
 assert.deepEqual(path.adaptive2d.layers,[-3,-6,-9,-9.6]);
 const motion=motionPlan(path).segments.filter(move=>move.kind!=='dwell');
 assert.equal(path.paths.length,path.adaptive2d.layers.length,'one continuous pass sequence per layer');
 assert.deepEqual(motion.filter(m=>m.kind==='rapid'&&m.b[2]<m.a[2]).map(({a,b})=>{
  assert.deepEqual(a.slice(0,2),b.slice(0,2));
  assert.ok(Math.hypot(Math.max(-b[0],b[0]-part.model.size[0],0),Math.max(-b[1],b[1]-part.model.size[1],0))>=2.499);
  return b[2];
 }),path.adaptive2d.layers,'rapid descents are entirely outside the stock');
 for(const m of motion.filter(m=>m.kind==='rapid'&&m.a[2]===m.b[2]))assert.equal(m.b[2],parameters.safe);
 const swept=new Map(path.adaptive2d.layers.map(z=>[z,sweptIndex()]));
 let peak=0;
 for(const {a,b} of motion.filter(move=>move.kind==='cut')){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
  const t=length?Math.min(1,Math.max(0,((cx-a[0])*dx+(cy-a[1])*dy)/length)):0;
  assert.ok(Math.hypot(a[0]+t*dx-cx,a[1]+t*dy-cy)>=16.4-1e-8);
  const stock=swept.get(b[2]),heading=Math.atan2(dy,dx),samples=Math.ceil(Math.sqrt(length)/.075);
  for(let i=0;i<samples;i++){
   const f=(i+.5)/samples;let degrees=0;
   for(let bin=0;bin<120;bin++){
    const angle=heading+Math.PI*((bin+.5)/120-.5),x=a[0]+f*dx+2*Math.cos(angle),y=a[1]+f*dy+2*Math.sin(angle);
    if(x>=0&&x<=part.model.size[0]&&y>=0&&y<=part.model.size[1]&&!stock.has(x,y))degrees+=1.5;
   }
   peak=Math.max(peak,degrees);
  }
  stock.add(a,b);
 }
 assert.ok(peak>0&&peak<=path.adaptive2d.engagementTargetDegrees);
 for(const stock of swept.values())for(let y=.25;y<part.model.size[1];y+=.5)for(let x=.25;x<part.model.size[0];x+=.5)
  if(Math.hypot(x-cx,y-cy)>=14+parameters.allowance+.125)assert.ok(stock.has(x,y,.125),'reachable stock removed within tolerance');
 for(const postProcessor of ['mach3','grbl','linuxcnc']){
  const {start,moves}=ncMotionRecords(gcode(path,{postProcessor}).split('\n')),work=p=>toWork(p,path.origin).map(v=>+v.toFixed(3));
  assert.deepEqual(start,work(motion[0].a));
  assert.deepEqual(moves,motion.map(m=>[m.kind==='rapid'?'G0':'G1',...work(m.b),m.feed]));
 }
 const widerStock=generate(part.model,{...parameters,marginX:1,marginY:1,limitBottomRef:'custom',limitBottomOffset:-2},
  undefined,{adaptiveCAD:{floor,obstacleTriangles}});
 assert.equal(widerStock.adaptive2d.entryMode,undefined);
 assert.ok(widerStock.adaptive2d.entryOrbitDiameter>0,'a perimeter covered by stock still needs a verified helix');
 Object.assign(faceUI,{model:part.model,originalModel:part.model,projectSource:part.source,cadFaceLoops:[],cadProfileSelections:[]});
 click('pickCADProfileAt',[10,10]);
 assert.equal(faceUI.cadFaceLoops.length,2);
 assert.equal(faceUI.cadProfileSelections.length,0);
 const rim=faceUI.cadFaceLoops.find(profile=>profile.circle);
 faceUI.pickCADProfileAt(null,null,rim);
 assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[rim],'the list picks the intended original CAD loop');
 const profile=generate(part.model,{...base,areaMode:'cad-profile',cadProfile:rim,silhouetteSide:'outside',limitBottomRef:'custom',limitBottomOffset:-10});
 assert.match(gcode(profile),/^G[23] /m,'the selected island rim keeps circular interpolation');
 Object.assign(faceUI,{model,originalModel:model,projectSource:source,cadFaceLoops:[],cadProfileSelections:[]});
 console.log('PASS: open STEP floor around a rounded island, engagement replay, stock-edge safety, protected allowance and parity for all three posts.');
}
click('pickCADProfileAt',[5,5]);
assert.equal(faceUI.cadFaceLoops.length,2,'one face offers the outer rim and its original inner circle');
assert.ok(faceUI.cadFaceLoops.some(loop=>loop.matchKey===outline.matchKey));
assert.ok(faceUI.cadFaceLoops.some(loop=>loop.matchKey===circle.matchKey));
assert.equal(faceUI.cadProfileSelections.length,0,'multiple loops require an explicit choice');
click('pickCADProfileAt',[37,17]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[circle]);
assertNCParity(generate(model,{...params,cadProfile:faceUI.cadProfileSelections[0]}),generate(model,params));
click('pickCADProfileAt',[0,20]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[circle,outline],'faces keep multiple original loop selections');
assertNCParity(generate(model,{...both,cadProfiles:structuredClone(faceUI.cadProfileSelections)}),generate(model,{...both,cadProfiles:[circle,outline]}));
click('pickCADProfileAt',[70,70]);
assert.equal(messages.at(-1).kind,'error');
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[circle,outline],'an invalid click never supplies a mesh profile');
const cadFaces=stepContourFacesForModel(source,model,model);
const actualHit=faceUI.visibleMeshHitAt(5*12,5*12);
const actualFace=cadFaces.find(face=>face.loops.includes(faceUI.cadProfileSelections[0])&&face.loops.includes(faceUI.cadProfileSelections[1]));
assert.ok(actualFace);
assert.equal(stepContourFaceAt([...cadFaces,actualFace],actualHit).reason,'ambiguous');

Object.assign(faceUI,{cadFaceLoops:[],cadProfileSelections:[],pitch:.8,
 faceProjection:([x,y,z])=>[12*x+2*y+6*z,8*y-6*z,z-.5*x+.2*y]});
const clickInclined=point=>faceUI.pickCADProfileAt(...faceUI.faceProjection(point).slice(0,2));
clickInclined([5,5,0]);
assert.deepEqual(new Set(faceUI.cadFaceLoops.map(loop=>loop.matchKey)),new Set([outline.matchKey,circle.matchKey]));
assert.equal(faceUI.cadProfileSelections.length,0,'picking the face still requires choosing among the contours');
clickInclined([37,17,0]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[circle]);
assertNCParity(generate(model,{...params,cadProfile:faceUI.cadProfileSelections[0]}),generate(model,params));
clickInclined([0,20,0]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[circle,outline]);
clickInclined([37,17,0]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[outline]);
Object.assign(faceUI,{pitch:Math.PI/2,faceProjection:([x,y,z])=>[12*x,12*y,z]});

const cylindricalHit=model.triangles.map(t=>[t.slice(0,3),t.slice(3,6),t.slice(6)]).find(vertices=>vertices.every(([x,y])=>Math.abs(Math.hypot(x-27,y-17)-10)<1e-5)&&vertices.some(v=>v[2]!==vertices[0][2]));
assert.ok(cylindricalHit);
const flank=stepContourFaceAt(cadFaces,{vertices:cylindricalHit,point:cylindricalHit[0].map((_,axis)=>cylindricalHit.reduce((n,v)=>n+v[axis]/3,0))});
assert.deepEqual(flank.loops.filter(loop=>loop.circle).map(loop=>loop.z).sort(),[-8,0],'an original cylindrical wall offers its two closed rims');

Object.assign(faceUI,{model:model90,cadFaceLoops:[],cadProfileSelections:[]});
click('pickCADProfileAt',[5,5]);
click('pickCADProfileAt',[33,27]);
assert.deepEqual(structuredClone(faceUI.cadProfileSelections),[rotated],'the rotated and translated CAD circle follows the oriented mesh');
const selectedProject={...bothProject,operations:[{...bothProject.operations[0],parameters:{...params,cadProfile:faceUI.cadProfileSelections[0]}}]};
const reopenedContour=parseProject(serializeProject(selectedProject));
assertNCParity(generate(rotateModel(reopenedContour.originalModel,reopenedContour.rotation),reopenedContour.operations[0].parameters),generate(model90,{...params,cadProfile:rotated}));

Object.assign(faceUI,{model:islandPart.model,originalModel:islandPart.model,projectSource:islandPart.source,cadPocketSelection:null,operation:'contours2d'});
click('pickCADPocketAt',[27,17]);
assert.equal(faceUI.cadPocketSelection,null,'the raised island is not the pocket floor');
click('pickCADPocketAt',[40,17]);
assert.equal(faceUI.cadPocketSelection,null,'the exterior top does not supply a pocket floor');
click('pickCADPocketAt',[33,17]);
assert.equal(faceUI.cadPocketSelection.matchKey,islandFloor.matchKey);
const topFloor=faceUI.cadPocketSelection;
faceUI.cadPocketSelection=null;
faceUI.pitch=.9;
faceUI.faceProjection=([x,y,z])=>[12*x+6*z,12*y,z-.5*x];
faceUI.pickCADPocketAt(...faceUI.faceProjection([40,17,0]).slice(0,2));
assert.equal(faceUI.cadPocketSelection,null,'the top face cannot become a floor in an angled view');
faceUI.pickCADPocketAt(...faceUI.faceProjection([33,17,islandFloor.planeZ]).slice(0,2));
assert.deepEqual(structuredClone(faceUI.cadPocketSelection.loops),islandFloor.loops);
assert.equal(faceUI.cadPocketSelection.matchKey,topFloor.matchKey);
near(faceUI.cadPocketSelection.seed[0],33);
near(faceUI.cadPocketSelection.seed[1],17);
assert.equal(faceUI.cadPocketSelection.planeZ,topFloor.planeZ);
const selectedPocket={...pocket,cadPocket:faceUI.cadPocketSelection,diameter:3,contourMultiLayer:true};
assertNCParity(generate(islandPart.model,selectedPocket),pocketWithIsland);
const reopenedIsland=parseProject(serializeProject({...floorProject,originalModel:islandPart.model,source:islandPart.source,draft:{...draft,parameters:selectedPocket},operations:[{...floorProject.operations[0],parameters:selectedPocket}]}));
assertNCParity(generate(reopenedIsland.originalModel,reopenedIsland.operations[0].parameters),pocketWithIsland);
console.log('PASS: shared face clicks preserve original STEP pocket islands and explicit inner CAD loops, including transformed geometry, invalid and ambiguous clicks, roundtrip and identical paths/arcs/G-code on all three posts.');

function assertNCParity(newResult,legacyResult){
 assert.deepEqual(newResult.paths,legacyResult.paths);
 assert.deepEqual(newResult.pathArcs,legacyResult.pathArcs);
 for(const postProcessor of ['mach3','grbl','linuxcnc'])assert.equal(gcode(newResult,{postProcessor}),gcode(legacyResult,{postProcessor}));
}
