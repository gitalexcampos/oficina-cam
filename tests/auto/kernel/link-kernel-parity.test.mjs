import assert from 'node:assert/strict';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {createLinkMotion} from '../../../src/cam/link-kernel.js';
import {stoppedLinearMotionDuration} from '../../../src/machines/machine-motion.js';
import {applyLocalLinks} from '../../../src/cam/local-links.js';
import {generate,gcode,toWork,resolveOrigin} from '../../../src/cam/engine.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {fixture} from '../../helpers/adaptive-2d-benchmark-fixtures.mjs';

const model={size:[20,20,8],triangles:[[0,0,-8,20,0,-8,20,20,-8],[0,0,-8,20,20,-8,0,20,-8]]};
const base={operation:'parallel',tool:'flat',diameter:4,flute:20,step:.5,resolution:.5,feed:1000,plunge:333,rpm:12000,safe:10,
 depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'y',areaMode:'stock',meshMode:'adaptive',meshTolerance:.1,
 originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const machine={...defaultMachineProfile(),axes:{x:{maxFeed:2500,acceleration:40},y:{acceleration:120},z:{maxFeed:600}}};
const counts={link_cut:0,link_plan:0,link_duration:0,link_grid_init:0,conventional_cut:0,conventional_probe:0,conventional_layer:0};
const Instance=WebAssembly.Instance,prior=process.env.OFICINA_LINK_JS,globalFlag=process.env.OFICINA_CAM_CORE_JS;
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const real=Reflect.construct(target,args),api={...real.exports};
 for(const key of Object.keys(counts))api[key]=(...params)=>{counts[key]++;return real.exports[key](...params);};
 return {exports:api};
}});
function compare(run){
 const before={...counts};
 process.env.OFICINA_LINK_JS='1';
 const reference=run();
 assert.deepEqual(counts,before);
 delete process.env.OFICINA_LINK_JS;
 const result=run();
 assert.deepEqual(result,reference);
 return result;
}
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 delete process.env.OFICINA_LINK_JS;
 // The native route cost must resolve even sub-millisecond ties identically.
 let seed=22549;
 const sample=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)*120;
 for(const originAxis of ['x+','x-','y+','y-']){
  const origin=resolveOrigin(model.size,{...base,originAxis}),cost=createLinkMotion(origin,machine);
  assert.ok(cost);
  for(let i=0;i<300;i++){
   const a=[sample(),sample(),sample()],b=[sample(),sample(),sample()],kind=['cut','rapid','plunge'][i%3];
   if(i%7===0)b[2]=a[2];if(i%19===0)b[1]=a[1];if(i%29===0)b[0]=a[0];
   assert.equal(cost(a,b,kind,1234),stoppedLinearMotionDuration(toWork(a,origin),toWork(b,origin),kind,1234,machine));
  }
 }
 const rows=Array.from({length:29},(_,i)=>{
  const y=2+i*.5;
  const row=[[1,y,-3],[7,y,-3.125],[17,y,-3]];
  return i%2?row.reverse():row;
 });
 function replay(p,paths=rows,part=model,arcs=false){
  const origin=resolveOrigin(part.size,p);
  const result={paths,p,modelSize:part.size,origin,limits:{stockTop:p.top,top:p.top,bottom:-8,enabled:false}};
  if(arcs)result.pathArcs=paths.map(path=>fitMach3Arcs(path,origin,.1,()=>true));
  return compare(()=>applyLocalLinks(part,{...result}));
 }
 for(const tool of ['flat','ball','tapered-ball']){
  const p={...base,tool,taperAngle:4.18};
  assert.ok(replay(p).links.directLinks>0);
  assert.ok(replay({...p,operation:'rough'}).links.localRetracts>0);
 }
 const circle=Array.from({length:129},(_,i)=>[10+5*Math.cos(i*Math.PI/64),10+5*Math.sin(i*Math.PI/64),-3]);
 assert.ok(replay(base,[circle,rows[0]],model,true).pathArcs[0].length);
 replay({...base,operation:'face',faceMarginX:2,faceMarginY:1});
 replay({...base,tool:'ball',operation:'scallop',shankDiameter:6,holderDiameter:19,reach:18,flute:6});
 replay({...base,tool:'vbit',operation:'trace',tipDiameter:.4,vAngle:60});
 replay({...base,tool:'drill',operation:'drill',drillAngle:118});
 const diagonal=Array.from({length:210},(_,i)=>i%2?[[0,0,-3],[20,20,-3]]:[[20,20,-3],[0,0,-3]]);
 const limited=replay({...base,operation:'rough',diameter:1.2},diagonal);
 assert.equal(limited.links.replayLimited,true);
 assert.equal(limited.links.testedCells,12000001);
 assert.ok(limited.pathRetractHeights.at(-1)>=.5);
 const part={size:[26,12,2],triangles:[0,14].flatMap(x=>[[x,0,-2,x+12,0,-2,x+12,12,-2],[x,0,-2,x+12,12,-2,x,12,-2]])};
 const p={...base,operation:'adaptive3d',adaptiveEngagement:true,adaptiveMotion:'hybrid',adaptiveLoad:.8,adaptiveFineStep:0,
  adaptiveHelixDiameter:2,adaptiveRampAngle:3,areaMode:'faces',areaFaces:[0,1,2,3]};
 const planar=fixture(false);
 const planarP={...planar.p,adaptive2dStrategy:'engagement',adaptive2dMotion:'hybrid',adaptive2dHelixDiameter:2};
 for(const [shape,params] of [[part,p],[planar.model,planarP]]){
  const durationCalls=counts.link_duration;
  compare(()=>{
   const result=generate(shape,params,()=>{},{machine});
   return {result,nc:gcode(result,{postProcessor:'mach3'})};
  });
  assert.ok(counts.link_duration>durationCalls);
 }
 assert.equal(counts.conventional_layer,0,'controlled jobs may only share the transfer stock');
 for(const key of Object.keys(counts))if(key!=='conventional_layer')assert.ok(counts[key]>0,key);
 console.log('PASS: local clearance envelopes, capped replay, stopped axis timing, controlled transfers and Mach3',counts);
}finally{
 WebAssembly.Instance=Instance;
 if(prior===undefined)delete process.env.OFICINA_LINK_JS;else process.env.OFICINA_LINK_JS=prior;
 if(globalFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=globalFlag;
}
