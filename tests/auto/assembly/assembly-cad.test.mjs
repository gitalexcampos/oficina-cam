import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {convertCADMesh,encodeSTEPSource,CAD_TOLERANCE_MM} from '../../../src/importers/model-import.js';
import {createAssembly,addAssemblyModel,duplicateInstance,replaceAssemblySource,rotateInstance} from '../../../src/assembly/assembly.js';
import {assemblyCamModel,assemblySceneChanged,updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {cadFaceIdAt} from '../../../src/geometry/selection-geometry.js';
import {stepPocketFloorAt} from '../../../src/importers/step-profiles.js';
import {drillHoleFromProfile} from '../../../src/cam/2d/drilling.js';
import {generate,gcode} from '../../../src/cam/engine.js';

const occt=await initializeOCCT();
function part(name,bodyId){
 const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/'+name+'.step',import.meta.url)));
 const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
 const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
 const source={name:name+'.step',format:'step',size:bytes.length,key:name,lastModified:0,step:encodeSTEPSource(bytes.buffer,translationMM)};
 if(bodyId)Object.assign(source,{solidcraftOrigin:true,solidcraft:{bodyId,documentId:'doc1',revision:2}});
 return {model,source};
}
function place(layout,id,position){
 return {...layout,instances:layout.instances.map(part=>part.id===id?{...part,position}:part)};
}
const plate=part('closed-profile-hole','A'),other=part('adaptive-rounded-island');
const stl={model:{size:plate.model.size,triangles:plate.model.triangles},name:'Mesh.stl'};
let layout=createAssembly({...stl,size:[260,115,25],position:[4,4,0]});
layout=place(addAssemblyModel(layout,plate),'i2',[65,10,15]);
layout=place(rotateInstance(duplicateInstance(layout,'i2'),'i3',[0,0,90]),'i3',[130,10,15]);
layout=place(addAssemblyModel(layout,other),'i4',[185,10,10]);
const model=assemblyCamModel(layout),cad=assemblyCAD(layout,model),ids=['i2','i3'];
assert.equal(assemblyCAD(layout,model),cad);
assert.deepEqual(model.assemblyIssues,{overlaps:[],outside:[]});
assert.equal(cad.profiles(['i1']).length,0);
assert.equal(cad.parallel({assemblyIds:['i1']}),undefined);
assert(!JSON.stringify(model).includes('bytesBase64'));
assert(!JSON.stringify(model).includes(plate.source.step.data));
const [mesh,first,second]=model.assemblyParts;
assert.equal(cadFaceIdAt(model,mesh.start),null);
for(const p of [first,second]){
 const map=plate.model.cadFaceRanges[0];
 assert.equal(cadFaceIdAt(model,p.start+map.first),p.id+':'+map.id);
}
function hit(part){
 const i=model.triangles.findIndex((t,index)=>index>=part.start&&index<part.start+part.count&&[2,5,8].every(j=>t[j]===part.max[2]));
 const vertices=[0,3,6].map(j=>model.triangles[i].slice(j,j+3));
 return {index:i,vertices,point:vertices[0].map((_,axis)=>vertices.reduce((v,q)=>v+q[axis]/3,0))};
}
assert(!cad.contourAt(['i2'],hit(second)).loops);
const circles=[first,second].map(p=>cad.contourAt(ids,hit(p)).loops.find(c=>c.circle));
const expected=[[92,27],[130+plate.model.size[1]-17,37]];
for(let i=0;i<2;i++){
 const c=circles[i];
 assert(c.matchKey.startsWith(ids[i]+':'));
 assert(Math.abs(c.circle.radius-10)<1e-8);
 assert.deepEqual(c.circle.center,expected[i]);assert.equal(c.z,-2);
}
const p={assemblyIds:ids,cadProfiles:circles,operation:'profile2d',areaMode:'cad-profile',tool:'flat',
 diameter:4,flute:15,reach:40,shankDiameter:4,step:1.6,resolution:.45,depth:3,feed:1800,plunge:300,rpm:15000,
 marginX:0,marginY:0,top:0,direction:'x',safe:5,allowance:0,meshMode:'adaptive',meshTolerance:.125,
 originRef:'stock',originPoint:4,originZ:'stock-top',originAxis:'y+',limitBottomRef:'model-bottom',silhouetteSide:'inside'};
cad.validate(p);
const result=generate(model,p);
assert.equal(result.profile2d.targetCircles.length,2);
assert.match(gcode(result),/\bG0?[23]\s/);
const holes=cad.profiles(ids,true).map(q=>drillHoleFromProfile('step',q));
assert.deepEqual(holes.map(q=>q.xy),expected);
cad.validate({assemblyIds:ids,drillHoles:holes});
assert.throws(()=>cad.validate({...p,assemblyIds:['i2']}),/assembly.cadUnavailable/);
assert.throws(()=>cad.validate({...p,cadProfiles:[{...circles[0],matchKey:circles[1].matchKey}]}),/assembly.cadUnavailable/);
assert.throws(()=>cad.validate({assemblyIds:ids,drillHoles:[{...holes[0],radius:1}]}),/assembly.cadUnavailable/);
const floor=stepPocketFloorAt(cad.pocketFloors(['i4']),model,[195,20]);
assert.equal(floor.loops.length,2);
assert.equal(floor.planeZ,model.assemblyParts[3].max[2]-10);
const pocket={assemblyIds:['i4'],areaMode:'cad-pocket',cadPocket:floor,allowance:.4};
cad.validate(pocket);
const region=cad.adaptive(pocket,{bottom:-25});
assert.deepEqual(region.floor,floor);
assert(region.obstacleTriangles.length>0);
const damaged=structuredClone(pocket);damaged.cadPocket.loops[1][0][0]+=.1;
assert.throws(()=>cad.validate(damaged),/assembly.cadUnavailable/);
const parallel=cad.parallel({assemblyIds:ids});
assert(parallel.contacts.length>0);
assert.equal(parallel.contacts.length,2*cad.parallel({assemblyIds:['i2']}).contacts.length);
const block=part('solidcraft-linked-other','B'),pair=duplicateInstance(createAssembly({...block,size:[95,60,12],position:[2,2,0]}),'i1');
const planes=assemblyCAD(pair,assemblyCamModel(pair));
const patches=planes.parallel({assemblyIds:['i1','i2']}).planarFacets;
assert(patches.length>0);assert.equal(patches.length,2*planes.parallel({assemblyIds:['i1']}).planarFacets.length);
assert.equal(parallel.planarFacets.length,2*cad.parallel({assemblyIds:['i2']}).planarFacets.length);
assert.equal(cad.adaptive({assemblyIds:['i1','i2'],areaMode:'faces',areaFaces:[0]}),undefined);
assert.throws(()=>cad.adaptive({assemblyIds:['i1','i2'],areaMode:'faces',areaFaces:[first.start]}),/assembly.cadUnavailable/);
assert(cad.boundary(['i1','i4']).length);
const mixed=cad.adaptive({assemblyIds:['i1','i4'],areaMode:'silhouette',silhouetteSide:'outside'});
assert(mixed.triangles.some(t=>t[0]<60)&&mixed.triangles.some(t=>t[0]>180));
const linked=replaceAssemblySource(layout,'s2',part('closed-profile-hole-edited','A'));
assert(assemblySceneChanged(layout,linked));
assert(updateAssemblyParameters(p,linked).review);
const updated=assemblyCAD(linked,assemblyCamModel(linked));
assert.throws(()=>updated.validate(p),/assembly.cadUnavailable/);
const changedHoles=updated.profiles(ids,true);
assert.equal(changedHoles.length,2);assert(changedHoles.every(q=>Math.abs(q.circle.radius-10)>.1));
const fallback=replaceAssemblySource(layout,'s2',stl);
assert(assemblySceneChanged(layout,fallback));
const next=assemblyCAD(fallback,assemblyCamModel(fallback));
assert.equal(next.profiles(ids).length,0);
assert.throws(()=>next.validate(p),/assembly.cadUnavailable/);
for(const rotation of [[180,0,0],[0,180,0],[0,0,180],[0,0,90],[90,0,0]]){
 const a=createAssembly({...plate,size:[100,100,100],position:[10,10,10],rotation});
 const c=assemblyCAD(a,assemblyCamModel(a));
 const circles=c.profiles(['i1']).filter(q=>q.circle);
 if(rotation[0]===90)assert.equal(circles.length,0,'vertical circle must not be offered as an XY profile');
 else assert(circles.length>=2&&circles.every(q=>Math.abs(q.circle.radius-10)<1e-8));
}
console.log('PASS: original STEP per copy in stock XYZ, mixed sources, CAD contours, holes, pockets, contacts, stale selections and linked fallback.');
