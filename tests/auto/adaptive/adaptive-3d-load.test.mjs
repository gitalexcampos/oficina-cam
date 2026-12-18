import assert from 'node:assert/strict';
import {certifyTransferEngagement} from '../../../src/cam/adaptive/adaptive-2d.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {generate,gcode} from '../../../src/cam/engine.js';
import {motionPlan,createStock,removeSweep} from '../../../src/simulation/simulation.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';

// A central strip can pass the angular test while removing more than ae.
const strip={certifies:(x,y,margin)=>Math.abs(y)>0.50+margin};
const limit=Math.acos(.6)*180/Math.PI;
assert.equal(certifyTransferEngagement(strip,[0,0],[2,0],2,limit),true);
assert.equal(certifyTransferEngagement(strip,[0,0],[2,0],2,limit,.8),false);

const p={operation:'adaptive3d',adaptiveEngagement:true,tool:'flat',diameter:4,flute:18,step:1,
 meshMode:'adaptive',meshTolerance:.1,resolution:.3,feed:800,plunge:120,rpm:12000,safe:8,depth:2,
 allowance:.2,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',
 adaptiveLoad:.8,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,
 originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const island=demoAdaptive3D();
for(const bad of [{adaptiveLoad:2.01},{adaptiveLoad:.04},{adaptiveEngagement:'yes'},{adaptiveFineStep:.0002},
 {restMachining:true},{tool:'ball'},{flute:1.5},{shankDiameter:5},{operation:'parallel'}]){
 assert.throws(()=>generate(island,{...p,...bad}));
}
function replay(result){
 const stock=createStock(result);
 for(const {a,b,kind} of motionPlan(result).segments){
  const before=stock.removed;
  removeSweep(stock,a,b,result.p);
  if(kind==='rapid'||kind==='plunge')assert.ok(stock.removed-before<1e-7,'Approach and rapid must be clear');
 }
 assert.ok(stock.removed>0);
 return stock.removed;
}

const initial=structuredClone(p);
const curve=generate(island,p);
assert.deepEqual(p,initial);
assert.equal(curve.adaptive3d.strategy,'engagement');
assert.equal(curve.adaptive3d.mainLayers,2);
assert.equal(curve.adaptive3d.fineLayers,2);
assert.ok(Math.abs(curve.adaptive3d.engagementLimitDegrees-limit)<1e-8);
assert.equal(curve.p.pathControl,'exact');
assert.match(gcode(curve),/G54 G61/);
assert.doesNotMatch(gcode(curve),/SEM CONTROLE DE ENGAJAMENTO/);
assert.ok(replay(curve)>replay(generate(island,{...p,adaptiveFineStep:0})));
const legacy=generate(island,{...p,adaptiveEngagement:false});
assert.equal(legacy.adaptive3d.strategy,'contour');
assert.match(gcode(legacy),/G54 G64/);

// Separate face selections leave a real bridge between the two pockets.
// The blank also exercises strips on an upper level without an island.
const triangles=[];
for(const x of [0,14]){
 const a=[x,0,-2],b=[x+12,0,-2],c=[x+12,12,-2],d=[x,12,-2];
 triangles.push([...a,...b,...c],[...a,...c,...d]);
}
const model={size:[26,12,2],triangles};
const closed=generate(model,{...p,areaMode:'faces',areaFaces:[0,1,2,3],adaptiveFineStep:0});
assert.equal(closed.adaptive3d.entries,2);
for(const row of closed.paths){
 const left=row[0][0]<13;
 for(const [x,y] of row){
  assert.ok(left?x>=2&&x<=10:x>=16&&x<=24);
  assert.ok(y>=2&&y<=10);
 }
}
replay(closed);
const strips=generate(model,{...p,top:1,adaptiveFineStep:0});
assert.ok(strips.adaptive3d.spirals>=1);
replay(strips);
const fixtures=validateFixtures([{id:'pin',name:'Pin',type:'cylinder',x:6,y:6,z:-2,diameter:3,height:6,clearance:.5}]);
const assembly={...p,adaptiveFineStep:0,reach:25,shankDiameter:4,holderDiameter:8,holderLength:10};
const protectedResult=generate(model,assembly,undefined,{fixtures});
assert.equal(protectedResult.fixtureReport.status,'clear');
replay(protectedResult);
console.log('PASS: dual engagement guard, stock-aware step-ups, rounded approaches, faces, external strips, fixtures and legacy isolation.');
