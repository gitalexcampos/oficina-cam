// @ts-check
// Input from tests/auto/safety/collision-inspection.test.mjs. Only the domain's
// verdict crosses the F1 boundary. No geometry is inferred by the editor.
import assert from 'node:assert/strict';
import {demoFaces} from '../../src/cam/2d/area.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';

export async function contactCases(){
 const model=demoFaces();
 const machine=defaultMachineProfile();
 const part={operation:'drill',tool:'drill',diameter:4,drillAngle:118,flute:15,drillCycle:'simple',drillRetract:2,
  top:0,safe:10,areaMode:'stock',originRef:'stock',limitBottomRef:'custom',limitBottomOffset:-3,
  resolution:.5,step:1,feed:300,rpm:3000,drillHoles:[{kind:'manual',xy:[10,10]}]};
 const rows=[{id:1,name:'Test',selected:true,parameters:part,toolNumber:3}];
 const samples=[];
 assert.equal('self' in globalThis,false);
 try{
  const replies=[];
  globalThis.self={postMessage:(msg,transfer=[])=>replies.push(structuredClone(msg,{transfer}))};
  await import('../../src/workers/worker.js');
  for(const [x,diameter] of [[10,4],[-20,4],[-20,-1]]){
   const clamp={id:'clamp',name:'Clamp',type:'box',x,y:10,z:0,width:4,depth:4,height:4,clearance:.1};
   const p={...part,diameter};
   self.onmessage({data:{model,p,context:{machine},fixtures:[clamp],workerGeneration:1}});
   const reply=replies.at(-1);
   if(x===10){
    assert.equal(reply.inspection.state,'blocked-collision');
    assert.equal(reply.inspection.hits[0].fixtureId,'clamp');
    assert.equal(reply.result,undefined);
   }else if(diameter<0){
    assert.ok(reply.error&&!reply.result&&!reply.inspection);
   }else assert.ok(reply.result?.paths?.length);
   const state=reply.inspection?'collision':reply.error?'error':'success';
   samples.push({kind:'contact',state,rows:[{...rows[0],parameters:p}],at:1,x});
  }
 }finally{
  delete globalThis.self;
 }
 return samples;
}
