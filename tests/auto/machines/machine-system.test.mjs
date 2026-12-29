import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routerGLB} from '../../helpers/machine-glb.mjs';
import {playback,machine} from '../../helpers/machine-program.mjs';
import {readMachineGLB} from '../../../src/machines/machine-glb.js';
import {machineFiles,assemblyGLB,packMachine,unpackMachine,solidAssembly,stepComponents} from '../../../src/machines/machine-exchange.js';
import {calibrateMount,machineGroups,machineBinding,checkedMount,previewAxes} from '../../../src/simulation/machine-mount.js';
import {entryFraction,machineSweep,overTravel,inspectMachine} from '../../../src/simulation/machine-interference.js';
import {router} from '../../../src/simulation/machine-motion-view.js';
import {point,relative} from '../../../src/simulation/machine-chain.js';
import {saveDeviceSet,loadDeviceSet,deviceBoxes,shiftTableFixtures,fixtureEnvelopes} from '../../../src/safety/device-geometry.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import {toWork} from '../../../src/cam/engine.js';

const table={id:0,tri:2},nose={id:3,tri:2};
const reference={zero:[-5,5,-120],low:[-500,-500,-250],high:[500,500,120],pivot:[0,5,77]};
const groups=new Map(machineGroups.map((k,i)=>[i,k]));
const near=(a,b)=>assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.001,JSON.stringify([a,b]));
const stock={min:[0,0,-10],max:[60,40,0]};
const params={width:70,height:12,depth:5,opening:40};
const part=(n,x=0)=>({name:n,positions:[x,0,0,x+20,0,0,x,15,10]});
function stl(x){
 const bytes=new ArrayBuffer(134),v=new DataView(bytes);
 v.setUint32(80,1,true);
 part('test',x).positions.forEach((n,i)=>v.setFloat32(96+4*i,n,true));
 return bytes;
}
test('Portable machine carries the original bytes, profile, revision and checked references',async()=>{
 const bytes=routerGLB(),model=await readMachineGLB(bytes);
 const mapping=calibrateMount(machineBinding(model,groups,table,nose),reference);
 const profile={...machine,id:'controller'};
 const encoded=await packMachine(profile,{bytes,mapping,name:'Example.glb',revision:'abc-123'});
 const decoded=await unpackMachine(encoded);
 assert.deepEqual(decoded.record.bytes,bytes);
 const reversed=await readMachineGLB(bytes,()=>true,mapping.nodes.slice().reverse());
 assert.deepEqual(reversed.ranges.map(r=>r.id),model.ranges.map(r=>r.id).reverse());
 for(const r of reversed.ranges){
  const p=model.ranges.find(entry=>entry.id===r.id);
  assert.deepEqual(reversed.vertices.subarray(r.first*9,(r.first+r.count)*9),model.vertices.subarray(p.first*9,(p.first+p.count)*9));
 }
 checkedMount(reversed,mapping);
 await assert.rejects(()=>readMachineGLB(bytes,()=>true,mapping.nodes.slice(1)),/invalid/);
 assert.deepEqual(decoded.record.mapping,mapping);
 assert.equal(decoded.record.revision,'abc-123');
 assert.equal(decoded.profile.id,profile.id);
 assert.equal(decoded.profile.holderLength,35);
 new Uint8Array(encoded)[130]^=1;
 await assert.rejects(()=>unpackMachine(encoded),/invalid/);
 await assert.rejects(()=>unpackMachine(encoded.slice(0,130)),/invalid/);
 assert.throws(()=>calibrateMount(mapping,{low:[1,2,3]}));
 assert.throws(()=>calibrateMount(mapping,{pivot:[1,2,-1]}));
 assert.throws(()=>checkedMount(model,{...mapping,reference:{...reference,unexpected:1}}));
});
test('Multiple STL parts keep their common datum and declared units, STEP hierarchy never re-centres',async()=>{
 const files=[0,3].map(x=>new File([stl(x)],x+'.stl'));
 const model=await readMachineGLB(await machineFiles(files,25.4));
 near(model.ranges[1].min,[76.2,0,0]);
 near(model.ranges[0].max,[508,381,254]);
 await assert.rejects(()=>machineFiles(files,0));
 const data={success:true,root:{children:[{name:'one',meshes:[0]},{name:'two',meshes:[1]}]},
  meshes:[0,1].map(i=>({attributes:{position:{array:part('Body',22*i).positions}},index:{array:[0,1,2]}}))};
 const step=await readMachineGLB(assemblyGLB(stepComponents(data)));
 near(step.ranges[1].min,[22,0,0]);
 data.root.children[1].meshes=[0];
 assert.throws(()=>stepComponents(data));
});
test('SolidCraft snapshot selects only requested bodies, aborts on loss of identity, revision or connection',async()=>{
 const doc={id:'source',active:true,revision:23,bodies:[{name:'A',id:'1'},{name:'B',id:'2'}]};
 const good=async req=>({...req,format:'stl',bytesBase64:Buffer.from(stl(Number(req.bodyId))).toString('base64')});
 const model=await readMachineGLB(await solidAssembly({solidcraftExport:good},doc,['2']));
 assert.equal(model.ranges.length,1);
 near(model.ranges[0].min,[2,0,0]);
 for(const wrong of [{revision:24},{documentId:'other'},{bodyId:'2'},{format:'step'}]){
  await assert.rejects(()=>solidAssembly({solidcraftExport:async r=>({...await good(r),...wrong})},doc,['1']),/conflict/);
 }
 await assert.rejects(()=>solidAssembly({solidcraftExport:good},doc,['unknown']),/conflict/);
 await assert.rejects(()=>solidAssembly({solidcraftExport:good},{...doc,active:false},['1']),/conflict/);
 await assert.rejects(()=>solidAssembly({solidcraftExport:()=>Promise.reject(Error('closed'))},doc,['1']),/closed/);
});
test('Moving XY saddle and A/B spindle projection maintain TCP in all quadrants and reverse playback',async()=>{
 const model=await readMachineGLB(routerGLB());
 const map=new Map([[0,'tableY'],[1,'base'],[2,'tableX'],[3,'head']]);
 const binding=machineBinding(model,map,table,nose);
 assert.equal(binding.version,3);
 assert.equal(checkedMount(model,binding).xy,true);
 near(point(previewAxes(map,'tableX',12).get(0)),[-12,0,0]);
 near(point(previewAxes(map,'tableY',13).get(2)),[0,0,0]);
 for(const lateral of [false,true]){
  const rotate=([x,y,z])=>lateral?[-y,x,z]:[x,y,z];
  const pose=router({toWork:rotate,size:[0,0,0],origin:{position:[0,0,0]},bottom:0,deck:65,
   tableY:true,tableXY:true,rotary:true,holderLength:35});
  for(const angle of [0,45,-135,360,-90,0]){
   const tip=[angle/10,-13,22];
   const {world}=pose({tip,direction:[0,0,1],diameter:6,reach:32,angle});
   near(point(world.get('tool')),[0,0,87]);
   near(relative(world.get('piece'),point(world.get('tool'))),tip);
   const theta=angle*Math.PI/180;
   near(relative(world.get('piece'),point(world.get('stock'),[0,10,0])),[0,10*Math.cos(theta),10*Math.sin(theta)]);
  }
 }
});
test('Vise capacity, support, parallel spacing, imported protection, rotated table anchors and independent copies',async()=>{
 const vice=deviceBoxes(stock,'vise',params,'V');
 assert.equal(vice[0].z+vice[0].height,-10);
 const raw=saveDeviceSet(stock,vice);
 const copy=loadDeviceSet({min:[20,5,2],max:[80,45,12]},raw);
 assert.notEqual(copy[0].id,vice[0].id);
 assert.equal(copy[0].x,vice[0].x+20);
 assert.equal(copy[0].z,vice[0].z+12);
 assert.equal(copy[0].viseCapacity,40);
 assert.throws(()=>loadDeviceSet({...stock,max:[60,42,0]},raw),/fitStock/);
 assert.throws(()=>loadDeviceSet(stock,raw.replaceAll('"viseCapacity":40','"viseCapacity":39')),/opening/);
 assert.equal(vice[2].y-vice[1].y-params.depth,40);
 assert.throws(()=>deviceBoxes(stock,'vise',{...params,opening:39},'V'),/opening/);
 assert.equal(deviceBoxes(stock,'parallels',params,'P').length,2);
 assert.throws(()=>deviceBoxes(stock,'parallels',{...params,depth:25},'P'));
 const model=await readMachineGLB(assemblyGLB([part('A'),part('B',34)]));
 const [one,two]=fixtureEnvelopes(model,stock);
 near([one.width,one.depth,one.height],[20,15,10]);
 near([two.x,two.y,two.z],[74,27.5,-10]);
 const fixtures=validateFixtures([one,{...two,anchor:'table'}]);
 const next=shiftTableFixtures(fixtures,{x:0,y:0,board:0},{x:5,y:10,board:3},{axes:[[0,1,0],[-1,0,0],[0,0,1]]});
 assert.deepEqual(next[0],one);
 near([next[1].x,next[1].y,next[1].z],[two.x+10,two.y-5,two.z-3]);
 assert.equal(fixtures[1].x,two.x);
 const raised=shiftTableFixtures(fixtures,{x:0,y:0,board:12},{x:0,y:0,board:12,support:5},{});
 assert.equal(raised[1].z,two.z-5);
 assert.equal(raised[0].z,one.z);
 assert.deepEqual(validateFixtures(JSON.parse(JSON.stringify(next))),next);
});
test('Between-frame rapid crossing, edge clearance, declared ranges and first event on a timed program',async()=>{
 const bounds={min:[-1,-1,1],max:[1,1,2]};
 assert.equal(entryFraction([0,0,1.5],[10,0,1.5],{...bounds,mate:true},0),Infinity);
 assert.equal(entryFraction([10,0,1.5],[0,0,1.5],{...bounds,mate:true},0),.9);
 assert.equal(machineSweep([-10,0,1.5],[10,0,1.5],bounds),.45);
 assert.equal(machineSweep([-10,0,2.001],[10,0,2.001],bounds),Infinity);
 assert.ok(machineSweep([-10,0,2.001],[10,0,2.001],bounds,.0011)<1);
 assert.equal(overTravel([0,0,0],[0,0,480],reference).t,.5);
 assert.equal(overTravel([0,0,0],[0,0,480],null).t,Infinity);
 const model=await readMachineGLB(routerGLB());
 const mapping=calibrateMount(machineBinding(model,groups,table,nose),{...reference,high:[500,500,-100]});
 const {sim}=playback();
 monitorSimulation(sim,machine);
 const result=await inspectMachine({sim,model,mapping,fixtures:[],placement:{value:null},toWork});
 assert.equal(result.hit.pair[0],'travel');
 assert.equal(result.hit.pair[1],'Z');
 assert.ok(result.hit.seconds<1e-6);
 assert.equal(sim.time,0);
 const original=sim.safety.tool;
 for(const [key,why] of [['holderLength',/holder/],['holderDiameter',/diameter/],['reach',/reach/]]){
  sim.safety.tool=p=>({...original(p),mounted:{...original(p).mounted,[key]:null}});
  await assert.rejects(()=>inspectMachine({sim,model,mapping,fixtures:[],placement:{value:null},toWork}),why);
 }
 sim.safety.tool=original;
 await assert.rejects(()=>inspectMachine({sim,model,mapping,fixtures:[],placement:{value:null},toWork,active:()=>false}),/conflict/);
});
