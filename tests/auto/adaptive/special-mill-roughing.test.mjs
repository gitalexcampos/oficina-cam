import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,fromWork,gcodeLines} from '../../../src/cam/engine.js';
import {ncMotionRecords} from '../../helpers/nc-test-parser.mjs';
import {validateAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';

// 20 × 14 mm pocket surrounded by four vertical walls. There is no stock
// outside the pocket that a cutter could enter from the side.
function pocket(){
 const triangles=[],rect=(x,y,z)=>[[x,y,z],[24-x,y,z],[24-x,18-y,z],[x,18-y,z]];
 const quad=(a,b,c,d)=>triangles.push([...a,...b,...c],[...a,...c,...d]);
 const outside=rect(0,0,0),rim=rect(2,2,0),floor=rect(2,2,-5);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  quad(outside[i],outside[j],rim[j],rim[i]);
  quad(rim[i],rim[j],floor[j],floor[i]);
 }
 quad(...floor);
 return {size:[24,18,5],triangles};
}
const model=pocket(),base={operation:'adaptive3d',flute:8,reach:20,step:.8,resolution:.3,feed:800,plunge:120,
 rpm:12000,safe:8,depth:2,allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:.7,
 adaptiveFineStep:0,adaptiveHelixDiameter:1.4,adaptiveRampAngle:3,meshTolerance:.06,
 originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y+'};

for(const tool of [{tool:'bull',diameter:4,cornerRadius:.6},{tool:'tapered-flat',diameter:2,taperAngle:10}]){
 const p={...base,...tool};
 test(p.tool+' · only conventional 3D roughing with a helix and load suited to the flat core',()=>{
  validateAdaptive3D(p);
  const tooWide=(p.tool==='bull'?2.8:2)*.85;
  for(const key of ['adaptiveLoad','adaptiveHelixDiameter'])assert.throws(()=>validateAdaptive3D({...p,[key]:tooWide}),/80%/);
  assert.throws(()=>validateAdaptive3D({...p,adaptiveEngagement:true}));
  assert.throws(()=>generate(model,{...p,adaptiveEngagement:true}));
 });
 for(const meshMode of ['fixed','adaptive'])test(p.tool+' · '+meshMode+' roughing respects the highest cutting section at each Z',()=>{
  const result=generate(model,{...p,meshMode});
  assert.equal(result.adaptive3d.mainLayers,3);
  assert.equal(result.adaptive3d.strategy,'contour');
  assert.ok(result.adaptive3d.entries>0,'the pocket requires a helix');
  assert.ok(result.adaptive3d.residualPercent<70,'the tool must clear the interior');
  const {moves,start}=ncMotionRecords(gcodeLines(result));
  let previous=fromWork(start,result.origin),lowest=Infinity;
  for(const [,x,y,z] of moves){
   const next=fromWork([x,y,z],result.origin);
   for(let j=0;j<=8;j++){
    const [u,v,w]=previous.map((a,k)=>a+(next[k]-a)*j/8);
    if(w>=0)continue;
    lowest=Math.min(lowest,w);
    assert.ok(w>=-5+p.allowance,'the flat core cannot gouge the floor');
    const h=Math.min(.6,-w),radius=p.tool==='bull'?1.4+Math.sqrt(h*(1.2-h)):1-w*Math.tan(Math.PI/18);
    const gap=Math.min(u-2,v-2,22-u,16-v)-radius;
    assert.ok(gap>=p.allowance-.001,'unexpected wall intrusion at '+[u,v,w]+' gap '+gap);
   }
   previous=next;
  }
  assert.ok(lowest<-4.79,'the tool reaches the last cutting level');
 });
}
