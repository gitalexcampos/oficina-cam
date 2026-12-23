import assert from 'node:assert/strict';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';

const rectangle=(x0,y0,x1,y1,z)=>[[x0,y0,z,x1,y0,z,x1,y1,z],[x0,y0,z,x1,y1,z,x0,y1,z]];
// The small floor patches fit the resolution. The rim triangles are larger
// than the remaining subdivision budget but must still block the assembly.
const floor=rectangle(2.9,2.9,3.1,3.1,-5);
const lip=[...rectangle(0,0,2,6,0),...rectangle(4,0,6,6,0)];
const channel={size:[6,6,5],triangles:[...floor,...lip]};
const tiled={size:[6,6,5],triangles:[...floor]};
for(let y=0;y<12;y++)tiled.triangles.push(...rectangle(0,y/2,2,(y+1)/2,0),...rectangle(4,y/2,6,(y+1)/2,0));
const slope={size:[2,2,2],triangles:[[0,0,-2,2,0,-1,2,2,-1],[0,0,-2,2,2,-1,0,2,-2]]};
const batch={size:[10,10,5],triangles:[...floor,...Array.from({length:1023},(_,i)=>new Float64Array(i%2===0?[9,9,0,10,9,0,10,10,0]:[9,9,0,9,9,0,9,9,0]))]};
const tool={tool:'ball',diameter:1,flute:1,reach:7,shankDiameter:1,holderDiameter:6,holderLength:9};
const saved=process.env.OFICINA_REACH_JS,camCoreFlag=process.env.OFICINA_CAM_CORE_JS;
const Instance=WebAssembly.Instance,calls={reach_prepare:0,reach_resolve:0,reach_append:0};
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args),api={...instance.exports};
 if(!api.reach_init)return instance;
 for(const name in calls)api[name]=(...values)=>{
  ++calls[name];
  const result=instance.exports[name](...values);
  if(name==='reach_prepare'&&calls[name]===1)api.memory.grow(1);
  return result;
 };
 return {exports:api};
}});
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 for(const [model,changes,reason,options] of [
  [channel,{},'clear'],
  [channel,{shankDiameter:4},'shank'],
  [channel,{reach:3},'holder'],
  [channel,{reach:3,holderLength:undefined},'holder'],
  [channel,{reach:undefined},'reach'],
  [channel,{tool:'tapered-ball',flute:6,taperAngle:20},'cutter'],
  [tiled,{reach:3},'holder'],
  [batch,{},'clear'],
  [slope,{tool:'flat'},'clear',{resolution:.4,maxSamples:500}],
  [slope,{tool:'tapered-ball',taperAngle:5},'clear',{resolution:.4,maxSamples:500}]
 ]){
  const p={...tool,...changes},settings=options??{resolution:.4,maxSamples:model.triangles.length};
  const logs=[[],[]],before={...calls};
  process.env.OFICINA_REACH_JS='1';
  const reference=analyzeToolReach(model,p,settings,event=>logs[0].push(event));
  assert.deepEqual(calls,before);
  delete process.env.OFICINA_REACH_JS;
  const actual=analyzeToolReach(model,p,settings,event=>logs[1].push(event));
  assert.equal(calls.reach_prepare-before.reach_prepare,actual.stats.collisionQueries);
  assert.equal(actual.patchReasons[0],reason);
  assert.deepEqual(actual,reference);
  assert.deepEqual(logs[0],logs[1]);
 }
 assert(calls.reach_prepare>0&&calls.reach_resolve>0&&calls.reach_append>10);
 console.log('PASS: STL contact, shank, holder, partial data, budgets, ordered BVH and patch statuses.',calls);
}finally{
 WebAssembly.Instance=Instance;
 if(saved===undefined)delete process.env.OFICINA_REACH_JS;
 else process.env.OFICINA_REACH_JS=saved;
 if(camCoreFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=camCoreFlag;
}
