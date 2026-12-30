import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDXF,prepareDXFDrawing,dxfStockModel} from '../../../src/importers/dxf.js';
import {generate} from '../../../src/cam/engine.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';
import {Simulation} from '../../../src/simulation/simulation.js';
import {monitorSimulation} from '../../../src/safety/simulation-safety.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {playbackService} from '../../../src/simulation/stock-frames.js';
import {attachPlayback,playbackTarget} from '../../../src/simulation/stock-playback.js';

const p={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,step:1,safe:5,operation:'parallel',resolution:.5,
 feed:600,plunge:180,depth:1,allowance:0,margin:0,top:0,rpm:12000};
const machine={...defaultMachineProfile(),holderDiameter:8,holderLength:10};
const result={p,origin:{position:[0,0,0]},modelSize:[40,20,10],paths:[[[2,10,-1],[38,10,-1]]]};
const clamp={id:'a',name:'Side clamp',type:'box',x:20,y:10,z:14,width:2,depth:1,height:5,clearance:0};
const options={quality:'standard',machine};
function create(fixtures=[],job=result,settings=options){
 const play=new Simulation(job,settings);
 monitorSimulation(play,machine,fixtures);
 return play;
}

function fixture(fixtures=[],job=result,settings=options){
 const play=create(fixtures,job,settings),reference=create(fixtures,job,settings),queue=[],frames=[];
 let terminations=0,retries=0,ready=0,active=true;
 attachPlayback(play,machine,fixtures,()=>{
  const handler=playbackService((data,buffers)=>{
   const message=structuredClone(data,{transfer:buffers}),deliver=worker.onmessage;
   frames.push(message);queue.push(()=>deliver({data:message}));
  });
  const worker={postMessage:message=>handler(structuredClone(message)),terminate(){terminations++;}};
  return worker;
 });
 const request=target=>play.background.request(target,false,()=>active,()=>ready++,()=>retries++);
 function compare(){
  assert.equal(play.time,reference.time);
  assert.deepEqual(play.position,reference.position);
  assert.equal(play.index,reference.index);
  assert.equal(play.kind,reference.kind);
  assert.equal(play.stock.removed,reference.stock.removed);
  assert.deepEqual(play.stock.heights,reference.stock.heights);
  assert.deepEqual(play.stock.formVoids,reference.stock.formVoids);
  assert.deepEqual(play.stock.voidChanges,reference.stock.voidChanges);
  assert.deepEqual(play.safety.event,reference.safety.event);
  assert.equal(play.safety.paused,reference.safety.paused);
 }
 function advance(target){
  reference.safety.beginFrame();
  reference.advance(target,10000,Infinity);
  for(let i=0;i<100;i++){
   assert(request(target));queue.shift()();
   if(play.safety.paused||Math.abs(play.time-target)<1e-7)break;
  }
  compare();
 }
 return {play,reference,frames,request,advance,compare,deliver:()=>queue.shift()(),invalidate(){active=false;},
  stats:()=>({terminations,retries,ready})};
}

test('worker copies only touched tiles, including rewind, and leaves the source and machine clock intact',()=>{
 const f=fixture(),end=f.play.plan.duration;
 const original=structuredClone(result);
 f.advance(0);
 assert.equal(f.frames[0].patches.length,0);
 f.advance(end*.55);
 const cells=f.frames.at(-1).patches.reduce((n,p)=>n+p.values.length,0);
 assert(cells>0&&cells<f.play.stock.heights.length);
 f.advance(end*.25);assert(f.frames.some(row=>row.reset));
 f.advance(end);assert.equal(f.stats().terminations,1);
 assert.deepEqual(result,original);
});
test('a seek to the end stops exactly at first holder contact and resume cannot skip or double cut',()=>{
 const f=fixture([clamp]),end=f.play.plan.duration;
 f.advance(end);
 assert(f.play.safety.paused);
 assert.equal(f.play.safety.event.toolParameters,p);
 assert.equal(f.play.safety.event.component,'holder');
 assert(Math.abs(f.play.position[0]-15)<1e-5);
 f.play.safety.resume();f.reference.safety.resume();f.advance(end);
});
test('a stale message never advances stock, even if a tab or playhead is reused',()=>{
 for(const action of ['pause','cancel','reset','invalidate']){
  const f=fixture();
  assert(f.request(f.play.plan.duration/2));
  if(action==='invalidate')f.invalidate();
  else if(action==='reset')f.play.reset();
  else f.play.background[action]();
  f.deliver();f.compare();assert.equal(f.stats().ready,0);assert.equal(f.stats().terminations,1);
 }
});
test('a failed transport resumes on the local cursor at the last confirmed position',()=>{
 const f=fixture([clamp]),end=f.play.plan.duration;
 f.advance(end);f.play.safety.resume();f.reference.safety.resume();
 f.play.background.cancel();
 assert(f.request(end));f.play.background.cancel();f.deliver();
 f.play.advance(end,10000,Infinity);f.reference.advance(end,10000,Infinity);
 f.compare();
 const local=create();
 attachPlayback(local,machine,[],()=>{throw Error('disabled');});
 assert(!local.background.request(end,true,()=>true,()=>{},()=>{}));
 assert(local.advance(end,100,Infinity));
});
test('a resumed worker restores progress and contact acknowledgement even at the start',()=>{
 for(const fixtureX of [2,20]){
  const f=fixture([{...clamp,x:fixtureX}]),end=f.play.plan.duration;
  f.advance(end);assert(f.play.safety.paused);
  const contact=f.play.time;
  if(fixtureX===2){assert.equal(contact,0);assert.equal(f.play.safety.event.component,'shank');}
  f.play.background.cancel();
  f.play.safety.resume();f.reference.safety.resume();f.advance(end);
  assert(f.play.time>contact);
  if(fixtureX===2){
   // The shank clears the first contact, then a separate holder contact stops playback.
   assert(f.play.safety.paused);assert.equal(f.play.safety.event.component,'holder');
   f.play.safety.resume();f.reference.safety.resume();f.advance(end);
  }
  assert.equal(f.play.safety.paused,false);assert.equal(f.play.time,end);
 }
 const f=fixture(),end=f.play.plan.duration;
 f.advance(.6*end);f.request(end);f.play.background.pause();f.deliver();
 f.advance(.8*end);f.advance(end);
});
test('playback target respects an outstanding seek, pause, speed, rotary limits and the end',()=>{
 const play={time:2,plan:{duration:4}};
 assert.equal(playbackTarget(play,2,false,1,1),2);
 assert.equal(playbackTarget(play,2,true,.25,4),3);
 assert.equal(playbackTarget(play,2,true,.5,6),4);
 assert.equal(playbackTarget(play,3,true,.25,4),3);
 assert.equal(playbackTarget({...play,indexed:true,playTarget:dt=>dt/2},2,true,.2,5),.5);
});

