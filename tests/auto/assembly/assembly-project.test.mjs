import assert from 'node:assert/strict';
import {replaceAssemblySource,instanceGeometry} from '../../../src/assembly/assembly.js';
import {linkedSolidCraftSource} from '../../../src/assembly/assembly-solidcraft.js';
import {photoBlock} from '../../../src/images/photo-vcarve.js';
import {checkAssemblyBudget,parseProject,serializeProject,PROJECT_VERSION} from '../../../src/projects/project.js';

const originalModel=photoBlock(20,10,4);
const source={key:'stl-1',name:'original.stl',size:684,lastModified:42};
const parameters={operation:'parallel',tool:'ball',areaMode:'faces',areaFaces:[0,1]};
const single={
 name:'Painel',modelName:source.name,originalModel,source,setup:{marginX:3,marginY:1,originRef:'stock'},
 draft:{name:'Parede',toolNumber:2,parameters},tools:[],
 operations:[{id:1,name:'Parede',toolNumber:2,parameters}]
};
const legacyText=serializeProject(single),legacy=JSON.parse(legacyText);
assert.equal(legacy.version,PROJECT_VERSION);
assert.equal(Object.hasOwn(legacy,'assembly'),false);
assert.equal(serializeProject({...single,assembly:null}),legacyText);
assert.equal(parseProject(legacyText).assembly,undefined);
assert.deepEqual(parseProject(JSON.stringify({...legacy,version:1})).originalModel,originalModel);

const stepModel={...photoBlock(8,5,2),cadTessellationToleranceMM:.02,
 cadFaceRanges:[{id:'occt:1234567890abcdef',first:0,last:1}]};
const stepSource={key:'step-2',name:'peça.step',size:4,lastModified:17,format:'step',
 step:{encoding:'base64',data:btoa('STEP'),translationMM:[-1,3,4],toleranceMM:.02}};
const assembly={
 size:[120,80,32],selectedId:'i3',
 sources:[{id:'s1',name:'Original',model:originalModel,source},{id:'s2',name:'Peça',model:stepModel,source:stepSource}],
 instances:[
  {id:'i1',sourceId:'s1',name:'Original',position:[1,2,3],rotation:[0,0,0]},
  {id:'i2',sourceId:'s1',name:'Cópia',position:[30.125,4,2.5],rotation:[0,0,90]},
  {id:'i3',sourceId:'s2',name:'Peça',position:[60,4,1],rotation:[30,-10,15]}
 ]
};
const input={...single,assembly},raw=serializeProject(input),saved=JSON.parse(raw),opened=parseProject(raw);
assert.equal(saved.version,24);
assert.equal(saved.modelVersion,legacy.version);
assert.deepEqual(saved.assembly.sources[0],{id:'s1',name:'Original'});
assert.equal(raw.match(/triangles-f64le-base64/g).length,2,'one encoded model per distinct source');
assert.deepEqual(opened.assembly,assembly);
assert.equal(opened.assembly.sources[0].source,opened.source);
assert.equal(opened.assembly.sources[0].model,opened.originalModel);
assert.deepEqual(opened.operations,parseProject(legacyText).operations);
assert.deepEqual(parseProject(serializeProject(opened)),opened);
const stripped=structuredClone(input);
stripped.assembly.sources[1].source.path='private';
stripped.assembly.instances[1].model=stepModel;
assert.equal(serializeProject(stripped),raw,'no extra instances of geometry or private source paths');

// Reopen without the desktop bridge. Link identity belongs to a source,
// not to the active instance or to the tab which imported the body.
const linked=structuredClone(input);
for(const {id,source:metadata} of linked.assembly.sources){
 metadata.solidcraftOrigin=true;
 metadata.solidcraft={documentId:'session',documentKey:'file-sha256:'+'b'.repeat(64),
  bodyId:id,documentName:'Fixture',bodyName:'Plate',revision:1,automatic:id==='s1'};
}
const restored=parseProject(serializeProject(linked)).assembly;
assert.deepEqual(restored,linked.assembly);
const fresh={...restored.sources[0].source.solidcraft,documentId:'restart',revision:2};
const target=linkedSolidCraftSource(restored,fresh);
assert.equal(target.id,'s1');
const refreshed=replaceAssemblySource(restored,target.id,{name:target.name,model:photoBlock(24,10,4),
 source:{...target.source,solidcraft:fresh}});
