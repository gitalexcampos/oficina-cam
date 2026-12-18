import assert from 'node:assert/strict';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {requiresToolChange} from '../../../src/postprocessors/program.js';
import {reliefMesh} from '../../../src/images/heightmap.js';
import {sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createCylindricalProgram} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {rotarySurfacePaths} from '../../../src/cam/rotary/rotary-surface.js';
import * as guards from '../../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../../src/cam/rotary/rotary-collisions.js';
import {planRotaryExclusion} from '../../../src/cam/rotary/rotary-avoidance.js';

const kit={...guards,...collisions,sweptRadius};
const engine={cutterProfile,requiresToolChange,createFixtureCollisionQuery};
const axis={side:'x-',minAngle:-180,maxAngle:180,maxFeed:650,acceleration:90,continuous:true};
const machine={...defaultMachineProfile(),rotaryA:axis,holderDiameter:28,holderLength:30};
const t3=defaultLibraryTools().find(t=>t.toolNumber===3);
assert.equal(t3.tool,'tapered-ball');
const {tool,diameter,flute,taperAngle,feed,plunge,rpm,reach,flutes}=t3;
const params={tool,diameter,flute,taperAngle,feed,plunge,rpm,reach,flutes,shankDiameter:6,
 operation:'parallel',areaMode:'stock',top:0,safe:5,direction:'x',step:.4,resolution:.2,depth:1,allowance:0};
const setup={mode:'model',strategy:'longitudinal',diameter:40,length:60,offsetX:0,offsetY:0,offsetZ:0,
 angle:0,clearance:3,reverse:false,step:.5,scallop:.1,tolerance:.08,depth:1,prepared:true};
const build=(entries,m=machine)=>createCylindricalProgram(entries,m,kit,engine);
function row(path,change={},config={}){
 const p={...params,...change,rotaryFinish:{...setup,...config}};
 return {toolNumber:t3.toolNumber,name:'T3',parameters:structuredClone(p),
  result:{p,rotaryId:'test',modelSize:[54,36,36],paths:[path],surfaceStats:{regions:p.rotaryFinish.regions}}};
}
const path=[[-5,10,17],[5,25,18]];
for(const patch of [{diameter:0},{taperAngle:0},{taperAngle:46},{taperAngle:NaN},{flute:.1},{reach:19}]){
 assert.throws(()=>build([row(path,patch)]),/tapered ball/);
}
const stale=row(path);
stale.parameters.taperAngle+=.2;
assert.throws(()=>build([stale]),/tapered ball/);
assert.equal(build([row(path),row(path,{taperAngle:5})]).toolChanges,1);
assert.throws(()=>build([row(path,{}, {roughing:true,useRest:false,stepDown:1,allowance:0,prepared:false})]),/flat or ball/);

// The tip fits, but a stale path calculated with the tip diameter alone
// violates the swept X or angular reserve of the full tapered cutter.
const limits={rotarySides:{left:24,right:0}};
assert.throws(()=>build([row(path,limits)]),/left and right/);
assert.doesNotThrow(()=>build([row(path,{rotarySides:{left:23,right:0}})]));
const sector=(x0,a0)=>({regions:[{x0,x1:10,a0,span:50}]});
assert.throws(()=>build([row(path,{},sector(-6,0))]),/outside the rotary region/);
assert.throws(()=>build([row(path,{},sector(-10,6))]),/outside the rotary region/);
assert.doesNotThrow(()=>build([row(path,{},sector(-10,0))]));

// A jaw passes the cutter halfway through a half-turn. Only the flank
// hits at X -23.2. At X -22.55 a cylinder of max. diameter would falsely
// collide, but the tapered cutter clears. Probe and NC must agree.
const hardware={...machine,rotaryA:{...axis,autoAvoid:true,chuck:{diameter:80,length:20},
 jaws:{count:2,width:4,height:8,gripDiameter:40,depth:6,phase:0}}};
