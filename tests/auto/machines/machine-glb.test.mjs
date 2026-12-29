import test from 'node:test';
import assert from 'node:assert/strict';
import {routerGLB} from '../../helpers/machine-glb.mjs';
import {machine,playback} from '../../helpers/machine-program.mjs';
import {readMachineGLB} from '../../../src/machines/machine-glb.js';
import {pickMachinePart} from '../../../src/machines/machine-canvas.js';
import {modelCaption} from '../../../src/machines/machine-model-labels.js';
import {INTERFACE_LANGUAGES} from '../../../src/i18n/browser-language.js';
import {machineGroups,previewAxes,machineBinding,checkedMount,machineFace,machineLimits} from '../../../src/simulation/machine-mount.js';
import {relative,point} from '../../../src/simulation/machine-chain.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {createRouterScene} from '../../../src/simulation/machine-scene.js';
import {programGcodeLines} from '../../../src/postprocessors/program.js';
import {toWork} from '../../../src/cam/engine.js';

const groups=new Map(machineGroups.map((k,i)=>[i,k]));
const table={id:0,tri:2},nose={id:3,tri:2};
const near=(a,b)=>assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.001,JSON.stringify([a,b]));

test('GLB · mesh hierarchy, units, colors, indexing and independent component selection',async()=>{
 const m=await readMachineGLB(routerGLB());
 assert.equal(m.ranges.length,4);
 near(machineLimits(m.ranges).size,[308,240,236]);
 const world=previewAxes(groups,'gantry',14);
 const fromTop=(x,y,filter=()=>true)=>pickMachinePart(m,world,filter,[1,0,0],[0,1,0],[0,0,1],x,y);
 assert.equal(fromTop(3,15).id,3);
 const pad=fromTop(3,15,id=>!id);
 near(machineFace(m,pad),[0,0,0]);
 const seat=pickMachinePart(m,world,id=>id===3,[1,0,0],[0,1,0],[0,0,-1],3,15);
 near(machineFace(m,seat),[0,0,80]);
 near([...m.vertices.slice(6,9)],[167/255,185/255,197/255]);
 const shifted=await readMachineGLB(routerGLB(j=>{
  j.nodes[4].matrix=[1,0,0,0,0,1,0,0,0,0,1,0,.12,.08,.017,1];
  j.nodes[3].rotation=[0,Math.SQRT1_2,0,Math.SQRT1_2];
  j.nodes[3].scale=[2,1,2];
  j.nodes[4].children.push(5);
  j.nodes.push({name:'copy',mesh:2,translation:[-.1,0,0]});
 }));
 near(machineFace(shifted,table),[120,-17,80]);
 near(machineFace(shifted,seat),[120,-17,160]);
 near(shifted.ranges[4].min,[-9,-21,176]);
 assert.equal(shifted.ranges[4].name,'copy');
});

test('GLB · local axis controls and versioned references survive a round trip',async()=>{
 const m=await readMachineGLB(routerGLB());
 for(const [axis,expected] of [['gantry',[0,-19,0]],['carriage',[-19,0,0]],['head',[0,0,-19]]]){
  const pose=previewAxes(groups,axis,-19);
  for(let k=0;k<4;k++)near(point(pose.get(k)),k>=machineGroups.indexOf(axis)?expected:[0,0,0]);
 }
 const mapping=machineBinding(m,groups,table,nose);
 assert.deepEqual(checkedMount(m,JSON.parse(JSON.stringify(mapping))).groups,groups);
 assert.throws(()=>machineFace(m,{id:0,tri:4}),/plane/);
 assert.throws(()=>machineBinding(m,groups,nose,table),/table/);
 assert.throws(()=>machineBinding(m,groups,table,null),/nose/);
 assert.throws(()=>machineBinding(m,new Map(groups).set(2,'base'),table,nose),/groups/);
 assert.throws(()=>checkedMount(m,{...mapping,version:2}),/invalid/);
 mapping.nodes[1].parent='head';
 assert.throws(()=>checkedMount(m,mapping),/invalid/);
 const below=await readMachineGLB(routerGLB(j=>{j.nodes[3].translation=[0,-.001,0];}));
 assert.throws(()=>machineBinding(below,groups,table,nose),/height/);
});

