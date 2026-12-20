import assert from 'node:assert/strict';
import {test} from 'node:test';
import {componentGeometry,prepareFixtureQuery,analyzeFixtureCollisions,simulationFixtureProbe} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {simulationToolBounds} from '../../../src/simulation/simulation-tool-view.js';

const mounted={diameter:12,flute:3,neckDiameter:4,neckLength:8,shankDiameter:8,reach:22,
 holderDiameter:20,holderLength:30,safe:5};
const cut={a:[-20,0,0],b:[20,0,0],kind:'cut'};
const fixture=(y,z)=>({id:'clamp',name:'Clamp',type:'cylinder',diameter:.2,height:.01,x:0,y,z,clearance:0});

for(const tool of ['t-slot','keyhole'])for(const neckCutting of [false,true]){
 const p={...mounted,tool,neckCutting};
 test(tool+' neckCutting='+neckCutting+' checks head, neck, shank and holder in planning, playback and audit',()=>{
  const {components,missing}=componentGeometry(p);
  assert.deepEqual(missing,[]);
  const neck=neckCutting?'cutter':'shank';
  assert.deepEqual(components.map(c=>[c.name,c.low,c.high,c.radiusAt(c.low),c.radiusAt(c.high)]),
   [['cutter',0,3,6,6],[neck,3,11,2,2],['shank',11,22,4,4],['holder',22,52,10,10]]);
  assert.deepEqual(simulationToolBounds(p),{height:52,radius:10});
  for(const [y,z,expected] of [[5.9,1,'cutter'],[5.9,3,'cutter'],[5.9,3.01,null],
   [1.9,6,neck],[3.9,10,null],[3.9,11,'shank'],[9.9,22,'holder'],[10.2,27,null]]){
   const clamps=[fixture(y,z)];
   const {query,kernel}=prepareFixtureQuery(p,clamps);
   assert.equal(kernel,null);
   assert.equal(query.segmentClear(cut.a,cut.b),!expected);
   const hit=simulationFixtureProbe(clamps,0)(components,cut.a,cut.b);
   assert.equal(hit?.component??null,expected);
   const audit=analyzeFixtureCollisions({p},clamps,{segments:[cut]});
   assert.equal(audit.status,expected?'collision':'clear');
   assert.equal(audit.collisions[0]?.component??null,expected);
  }
  // A plain neck must hit unprepared material. A cutting neck can remove it
  // on feed, never on rapid. The shank must stay above the surface in both.
  const stock={nx:1,ny:1,x0:-.5,y0:-.5,dx:1,dy:1,heights:[7],top:7,bottom:-20};
  const probe=rapid=>simulationStockClearance(stock,components,cut.a,cut.b,0,{rapid});
  assert.equal(probe(false)?.component??null,neckCutting?null:'shank');
  assert.ok(probe(true)?.collision);
  stock.heights[0]=stock.top=12;
  assert.equal(probe(false)?.component,'shank');
 });
}
