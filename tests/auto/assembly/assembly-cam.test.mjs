import assert from 'node:assert/strict';
import {normalize} from '../../../src/cam/engine.js';
import {assemblyCamModel,assemblySceneChanged,assemblyTargetView,assemblyOutline,updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
import {createAssembly,addAssemblyModel,duplicateInstance,rotateInstance,replaceAssemblySource,removeInstance} from '../../../src/assembly/assembly.js';

const wedge=h=>normalize([[0,0,h,20,0,h,0,10,h],[0,0,h,0,0,0,20,0,h],[0,0,h,0,10,h,0,0,0],[0,10,h,20,0,h,0,0,0]]);
const part=wedge(4),a=createAssembly({model:part,name:'A',position:[2,3,1],size:[150,120,20]});
const b=addAssemblyModel(a,{model:wedge(6),name:'B'}),c=duplicateInstance(b,'i1');
const m=assemblyCamModel(c);
assert.equal(m.triangles.length,12);
assert.deepEqual(m.assemblyIssues,{outside:[],overlaps:[]});
assert.deepEqual(m.assemblyParts[0].min,[2,3,-19]);assert.deepEqual(m.assemblyParts[0].max,[22,13,-15]);
assert.deepEqual(m.triangles[0],[2,3,-15,22,3,-15,2,13,-15]);
assert.equal(c.sources.length,2);
assert.equal(assemblySceneChanged(c,{...c,selectedId:'i2'}),false);
assert.equal(assemblySceneChanged(c,{...c,size:[150,120,21]}),true);
assert.equal(assemblySceneChanged(c,rotateInstance(c,'i1',[0,0,90])),true);
const targets=assemblyTargetView(m,['i1','i3']);
assert.deepEqual([...targets.selected],[0,1,2,3,8,9,10,11]);
assert.equal(assemblyOutline(targets).length,6);
assert.equal(assemblyTargetView(m,['i1','i3']),targets);
assert.deepEqual([...assemblyTargetView(m,['i2']).selected],[4,5,6,7]);
const next=replaceAssemblySource(c,'s1',{model:wedge(5)});
assert.equal(assemblySceneChanged(c,next),true);
const refreshed=assemblyCamModel(next);
for(const n of [0,8])assert.equal(refreshed.triangles[n][2],m.triangles[n][2]+1);
assert.equal(refreshed.triangles[4],m.triangles[4]);
const op={operation:'parallel',assemblyIds:['i1','i3'],areaMode:'stock',areaFaces:[2],feed:1200};
const revised=updateAssemblyParameters(op,duplicateInstance(c,'i1'));
assert.deepEqual(revised.param.assemblyIds,['i1','i3']);assert.equal(revised.review,false);
assert.deepEqual(revised.param.areaFaces,[]);assert.deepEqual(op.areaFaces,[2]);
const lost=updateAssemblyParameters(op,removeInstance(c,'i3'));
assert.deepEqual(lost.param.assemblyIds,['i1']);assert.equal(lost.review,true);
for(const p of [{areaMode:'faces',areaFaces:[0]},{areaMode:'cavity',areaCavities:[{}]},
 {areaMode:'cad-pocket',cadPocket:{}},{operation:'drill',drillHoles:[{xy:[10,10]}]},{zRegion:[[1,1],[2,2]]}]){
 const updated=updateAssemblyParameters({...op,...p},next);
 assert.equal(updated.review,true);assert.equal(updated.param.feed,1200);
 assert.equal(updated.param.areaMode,'stock');assert.deepEqual(updated.param.areaFaces,[]);
 for(const k of ['areaCavities','cadPocket','zRegion'])assert.equal(updated.param[k],undefined);
}
assert.deepEqual(updateAssemblyParameters({operation:'face'},c).param.assemblyIds,['i1','i2','i3']);
assert.equal(updateAssemblyParameters({operation:'parallel'},c,{legacy:true}).review,true);
const oversized={...a,sources:[{...a.sources[0],model:{...part,triangles:Array(250000).fill(part.triangles[0]).concat().map((v,i)=>i<4?part.triangles[i]:v)}}],
 instances:Array.from({length:5},(_,i)=>({...a.instances[0],id:'i'+(i+1),position:[i*22,0,0]}))};
assert.equal(assemblyCamModel(oversized).assemblyLimited,true);
console.log('PASS: stock coordinates, scoped silhouettes, shared revisions, invalidation and bounded planning capacity.');
