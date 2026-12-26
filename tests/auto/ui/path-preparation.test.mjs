import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {manualFacing,postReference,referenceCase,calculateReference} from '../../helpers/cam-reference.mjs';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';
import {defaultToolForOperation} from '../../../src/tools/tool-library.js';
import {threadToolDefaults} from '../../../src/tools/thread-mill.js';
import {demo,generate} from '../../../src/cam/engine.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {motionDisplayParts,toolpathDisplay} from '../../../src/ui/path-display.js';
import {preparePathPreview,readPathPreview} from '../../../src/ui/path-preview.js';
import {createPathPreparation} from '../../../src/ui/path-preparation.js';

const ticket={owner:'tabA/setupB',revision:7,generation:1};
const input=manualFacing(),face=generate(input.model,input.p);
const expected=toolpathDisplay(face);
const preview=preparePathPreview(face,ticket);

// Execute the real worker entry point with structured cloning and detachment.
globalThis.self={};
await import('../../../src/workers/worker.js');
function run(data,failTransfer=false){
 let reply,transfers=0;
 self.postMessage=(message,transfer=[])=>{
  if(message.progress)return;
  if(transfer.length){
   assert.deepEqual(transfer,[message.preview.coordinates.buffer,message.preview.categories.buffer,message.preview.motions.buffer]);
   if(failTransfer)throw Error('transfer failed');
   transfers++;
  }
  reply=structuredClone(message,{transfer});
  assert.ok(transfer.every(buffer=>buffer.byteLength===0));
 };
 self.onmessage({data});
 assert.equal(reply.error,undefined);
 assert.equal(transfers,reply.preview?1:0);
 return reply;
}

test('only a requested view receives independent buffers in the calculation reply',()=>{
 const plain=run(input);
 assert.deepEqual(Object.keys(plain),['result']);
 const prepared=run({...input,preview:ticket});
 assert.deepEqual(prepared.result,plain.result);
 assert.deepEqual(readPathPreview(prepared.preview,ticket).segments,expected.segments);
 assert.equal(postReference(prepared.result),postReference(plain.result));
 assert.deepEqual(run({...input,preview:ticket},true),plain);
 assert.deepEqual(run({...input,preview:{...ticket,revision:-1}}),plain);
 assert.equal(run({...input,measureKernel:true,preview:ticket}).preview,undefined);
 const stock=new Float32Array([5,4,3]),before=structuredClone(face);
 const demand=run({task:'path-preview',input:{...face,restStock:{heights:stock}},preview:ticket});
 assert.deepEqual(Object.keys(demand),['preview']);
 assert.deepEqual(demand.preview,preview);
 assert.deepEqual(stock,new Float32Array([5,4,3]));
 assert.deepEqual(face,before);
});

test('bounded sample preserves clipped fragments and their original motion ordinals',()=>{
 const path=[[-8,2,0],[1000,2,0],...Array.from({length:40050},(_,i)=>[i%10,3+i%2,-1])];
 const result={...face,paths:[path],pathRampEnds:[1]};
 const plain=toolpathDisplay(result),sample=readPathPreview(preparePathPreview(result,ticket),ticket);
 assert.deepEqual(Object.keys(plain),['segments','count','simplified']);
 assert.equal(sample.simplified,true);assert.equal(sample.count,plain.count);
 assert.equal(sample.segments.length,40000);assert.deepEqual(sample.segments,plain.segments);
 let ordinal=0,index=0;
 for(const segment of simulationMotionSegments(result)){
  const parts=motionDisplayParts(segment,result);
  while(sample.motions[index]===ordinal){
   const fragment=sample.segments[index++];
   assert.ok(parts.some(part=>part.kind===fragment.kind&&part.a.every((v,j)=>v===fragment.a[j])&&part.b.every((v,j)=>v===fragment.b[j])));
  }
  ordinal++;
 }
 assert.equal(index,40000);
 assert.deepEqual(new Set(sample.segments.map(part=>part.kind)),new Set(['travel','cut','entry']));
});

