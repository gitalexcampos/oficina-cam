import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import initializeOCCT from 'occt-import-js';
import {CAD_TOLERANCE_MM,convertCADMesh,encodeSTEPSource} from '../../../src/importers/model-import.js';
import {createAssembly,duplicateInstance,removeInstance,replaceAssemblySource,rotateInstance} from '../../../src/assembly/assembly.js';
import {assemblyCAD} from '../../../src/assembly/assembly-cad.js';
import {assemblyCamModel,assemblySceneChanged,updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
import {assemblyChamferLines,assemblyChamferSources} from '../../../src/assembly/assembly-chamfer.js';
import {assemblyChamferJobs} from '../../../src/assembly/assembly-machining.js';
import {chamferCADId,chamferSelections} from '../../../src/cam/2d/chamfer-geometry.js';
import {detectCavity} from '../../../src/cam/3d/cavity.js';
import {resolveMachiningLimits} from '../../../src/cam/engine.js';
import {updateConfigurationCAD} from '../../../src/projects/configuration-cad-update.js';

const occt=await initializeOCCT();
const bytes=Uint8Array.from(readFileSync(new URL('../../fixtures/closed-profile-hole.step',import.meta.url)));
const raw=occt.ReadStepFile(bytes,{linearUnit:'millimeter',linearDeflectionType:'absolute_value',
 linearDeflection:CAD_TOLERANCE_MM,angularDeflection:.25});
const {model,translationMM}=convertCADMesh(raw,{cadTessellationToleranceMM:CAD_TOLERANCE_MM});
const source={format:'step',name:'part.step',step:encodeSTEPSource(bytes.buffer,translationMM)};
const targets=['i1','i2'];
const base={operation:'chamfer',areaMode:'silhouette',assemblyIds:targets,top:0,marginX:0,marginY:0,bottomMargin:0,
 limitTopRef:'model-top',limitBottomRef:'model-bottom',originRef:'stock',originPoint:0,originZ:'stock-top',
 originAxis:'x+',safe:5,blankConfirmed:true,chamferAutoSide:true,chamferAutoChain:true,silhouetteSide:'outside'};
const layout=duplicateInstance(createAssembly({model,source,size:[240,100,8],position:[2,4,0]}),'i1');
const placed=assemblyCamModel(layout);
const move=(before,id,position)=>({...before,instances:before.instances.map(part=>part.id===id?{...part,position}:part)});
const moved=move(layout,'i2',[121.123,30.456,0]);
const rims=(stock,p)=>assemblyChamferJobs(stock,p).flatMap(({part,model,p})=>
 chamferSelections(model,p,{limits:resolveMachiningLimits(model.size,p)}).map(edge=>part.id+':'+edge.id));

test('A moved copy retains its own complete silhouette and never lends its side to the other copy',()=>{
 const before=rims(placed,base);
 const p={...base,chamferSides:[{id:before.find(id=>id.startsWith('i2:')),side:'outside'}]};
 const saved=structuredClone(p),after=assemblyCamModel(moved);
 const {param,review}=updateAssemblyParameters(p,moved,{previous:layout,previousModel:placed,model:after});
 assert.equal(review,false);
 assert.equal(param.blankConfirmed,false);
 assert.deepEqual(p,saved);
 assert.equal(param.chamferSides[0].id,rims(after,base).find(id=>id.startsWith('i2:')));
 assert.notEqual(param.chamferSides[0].id,p.chamferSides[0].id);
 const duplicated=updateAssemblyParameters(p,duplicateInstance(layout,'i2'),{previous:layout});
 assert.equal(duplicated.review,false);
 assert.deepEqual(duplicated.param.chamferSides,p.chamferSides);
 assert.deepEqual(duplicated.param.assemblyIds,targets);
});

test('CAD loop and directed line with distinct manual sides survive XY translation and a round trip',()=>{
 const cadProfile=assemblyCAD(layout,placed).profiles(['i2']).find(c=>c.circle&&c.z===0);
 const line=assemblyChamferLines(layout,placed,['i2']).find(e=>e.a[2]===0);
 const p={...base,areaMode:'cad-profile',cadProfile,profileLines:[line],
  chamferSides:[{id:'i2:'+chamferCADId(cadProfile),side:'inside'},{id:line.id,side:'right'}]};
 const {param,review}=updateAssemblyParameters(p,moved,{previous:layout});
 assert.equal(review,false);
 assert.deepEqual(param.chamferSides,p.chamferSides);
 assert.notDeepEqual(param.profileLines[0].a,line.a);
 assert.notDeepEqual(param.cadProfile.circle.center,cadProfile.circle.center);
 const stock=assemblyCamModel(moved);
 assemblyCAD(moved,stock).validate(param);
 assert.deepEqual(assemblyChamferSources(moved,stock,targets,param.profileLines),param.profileLines);
 const back=updateAssemblyParameters(param,layout,{previous:moved});
 assert.equal(back.review,false);
 assert.deepEqual(back.param.profileLines,p.profileLines);
 assemblyCAD(layout,placed).validate(back.param);
});

test('Selected facets follow a surviving copy after deleting an unselected sibling',()=>{
 const part=placed.assemblyParts[1];
 const areaFaces=placed.triangles.flatMap((t,i)=>i>=part.start&&[2,5,8].every(k=>t[k]===0)?[i]:[]);
 const p={...base,assemblyIds:['i2'],areaMode:'faces',areaFaces};
 p.chamferSides=[{id:rims(placed,p)[0],side:'outside'}];
 const result=updateAssemblyParameters(p,removeInstance(layout,'i1'),{previous:layout});
 assert.equal(result.review,false);
 assert.deepEqual(result.param.areaFaces,areaFaces.map(i=>i-part.start));
 assert.deepEqual(result.param.chamferSides,p.chamferSides);
});

test('A translated mesh edge cannot borrow the identically numbered edge of another copy',()=>{
 const stl=duplicateInstance(createAssembly({model,name:'part.stl',size:[240,100,8],position:[2,4,0]}),'i1');
 const stock=assemblyCamModel(stl);
 const lines=targets.map(id=>assemblyChamferLines(stl,stock,[id]).find(edge=>edge.a[2]===0));
 assert.equal(lines[0].id.slice(3),lines[1].id.slice(3));
 const p={...base,areaMode:'model-lines',profileLines:lines,chamferSides:[{id:lines[1].id,side:'left'}]};
 const relocated=move(stl,'i2',[121.123,30.456,0]);
 const {param,review}=updateAssemblyParameters(p,relocated,{previous:stl});
 assert.equal(review,false);
 assert.deepEqual(param.profileLines[0],lines[0]);
 assert.notDeepEqual(param.profileLines[1],lines[1]);
 assert.deepEqual(param.chamferSides,p.chamferSides);
 assert.deepEqual(assemblyChamferSources(relocated,assemblyCamModel(relocated),targets,param.profileLines),param.profileLines);
 const counterfeit={...p,profileLines:[{...lines[0],id:lines[1].id}]};
 assert.equal(updateAssemblyParameters(counterfeit,relocated,{previous:stl}).review,true);
});

test('Cavity selection follows the selected hole, including its seed, bounds and side',()=>{
 const hole=assemblyCAD(layout,placed).profiles(['i2']).find(c=>c.circle&&c.z===0);
 const [x,y]=hole.circle.center;
 const p={...base,areaMode:'cavity',areaCavities:[detectCavity(placed,{x,y,z:0})]};
 p.chamferSides=[{id:rims(placed,p)[0],side:'inside'}];
 const {param,review}=updateAssemblyParameters(p,moved,{previous:layout});
 assert.equal(review,false);
 const updated=param.areaCavities[0],after=assemblyCamModel(moved);
 const center=assemblyCAD(moved,after).profiles(['i2']).find(c=>c.circle&&c.z===0).circle.center;
 assert.ok(updated.seed.every((v,i)=>Math.abs(v-center[i])<1e-8));
 assert.equal(param.chamferSides[0].id,rims(after,param)[0]);
});

test('A stale identity, source change, lost target, rotation or Z move requires review',()=>{
 const line=assemblyChamferLines(layout,placed,['i2']).find(e=>e.a[2]===0);
 const p={...base,areaMode:'model-lines',profileLines:[line],chamferSides:[{id:line.id,side:'left'}]};
 const changed=replaceAssemblySource(layout,'s1',{model,source:{...source,step:{...source.step,data:'changed'}}});
 assert.equal(assemblySceneChanged(layout,changed),true);
 for(const next of [removeInstance(layout,'i2'),rotateInstance(layout,'i2',[0,0,90]),changed,
  {...layout,size:[240,100,12]},replaceAssemblySource(layout,'s1',{model:structuredClone(model),source})]){
  const {param,review}=updateAssemblyParameters(p,next,{previous:layout});
  assert.equal(review,true);
  assert.equal(param.chamferSides,undefined);
  assert.equal(param.profileLines,undefined);
  assert.equal(param.blankConfirmed,false);
 }
 const stale={...p,chamferSides:[{id:line.id.replace('i2:','i1:'),side:'left'}]};
 assert.equal(updateAssemblyParameters(stale,moved,{previous:layout}).review,true);
 assert.equal(updateAssemblyParameters(p,moved,{legacy:true,previous:layout}).review,true);
 const entry={parameters:p,result:{p}};
 const changedState=updateConfigurationCAD({assembly:layout,draft:entry,operations:[entry]},'s1',structuredClone(model),source);
 for(const item of [changedState.draft,...changedState.operations]){
  assert.equal(item.result,undefined);
  assert.equal(item.needsAreaReview,true);
  assert.equal(item.parameters.chamferSides,undefined);
  assert.equal(item.parameters.profileLines,undefined);
 }
});
