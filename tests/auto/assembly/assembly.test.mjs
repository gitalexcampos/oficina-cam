import assert from 'node:assert/strict';
import {normalize,rotateModel} from '../../../src/cam/engine.js';
import {createAssembly,instanceGeometry,assemblyWarnings,validateAssembly,addAssemblyModel,replaceAssemblySource,duplicateInstance,patternInstances,rotateInstance,removeInstance} from '../../../src/assembly/assembly.js';

const close=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9,JSON.stringify({a,b})));};
const fails=(fn,reason)=>assert.throws(fn,{code:'assembly.'+reason});
// Asymmetric wedge. Its rotated bounds are smaller than a rotated box.
const model=normalize([[0,0,4,20,0,4,0,10,4],[0,0,4,0,0,0,20,0,4],[0,0,4,0,10,4,0,0,0],[0,10,4,20,0,4,0,0,0]]);
const source={name:'Wedge.step',format:'step'},size=[120,90,16],position=[5,7,2],rotation=[0,0,0];
const a=createAssembly({model,source,size,position,rotation}),id=a.selectedId;
const snapshot=structuredClone(a);
assert.equal(validateAssembly(a),a);
assert.equal(a.sources[0].model,model);
assert.equal(a.sources[0].source,source);
assert.deepEqual(instanceGeometry(a,a.instances[0]),{size:[20,10,4],matrix:[1,0,0,0,1,0,0,0,1],offset:[5,7,6]});
position[0]=99;rotation[1]=99;size[0]=99;
assert.deepEqual(a,snapshot);
assert.deepEqual(createAssembly({model,size:[100,40,6]}).instances[0].position,[40,15,0]);
assert.deepEqual(createAssembly({model,rotation:[0,90,0]}).size,[4,10,20]);

for(const angles of [[0,0,0],[90,0,0],[0,90,0],[0,0,90],[-450,720,180],[11,-23,45],[0,0,-45]]){
 const next=rotateInstance(a,id,angles),inst=next.instances[0],expected=rotateModel(model,angles);
 const {size:s,matrix:m,offset:o}=instanceGeometry(next,inst);
 close(s,expected.size);
 close(inst.position,[15-s[0]/2,12-s[1]/2,2]);
 for(const [index,t] of model.triangles.entries())for(let i=0;i<9;i+=3){
  const transformed=[0,1,2].map(k=>m[k*3]*t[i]+m[k*3+1]*t[i+1]+m[k*3+2]*t[i+2]+o[k]);
  const target=expected.triangles[index].slice(i,i+3).map((v,k)=>v+inst.position[k]+(k===2?s[2]:0));
  close(transformed,target);
 }
 s[0]=m[0]=o[0]=999;
 close(instanceGeometry(next,inst).size,expected.size);
 assert.deepEqual(rotateInstance(next,id,[0,0,0]).instances[0].position.map(Math.round),[5,7,2]);
}
const dup=duplicateInstance(a,id);
assert.equal(dup.sources,a.sources);
assert.equal(dup.instances[1].sourceId,a.sources[0].id);
assert.equal(dup.selectedId,dup.instances[1].id);
assert.deepEqual(dup.instances[1].position,[30,7,2]);
assert.deepEqual(assemblyWarnings(dup),{outside:[],overlaps:[]});
const second=normalize([[0,0,0,5,3,7,0,3,2]]);
const mixed=addAssemblyModel(dup,{model:second,name:'Second.stl'});
assert.equal(mixed.sources[1].model,second);
assert.equal(mixed.instances.length,3);
assert.deepEqual(assemblyWarnings(mixed),{outside:[],overlaps:[]});
const reduced=removeInstance(mixed,id);
assert.equal(reduced.sources.length,2);
assert.equal(reduced.selectedId,mixed.selectedId);
const remaining=removeInstance(reduced,dup.selectedId);
assert.equal(remaining.sources.length,1);
assert.equal(remaining.sources[0].model,second);
assert.deepEqual(removeInstance(dup,dup.selectedId),a);
assert.deepEqual(a,snapshot);

