import {test} from 'node:test';
import assert from 'node:assert/strict';
import {componentGeometry,prepareFixtureQuery,simulationFixtureProbe,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {analyzeToolReach} from '../../../src/safety/tool-reach-analysis.js';

const q=Math.tan(Math.PI/8);
const formProfile={reference:'tip',points:[{r:.6,z:0},{r:.6,z:.5},{r:.8,z:.5,bulge:-q},
 {r:1.8,z:1.5,bulge:q},{r:2.8,z:2.5},{r:2.8,z:3.5},{r:4,z:3.5},{r:4.8,z:5.1},{r:4.8,z:6}]};
const tool={tool:'form',diameter:9.6,flute:6,reach:18,shankDiameter:10,holderDiameter:32,holderLength:20,formProfile};
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b);
const cell=(x,y,top)=>({x0:x-.5,y0:y-.5,dx:1,dy:1,nx:1,ny:1,heights:[top],top,bottom:-12,removed:0});

function check(p,a,b,x,y,top,part){
 const fixtures=[{id:'clamp',name:'Clamp',type:'cylinder',diameter:.1,height:.02,x,y,z:top-.02,clearance:0}];
 const {query,kernel}=prepareFixtureQuery(p,fixtures);
 assert.equal(kernel,null);
 assert.equal(query.segmentClear(a,b),!part,JSON.stringify({x,y,top,part}));
 const hit=simulationFixtureProbe(fixtures,0)(query.components,a,b);
 assert.equal(hit?.component??null,part);
 const report=analyzeFixtureCollisions({p},fixtures,{segments:[{a,b,kind:'cut'}]});
 assert.equal(report.collisions[0]?.component??null,part);
 return hit;
}

test('Form tool · fixture clearance follows actual radius with steps, shank and holder',()=>{
 const {components,missing}=componentGeometry(tool);
 assert.deepEqual(missing,[]);
 assert.deepEqual(components.map(c=>c.name),['cutter','shank','holder']);
 check(tool,[-8,0,0],[8,0,0],0,3.4,3.5-1e-14,'cutter');
 for(const [y,z,name] of [[.7,.499,null],[.7,.5,'cutter'],[.89,.6,null],[.88,1,'cutter'],[2.9,2,null],[2.7,2,'cutter'],
  [3.4,3.499,null],[3.4,3.5,'cutter'],[4.7,4.9,'cutter'],[4.65,4.5,null],[4.95,8,'shank'],[10,19,'holder'],[16.2,19,null]]){
  check(tool,[-8,0,0],[8,0,0],0,y,z,name);
 }
});

test('Form tool · a very short mid-ramp shoulder collision cannot hide between endpoints',()=>{
 const p={...tool,diameter:8,formProfile:{reference:'tip',points:[{r:.5,z:0},{r:.5,z:1},
  {r:2,z:1},{r:2,z:3.6},{r:4,z:3.6},{r:4,z:6}]}};
 const {components}=componentGeometry(p);
 const start=[0,0,0],end=[10,0,-4];
 for(const [a,b] of [[start,end],[end,start]]){
  const fixture=check(p,a,b,1,1.2,0,'cutter');
  const stock=simulationStockClearance(cell(1,1.2,0),components,a,b,0,{rapid:true});
  assert.equal(stock.component,'cutter');
  if(a===start){close(fixture.fraction,.25,1e-6);close(stock.fraction,.25,1e-6);}
  check(p,a,b,1,1.6,0,null);
  assert.equal(simulationStockClearance(cell(1,1.6,0),components,a,b,0,{rapid:true}),null);
 }
 // Contact at the exact height just cut by a horizontal shoulder is
 // distinct from penetration of a still raised section of the stock.
 const a=[-1,0,-1],b=[1,0,-1];
 assert.equal(simulationStockClearance(cell(0,1,0),components,a,b,0,{rapid:true}),null);
 assert.equal(simulationStockClearance(cell(0,1,.01),components,a,b,0,{rapid:true}).component,'cutter');
});

test('Form tool · convex reach solver must not certify nonconvex profiles',()=>{
 const model={size:[3,3,3],triangles:[[0,0,0,3,0,0,3,3,0]]};
 const reach=analyzeToolReach(model,tool,{resolution:.5});
 assert.deepEqual(reach.statuses,['unknown']);
 assert.match(reach.warnings.join(' '),/perfil personalizado/);
});
