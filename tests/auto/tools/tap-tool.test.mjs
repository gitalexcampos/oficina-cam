import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tapToolDefaults,tapFeed,copyTapProfile,validateTapGeometry} from '../../../src/tools/tap-tool.js';
import {defaultToolForOperation,parseToolLibrary,serializeToolLibrary,validateLibraryTool} from '../../../src/tools/tool-library.js';
import {defaultPresetForTool,presetProposal,parsePresetLibrary,serializePresetLibrary,validatePreset} from '../../../src/tools/preset-library.js';
import {componentGeometry,createFixture,createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {simulationStockClearance} from '../../../src/safety/simulation-stock-clearance.js';
import {resolveOrigin} from '../../../src/cam/engine.js';
import {motionPlan,Simulation} from '../../../src/simulation/simulation.js';
import {createRestStock} from '../../../src/cam/3d/rest-stock.js';

const tap={...tapToolDefaults,name:'Single start',id:'test-tap',toolNumber:3,rpm:315,threadPitch:.75,pilotDiameter:5.25,threadHand:'left'};
test('tap geometry, no implicit RPM, synchronized feed and tool backup',()=>{
 const bare=defaultToolForOperation([],'tap');
 assert.equal(bare.rpm,undefined);assert.equal(bare.feed,undefined);assert.equal(bare.threadPitch,1);
 for(const tapKind of ['cut','form']){
  const tool={...tap,tapKind,feed:900,plunge:400};
  const [saved]=parseToolLibrary(serializeToolLibrary([tool]));
  assert.deepEqual(copyTapProfile(saved),copyTapProfile(tool));
  assert.equal(saved.feed,236.25);assert.equal(saved.plunge,236.25);
  assert.deepEqual(defaultToolForOperation([saved],'tap'),saved);
  assert.notEqual(defaultToolForOperation([saved],'parallel').tool,'tap');
  for(const rpm of [0,-1,1.5,NaN,Infinity])assert.throws(()=>validateLibraryTool({...tool,rpm}));
 }
 for(const fields of [{pilotDiameter:6},{pilotDiameter:0},{tapLeadLength:15},{tapLeadLength:0},{threadPitch:NaN},
    {threadPitch:0},{threadHand:'both'},{tapKind:'threadMill'},{shankDiameter:null},{reach:14},{tool:'flat'}]){
  assert.throws(()=>validateTapGeometry({...tap,...fields}));
 }
});

test('tap presets never reuse a T3 feed and keep pitch, pilot, hand and process tied to the tool',()=>{
 const ref=defaultPresetForTool(tap,'steel');
 assert.deepEqual(ref.operations,{tap:{rpm:null}});assert.ok(ref.needsReview);
 const current={...tap,operation:'tap',libraryToolId:tap.id};
 const candidate={...ref,rpm:200,operations:{tap:{rpm:200}},needsReview:false,reviewReason:''};
 const [record]=parsePresetLibrary(serializePresetLibrary([candidate]));
 assert.deepEqual(presetProposal(record,current).changes,{rpm:200});
 for(const fields of [{threadHand:'right'},{threadPitch:.5},{pilotDiameter:5.35},{tapKind:'form'},{tapLeadLength:3},{operation:'thread'}])
  assert.ok(presetProposal(record,{...current,...fields}).blocked);
 for(const fields of [{feed:300},{plunge:100},{rpm:10.5},{operations:{tap:{rpm:300,feed:300}}}])
  assert.throws(()=>validatePreset({...candidate,...fields}));
});

test('tap collision envelope includes the full nominal diameter, shank and holder',()=>{
 const tool={...tap,shankDiameter:8,holderDiameter:25,holderLength:20};
 const {components}=componentGeometry(tool);
 assert.deepEqual(components.map(c=>c.name),['cutter','shank','holder']);
 assert.equal(components[0].radiusAt(0),3);assert.equal(components[0].radiusAt(1),3);
 for(const [x,z] of [[3.9,0],[4.9,16],[13.4,26]]){
  const fixture={...createFixture('cylinder'),x,y:0,z,diameter:2,height:1,clearance:0};
  const query=createFixtureCollisionQuery(tool,[fixture]);
  assert.equal(query.segmentClear([0,0,0],[0,0,-.5]),false);
  assert.equal(query.segmentClear([-20,0,0],[-20,0,-.5]),true);
 }
});

test('tap simulation preserves the prepared pilot on entry and withdrawal and in rest stock',()=>{
 const model={size:[20,20,15]},xy=[10,10];
 const p={...tap,operation:'tap',top:0,safe:5,originRef:'stock',blankConfirmed:true,drillPilotDepth:12,drillHoles:[{xy,kind:'manual'}],
  feed:tapFeed(tap),plunge:tapFeed(tap),resolution:.25};
 const result={modelSize:model.size,p,origin:resolveOrigin(model.size,p),paths:[[[...xy,2],[...xy,-10],[...xy,2]]],
  pathEntryHeights:[2],pathRetractHeights:[5],limits:{top:0,bottom:-10}};
 const synchronized=motionPlan(result).segments.filter(s=>s.synchronized);
 assert.deepEqual(synchronized.map(s=>[s.feed,s.tapReturn]),[[236.25,false],[236.25,true]]);
 const sim=new Simulation(result),before=sim.stock.heights.slice();
 assert.equal(Math.min(...before),-12);
 const {components}=componentGeometry(p);
 const shank=simulationStockClearance(sim.stock,components,[10,10,2],[10,10,-16],0);
 assert.equal(shank?.collision,true);assert.equal(shank?.component,'shank');
 let complete=false;
 for(let i=0;i<10&&!complete;i++)complete=sim.advance(sim.plan.duration);
 assert.equal(complete,true);
 assert.deepEqual(sim.stock.heights,before);
 const grid={x0:0,y0:0,h:.1,nx:200,ny:200};
 const rest=createRestStock(model,p,[{result}],grid);
 assert.ok(Math.abs(rest.heights[100*200+100]+12)<1e-6);
 assert.equal(rest.heights[100*200+127],0,'stock beyond the pilot must not be cleared at nominal diameter');
 const noSeed=new Simulation({...result,p:{...p,blankConfirmed:false}});
 assert.equal(Math.min(...noSeed.stock.heights),0);
});