test('GLB · bounded parsing rejects truncated, malformed, oversized or non-local input',async()=>{
 await assert.rejects(readMachineGLB(routerGLB().slice(0,-4)),/invalid/);
 for(const [err,change] of [
  [/invalid/,(j,b)=>{b[j.bufferViews[1].byteOffset]=255;}],
  [/invalid/,j=>j.nodes[0].children=[4]],
  [/invalid/,j=>j.bufferViews[0].byteLength--],
  [/invalid/,j=>j.accessors[0].count++],
  [/invalid/,j=>j.nodes[1].rotation=[0,0,0,0]],
  [/unsupported/,j=>j.animations=[{}]],
  [/unsupported/,j=>j.extensionsRequired=['KHR_draco_mesh_compression']],
  [/external/,j=>j.images=[{uri:'outside.png'}]],
  [/external/,j=>j.buffers[0].uri='outside.bin'],
  [/limit/,j=>{for(let i=0;i<800;i++)j.nodes[4].children.push(j.nodes.push({mesh:3})-1);}]
 ])await assert.rejects(readMachineGLB(routerGLB(change)),err);
 const many=routerGLB(j=>{for(let i=0;i<16;i++)j.nodes[4].children.push(j.nodes.push({mesh:3})-1);});
 await assert.rejects(readMachineGLB(many,()=>false),/cancel/);
});

test('GLB · loaded mesh follows live pose without changing stock, alerts, time or NC',async()=>{
 for(const axis of ['x+','x-','y+','y-']){
  const model=await readMachineGLB(routerGLB());
  const mapping=machineBinding(model,groups,table,nose);
  const {sim,program}=playback(axis),baseline=playback(axis).sim;
  const nc=()=>[...programGcodeLines(program,{postProcessor:'mach3',outputUnit:'mm'})];
  const before=nc();
  for(const s of [sim,baseline])monitorSimulation(s,machine,[]);
  const scene=createRouterScene({sim,toWork,fixtures:[],fail:assert.fail,custom:{model,mapping}});
  for(const phase of [0,.14,.65,.24,.97,1]){
   for(const s of [sim,baseline]){
    s.safety.beginFrame();
    assert.ok(s.advance(phase*s.plan.duration,Infinity,Infinity));
   }
   const {world,frame}=scene.update(true,{});
   assert.equal(frame.machine.vertices,model.vertices);
   const mount=world.get('head'),seat=point(mount);
   const tool=point(world.get('tool'));
   near(relative(world.get('piece'),tool),sim.position);
   near(seat,[tool[0],tool[1],tool[2]+sim.currentParameters.reach+machine.holderLength]);
   const v=model.ranges[3].first*9;
   near([...model.vertices.slice(v,v+3)],[11,0,0]);
   assert.deepEqual([sim.time,sim.safety.event,sim.stock.removed],[baseline.time,baseline.safety.event,baseline.stock.removed]);
   assert.deepEqual(sim.stock.heights,baseline.stock.heights);
  }
  assert.deepEqual(nc(),before);
  scene.dispose();
 }
});

test('GLB · repeated mesh nodes keep their CAD parents and stay bounded',async()=>{
 const assembly=count=>routerGLB(j=>{
  const parent={name:'Moving table',children:[]};
  j.nodes[4].children.push(j.nodes.push(parent)-1);
  for(let i=0;i<count-4;i++)parent.children.push(j.nodes.push({mesh:2,name:'Body'})-1);
 });
 const model=await readMachineGLB(assembly(1232));
 assert.equal(model.ranges.length,1232);
 assert.equal(model.ranges[4].assembly.name,'Moving table');
 assert.equal(model.ranges[4].assembly.id,5);
 assert.notEqual(model.ranges.at(-1).id,model.ranges[4].id);
 await assert.rejects(readMachineGLB(assembly(2049)),/limit/);
});

