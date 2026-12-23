import assert from 'node:assert/strict';
import {analyzeFixtureCollisions,assertFixtureClearance,createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';

const flat={tool:'flat',diameter:3,flute:5,reach:10,shankDiameter:2,holderDiameter:12,holderLength:8,safe:8};
const tools=[flat,{...flat,tool:'ball'},{...flat,tool:'tapered-ball',diameter:1,taperAngle:4.18},
 {...flat,tool:'vbit',diameter:12,vAngle:60,tipDiameter:0},{...flat,tool:'vbit',diameter:4,vAngle:90,tipDiameter:1},
 {...flat,tool:'drill',drillAngle:118},{...flat,tool:'drill',drillAngle:180},
 {...flat,shankDiameter:null},{tool:'flat',diameter:2,flute:5,safe:10}];
const operations=tools.map((p,i)=>({name:'T'+i,result:{p}}));
const clamp={id:'clamp',name:'Clamp',type:'box',x:0,y:0,z:0,width:2,depth:1,height:2,clearance:0};
const fixtures=Array.from({length:64},(_,i)=>({...clamp,id:'F'+i,type:i%3?'box':'cylinder',
 x:i%8*4-14,y:Math.floor(i/8)*4-14,z:i%7-5,height:i%4+1,width:i===1?.0001:3,depth:1,
 diameter:2.5,rotation:i*23.123,clearance:(i%6)*.15}));
let seed=7843;
const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const point=()=>[rand()*50-25,rand()*50-25,rand()*36-23];
const motions=Array.from({length:450},(_,i)=>{
 const a=point(),b=point();
 if(i%7===0)b[2]=a[2];
 if(i%13===0){b[0]=a[0];b[1]=a[1];}
 return {a,b,kind:['rapid','cut','plunge','cut','dwell'][i%5],arc:i%11===0,pathIndex:i,pointIndex:7,operationIndex:i%tools.length};
});
function check(){
 const result=[];
 const report=analyzeFixtureCollisions({operations},fixtures,{segments:motions});
 assert.equal(report.status,'collision');
 assert.equal(report.checkedSegments,motions.length);
 assert.equal(report.checkedComponents.length,tools.length);
 assert.equal(report.complete,false);
 assert.ok(report.collisions.some(v=>v.component==='holder'));
 assert.ok(report.collisions.some(v=>v.component==='shank'));
 assert.ok(report.collisions.some(v=>v.rapidEnvelope));
 assert.ok(report.collisions.some(v=>v.arcEnvelope));
 assert.throws(()=>assertFixtureClearance(report),e=>e.code==='FIXTURE_COLLISION'&&e.fixtureReport===report);
 result.push(report);
 for(const p of tools){
  const obstacles=createFixtureObstacles(fixtures,p),query=createFixtureCollisionQuery(p,fixtures,.017);
  for(const {a,b,kind,pathIndex} of motions.slice(0,90)){
   const extra=(pathIndex%5)*.01;
   result.push(obstacles.clearanceAt(...a),obstacles.segmentClear(a,b,extra),
    obstacles.segmentClear(a,b,extra,{vertical:false,kind}),query.segmentClear(a,b,extra,kind));
  }
 }
 const segment=(a,b,kind='cut',arc=false)=>analyzeFixtureCollisions({p:flat},[clamp],{segments:[{a,b,kind,arc}]});
 const tangent=segment([-9,2,0],[9,2,0]),outside=segment([-9,2.00001,0],[9,2.00001,0]);
 assert.equal(tangent.status,'collision');assert.equal(outside.status,'clear');
 const chord=segment([-9,2.001,0],[9,2.001,0],'cut',true);
 assert(chord.collisions[0].arcEnvelope);
 const rapid=segment([-4,0,0],[0,4,0],'rapid');
 assert(rapid.collisions[0].rapidEnvelope);
 const under=segment([-12,0,-12],[12,0,-12]);
 assert.deepEqual(under.collisions.map(c=>c.component),['holder']);
 const stopped=analyzeFixtureCollisions({p:{...flat,safe:0},paths:[[[0,0,-1]]]},[clamp],{segments:[]});
 assert.equal(stopped.collisions[0].kind,'stationary');
 result.push(tangent,outside,chord,rapid,under,stopped);
 return result;
}
const previous=process.env.OFICINA_FIXTURE_JS,camCoreFlag=process.env.OFICINA_CAM_CORE_JS,Instance=WebAssembly.Instance;
const calls={fixture_segment:0,fixture_vertical:0,fixture_clearance:0,fixture_tool:0};
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args),api={...instance.exports};
 if(!api.fixture_init)return instance;
 for(const name in calls)api[name]=(...values)=>{
  if(++calls[name]===2)api.memory.grow(1);
  return instance.exports[name](...values);
 };
 return {exports:api};
}});
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 process.env.OFICINA_FIXTURE_JS='1';
 const reference=check();
 assert(Object.values(calls).every(n=>n===0));
 delete process.env.OFICINA_FIXTURE_JS;
 const actual=check();
 assert(Object.values(calls).every(n=>n>0));
 assert.deepEqual(actual,reference);
 console.log('PASS: exact fixture queries and first collision per operation, fixture and part.',actual[0].collisions.length,'contacts',calls);
}finally{
 WebAssembly.Instance=Instance;
 if(previous===undefined)delete process.env.OFICINA_FIXTURE_JS;else process.env.OFICINA_FIXTURE_JS=previous;
 if(camCoreFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=camCoreFlag;
}
