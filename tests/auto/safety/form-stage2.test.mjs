import {test} from 'node:test';
import assert from 'node:assert/strict';
import {componentGeometry,prepareFixtureQuery,simulationFixtureProbe,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {removeSweep} from '../../../src/simulation/simulation.js';

const formProfile={reference:'center',allowUndercut:true,points:[
 {r:5,z:0},{r:5,z:2},{r:2,z:2},{r:2,z:6}],neck:{diameter:4,height:3}};
const tool={tool:'form',diameter:10,flute:6,reach:23,shankDiameter:6,holderDiameter:30,holderLength:20,formProfile};
const guided=position=>({...tool,formProfile:{...formProfile,reference:'bearing',bearing:{position,diameter:6,height:2}}});
const cell=y=>({x0:-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[0],top:0,bottom:-12,removed:0});

function check(p,a,b,y,z,part){
 const fixtures=[{id:'clamp',name:'Clamp',type:'cylinder',diameter:.1,height:.02,x:0,y,z,clearance:0}];
 const {query,kernel}=prepareFixtureQuery(p,fixtures);
 assert.equal(kernel,null);
 assert.equal(query.segmentClear(a,b),!part,JSON.stringify({y,z,part}));
 assert.equal(simulationFixtureProbe(fixtures,0)(query.components,a,b)?.component??null,part);
 const report=analyzeFixtureCollisions({p},fixtures,{segments:[{a,b,kind:'cut'}]});
 assert.equal(report.collisions[0]?.component??null,part);
}

test('Lateral form · mounted cylinders and actual cutting radius apply to fixtures before and during simulation',()=>{
 const lower=guided('lower'),upper=guided('upper');
 for(const [p,expected] of [[lower,[[2,8],[0,2],[8,11],[11,23],[23,43]]],[upper,[[0,6],[6,8],[8,11],[11,23],[23,43]]]]){
  const {components,missing}=componentGeometry(p);
  assert.deepEqual(missing,[]);
  assert.deepEqual(components.map(c=>c.name),['cutter','bearing','neck','shank','holder']);
  assert.deepEqual(components.map(c=>[c.low,c.high]),expected);
 }
 const a=[-8,0,0],b=[8,0,0];
 for(const [y,z,name] of [[2.8,1,'bearing'],[4,1,null],[4,2.5,'cutter'],[4,5,null],[1.5,9,'neck'],[2.5,9,null],
  [2.9,14,'shank'],[11,25,'holder']])check(lower,a,b,y,z,name);
 check(upper,a,b,2.8,7,'bearing');
});

test('Lateral form · an internal lobe cannot cross a fixture while lifting or on a diagonal',()=>{
 const p={...tool,formProfile:{...formProfile,points:[
  {r:1,z:0},{r:1,z:2},{r:5,z:2},{r:5,z:2.01},{r:1,z:2.01},{r:1,z:6}]}};
 check(p,[0,0,-5],[0,0,1],4,0,'cutter');
 check(p,[-3,0,-5],[3,0,1],4,0,'cutter');
 check(p,[-3,0,-5],[3,0,1],5.2,0,null);
});

test('Lateral form · a rolling guide can approach the real edge, never penetrate stock',()=>{
 const {components}=componentGeometry(guided('lower'));
 const a=[-8,0,-7],b=[8,0,-7];
 for(const y of [3,3.002,3.1]){
  const hit=simulationStockClearance(cell(y),components,a,b,1);
  assert.equal(hit?.collision,false);
  assert.equal(hit.component,'bearing');
 }
 const hit=simulationStockClearance(cell(2.99),components,a,b,1);
 assert.equal(hit?.collision,true);
 assert.equal(hit.component,'bearing');
 const neck=simulationStockClearance(cell(1.9),componentGeometry(tool).components,[-8,0,-8],[8,0,-8],0);
 assert.equal(neck?.component,'neck');
});

test('Lateral form · both feed and rapid lift are blocked by an intact roof; motion within a cleared band is free',()=>{
 const {components}=componentGeometry(tool),stock=cell(4);
 const a=[-8,0,-5],b=[8,0,-5];
 removeSweep(stock,a,b,tool);
 assert.equal(simulationStockClearance(stock,components,a,b,0,{rapid:true}),null);
 for(const rapid of [false,true]){
  for(const [from,to] of [[-5,1],[1,-5]]){
   const hit=simulationStockClearance(stock,components,[0,0,from],[0,0,to],0,{rapid});
   assert.equal(hit?.collision,true);
   assert.equal(hit.component,'cutter');
   assert.ok(hit.fraction<1);
  }
 }
 const free=simulationStockClearance(stock,components,b,[8,0,1],0,{rapid:true});
 assert.equal(free,null);
});