assert.deepEqual(refreshed.instances,assembly.instances);
assert.deepEqual(refreshed.instances.map(i=>instanceGeometry(refreshed,i).size).slice(0,2),[[24,10,4],[10,24,4]]);
assert.equal(refreshed.sources[1],restored.sources[1]);
assert.equal(refreshed.sources[1].source.solidcraft.automatic,false);

// The second copy has the same local triangle indices as the first but a
// disjoint range in the combined machining mesh. The third part has its own
// STEP source. Use indices at both boundaries to catch off-by-one errors.
const fixture=structuredClone(linked),n=originalModel.triangles.length;
fixture.assembly.margins=[2.5,4,3,0];
fixture.setup={marginX:0,marginY:0,top:0,bottomMargin:0,originRef:'stock',originZ:'stock-top'};
const copies={...parameters,assemblyIds:['i2','i1'],areaFaces:[0,n-1,n,n*2-1]};
const separate={...parameters,assemblyIds:['i3'],areaFaces:[n*2,n*2+stepModel.triangles.length-1]};
fixture.operations=[
 {id:1,name:'Duas peças',parameters:copies,toolNumber:2},
 {id:2,name:'Peça diferente',parameters:separate,toolNumber:2,selected:false},
 {id:3,name:'Bloco',parameters:{operation:'face',tool:'flat',areaMode:'stock'},toolNumber:1}
];
fixture.draft={...fixture.draft,editingId:2,editingDirty:true,parameters:{...separate,feed:850}};
const mixedRaw=serializeProject(fixture),mixed=JSON.parse(mixedRaw),job=parseProject(mixedRaw);
assert.equal(mixed.version,25);
assert.equal(mixed.modelVersion,legacy.version);
assert.equal(mixedRaw.match(/triangles-f64le-base64/g).length,2);
assert.deepEqual(job.assembly,fixture.assembly);
assert.deepEqual(job.assembly.margins,[2.5,4,3,0]);
assert.deepEqual(job.setup,fixture.setup);
assert.deepEqual(job.operations.map(e=>e.parameters.assemblyIds),[['i2','i1'],['i3'],undefined]);
assert.deepEqual(job.operations[0].parameters.areaFaces,copies.areaFaces);
assert.deepEqual(job.operations[1].parameters.areaFaces,separate.areaFaces);
assert.equal(job.operations[1].selected,false);
assert.equal(job.draft.editingId,2);
assert.equal(job.draft.editingDirty,true);
assert.deepEqual(job.draft.parameters.assemblyIds,['i3']);
assert.equal(job.draft.parameters.feed,850);
assert.deepEqual(parseProject(serializeProject(job)),job);
const invalidJob=mutate=>{
 const data=structuredClone(mixed);
 mutate(data);
 assert.throws(()=>parseProject(JSON.stringify(data)));
};
invalidJob(data=>{data.version=24;});
invalidJob(data=>{data.modelVersion=25;});
invalidJob(data=>{delete data.assembly;});
invalidJob(data=>{delete data.draft.parameters.assemblyIds;});
invalidJob(data=>{delete data.operations[0].parameters.assemblyIds;});
invalidJob(data=>{data.operations[2].parameters.assemblyIds=['i1'];});
invalidJob(data=>{data.operations[1].parameters.areaFaces=[n*2-1];});
invalidJob(data=>{data.operations[1].parameters.areaFaces=[n*2+stepModel.triangles.length];});
invalidJob(data=>{data.operations[0].parameters.areaFaces=[n*2];});
invalidJob(data=>{data.setup.assemblyIds=['i1'];});
invalidJob(data=>{data.assembly.instances.reverse();});
for(const ids of [[],null,'i1',['i1','i1'],['i1','deleted'],['s1'],[2],['i1','i2','i3','i4']]){
 invalidJob(data=>{data.operations[0].parameters.assemblyIds=ids;});
 const bad=structuredClone(fixture);
 bad.operations[0].parameters.assemblyIds=ids;
 assert.throws(()=>serializeProject(bad));
}
for(const margins of [[0,1,2],[0,-1,0,0],[2,1,null,5],[1,2,3,10001],[]]){
 invalidJob(data=>{data.assembly.margins=margins;});
}
const wrongScope=structuredClone(single);
wrongScope.draft.parameters.assemblyIds=['i1'];
assert.throws(()=>serializeProject(wrongScope));
const wrongVersion=structuredClone(legacy);
wrongVersion.operations[0].parameters.assemblyIds=['i1'];
assert.throws(()=>parseProject(JSON.stringify(wrongVersion)));
const editing=structuredClone(fixture);
editing.operations[0].parameters.assemblyIds=[];
editing.operations[0].needsAreaReview=true;
editing.draft.parameters.assemblyIds=[];
editing.operations[2].parameters.assemblyIds=['i1','i2','i3'];
const review=parseProject(serializeProject(editing));
assert.deepEqual(review.draft.parameters.assemblyIds,[]);
assert.equal(review.operations[0].needsAreaReview,true);
assert.deepEqual(review.operations[0].parameters.assemblyIds,[]);
assert.deepEqual(review.operations[2].parameters.assemblyIds,['i1','i2','i3']);
const autoJob=structuredClone(fixture);
autoJob.operations[0].parameters={assemblyIds:['i1','i2'],operation:'adaptive2d',tool:'flat',
 adaptive2dStrategy:'auto',adaptive2dMotion:'continuous'};
