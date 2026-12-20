import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drillPointLength,validateDrillGeometry,drillKindLabel} from '../../../src/tools/drill-profile.js';
import {cutterLabel,cutterProfile} from '../../../src/tools/cutter.js';
import {removeSweep} from '../../../src/simulation/simulation.js';
import {bindSimulationStock,cutterKernelParameters} from '../../../src/simulation/simulation-kernel.js';
import {prepareFixtureQuery} from '../../../src/safety/fixtures.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';
import {resolveOrigin} from '../../../src/cam/engine.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const drill={tool:'drill',diameter:8,flute:12,drillAngle:90};
const center={...drill,drillKind:'center',drillTipDiameter:2,drillPilotLength:3,drillPilotAngle:90};
const sink={...drill,drillKind:'countersink',drillTipDiameter:2};
const reamer={...drill,drillKind:'reamer',drillTipDiameter:7};
test('ordinary, flat and spot drills retain their point and shoulder',()=>{
 for(const p of [drill,{...drill,drillKind:'twist'},{...drill,drillKind:'center',drillTipDiameter:0}]){
  const f=cutterProfile(p);
  near(validateDrillGeometry(p),4);
  near(f.offset(2),2);near(f.radiusAtHeight(3),3);near(f.radiusAtHeight(8),4);
  near(f.offset(f.radius),drillPointLength(p.diameter,p.drillAngle));
 }
 assert.equal(cutterKernelParameters(drill,cutterProfile(drill))[0],3);
 assert.equal(cutterProfile({...drill,drillAngle:180}).radiusAtHeight(0),4);
 assert.equal(cutterLabel(center),'Broca de centro');
 assert.equal(drillKindLabel(reamer),'Alargador');
});
test('pilot, cylinder, main cone and truncated leads match the physical axial profile',()=>{
 const f=cutterProfile(center);
 near(validateDrillGeometry(center),6);
 for(const [h,r] of [[0,0],[.5,.5],[1,1],[2,1],[3,1],[4,2],[5,3],[6,4],[9,4]])near(f.radiusAtHeight(h),r);
 for(const [d,z] of [[0,0],[1,1],[1.01,3.01],[2,4],[4,6]])near(f.offset(d),z);
 for(const [p,r0,h] of [[sink,1,3],[reamer,3.5,.5]]){
  const profile=cutterProfile(p);
  near(validateDrillGeometry(p),h);
  near(profile.radiusAtHeight(0),r0);near(profile.offset(r0),0);
  near(profile.offset(4),h);near(profile.radiusAtHeight(h*.5),(r0+4)*.5);
 }
});
test('invalid pilots and unavailable boring profiles cannot create cutting geometry',()=>{
 for(const invalid of [{...center,drillPilotLength:.5},{...center,drillPilotAngle:0},{...center,drillPilotAngle:undefined},
  {...center,flute:5.99},{...sink,drillTipDiameter:8},{...sink,drillTipDiameter:-1},{...reamer,drillTipDiameter:0},
  {...drill,drillKind:'unknown'}])assert.throws(()=>validateDrillGeometry(invalid));
 const boring={tool:'drill',diameter:8,flute:12,drillKind:'boring'};
 assert.equal(validateDrillGeometry(boring),0);
 assert.throws(()=>cutterProfile(boring),/mandrilamento/);
});
test('the visual stock removes the full pilot before the shoulder and preserves each flat lead',()=>{
 for(const [p,expected] of [[center,[-6,-5,-2,-1,0,0]],[sink,[-6,-6,-5,-4,-3,0]],[reamer,[-6,-6,-6,-6,-5.5,0]]]){
  const stock=bindSimulationStock({nx:6,ny:1,dx:1,dy:1,x0:-.5,y0:-.5,top:0,bottom:-10,removed:0,initialHeights:new Float64Array(6)});
  assert.equal(cutterKernelParameters(p,cutterProfile(p))[0],-1);
  removeSweep(stock,[0,0,1],[0,0,-6],p);
  stock.heights.forEach((v,i)=>near(v,expected[i]));
 }
});
test('fixture checks clear the pilot but stop at the cone or flat lead',()=>{
 const fixture={id:'side',name:'side',type:'box',x:2,y:0,z:0,width:.2,depth:1,height:.1,clearance:0};
 const clear=(p,z)=>{
  const {query,kernel}=prepareFixtureQuery(p,[fixture]);
  assert.equal(kernel,null);
  return query.segmentClear([0,0,1],[0,0,z]);
 };
 assert.ok(clear(center,-3.5));assert.ok(!clear(center,-4));
 assert.ok(clear(sink,-.6));assert.ok(!clear(sink,-.9));assert.ok(!clear(reamer,0));
});
test('conservative rest stock keeps the metal beside the pilot',()=>{
 const model={size:[12,12,10]},p={...center,top:0,safe:2,resolution:.1,margin:0,originRef:'stock',originAxis:'x+',feed:300,plunge:100};
 const result={p,paths:[[[6,6,1],[6,6,-5]]],origin:resolveOrigin(model.size,p),modelSize:model.size,
  limits:{enabled:false,top:0,bottom:-10,stockTop:0,assumesClearedAbove:false}};
 const grid={x0:0,y0:0,h:.1,nx:120,ny:120};
 const stock=createRestStock(model,p,[{id:'drilled',result}],grid);
 assert.ok(stock.heights[60*120+65]<-4);
 assert.ok(stock.heights[60*120+71]>-2&&stock.heights[60*120+71]<-1);
 assert.equal(stock.heights[60*120+95],0);
});
