import assert from 'node:assert/strict';
import {test} from 'node:test';
import {revolutionProfile,dovetailAssemblyProfile,cutterProfile,validateDovetail,cutterComment,cutterLabel} from '../../../src/tools/cutter.js';
import {analyzeFixtureCollisions,assertFixtureClearance,componentGeometry,prepareFixtureQuery,simulationFixtureProbe} from '../../../src/safety/fixtures.js';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';

const tool={tool:'dovetail',diameter:12,flute:4,dovetailAngle:Math.atan(.5)*180/Math.PI,
 neckDiameter:4,neckLength:5,shankDiameter:10,reach:12,holderDiameter:22,holderLength:7,safe:24};
const axis=[[0,6],[4,4],[4,2],[9,2],[9,5],[12,5]];
const motion={a:[-20,0,0],b:[20,0,0],kind:'cut'};
const clamp=(y,z,height=.01)=>({id:'pin',name:'Pin',type:'cylinder',x:0,y,z,height,diameter:.2,clearance:0});
const audit=(f,segment=motion)=>analyzeFixtureCollisions({p:tool},[f],{segments:[segment]});

test('piecewise axial sections retain shoulders, reverse tapers and disconnected radial intervals',()=>{
 const input=structuredClone(axis),profile=revolutionProfile(input);
 input[0][1]=0;
 assert.deepEqual(profile.sections,axis);
 assert.deepEqual(profile.sectionHeights,[0,4,9,12]);
 assert.equal(profile.radius,6);
 assert.equal(profile.radiusAtHeight(-1),0);
 assert.equal(profile.radiusAtHeight(2),5);
 assert.equal(profile.radiusAtHeight(4),4);
 assert.equal(profile.radiusAtHeight(4.01),2);
 assert.equal(profile.radiusAtHeight(9),5);
 assert.equal(profile.radiusAtHeight(13),0);
 assert.equal(profile.maxRadiusBetween(2,8),5);
 assert.equal(profile.maxRadiusBetween(8,9),5);
 assert.deepEqual(profile.axialIntervalsAtRadius(2),[[0,12]]);
 assert.deepEqual(profile.axialIntervalsAtRadius(4),[[0,4],[9,12]]);
 assert.deepEqual(profile.axialIntervalsAtRadius(5),[[0,2],[9,12]]);
 assert.deepEqual(profile.axialIntervalsAtRadius(6),[[0,0]]);
 assert.deepEqual(profile.axialIntervalsAtRadius(7),[]);
 assert.equal(profile.offset(7),Infinity);
 const tip=revolutionProfile([[0,0],[3,6],[5,2]]);
 assert.deepEqual(tip.axialIntervalsAtRadius(4),[[2,4]]);
 assert.equal(tip.offset(4),2);
 for(const invalid of [null,[],[[1,2],[2,3]],[[0,0],[0,2]],[[0,1],[0,1],[1,2]],[[0,2],[2,1],[1,2]],[[0,1],[2,-1]],[[0,NaN],[1,2]]])
  assert.throws(()=>revolutionProfile(invalid),/Perfil de revolução/);
});

test('dovetail angle is measured from Z and the exposed cutting head is distinct from the mounting',()=>{
 validateDovetail(tool);
 assert.deepEqual(cutterProfile(tool).sections,axis.slice(0,2));
 assert.deepEqual(dovetailAssemblyProfile(tool).sections,axis);
 assert.deepEqual(dovetailAssemblyProfile({...tool,neckLength:0}).sections,[[0,6],[4,4],[4,5],[12,5]]);
 assert.deepEqual(dovetailAssemblyProfile({...tool,reach:9}).sections,axis.slice(0,-1));
 assert.equal(cutterLabel(tool),'Rabo de andorinha');
 assert.match(cutterComment({...tool,dovetailAngle:14},'en'),/DOVETAIL .*MAX D 12 .*ANGLE PER SIDE 14 .*FLUTE 4/);
 for(const bad of [{diameter:0},{flute:0},{dovetailAngle:NaN},{dovetailAngle:0},{dovetailAngle:90},{dovetailAngle:70},
  {neckDiameter:8.01},{neckDiameter:0},{neckLength:-1},{neckLength:undefined},{shankDiameter:null},{reach:undefined},{reach:8.99}]){
  const p={...tool,...bad};
  assert.throws(()=>validateDovetail(p));
  assert.throws(()=>cutterProfile(p));
  assert.throws(()=>componentGeometry(p));
 }
});

test('planning, playback and final motion checks include both shoulders, neck, shank and holder',()=>{
 const {components,missing}=componentGeometry(tool);
 assert.deepEqual(missing,[]);
 assert.deepEqual(components.map(c=>[c.name,c.low,c.high,c.radius]),
  [['cutter',0,4,6],['shank',4,9,2],['shank',9,12,5],['holder',12,19,11]]);
 assert.deepEqual(componentGeometry({...tool,holderLength:null}).missing,['holder']);
 for(const [f,component] of [
  [clamp(6.1,0,3.9),'cutter'], // tangency at the broad bottom, not the narrow top
  [clamp(6.11,0,3.9),null],
  [clamp(5.1,2,1.9),'cutter'],[clamp(5.11,2,1.9),null],
  [clamp(4,4),'cutter'],[clamp(4,4.01),null],
  [clamp(2.1,6),'shank'],[clamp(2.11,6),null],
  [clamp(5,8.99),'shank'],[clamp(5.11,9),null],
  [clamp(10,12),'holder'],[clamp(10,19.001),null],
  [{...clamp(4,6.5),clearance:2},'shank']
 ]){
  const {kernel,query}=prepareFixtureQuery(tool,[f]);
  assert.equal(kernel,null);
  assert.equal(query.segmentClear(motion.a,motion.b),component===null);
  const report=audit(f),probe=simulationFixtureProbe([f],0)(components,motion.a,motion.b);
  assert.equal(report.collisions[0]?.component??null,component);
  assert.equal(probe?.component??null,component);
  if(component)assert.throws(()=>assertFixtureClearance(report),{code:'FIXTURE_COLLISION'});
  else assert.equal(report.status,'clear');
 }
});

test('rapid envelope, vertical access and mixed-tool audit never use a widening-head approximation',()=>{
 const pin=clamp(5.9,2,1),obstacles=createFixtureObstacles([pin],tool);
 assert.equal(obstacles.segmentClear(motion.a,motion.b,0,{vertical:false}),true);
 assert.equal(obstacles.segmentClear(motion.a,motion.b),false,'the head would hit on withdrawal');
 assert.ok(obstacles.clearanceAt(0,0,0)<0);
 const rising={a:[0,0,0],b:[0,0,6],kind:'rapid'};
 assert.equal(audit(pin,rising).collisions[0].component,'cutter');
 const diagonal={a:[-20,0,0],b:[20,0,6],kind:'rapid'};
 assert.ok(audit({...pin,x:-15},diagonal).collisions[0].rapidEnvelope);
 const mill={...tool,tool:'flat',diameter:2};
 const result={operations:[mill,tool,mill].map(p=>({result:{p}}))};
 const segments=[0,1,2].map(operationIndex=>({...motion,operationIndex}));
 const report=analyzeFixtureCollisions(result,[clamp(5.9,0,3.5)],{segments});
 assert.deepEqual(report.collisions.map(h=>[h.operationIndex,h.component]),[[1,'cutter']]);
 assert.equal(report.checkedSegments,3);
});