const autosaved=JSON.parse(serializeProject(autoJob));
assert.equal(autosaved.version,25);
assert.equal(autosaved.modelVersion,20);
assert.equal(autosaved.baseVersion,legacy.version);
assert.deepEqual(parseProject(JSON.stringify(autosaved)).operations[0].parameters.assemblyIds,['i1','i2']);

// A root STL does not own the CAD selections of its STEP neighbors. Copies
// of a STEP share local IDs but keep distinct references in stock space.
const cadJob=structuredClone(fixture),a=cadJob.assembly;
a.size=[8500,5000,4100];
a.instances[2].position=[4090,4050,55];
a.instances[2].rotation=[0,0,0];
a.instances.push({...a.instances[2],id:'i4',position:[4190,4050,55]});
const other=structuredClone(a.sources[1]);
other.id=other.source.key=other.source.solidcraft.bodyId='s3';
other.model.cadFaceRanges[0].id='occt:fedcba9876543210';
a.sources.push(other);
a.instances.push({...a.instances[2],id:'i5',sourceId:'s3',position:[4290,4050,55]});
const cadFace={operation:'parallel',tool:'ball',areaMode:'faces',assemblyIds:['i3','i4'],
 cadFaces:['i3:occt:1234567890abcdef','i4:occt:1234567890abcdef']};
const circle=(id,x)=>({matchKey:id+':circle:role:key',circle:{center:[x,4052],radius:1},z:-4043,
 points:[[x+1,4052],[x,4053],[x-1,4052],[x,4051]]});
