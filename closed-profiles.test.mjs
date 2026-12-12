import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import initializeOCCT from 'occt-import-js';
import {gcode,generate,rotateModel} from './dist/engine.js';
import {validatedPathArcs} from './dist/arc-motion.js';
import {detectCavity} from './dist/cavity.js';
import {curvedFace} from './dist/curved-faces.js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from './dist/model-import.js';
import {matchSTEPProfile,readSTEPProfiles,stepProfilesForModel} from './dist/step-profiles.js';
import {remapProjectRegions} from './dist/project-regions.js';
import {rotateOperationRegions} from './dist/setup-update.js';
import {resolveProfileGeometry,selectedCADProfiles,cadProfileParameters} from './dist/profile-2d.js';
import {parseProject,serializeProject} from './dist/project.js';
import {motionPlan} from './dist/simulation.js';

const occt=await initializeOCCT();
const read=name=>{
 const file=fs.readFileSync(new URL('./tests/fixtures/'+name,import.meta.url));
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
assert.ok(circle.points.every(([x,y])=>Math.abs(Math.hypot(x-27,y-17)-10)<1e-7));
assert.ok(profiles.some(p=>!p.circle&&p.points.length===4),'original line loop');
const rounded=read('closed-profile-rounded.step');
const roundedText=fs.readFileSync(new URL('./tests/fixtures/closed-profile-rounded.step',import.meta.url),'utf8');
const roundedTop=rounded.profiles.find(p=>p.z===0&&p.matchKey.includes('A:')&&p.matchKey.includes('L:'));
assert.ok(roundedTop&&roundedTop.points.length>40,'one mixed analytic line and arc chain');
const joined=readSTEPProfiles(roundedText.replace(/EDGE_LOOP\('[^']*',\([^)]*\)\)/g,'UNSUPPORTED()'),rounded.source.step.translationMM,rounded.model,rounded.model);
assert.ok(joined.find(p=>p.matchKey===roundedTop.matchKey),'a closed mixed chain is joined through original shared vertices');
const open=readSTEPProfiles(roundedText.replace(/EDGE_LOOP\('[^']*',\([^)]*\)\)/g,'UNSUPPORTED()').replace(/EDGE_CURVE\([^;]*?\)/,'UNSUPPORTED()'),rounded.source.step.translationMM,rounded.model,rounded.model);
assert.ok(open.length<joined.length,'an open chain is skipped');

const model90=rotateModel(model,[0,0,90]);
const rotated=stepProfilesForModel(source,model,model90).find(p=>p.matchKey===circle.matchKey);
near(rotated.circle.center[0],23);near(rotated.circle.center[1],27);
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
const app=fs.readFileSync(new URL('./dist/app.js',import.meta.url),'utf8');
const replace=app.slice(app.indexOf('function replaceProjectModel('),app.indexOf('\nfunction ',app.indexOf('function replaceProjectModel(')+1));
const context={rotateModel,remapProjectRegions,stepProfilesForModel,matchSTEPProfile,selectedCADProfiles,cadProfileParameters,model,appliedRotation:[0,0,0],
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
assert.throws(()=>generate(removed.model,context.entries[0].parameters),/Selecione novamente/);
context.entries=[{id:2,parameters:both,result:{paths:[[[0,0,0]]]}}];
context.replaceProjectModel(updated.model,updated.source.name,updated.source,null);
assert.equal(context.entries[0].needsAreaReview,false);
near(context.entries[0].parameters.cadProfiles[1].circle.radius,11);
context.replaceProjectModel(removed.model,removed.source.name,removed.source,null);
assert.equal(context.entries[0].needsAreaReview,true);
assert.equal(context.entries[0].result,null);
assert.equal(context.entries[0].parameters.cadProfile.matchKey,outline.matchKey,'keep the surviving closed profile during review');
console.log('PASS: original SolidCraft STEP circle Ø20, offset targets Ø16 and Ø24, separate cutter compensation, setup transform, legacy and mesh profiles, saved reopening, linked-model edit invalidation and removal review.');