const grid=patternInstances(a,id,{columns:3,rows:2,gapX:4,gapY:2,center:true});
assert.deepEqual(grid.instances.map(i=>i.position),[[26,34,2],[50,34,2],[74,34,2],[26,46,2],[50,46,2],[74,46,2]]);
assert.deepEqual(grid.sources,a.sources);
assert.equal(grid.selectedId,id);
assert.deepEqual(assemblyWarnings(grid),{outside:[],overlaps:[]});
// All instances use their source revision. Preserve manual labels, the
// selected second source and the exact lower corner, even when it no longer fits.
const oneTurn=rotateInstance(grid,grid.instances[1].id,[90,0,0]);
const oneMore=duplicateInstance(oneTurn,oneTurn.instances[1].id);
const withOther=addAssemblyModel(oneMore,{model:second,name:'Other.stl'});
const before={...withOther,instances:withOther.instances.map((item,i)=>i===2?{...item,name:'Wedge.step (left)'}:item)};
const oldState=structuredClone(before);
assert.deepEqual(assemblyWarnings(before),{outside:[],overlaps:[]});
const larger=normalize([[0,0,0,60,0,0,0,20,-7]]),revision={name:'New.step',format:'step'};
const revised=replaceAssemblySource(before,'s1',{model:larger,source:revision});
assert.equal(revised.selectedId,before.selectedId);
assert.equal(revised.sources[0].source,revision);
assert.equal(revised.sources[0].model,larger);
assert.equal(revised.sources[1],before.sources[1]);
assert.equal(revised.instances.at(-1),before.instances.at(-1));
assert.deepEqual(revised.instances.map(item=>item.name),['New.step','New.step (2)','Wedge.step (left)','New.step (4)','New.step (5)','New.step (6)','New.step (2) (7)','Other.stl']);
for(const [index,item] of revised.instances.entries()){
 assert.deepEqual(item.position,before.instances[index].position);
 assert.deepEqual(item.rotation,before.instances[index].rotation);
 assert.deepEqual(instanceGeometry(revised,item).size,item.sourceId==='s1'?rotateModel(larger,item.rotation).size:second.size);
}
assert.ok(assemblyWarnings(revised).outside.includes(grid.instances[2].id));
assert.ok(assemblyWarnings(revised).overlaps.some(([x,y])=>x===id&&y===grid.instances[1].id));
assert.equal(replaceAssemblySource(revised,'s1',{model,name:'Manual.stl'}).sources[0].source,null);
fails(()=>replaceAssemblySource(before,'missing',{model}),'invalid');
fails(()=>replaceAssemblySource(before,'s1',{model:{...model,dxf:{}}}),'unsupported');
assert.deepEqual(before,oldState);
const turned=patternInstances(rotateInstance(a,id,[0,0,90]),id,{columns:2,rows:2,gapX:1,gapY:2});
assert.deepEqual(turned.instances.map(i=>i.position),[[10,2,2],[21,2,2],[10,24,2],[21,24,2]]);
const touching=patternInstances(a,id,{rows:1,columns:2});
assert.deepEqual(assemblyWarnings(touching),{outside:[],overlaps:[]});
const move=(position)=>({...dup,instances:[dup.instances[0],{...dup.instances[1],position}]});
for(const pos of [[-1,7,2],[101,7,2],[5,-2,2],[5,81,2],[5,7,-1],[5,7,13]]){
 const draft=move(pos);
 assert.equal(validateAssembly(draft),draft);
 assert.deepEqual(assemblyWarnings(draft).outside,[dup.selectedId]);
}
assert.deepEqual(assemblyWarnings(move([24,7,2])).overlaps,[[id,dup.selectedId]]);
// A different Z range does not give a three-axis spindle access to the lower part.
assert.deepEqual(assemblyWarnings(move([5,7,6])).overlaps,[[id,dup.selectedId]]);
assert.deepEqual(assemblyWarnings(move([5,7,5.999])).overlaps,[[id,dup.selectedId]]);
const full=duplicateInstance(createAssembly({model}),id);
assert.deepEqual(assemblyWarnings(full).outside,[full.selectedId]);

// Moving or drawing a pattern must not project the same mesh repeatedly.
let reads=0;
const counted={...model,triangles:new Proxy(model.triangles,{get(t,k){if(k===Symbol.iterator)reads++;return Reflect.get(t,k);}})};
const large=createAssembly({model:counted,rotation:[45,20,10],size:[800,800,50]}),start=reads;
const many=patternInstances(large,large.selectedId,{columns:16,rows:16,gapX:2,gapY:3,center:true});
assert.equal(many.instances.length,256);
assert.equal(new Set(many.instances.map(i=>i.id)).size,256);
assert.equal(many.sources.length,1);
assert.deepEqual(assemblyWarnings(many),{outside:[],overlaps:[]});
assert.equal(reads,start);
fails(()=>duplicateInstance(many,many.selectedId),'limit');
fails(()=>addAssemblyModel(many,{model}),'limit');
fails(()=>patternInstances(a,id,{columns:1,rows:257}),'limit');
fails(()=>patternInstances(dup,id,{columns:16,rows:16}),'limit');
for(const params of [{columns:0},{rows:1.1},{gapX:-1},{gapY:Infinity},{center:1}])fails(()=>patternInstances(a,id,{columns:1,rows:1,...params}),'pattern');
fails(()=>removeInstance(a,id),'last');
fails(()=>removeInstance(a,'missing'),'invalid');
fails(()=>validateAssembly({...a,selectedId:'missing'}),'invalid');
fails(()=>validateAssembly({...a,instances:[...a.instances,...a.instances]}),'invalid');
fails(()=>validateAssembly({...a,sources:dup.sources.concat(dup.sources)}),'invalid');
fails(()=>validateAssembly({...a,instances:[{...a.instances[0],sourceId:'s9'}]}),'invalid');
fails(()=>createAssembly({model,size:[10,0,4]}),'size');
fails(()=>rotateInstance(a,id,[0,360001,0]),'rotation');
fails(()=>createAssembly({model,position:[0,NaN,2]}),'position');
fails(()=>createAssembly({model:{...model,dxf:{}}}),'unsupported');
fails(()=>addAssemblyModel(a,{model,source:{format:'photo'}}),'unsupported');
fails(()=>createAssembly({model:{...model,size:[1,1,1]}}),'model');
fails(()=>createAssembly({model:{...model,triangles:[[NaN,0,0,0,0,0,0,0,0]]}}),'model');
assert.deepEqual(a,snapshot);
console.log('PASS: assembly transforms match CAM, shared source/cache, placement, centered and rotated arrays, 256 instances, removal, bounds warnings and validation.');