const first=circle('i3',4094),second=circle('i4',4194);
const contour={operation:'profile2d',tool:'flat',areaMode:'cad-profile'};
const cadParams=[
 cadFace,
 {operation:'parallel',tool:'ball',areaMode:'faces',assemblyIds:['i3'],cadParallelFaces:['i3:step-face-'+'1'.repeat(32)]},
 {...contour,assemblyIds:['i3'],cadProfile:first},
 {...contour,assemblyIds:['i3','i4'],cadProfiles:[first,second]},
 {operation:'contours2d',tool:'flat',areaMode:'cad-pocket',assemblyIds:['i3'],
  cadPocket:{matchKey:'i3:floor:0',planeZ:-4044,seed:first.circle.center,loops:[first.points]}},
 {operation:'drill',tool:'drill',areaMode:'stock',drillCycle:'simple',assemblyIds:['i3'],
  drillHoles:[{kind:'step',matchKey:first.matchKey,xy:first.circle.center,radius:1,z:first.z}]}
];
cadJob.operations=cadParams.map((parameters,i)=>({id:i+1,name:'CAD '+i,toolNumber:2,parameters}));
cadJob.draft={...cadJob.draft,editingId:1,parameters:cadFace};
const cadRaw=serializeProject(cadJob),cadData=JSON.parse(cadRaw),cadRestored=parseProject(cadRaw);
assert.equal(cadData.version,25);
assert.equal(cadRestored.assembly.sources[1].model.cadFaceRanges[0].id,'occt:1234567890abcdef');
assert.deepEqual(cadRestored.draft.parameters.cadFaces,cadFace.cadFaces);
const savedCAD=cadRestored.operations.map(op=>op.parameters);
assert.deepEqual(savedCAD[0].cadFaces,cadFace.cadFaces);
assert.deepEqual(savedCAD[1].cadParallelFaces,cadParams[1].cadParallelFaces);
assert.deepEqual(savedCAD[2].cadProfile,first);
assert.deepEqual(savedCAD[3].cadProfiles,[first,second]);
assert.equal(savedCAD[4].cadPocket.matchKey,'i3:floor:0');
assert.deepEqual(savedCAD[5].drillHoles,cadParams[5].drillHoles);
assert.deepEqual(parseProject(serializeProject(cadRestored)),cadRestored);
const cadReview=structuredClone(cadRestored);
cadReview.operations[0].needsAreaReview=true;
cadReview.operations[0].parameters={...savedCAD[0],cadFaces:[],assemblyIds:[]};
assert.deepEqual(parseProject(serializeProject(cadReview)),cadReview);
const badCAD=mutate=>{
 const file=structuredClone(cadData);
 mutate(file.operations.map(op=>op.parameters),file);
 assert.throws(()=>parseProject(JSON.stringify(file)));
};
badCAD(p=>{p[0].cadFaces[0]='occt:1234567890abcdef';});
badCAD(p=>{p[0].assemblyIds=['i5','i4'];p[0].cadFaces[0]='i5:occt:1234567890abcdef';});
badCAD(p=>{p[1].assemblyIds=['i1'];p[1].cadParallelFaces=['i1:step-face-'+'1'.repeat(32)];});
badCAD(p=>{p[1].cadParallelFaces=['i3:step-face-x'];});
badCAD(p=>{p[2].cadProfile.matchKey='i4:circle:role:key';});
badCAD(p=>{p[2].cadProfile.matchKey='i3: ';});
badCAD(p=>{p[2].cadProfile.z=-4200;});
badCAD(p=>{p[2].cadProfile.circle.center[0]=-2;});
badCAD(p=>{p[3].cadProfiles[0].matchKey='i5:circle:role:key';});
badCAD(p=>{p[4].cadPocket.matchKey='missing:floor:0';});
badCAD(p=>{p[4].cadPocket.loops[0][0][0]=9000;});
badCAD(p=>{p[5].drillHoles[0].matchKey='i4:circle:role:key';});
badCAD(p=>{p[5].drillHoles[0].xy[1]=5010;});
badCAD((p,file)=>{file.draft.parameters.cadFaces[0]='i5:occt:fedcba9876543210';});
badCAD((p,file)=>{file.assembly.sources[1].model.cadFaceRanges[0].id='i3:occt:1234567890abcdef';});
// A legacy CAD operation still uses the root STEP, without instance prefixes.
const primary=structuredClone(single);
primary.originalModel=stepModel;
primary.source=stepSource;
primary.draft.parameters=primary.operations[0].parameters={
 operation:'parallel',tool:'ball',areaMode:'faces',cadFaces:['occt:1234567890abcdef']};
const singleCAD=parseProject(serializeProject(primary));
assert.deepEqual(singleCAD.operations[0].parameters.cadFaces,primary.draft.parameters.cadFaces);
const oldLayout={...primary,assembly:{size:[150,80,10],selectedId:'i3',sources:[assembly.sources[1]],instances:[assembly.instances[2]]}};
const oldRaw=serializeProject(oldLayout);
assert.equal(JSON.parse(oldRaw).version,24);
assert.deepEqual(parseProject(oldRaw).operations,singleCAD.operations);
primary.draft.parameters={...contour,cadProfile:first};
assert.throws(()=>serializeProject(primary),'legacy coordinate limits remain in force');

// The wrapper also preserves existing strategy-specific version safeguards.
const adaptive=structuredClone(input);
adaptive.operations[0].parameters={operation:'adaptive2d',tool:'flat',adaptive2dStrategy:'auto',adaptive2dMotion:'continuous'};
const wrapped=JSON.parse(serializeProject(adaptive));
assert.equal(wrapped.modelVersion,20);
assert.equal(wrapped.baseVersion,legacy.version);
assert.equal(parseProject(JSON.stringify(wrapped)).operations[0].parameters.adaptive2dStrategy,'auto');