test('GLB · table Y is independent, carries workholding and is checked on reload',async()=>{
 const model=await readMachineGLB(routerGLB());
 const roles=new Map(groups).set(0,'tableY').set(1,'base');
 const mount=machineBinding(model,roles,table,nose);
 const saved=checkedMount(model,structuredClone(mount));
 assert.equal(saved.tableY,true);
 assert.equal(mount.nodes.find(n=>n.id==='carriage').parent,'base');
 const world=previewAxes(roles,'tableY',13);
 near(point(world.get(0)),[0,-13,0]);
 for(const id of [1,2,3])near(point(world.get(id)),[0,0,0]);
 const broken=structuredClone(mount);
 broken.nodes[1].axis[1]=1;
 assert.throws(()=>checkedMount(model,broken),/invalid/);
 assert.throws(()=>machineBinding(model,roles,{id:1,tri:0},nose),/table/);
});

test('GLB · stationary bridge in the camera, moving stock and unchanged NC at all work orientations',async()=>{
 for(const axis of ['x+','x-','y+','y-']){
  const model=await readMachineGLB(routerGLB(j=>{j.nodes[0].translation=[0,0,.012];}));
  const roles=new Map(groups).set(0,'tableY').set(1,'base');
  const mapping=machineBinding(model,roles,table,nose);
  const {sim,program}=playback(axis);
  const nc=()=>[...programGcodeLines(program,{postProcessor:'mach3',outputUnit:'mm'})];
  const before=nc();
  const baseline=playback(axis).sim;
  for(const s of [sim,baseline])monitorSimulation(s,machine,[]);
  const fixture=[[[1,2,0,2,3,0,5,6,2]]];
  const scene=createRouterScene({sim,toWork,fixtures:fixture,fail:assert.fail,custom:{model,mapping}});
  const travel=[];
  let stationary;
  for(const phase of [.42,.18,.55,.95,1,0]){
   for(const s of [sim,baseline]){
    s.safety.beginFrame();
    assert.ok(s.advance(phase*s.plan.duration,Infinity,Infinity));
   }
   const {world,bounds,frame}=scene.update(true,{});
   const piece=world.get('piece');
   const tip=point(world.get('tool'));
   const shift=point(world.get('tableY'));
   travel.push(shift[1]);
   near(point(world.get('base')),[0,0,0]);
   near(shift,[0,shift[1],0]);
   for(const id of ['tool','head','carriage'])assert.ok(Math.abs(point(world.get(id))[1])<1e-7);
   for(const id of ['stock','fixtures','surface'])near(point(world.get(id)),point(piece));
   assert.equal(frame.ranges.at(-1).id,'tableY');
   near(relative(piece,tip),sim.position);
   const corners=bounds.map(q=>point(piece,q));
   stationary??=corners;
   corners.forEach((p,i)=>near(p,stationary[i]));
   assert.deepEqual(sim.stock.heights,baseline.stock.heights);
   assert.deepEqual([sim.time,sim.safety.event,sim.stock.removed],[baseline.time,baseline.safety.event,baseline.stock.removed]);
  }
  assert.ok(Math.max(...travel)-Math.min(...travel)>1);
  assert.deepEqual(nc(),before);
  scene.dispose();
 }
});

test('GLB · labels available in every interface language',()=>{
 for(const lang of INTERFACE_LANGUAGES)for(const k of ['title','table','nose','select','groups','storage','backup','tableY','selectTable','movingGantry','movingTable','quota','external','limit','fallback']){
  assert.notEqual(modelCaption(k,lang),modelCaption('invalid',lang));
 }
});