test('tile packets preserve buried voids, top surface, rewind and transfer ownership',()=>{
 const lines=[[0,6,48,6],[0,18,32,18],[12,0,24,0],[12,24,24,24]];
 const raw=[0,'SECTION',2,'ENTITIES',...lines.flatMap(([x,y,u,v])=>[0,'LINE',10,x,20,y,11,u,21,v]),
  0,'ENDSEC',0,'EOF'].join('\n')+'\n';
 const model=dxfStockModel(prepareDXFDrawing(readDXF(raw),{unit:'mm',thickness:12,name:'slots.dxf'}));
 const job=generate(model,{operation:'trace',areaMode:'dxf-profile',dxfProfileIds:[0,1],
  tool:'dovetail',diameter:10,dovetailAngle:14,neckDiameter:5,neckLength:3,
  flute:6,reach:23,shankDiameter:8,depth:4.0004,feed:700,plunge:150,rpm:12000,safe:5,
  resolution:.1,top:0,marginX:0,marginY:0,bottomMargin:0,allowance:0,step:1,direction:'x',
  limitTopRef:'stock-top',limitBottomRef:'stock-bottom'});
 const f=fixture([],job),end=f.play.plan.duration;
 f.advance(end);
 assert(f.play.stock.formVoids?.size>0);
 f.advance(end*.25);f.advance(end);
});
test('assembly focus keeps the same heights, program order and NC across an operation boundary',()=>{
 const stage={...p,marginX:0,marginY:0,bottomMargin:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+'};
 const rough={modelSize:result.modelSize,paths:result.paths,p:stage};
 const finish={modelSize:result.modelSize,p:{...stage,tool:'ball'},paths:[[[2,11,-2],[38,11,-2]]]};
 const program=createProgram([{id:1,result:rough,name:'Rough',toolNumber:1},{id:2,result:finish,name:'Finish',toolNumber:2}]);
 const nc=programGcode(program);
 const f=fixture([],program,{...options,region:{x0:10,x1:30,y0:4,y1:16,id:'middle'}});
 f.advance(f.play.plan.duration);
 assert.equal(f.play.operationIndex,1);
 assert.equal(programGcode(program),nc);
});

test('repeating End on a completed checkpoint never replays an already consumed cursor',()=>{
 const f=fixture(),end=f.play.plan.duration;
 f.advance(end);
 assert(f.play.index>1);
 assert.equal(f.play.advance(end,1,0),true);
 assert.equal(f.play.rebuild,null);
 f.advance(end);
 f.compare();
});

test('Drilling · worker and foreground keep the independent visual samples through rewind and restart',()=>{
 const job={...result,modelSize:[1200,200,30],paths:[[[600.2,100.45,-2]],[[710,82,-2]]],
  p:{...result.p,operation:'drill',tool:'drill',diameter:5,drillAngle:118,depth:2,drillCycle:'simple'}};
 const f=fixture([],job,{machine,quality:'detail'}),end=f.play.plan.duration;
 const {stock,displayStock}=f.play;
 assert.ok(displayStock&&displayStock!==stock);
 for(const t of [.32,.62,.2,1]){
  f.advance(t*end);
  assert.deepEqual(displayStock.heights,f.reference.displayStock.heights);
  assert.equal(displayStock.removed,f.reference.displayStock.removed);
  f.play.background.cancel();
 }
 assert.ok(displayStock.removed>0);
 assert.equal(f.stats().retries,0);
});