const batch=structuredClone(input);
batch.source=batch.assembly.sources[0].source=null;
batch.assembly.sources[1]={id:'s2',name:'Peça',model:photoBlock(8,5,2),source:null};
batch.assembly.size=[400,250,32];
batch.assembly.instances=Array.from({length:256},(_,i)=>({
 id:'i'+i,sourceId:i%2?'s1':'s2',name:'Cópia '+i,
 position:[(i%16)*25,Math.floor(i/16)*15,0],rotation:[0,0,0]
}));
assert.deepEqual(parseProject(serializeProject(batch)).assembly,batch.assembly);
// An index may exceed the individual file limit without any single source
// exceeding it. The 256 placements below still serialize just one mesh.
const repeated=structuredClone(batch);
repeated.originalModel.triangles=Array.from({length:84},()=>repeated.originalModel.triangles).flat();
repeated.assembly.sources.length=1;
for(const inst of repeated.assembly.instances)inst.sourceId='s1';
const lastFace=repeated.originalModel.triangles.length*256-1;
assert.ok(lastFace>250000);
repeated.draft.parameters=repeated.operations[0].parameters={...parameters,assemblyIds:['i255'],areaFaces:[lastFace]};
const repeatedRaw=serializeProject(repeated);
assert.equal(repeatedRaw.match(/triangles-f64le-base64/g).length,1);
assert.deepEqual(parseProject(repeatedRaw).operations[0].parameters.areaFaces,[lastFace]);
// A size preflight must not walk or encode a mesh, even for a large batch.
// Length-only stand-ins fail if preflight attempts to read individual faces.
const counts=new Proxy({length:250000},{get(target,key){
 assert.equal(key,'length');return target.length;
}});
const large={...batch.assembly,sources:batch.assembly.sources.map(s=>({...s,model:{...s.model,triangles:counts}}))};
assert.equal(checkAssemblyBudget(large),large,'256 instances reference only two meshes');
assert.throws(()=>checkAssemblyBudget({...large,sources:[...large.sources,{...large.sources[0],id:'s3'}]}),/64 MB/);
const withMetadata=source=>({...large,sources:[large.sources[0],{...large.sources[1],source}]});
assert.throws(()=>checkAssemblyBudget(withMetadata({...stepSource,step:{...stepSource.step,data:'A'.repeat(20000000)}})),/64 MB/);
assert.throws(()=>checkAssemblyBudget(withMetadata({...source,reliefEditor:{original:'B'.repeat(15000000),field:'C'.repeat(5000000)}})),/64 MB/);
assert.throws(()=>checkAssemblyBudget({...large,sources:large.sources.map(s=>({...s,model:{...s.model,cadFaceRanges:counts}}))}),/64 MB/);
const nearLimit=withMetadata({...stepSource,step:{...stepSource.step,data:'A'.repeat(18700000)}});
assert.doesNotThrow(()=>checkAssemblyBudget(nearLimit));
assert.throws(()=>checkAssemblyBudget({...nearLimit,instances:nearLimit.instances.map(i=>({...i,name:'界'.repeat(255)}))}),/64 MB/);
batch.assembly.instances.push({...batch.assembly.instances[0],id:'extra'});
assert.throws(()=>serializeProject(batch));

function corrupt(mutate){
 const file=structuredClone(saved);
 mutate(file);
 assert.throws(()=>parseProject(JSON.stringify(file)));
}
corrupt(f=>{delete f.assembly;});
corrupt(f=>{f.version=PROJECT_VERSION;});
corrupt(f=>{f.modelVersion=24;});
corrupt(f=>{f.drawing={};});
corrupt(f=>{f.assembly.size[1]=0;});
corrupt(f=>{f.assembly.selectedId='missing';});
corrupt(f=>{f.assembly.sources[0].model=f.model;});
corrupt(f=>{f.assembly.sources[1].source.step.toleranceMM=.1;});
corrupt(f=>{f.assembly.sources[1].model.data='';});
corrupt(f=>{f.assembly.sources[1].id='s1';});
corrupt(f=>{f.assembly.instances[0].sourceId='unknown';});
corrupt(f=>{f.assembly.instances[1].id='i1';});
corrupt(f=>{f.assembly.instances[0].position=[0,null,0];});
corrupt(f=>{f.assembly.instances[0].rotation=[0,1];});
assert.throws(()=>serializeProject({...input,originalModel:photoBlock(21,10,4)}));
assert.throws(()=>serializeProject({...input,source:{...source,key:'changed'}}));
const otherDrawing=structuredClone(input);
otherDrawing.assembly.sources[1].model.dxf={};
assert.throws(()=>serializeProject(otherDrawing));
const photo={operation:'photo',tool:'vbit',diameter:6,vAngle:60,tipDiameter:0,flute:4,depth:1,
 photo:{name:'foto.png',original:btoa('image'),sourceWidth:2,sourceHeight:2,crop:{x:0,y:0,w:2,h:2},
  widthMM:20,cols:2,rows:2,pixels:btoa('12345678'),angle:0,spacing:1,contrast:1,invert:false}};
const withPhoto={...single,draft:{...single.draft,parameters:photo}};
assert.doesNotThrow(()=>serializeProject(withPhoto));
assert.throws(()=>serializeProject({...withPhoto,assembly}),/Montagem/);
corrupt(f=>{f.operations[0].parameters=photo;});
console.log('Fixed-stock projects, part targets, combined face indices, drafts, saved margins, CAD links and legacy checks passed.');
