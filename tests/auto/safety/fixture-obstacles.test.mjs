import assert from 'node:assert/strict';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';
import {validateFixtures,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
const base={tool:'flat',diameter:4,flute:8,reach:20,shankDiameter:4,holderDiameter:12,holderLength:10,safe:5};
const fixture=(extra={})=>validateFixtures([{id:'clamp',name:'Clamp',type:'box',x:0,y:0,z:0,width:2,depth:2,height:6,diameter:2,clearance:.5,...extra}]);
const query=createFixtureObstacles(fixture(),base);
assert.equal(query.requiredSafeZ,6.51);
assert(query.clearanceAt(5,0,0)>0);
assert(query.clearanceAt(2,0,0)<0);
assert(!query.segmentClear([-100,0,0],[100,0,0]),'long line cannot jump a thin fixture');
assert(query.segmentClear([-100,5,0],[100,5,0]));
assert(query.segmentClear([-100,0,7],[100,0,7]));
assert(!createFixtureObstacles(fixture({width:.001,depth:.001}),base).segmentClear([-1000,0,0],[1000,0,0]));
const rotated=createFixtureObstacles(fixture({width:12,depth:1,rotation:90}),base);
assert(!rotated.segmentClear([-1,6,0],[1,6,0]));
assert(rotated.segmentClear([7,0,0],[8,0,0]));
const overhang=createFixtureObstacles(fixture({z:40,height:1}),base);
assert(overhang.segmentClear([0,0,0],[0,0,0],0,{vertical:false}),'assembly below a high clamp is locally clear');
assert(!overhang.segmentClear([0,0,0],[0,0,0]),'vertical entry into that position crosses the high clamp');
const largeHolder=createFixtureObstacles(fixture({z:20,height:2}),base);
assert(largeHolder.clearanceAt(5,0,0)<0,'holder is wider than the cutter');
const cone=createFixtureObstacles(fixture({z:6,height:2}),{...base,tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20,reach:40});
assert(cone.clearanceAt(2,0,0)<0,'ball-tip radius does not substitute for the wider cone');
const incomplete=createFixtureObstacles(fixture(),{tool:'flat',diameter:4,flute:8,safe:5});
assert(incomplete.missingComponents.includes('holder'));
assert(incomplete.missingComponents.includes('reach'));
// Independent final solver checks the entire vertical entry/exit and line for
// each accepted conservative certificate, across different profiles and Zs.
let accepted=0;
for(const type of ['box','cylinder'])for(const tool of ['flat','ball','tapered-ball']){
 const f=fixture({type,rotation:27}),p={...base,tool,...(tool==='tapered-ball'?{diameter:1,taperAngle:4.18}: {})},o=createFixtureObstacles(f,p);
 for(let i=0;i<80;i++){
  const angle=i*1.731,z=-12+(i%17),a=[Math.cos(angle)*12,Math.sin(angle)*12,z],b=[Math.cos(angle+.2)*12,Math.sin(angle+.2)*12,z+(i%3)*.4];
  if(!o.segmentClear(a,b))continue;
  const segments=[{a:[a[0],a[1],o.requiredSafeZ],b:a,kind:'plunge'},{a,b,kind:'cut'},{a:b,b:[b[0],b[1],o.requiredSafeZ],kind:'rapid'}];
  const report=analyzeFixtureCollisions({p},f,{segments});assert.equal(report.collisions.length,0);accepted++;
 }
}
assert(accepted>200);
console.log('PASS: fixture column access, continuous exclusion, rotated boxes, cylinders, taper/holder geometry and '+accepted+' independent swept-motion certificates.');
