import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyChamferJobs,checkChamferNeighbors} from '../../../src/assembly/assembly-machining.js';
import {generate,gcode,resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {modelContourLines} from '../../../src/cam/2d/model-lines.js';
import {chamferCADId,chamferEdges,chamferSelections} from '../../../src/cam/2d/chamfer-geometry.js';
import {previewChamfer} from '../../../src/cam/2d/chamfer.js';
import {defaultVBits} from '../../../src/tools/tool-library.js';
import {motionPlan} from '../../../src/simulation/simulation.js';

const p={...defaultVBits().find(t=>t.vAngle===90),operation:'chamfer',areaMode:'silhouette',
 assemblyIds:['i1','i2'],chamferAutoChain:true,chamferAutoSide:true,
 silhouetteSide:'outside',profileLineSide:'left',chamferMode:'sharp',chamferWidth:.5,chamferDepth:.5,
 chamferDimension:'width',chamferPasses:1,millDirection:'climb',chamferTipOffset:.2,blankConfirmed:true,
 meshTolerance:.01,allowance:0,originPoint:0,originAxis:'x+',originRef:'stock',originZ:'model-top',
 resolution:.5,depth:1,step:1,direction:'x',safe:6,top:0,limitTopRef:'model-top',limitBottomRef:'model-bottom',
 limitTopOffset:0,limitBottomOffset:0,marginX:0,marginY:0,bottomMargin:0,meshMode:'adaptive',pathControl:'continuous'};

function plate(){
 const v=[0,-8].flatMap(z=>[[0,0],[30,0],[30,24],[0,24]].map(q=>[...q,z]));
 const faces=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
 return {size:[30,24,8],triangles:faces.flatMap(([a,b,c,d])=>[[a,b,c],[a,c,d]].map(f=>f.flatMap(i=>v[i])))};
}
function layout(gap=12){
 return {size:[90,40,8],selectedId:'i1',sources:[{id:'s1',name:'plate',model:plate()}],
  instances:[4,34+gap].map((x,i)=>({id:'i'+(i+1),name:'copy '+i,sourceId:'s1',rotation:[0,0,0],position:[x,4,0]}))};
}
function line(model,partIndex,direction='front'){
 const {start,count,min,max,id}=model.assemblyParts[partIndex];
 const which=direction==='front'?1:0,target=which?min[1]:max[0];
 const selected=modelContourLines({size:model.size,triangles:model.triangles.slice(start,start+count)}).find(({a,b})=>
  a[which]===target&&b[which]===target&&a[2]===0&&b[2]===0);
 return {...selected,id:id+':'+selected.id};
}
function preview(model,child){
 const {p,part,job}=child;
 const context={origin:resolveOrigin(model.size,p),limits:resolveMachiningLimits(model.size,p),job,
  checkNeighbors:result=>checkChamferNeighbors(model,part,result)};
 return previewChamfer(child.model,p,context,chamferEdges(child.model,p,context));
}

test('shared source, distinct side IDs, independent retracts and NC proof tied to the entire selection',()=>{
 const model=assemblyCamModel(layout());
 const lines=[line(model,1),line(model,0)];
 assert.equal(lines[0].id.slice(3),lines[1].id.slice(3));
 const settings={...p,areaMode:'model-lines',profileLines:lines,chamferSides:[{id:lines[0].id,side:'right'}]};
 const job={profileLineSources:lines},before=structuredClone(settings);
 const jobs=assemblyChamferJobs(model,settings,job);
 assert.equal(jobs[0].p.chamferSides,undefined);
 assert.deepEqual(jobs[1].p.chamferSides,[{id:lines[0].id.slice(3),side:'right'}]);
 const result=generate(model,settings,undefined,job);
 assert.deepEqual(settings,before);
 assert.deepEqual(result.p.chamferSides,settings.chamferSides);
 assert.deepEqual(result.chamfer.edges.map(e=>e.members[0].id),[lines[1].id,lines[0].id]);
 assert.deepEqual(result.chamfer.edges.map(e=>e.side),['right','right']);
 assert.deepEqual(result.pathContinuations,[false,true,false,true]);
 for(const [i,child] of jobs.entries()){
  const view=preview(model,child);
  assert.equal(view.error,undefined);
  assert.deepEqual(view.chains[0].xy,result.paths[2*i+1].map(q=>q.slice(0,2)));
 }
 const rapid=motionPlan(result).segments.filter(s=>s.kind==='rapid'&&(s.a[0]!==s.b[0]||s.a[1]!==s.b[1]));
 assert.ok(rapid.length&&rapid.every(s=>Math.min(s.a[2],s.b[2])===result.p.safe));
 assert.match(gcode(result),/G1\b/);
 for(const alter of [
  r=>r.p.assemblyIds.reverse(),
  r=>r.chamferParts[1].min[0]++,
  r=>r.chamfer.edges[0].members[0].id=lines[0].id,
  r=>r.p.chamferSides[0].id=lines[1].id
 ]){
  const changed=structuredClone(result);
  alter(changed);
  assert.throws(()=>gcode(changed),/alterado/);
 }
 const flipped={...settings,chamferSides:[{id:lines[0].id,side:'left'}]};
 const edited=assemblyChamferJobs(model,flipped,job);
 assert.equal(preview(model,edited[0]).error,undefined);
 assert.match(preview(model,edited[1]).error.message,/folga/);
 assert.throws(()=>generate(model,flipped,undefined,job),/folga/);
});

test('unscoped, duplicate, stale, cross-part and discarded selectors cannot generate an assembly cut',()=>{
 const model=assemblyCamModel(layout()),first=line(model,0),second=line(model,1);
 const s={...p,areaMode:'model-lines',profileLines:[first]};
 const job={profileLineSources:[first]};
 assert.equal(generate(model,s,undefined,job).chamfer.edges.length,1);
 for(const patch of [
  {assemblyIds:['i2']},{profileLines:[first,first]},{profileLines:[{...first,id:second.id}]},
  {areaMode:'silhouette'},{areaMode:'cad-profile'},{profileLines:[]},
  {profileLines:[{...first,id:'i1:step-4'}]},
  ...[second.id,first.id.slice(3),'i1:mesh-999','i9:mesh-1'].map(id=>({chamferSides:[{id,side:'right'}]}))
 ])assert.throws(()=>generate(model,{...s,...patch},undefined,job));
 assert.throws(()=>generate(model,s,undefined,{profileLineSources:[{...second,id:first.id}]}));
 assert.throws(()=>generate(model,{...s,operation:'profile2d'},undefined,job),/unsupportedArea/);
});

test('silhouette and face overrides use the rim of each placed instance',()=>{
 const model=assemblyCamModel(layout());
 for(const settings of [p,{...p,areaMode:'faces',areaFaces:[0,1,12,13]}]){
  const jobs=assemblyChamferJobs(model,settings);
  const ids=jobs.map(child=>child.part.id+':'+chamferSelections(child.model,child.p)[0].id);
  const manual={...settings,chamferSides:[{id:ids[1],side:'outside'}]};
  const result=generate(model,manual);
  assert.deepEqual(result.chamfer.edges.map(e=>e.id),ids);
  assert.match(gcode(result),/G1\b/);
  assert.throws(()=>generate(model,{...manual,chamferSides:[{id:ids[0].slice(3),side:'outside'}]}));
  assert.throws(()=>generate(model,{...manual,chamferSides:[{id:ids[1],side:'inside'}]}),/folga/);
 }
});

test('a close neighboring copy blocks both preview and calculation, even when not targeted',()=>{
 const model=assemblyCamModel(layout(.1)),right=line(model,0,'right');
 const settings={...p,areaMode:'model-lines',assemblyIds:['i1'],profileLines:[right],chamferSides:[{id:right.id,side:'right'}]};
 const job={profileLineSources:[right]};
 const [child]=assemblyChamferJobs(model,settings,job);
 const view=preview(model,child);
 assert.equal(view.error.code,'assembly.partCollision');
 assert.deepEqual(view.error.chamferIds,[right.id.slice(3)]);
 assert.throws(()=>generate(model,settings,undefined,job),/partCollision/);
});

test('a rotated STEP instance, its twin and an STL share one operation without sharing overrides',async()=>{
 const file=readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url));
 const occt=await initializeOCCT();
 const {model:cad,translationMM}=convertCADMesh(occt.ReadStepFile(file,{linearUnit:'millimeter',
  linearDeflectionType:'absolute_value',linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25}));
 const source={format:'step',step:encodeSTEPSource(Uint8Array.from(file).buffer,translationMM)};
 const assembly=layout();
 assembly.size=[165,65,8];
 assembly.sources.push({id:'s2',name:'cad',model:cad,source});
 assembly.instances=[
  {id:'i1',name:'CAD',sourceId:'s2',position:[5,5,0],rotation:[0,0,0]},
  {id:'i2',name:'Rotated',sourceId:'s2',position:[68,5,0],rotation:[0,0,90]},
  {id:'i3',name:'Mesh',sourceId:'s1',position:[122,5,0],rotation:[0,0,0]}
 ];
 const model=assemblyCamModel(assembly),api=assemblyCAD(assembly,model),ids=['i1','i2','i3'];
 const profiles=api.profiles(ids).filter(q=>q.circle&&Math.abs(q.z)<.0001);
 assert.equal(profiles.length,2);
 const first=api.partView('i1').oriented;
 const top=modelContourLines(first,{source,original:cad,includeArcs:true}).filter(line=>Math.abs(line.a[2])<.0001)
  .map(line=>({...line,id:'i1:'+line.id}));
 const lines=[...top,line(model,2)],job={profileLineSources:lines};
 const id='i2:'+chamferCADId(profiles[1]);
 const settings={...p,assemblyIds:ids,areaMode:'cad-profile',cadProfiles:profiles,profileLines:lines,
  chamferSides:[{id,side:'inside'},{id:lines.at(-1).id,side:'right'}]};
 api.validate(settings);
 const jobs=assemblyChamferJobs(model,settings,job);
 assert.deepEqual(jobs.map(j=>j.p.areaMode),['cad-profile','cad-profile','model-lines']);
 assert.deepEqual(jobs.map(j=>j.p.chamferSides?.length??0),[0,1,1]);
 for(const child of jobs)assert.equal(preview(model,child).error,undefined);
 const result=generate(model,settings,undefined,job);
 assert.deepEqual(result.chamfer.edges.map(e=>e.side),['inside','outside','inside','right']);
 assert.equal(result.chamfer.edges[2].id,id);
 assert.match(gcode(result),/G1\b/);
 assert.throws(()=>generate(model,{...settings,chamferSides:[{id:id.replace('i2:','i1:'),side:'inside'}]},undefined,job));
 const missing={...settings,assemblyIds:['i1','i3']};
 assert.throws(()=>generate(model,missing,undefined,job),/wrongArea/);
});

test('a fixture only on the second copy blocks the job, with the first preview still clear',()=>{
 const model=assemblyCamModel(layout());
 const lines=[line(model,0),line(model,1)];
 const settings={...p,areaMode:'model-lines',profileLines:lines};
 const clamp={id:'clamp',name:'clamp',type:'box',x:57,y:3.7,z:0,width:1,depth:1,height:1,clearance:.1};
 const job={profileLineSources:lines,fixtures:[clamp]};
 const jobs=assemblyChamferJobs(model,settings,job);
 assert.equal(preview(model,jobs[0]).error,undefined);
 assert.equal(preview(model,jobs[1]).error.code,'FIXTURE_COLLISION');
 assert.throws(()=>generate(model,settings,undefined,job),e=>e.code==='FIXTURE_COLLISION');
 const clear=generate(model,settings,undefined,{...job,fixtures:[{...clamp,y:35}]});
 assert.match(gcode(clear),/G1\b/);
});