test('malformed, oversized, mixed-owner and stale replies never produce a sample',()=>{
 assert.equal(readPathPreview({...preview,count:0,motionCount:0,coordinates:new Float64Array(),
  categories:new Uint8Array(),motions:new Uint32Array()},ticket),null);
 for(const change of [
  data=>data.ticket.owner='other',data=>data.ticket.generation++,data=>data.ticket.revision++,
  data=>data.count=-1,data=>data.count=1n,data=>data.count=2**32,data=>data.count=.5,data=>data.simplified=true,
  data=>data.motionCount=0,data=>data.motions[0]=data.motionCount,data=>data.motions.fill(0),
  data=>data.coordinates[2]=Infinity,data=>data.coordinates[3]=NaN,data=>data.categories[1]=3,
  data=>data.coordinates=new Float32Array(data.coordinates),data=>data.categories=new Int8Array(data.categories),
  data=>data.motions=new Int32Array(data.motions),data=>data.categories=data.categories.slice(1),
  data=>data.motions=new Uint32Array(data.motions.length+1).subarray(1),
  data=>data.coordinates=new Float64Array(40001*6),
  data=>data.coordinates=new Float64Array(new SharedArrayBuffer(data.coordinates.byteLength))
 ]){
  const copy=structuredClone(preview);change(copy);
  assert.equal(readPathPreview(copy,ticket),null,String(change));
 }
});

function harness(target=face){
 const cache=new WeakMap(),workers=[];
 const state={view:{...ticket,target,draft:!target},redraws:0};
 const controller=createPathPreparation({cache,view:()=>state.view,redraw:()=>state.redraws++,createWorker(){
  const worker={terminate(){this.stopped=true;},postMessage(message,transfer){
   assert.equal(transfer,undefined);this.request=structuredClone(message);
  }};
  workers.push(worker);return worker;
 }});
 return {cache,workers,state,controller};
}

test('demand preparation matches replay of arcs, helices, drill dwell, contours, trochoids and sloped passes',async()=>{
 const bore=generate(demo(),{operation:'bore',tool:'flat',drillHoles:[{kind:'manual',xy:[15,15]}],areaMode:'stock',
  boreMode:'helical',boreDiameter:12,pilotDiameter:0,diameter:4,flute:12,reach:16,depth:1,step:1,allowance:0,
  axialAllowance:0,meshTolerance:.01,millDirection:'climb',radialCorrection:0,finishPasses:1,safe:5,top:0,feed:800,
  plunge:300,rpm:10000,resolution:.5,limitBottomRef:'custom',limitBottomOffset:-8});
 assert.ok(bore.pathArcs.some(row=>row.length));
 const thread=generate(demo(),{...bore.p,...threadToolDefaults,operation:'thread',tool:'threadMill',threadSide:'internal',
  threadHand:'right',threadStarts:1,threadPasses:3,threadDiameter:8,threadPitch:1.25,pilotDiameter:6.8,blankConfirmed:true,
  holeClearance:.5,threadStandard:'custom'});
 const drill=generate(demo(),{...defaultToolForOperation([],'drill','twist'),operation:'drill',drillCycle:'dwell',
  drillHoles:[{kind:'manual',xy:[20,20]}],drillRetract:2,drillPeck:4,drillChipLift:.25,drillDwell:.125,drillDwellUnit:'seconds',
  safe:10,top:0,originRef:'stock',areaMode:'stock',limitBottomRef:'custom',limitBottomOffset:-10,resolution:.5,step:1,feed:302.555,rpm:3000});
 const pocket=fixture(true);
 const adaptive=generate(pocket.model,{...pocket.p,adaptive2dStrategy:'trochoidal',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2});
 assert.ok(adaptive.adaptive2d.trochoidal.cycles>0);
 const contours=calculateReference(await referenceCase('2d'));
 const parallel=calculateReference(await referenceCase('3d'));
 for(const target of [face,bore,thread,drill,adaptive,contours,parallel]){
  const original=postReference(target);
  const large={...target,model:input.model,restStock:{heights:new Float32Array(5000)},simulation:{},fixtureReport:{}};
  const {cache,workers,state,controller}=harness(large);
  assert.ok(controller.preparing(large));assert.ok(controller.preparing(large));assert.equal(workers.length,1);
  const [worker]=workers;
  for(const key of ['model','restStock','simulation','fixtureReport'])assert.ok(!(key in worker.request.input));
  assert.ok(!('drillHoles' in worker.request.input.p));
  worker.onmessage({data:run(worker.request)});
  assert.equal(state.redraws,1);assert.ok(worker.stopped);assert.equal(cache.get(large).source,'demand');
  const display=cache.get(large);
  assert.deepEqual(display.segments,toolpathDisplay(target).segments);assert.equal(postReference(target),original);
  assert.deepEqual(display.motions,preparePathPreview(target,ticket).motions);
  assert.equal(controller.preparing(large),false);assert.equal(workers.length,1);
 }
});

