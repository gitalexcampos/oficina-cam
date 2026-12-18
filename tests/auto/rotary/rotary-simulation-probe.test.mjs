import assert from 'node:assert/strict';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {createRotarySimulationProbe} from '../../../src/cam/rotary/rotary-collisions.js';

const axis={side:'x-',chuck:{diameter:50,length:20},
 jaws:{count:2,phase:0,depth:8,gripDiameter:20,width:2,height:3},
 tailstock:{diameter:40,length:22,tipDiameter:20,tipLength:5}};
const machine={rotaryA:axis,holderDiameter:8,holderLength:10};
const p={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4};
const make=(m=machine,reverse=false)=>createRotarySimulationProbe({length:100,reverse},m,{createFixtureCollisionQuery});
const probe=make();
const at=(x,z=9,a=0,q=probe)=>q(p,[x,0,z],[x,0,z],a,a,'dwell');
const sweep=(x,a,b,q=probe)=>q(p,[x,0,9],[x,0,9],a,b,'index');
assert.equal(at(-44),null);
assert.equal(at(-44,9,180),null);
assert.equal(at(-44,9,90).part,'jaws');
assert.equal(at(-44,9,90).jaw,1);
assert.equal(at(-44,9,0),null,'refresh indexed orientation when scrubbing back');
assert.equal(at(-44,13.5,90).kind,'near');
assert.equal(at(-44,14.5,90),null);
assert.equal(at(-44,9,90,make({})),null);
assert.equal(at(-44,9,90,make(machine,true)).jaw,2);
assert.equal(at(44,9,90,make({...machine,rotaryA:{...axis,side:'x+'}})).jaw,1);

// No controller position sampled at a frame endpoint would see this jaw.
for(const end of [180,360,720,-720]){
 const hit=sweep(-44,0,end);
 assert.equal(hit.kind,'collision');assert.equal(hit.jaw,end>0?1:2);
 assert.equal(hit.tool,'cutter');assert.equal(hit.conservative,false);
 assert.ok(Math.abs(Math.abs(hit.angle)-78.573)<.002);
 assert.ok(Math.abs(hit.fraction*end-hit.angle)<1e-10);
}
assert.equal(sweep(-44,90,180).fraction,0);
assert.equal(sweep(-44,0,180,make(machine,true)).jaw,2);
assert.equal(sweep(-40.5,0,180).kind,'near');
const protectedProbe=make({...machine,rotaryA:{...axis,safetyMargin:1}});
const margin=sweep(-40.5,0,180,protectedProbe);
assert.equal(margin.kind,'collision');assert.equal(margin.conservative,true);
assert.equal(margin.safetyMargin,1);
assert.equal(probe(p,[-44,0,9],[-25,0,9],0,180,'cut'),null,'simultaneous motion clears jaw before it passes');
const diagonal=probe(p,[-44,0,9],[-42,0,9],0,180,'cut');
assert.equal(diagonal.part,'jaws');assert.ok(diagonal.fraction>0&&diagonal.fraction<.5);

// The larger holder reaches the chuck first, even though the cutter is
// tested first. Respect machine dimensions over stale legacy tool fields.
const path=[[-40,0,0],[-80,0,0]];
const holder=probe({...p,holderDiameter:29},...path,0,0,'cut');
assert.equal(holder.tool,'holder');assert.equal(holder.part,'chuck');
assert.ok(Math.abs(holder.fraction-(6-.001)/40)<.00002);
assert.equal(at(-45.5,0).kind,'near');assert.equal(at(-45.5,0).tool,'holder');
assert.equal(at(-45.5,0,0,protectedProbe).conservative,true);
assert.equal(at(-45.5,0,0,make({...machine,holderLength:null})),null);
assert.equal(at(-48,0).tool,'shank');
assert.equal(at(49.7,1).part,'tip');
assert.equal(at(49,3,0,make({...machine,holderDiameter:16})).part,'tailstock');
assert.equal(probe(p,[-60,-33,25.5],[-60,33,25.5],0,0,'rapid').kind,'near');
assert.equal(probe(p,[-60,-33,25.5],[-60,33,25.5],0,0,'rapid',.25),null);
const diagonalRapid=[[-80,-100,0],[-30,0,0]];
assert.equal(probe(p,...diagonalRapid,0,0,'cut'),null);
assert.equal(probe(p,...diagonalRapid,0,0,'rapid').conservative,true);
const arcPoint=[-60,0,25.0015];
assert.equal(probe(p,arcPoint,arcPoint,0,0,'cut',0),null);
assert.equal(probe(p,arcPoint,arcPoint,0,0,'cut',0,true).conservative,true);
console.log('PASS: indexed and simultaneous fixture playback, first swept hit, warnings, holder, G0, arcs, A reversals and turns.');