const cross=x=>[[x,3600,17],[x,3780,17]];
const unsafe=row(cross(-23.2));
const sphere=build([row(cross(-23.2),{tool:'ball'})],hardware);
let hit;
assert.throws(()=>build([unsafe],hardware),e=>{
 hit=e.rotaryHit;
 return hit?.part==='jaws'&&hit.tool==='cutter'&&hit.motion==='cut'&&hit.angle>3600&&hit.angle<3780;
});
const {retry}=planRotaryExclusion(unsafe.result,hit,null,hardware,kit,engine,'en');
assert(retry.lo>=-24+cutterProfile(params).radius);
assert.doesNotThrow(()=>build([row(cross(retry.lo))],hardware));
assert.doesNotThrow(()=>build([row(cross(-22.55))],hardware));
const probe=collisions.createRotarySimulationProbe(sphere.config,hardware,engine);
const check=x=>probe(unsafe.result.p,[x,0,17],[x,0,17],3600,3780,'cut',0);
const contact=check(-23.2);
assert.equal(contact.kind,'collision');
assert.equal(contact.conservative,false);
assert.equal(contact.tool,'cutter');
assert.equal(contact.part,'jaws');
assert.equal(check(-22.55),null);
const bigChuck={...machine,rotaryA:{...axis,chuck:{diameter:128,length:20}}};
assert.throws(()=>build([row(cross(-19))],bigChuck),e=>e.rotaryHit?.part==='chuck'&&e.rotaryHit.tool==='holder');

// Round-trip both operations and compare freshly computed Mach3 blocks.
const settings={widthMM:6,baseMM:4,reliefMM:1,samples:65,invert:false};
const raster={width:3,height:3,tones:Uint8Array.of(0,80,0,0,255,0,0,80,0),alpha:new Uint8Array(9).fill(255)};
const originalModel=reliefMesh(raster,1,settings);
function nc(doc){
 const p=doc.operations[0].parameters,model=doc.originalModel;
 const {paths,stats}=rotarySurfacePaths(model,p);
 const plan=build([{...doc.operations[0],result:{p,modelSize:model.size,paths,surfaceStats:stats}}],doc.machine);
 const code=[...plan.lines()];
 assert(code.includes('T3')&&code.includes('G93')&&code.at(-1)==='M30');
 assert(code.some(l=>l.includes('TIP D1.000 / DEG PER SIDE 4.180 / FLUTE 20.000 / MAX D3.85')));
 assert(code.every(l=>l.length<=79&&/^[ -~]+$/.test(l)));
 const cuts=code.filter(l=>l.startsWith('G1 X'));
 const projected=plan.moves.filter(m=>m.kind==='cut').map(({b:[x,,z,a],feed})=>
  'G1 X'+x.toFixed(3)+' Z'+z.toFixed(3)+' A'+a.toFixed(5)+' F'+feed.toFixed(6));
 assert(cuts.length>0);
 assert.deepEqual(cuts,projected);
 return code;
}
for(const mode of ['model','relief']){
 const source={name:'ridge.png',format:'image',key:'ridge',relief:settings,lastModified:0,size:90};
 const parameters={...params,rotaryFinish:{...setup,mode,length:34,diameter:14,reverse:true}};
 const op={toolNumber:3,name:'T3',parameters};
 const doc={name:'Rotary T3',originalModel,machine,tools:[t3],postProcessor:'mach3',setup:{top:0},rotation:[0,0,0],
  ...(mode==='model'?{modelName:'ridge.stl'}:{source,modelName:source.name}),
  operations:[{...op,id:1,selected:true}],draft:{...op,editingId:1,editingDirty:false}};
 const raw=serializeProject(doc),opened=parseProject(raw);
 assert.equal(opened.operations[0].parameters.taperAngle,4.18);
 assert.equal(opened.draft.parameters.tool,'tapered-ball');
 for(const patch of [{flute:.01},{taperAngle:0},{taperAngle:null},{diameter:0},{reach:10}]){
  const broken=JSON.parse(raw);
  Object.assign(broken.operations[0].parameters,patch);
  assert.throws(()=>parseProject(JSON.stringify(broken)),/rotary finishing/);
 }
 const code=nc(doc);
 assert.deepEqual(nc(opened),code);
 opened.operations[0].parameters.rotaryFinish.strategy='circular';
 assert.notDeepEqual(nc(parseProject(serializeProject(opened))),code);
}
console.log('PASS: rotary T3 Mach3 XZA replay, model and wrapped relief round trips, edits, stale tools, sectors, stock reserves, jaw flank contact and holder collision.');