test('a dropped or invalid reply, clone error and worker failures fall back once',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 for(const fail of [worker=>worker.onmessage({data:{}}),worker=>worker.onmessageerror(),()=>t.mock.timers.tick(120001)]){
  const {controller,state,workers,cache}=harness();
  assert.ok(controller.preparing(face));fail(workers[0]);
  assert.equal(workers[0].stopped,true);assert.equal(state.redraws,1);assert.equal(controller.preparing(face),false);
  workers[0].onmessage({data:{preview}});assert.ok(!cache.has(face));assert.equal(state.redraws,1);
 }
 for(const atStart of [true,false]){
  let calls=0,stops=0;
  const controller=createPathPreparation({cache:new WeakMap(),view:()=>({...ticket,target:face}),createWorker(){
   calls++;if(atStart)throw Error('blocked');
   return {postMessage(){throw Error('clone');},terminate(){stops++;}};
  }});
  assert.equal(controller.preparing(face),false);assert.equal(controller.preparing(face),false);
  assert.equal(calls,1);assert.equal(stops,atStart?0:1);
 }
});

test('a hidden or replaced view, changed revision, or newer generation invalidates pending work',()=>{
 for(const changed of [null,{owner:'tabB/setupB'},{owner:'tabA/setupC'},{revision:8},{target:{...face}}]){
  const {cache,workers,state,controller}=harness();
  controller.preparing(face);const [worker]=workers;
  state.view=changed&&{...state.view,...changed};
  worker.onmessage({data:{preview}});assert.ok(worker.stopped);assert.equal(state.redraws,0);assert.ok(!cache.has(face));
 }
 const {cache,workers,state,controller}=harness();
 controller.preparing(face);const saved=state.view;state.view=null;controller.sync();assert.ok(workers[0].stopped);
 assert.equal(controller.calculation(),undefined);assert.equal(controller.preparing(face),false);
 state.view=saved;controller.preparing(face);
 workers[0].onmessage({data:{preview}});assert.ok(!cache.has(face));assert.equal(state.redraws,0);
 workers[1].onerror();assert.equal(state.redraws,1);assert.equal(controller.preparing(face),false);
 assert.ok(!cache.has(face));assert.equal(workers.length,2);
});

test('editor checks the active tab, setup, session, selection and view before publishing',()=>{
 const source=readFileSync('src/app/app.js','utf8');
 const body=source.slice(source.indexOf('function pathPreviewView()'),source.indexOf('const sourceCanvasText='));
 const c={model:{},W:600,document:{body:{classList:{contains:()=>false}}},pickingZero:false,simActive:false,
  simulationPanelOpen:false,assembly:null,rotary:null,projectSource:null,$:()=>({checked:true}),
  activeProjectTabId:'a',activeProjectTab:()=>({configurationBook:{activeId:c.setup}}),setup:'s1',
  projectSessionVersion:1,version:2,projectRevision:3,camWorkspace:{getViewState:()=>({tab:c.tab})},tab:'area',
  editingId:null,selectedOperationId:null,visibleToolpathResults:()=>c.visible,visible:[]};
 vm.runInNewContext(body,c);
 for(const change of [{activeProjectTabId:'b'},{setup:'s2'},{tab:'limits'},{version:9},{projectSessionVersion:2},
  {projectRevision:4},{visible:[face,face]},{assembly:{}},{rotary:{}},{projectSource:{format:'image'}},{simulationPanelOpen:true},{}]){
  c.visible=[];const before={...c};
  const cache=new WeakMap(),controller=createPathPreparation({cache,view:c.pathPreviewView});
  const request=controller.calculation();assert.ok(request);
  Object.assign(c,{visible:[face]},change);
  controller.accept(request,face,{...preview,ticket:request});
  assert.equal(cache.has(face),!Object.keys(change).length);
  if(cache.has(face))assert.equal(cache.get(face).source,'calculation');
  Object.assign(c,before);
 }
 c.document.hidden=true;assert.equal(c.pathPreviewView(),null);
});
