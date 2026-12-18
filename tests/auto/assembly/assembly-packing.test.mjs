import assert from 'node:assert/strict';
import {createAssembly,duplicateInstance,addAssemblyModel,assemblyWarnings,instanceFootprint} from '../../../src/assembly/assembly.js';
import {packAssembly,applyPacking} from '../../../src/assembly/assembly-packing.js';
import {footprintsConflict} from '../../../src/assembly/assembly-clearance.js';
import {assemblyCamModel,updateAssemblyParameters} from '../../../src/assembly/assembly-cam.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';
function box(x,y,w,h,d=3){
 const a=[x,y,0],b=[x+w,y,0],c=[x+w,y+h,0],e=[x,y+h,0];
 const low=q=>[q[0],q[1],-d],triangles=[[...a,...b,...c],[...a,...c,...e],[...low(a),...low(c),...low(b)],[...low(a),...low(e),...low(c)]];
 for(const [from,to] of [[a,b],[b,c],[c,e],[e,a]])triangles.push([...from,...low(from),...low(to)],[...from,...low(to),...to]);
 return triangles;
}
const brick={name:'Block',model:{size:[20,12,3],triangles:box(0,0,20,12)}};
const angle={name:'L',model:{size:[40,40,3],triangles:[...box(0,0,40,10),...box(0,10,10,30)]}};
const defaults={mode:'fill',gap:2,margin:1,turn:90};
function run(a,settings={},fixtures=[]){
 const options={...defaults,...settings},saved=JSON.stringify(a);
 const answer=packAssembly(a,options,fixtures);
 assert.equal(JSON.stringify(a),saved);
 const b=applyPacking(a,options,fixtures,structuredClone(answer));
 assert.deepEqual(assemblyWarnings(b),{outside:[],overlaps:[]});
 assert.equal(b.sources,a.sources);
 for(const part of a.instances){
  const n=b.instances.find(i=>i.id===part.id);
  assert.equal(n.sourceId,part.sourceId);assert.equal(n.position[2],part.position[2]);
  assert.deepEqual(n.rotation.slice(0,2),part.rotation.slice(0,2));
 }
 return b;
}
const block=createAssembly({...brick,size:[66,42,6],position:[20,10,2]});
const table=run(block,{turn:0});
assert.equal(table.instances.length,9);
assert(table.instances.every(p=>p.sourceId==='s1'&&p.position[2]===2));
assert.equal(assemblyCamModel(table).assemblyParts.length,9);
assert.deepEqual(table,run(block,{turn:0}));
const a=createAssembly({...angle,size:[54,42,4]});
const locked=duplicateInstance(a,'i1');
const pair=run(locked,{mode:'nest',turn:180});
assert.equal(pair.instances.length,2);
assert.equal(pair.instances[1].rotation[2],180);
const [p,q]=pair.instances;
assert.deepEqual(p.position,[1,1,0]);assert.deepEqual(q.position,[13,1,0]);
assert.equal(footprintsConflict(instanceFootprint(pair,p),p.position,instanceFootprint(pair,q),q.position,2.001),true);
assert.equal(run(a,{turn:180}).instances.length,2);
assert.throws(()=>run(locked,{mode:'nest',turn:0}),/packFit/);
assert.throws(()=>run(locked,{mode:'nest',gap:2.02}),/packFit/);
const checked=packAssembly(locked,{...defaults,mode:'nest'});
checked.instances[1].position=[1,1,0];
assert.throws(()=>applyPacking(locked,{...defaults,mode:'nest'},[],checked),/packFit/);
// Two triangular prisms must share an oblique gap, not rectangular cells.
const prism={name:'Triangle',model:{size:[40,40,3],triangles:[
 [0,0,0,40,0,0,0,40,0],[0,0,-3,0,40,-3,40,0,-3],
 [0,0,0,0,0,-3,40,0,-3],[0,0,0,40,0,-3,40,0,0],
 [40,0,0,40,0,-3,0,40,-3],[40,0,0,0,40,-3,0,40,0],
 [0,40,0,0,40,-3,0,0,-3],[0,40,0,0,0,-3,0,0,0]
]}};
const diagonals=run(createAssembly({...prism,size:[43.42,43.42,5]}),{turn:180});
assert.equal(diagonals.instances.length,2);
const [u,v]=diagonals.instances;
assert(Math.abs((v.position[0]+v.position[1]-u.position[0]-u.position[1])/Math.SQRT2-2)<1e-6);
const frame={name:'Frame',model:{size:[40,40,3],triangles:[
 ...box(0,0,40,8),...box(0,32,40,8),...box(0,8,8,24),...box(32,8,8,24)
]}};
const insideFrame=addAssemblyModel(createAssembly({...frame,size:[42,42,4]}),brick);
const nested=run(insideFrame,{mode:'nest'});
assert.deepEqual(nested.instances[1].position,[11,11,0]);
assert.throws(()=>run(insideFrame,{mode:'nest',gap:2.01}),/packFit/);
const fixed=addAssemblyModel(createAssembly({...angle,size:[108,60,6],position:[1,1,2]}),brick);
const fill=run(fixed);
assert.deepEqual(fill.instances[0],fixed.instances[0]);
assert(fill.instances.length>fixed.instances.length);
assert(fill.instances.slice(2).every(item=>item.sourceId==='s2'));
const mixed=run(fixed,{mode:'nest'});
assert.equal(mixed.instances.length,2);assert.equal(mixed.sources.length,2);
assert(updateAssemblyParameters({operation:'parallel',assemblyIds:['i1'],areaMode:'faces',cadFaces:['i1:occt:old']},mixed).review);
for(const [type,width,depth] of [['box',12,20],['cylinder',10,10]]){
 const clamps=validateFixtures([{id:'f1',name:'Clamp',type,x:12,y:7,z:-6,width,depth,rotation:30,diameter:18,height:9,clearance:2}]);
 const clear=run(block,{turn:0},clamps);
 assert(clear.instances.length<9&&clear.instances.length>1);
 assert(clear.instances.every(inst=>inst.position[0]>23||inst.position[1]>18));
}
for(const bad of [{margin:-.1},{gap:-1},{gap:NaN},{turn:45},{mode:'other'}])assert.throws(()=>run(block,bad),/packOptions/);
assert.throws(()=>run({...block,size:[60,30,2]}),/packHeight/);
const huge=run({...block,size:[2440,1220,18]},{turn:0});
assert.equal(huge.instances.length,256);assert.equal(new Set(huge.instances.map(p=>p.id)).size,256);
console.log('PASS: automatic fill, nested L parts and exact gap, rotations, shared sources, pinned neighbors, clamp exclusions, invalid input, capacity and atomic preview.');
