import assert from 'node:assert/strict';
import {generate,gcode} from '../../../src/cam/engine.js';
import {demoAdaptive3D} from '../../../src/cam/adaptive/adaptive-3d.js';
import {validateFixtures,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {simulationMotionSegments,createStock,removeSweep} from '../../../src/simulation/simulation.js';

const model=demoAdaptive3D(),p={operation:'adaptive3d',tool:'flat',diameter:2,flute:8,reach:20,shankDiameter:2,holderDiameter:8,holderLength:10,step:.5,resolution:.3,feed:1000,plunge:300,rpm:15000,safe:5,depth:2,allowance:.2,marginX:1,marginY:1,top:1,direction:'x',areaMode:'stock',adaptiveLoad:.6,adaptiveFineStep:1,adaptiveHelixDiameter:1,adaptiveRampAngle:3,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567,originAxis:'y-'};
const fixtures=validateFixtures([
 {id:'box',name:'External clamp',type:'box',x:29,y:10,z:-4,width:8,depth:8,height:10,rotation:25,clearance:.5},
 {id:'pin',name:'Internal pin',type:'cylinder',x:6,y:12,z:-4,diameter:3,height:12,clearance:.5}
]);
const check=(r,fs=fixtures)=>analyzeFixtureCollisions(r,fs,{segments:simulationMotionSegments(r)});
const metrics=r=>{let cut=0,rapid=0,segments=0;for(const s of simulationMotionSegments(r)){const length=Math.hypot(...s.a.map((v,i)=>v-s.b[i]));if(s.kind==='cut')cut+=length;if(s.kind==='rapid')rapid+=length;segments++;}return {paths:r.paths.length,cutLengthMm:+cut.toFixed(3),rapidLengthMm:+rapid.toFixed(3),segments};};

const baseline=generate(model,p);
assert.equal(check(baseline).status,'collision','reference fixture placement must intersect the old programmed route');
const before=structuredClone(p),started=performance.now(),avoiding=generate(model,p,undefined,{fixtures}),duration=performance.now()-started;
assert.deepEqual(p,before,'fixture planning does not mutate the operation editor parameters');
assert.equal(check(avoiding).status,'clear','all rounded final NC cuts, helices, arcs, approaches and rapids avoid both fixtures');
assert.ok(avoiding.adaptive3d.fixtureAvoidance.maskedCells>0,'fixtures modify the contour topology before entries are planned');
assert.ok(avoiding.adaptive3d.loops>0,'valid work remains around the fixtures');
assert.ok(avoiding.p.safe>8.5,'transfer height clears the tall pin plus configured clearance');
assert.equal(avoiding.pathMicroLifts.flat().length,0,'fixture mode does not emit uncertified multi-axis low G0 doglegs');
assert.ok(avoiding.pathArcs.some(a=>a.length),'safe cut arcs remain available');
assert.notEqual(gcode(avoiding),gcode(baseline),'the generated route changes, not only its export warning');
const stock=createStock(avoiding);let peakRapidRemoval=0;
for(const s of simulationMotionSegments(avoiding)){
 const before=stock.removed;removeSweep(stock,s.a,s.b,avoiding.p);
 if(s.kind==='rapid')peakRapidRemoval=Math.max(peakRapidRemoval,stock.removed-before);
}
assert.ok(peakRapidRemoval<1e-7,'new rapid movements never machine remaining stock');

// The exact-surface mode has a separate contour refinement path; it must not
// snap a fixture-shaped front back onto the original STL and cross the clamp.
const adaptive=generate(model,{...p,meshMode:'adaptive',meshTolerance:.04},undefined,{fixtures});
assert.equal(check(adaptive).status,'clear');
assert.ok(adaptive.adaptive3d.loops>0);

// A holder can exclude a column even where the cutting tip itself fits.
const highClamp=validateFixtures([{id:'holder',name:'Holder obstacle',type:'box',x:30,y:11,z:20,width:2,depth:9,height:3,clearance:.5}]);
const wide={...p,holderDiameter:16,safe:30},wideBase=generate(model,wide);
assert.ok(check(wideBase,highClamp).collisions.some(c=>c.component==='holder'));
const wideAvoiding=generate(model,wide,undefined,{fixtures:highClamp});
assert.equal(check(wideAvoiding,highClamp).status,'clear','holder footprint and vertical withdrawal are part of the planned avoidance');

const pocket={size:[24,24,4],triangles:[]},outer=[[0,0,0],[24,0,0],[24,24,0],[0,24,0]],inner=[[3,3,0],[21,3,0],[21,21,0],[3,21,0]],bottom=inner.map(a=>[a[0],a[1],-4]);
const quad=(a,b,c,d)=>pocket.triangles.push([...a,...b,...c],[...a,...c,...d]);
quad(...bottom);for(let i=0;i<4;i++){const j=(i+1)%4;quad(outer[i],outer[j],inner[j],inner[i]);quad(inner[i],inner[j],bottom[j],bottom[i]);}
const pin=validateFixtures([{id:'pin',name:'Pocket pin',type:'cylinder',x:12,y:12,z:-4,diameter:3,height:6,clearance:.5}]);
const cavity=generate(pocket,{...p,marginX:0,marginY:0,top:0,adaptiveFineStep:0},undefined,{fixtures:pin});
assert.equal(check(cavity,pin).status,'clear');
assert.ok(cavity.adaptive3d.entries>0,'isolated pocket still receives a real helical entry away from the pin');
assert.ok(cavity.paths.some(row=>row.some((a,i)=>i&&a[2]<row[i-1][2]-.001)),'entry ramps descend instead of plunging to an arbitrary clipped endpoint');

const prior=generate(model,{...p,diameter:4,adaptiveLoad:1.2,adaptiveHelixDiameter:2},undefined,{fixtures});
const rest=generate(model,{...p,restMachining:true},undefined,{fixtures,previousOperations:[{id:'prior',name:'Prior with clamps',result:prior}]});
assert.equal(check(rest).status,'clear','rest machining uses the same fixture-aware entries and links');
assert.ok(rest.restMachining.stats.omittedSegments>0,'rest stock reflects actual prior fixture-restricted passes');
const restStock=createStock(rest);let restRapidRemoval=0,restWorst=null;
for(const s of simulationMotionSegments(rest)){const before=restStock.removed;removeSweep(restStock,s.a,s.b,rest.p);if(s.kind==='rapid'&&restStock.removed-before>restRapidRemoval){restRapidRemoval=restStock.removed-before;restWorst=s;}}
assert.ok(restRapidRemoval<1e-7,'rest machining rapids do not rely on material removal excluded by a fixture '+JSON.stringify({restRapidRemoval,restWorst}));

const covered=validateFixtures([{id:'covered',name:'Covered setup',type:'box',x:14,y:12,z:-5,width:100,depth:100,height:20,clearance:1}]);
assert.throws(()=>generate(model,p,undefined,{fixtures:covered}),/contorno acessível|fixador|fixadores/i,'a fully blocked setup never returns an unsafe empty or original route');

assert.equal(gcode(generate(model,p,undefined,{fixtures:[]})),gcode(baseline),'empty fixture lists retain the legacy route byte for byte');
console.log('PASS: adaptive fixture-aware fronts, rotated box, inner cylinder, holder, raised transfers, exact-surface refinement, custom G54, final arc NC collision check and remaining-stock rapid replay. '+JSON.stringify({durationMs:Math.round(duration),baseline:metrics(baseline),avoiding:metrics(avoiding),safeZ:avoiding.p.safe,peakRapidRemoval}));
