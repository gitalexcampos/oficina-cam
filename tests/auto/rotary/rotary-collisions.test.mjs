import assert from 'node:assert/strict';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {generate,rotateModel,gcodeLines} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';
import {rotaryFixtureSolids,rotaryFixtureRadius,checkRotaryCollisions} from '../../../src/cam/rotary/rotary-collisions.js';

const helpers={simulationMotionSegments,createFixtureCollisionQuery};
const config={length:100,width:20,height:20,shape:'box',clearance:5,fixtureRadius:0,reverse:false};
const axis={side:'x-',chuck:{diameter:50,length:20},
 jaws:{count:3,width:6,height:10,depth:8,gripDiameter:20,phase:0},
 tailstock:{diameter:36,length:20,tipDiameter:20,tipLength:10}};
const machine={rotaryA:axis,holderDiameter:8,holderLength:10};
const base={tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4,safe:20,rotaryAngle:0,
 operation:'parallel',feed:600,plunge:100,rpm:8000,resolution:1,marginX:0,marginY:0,top:0};
const origin={position:[50,10,-10]},model=p=>p.map((n,i)=>n+origin.position[i]);
function single(from,to=from,{angle=0,m=machine,c=config,p={},kind='cut',arc=false,z=30}={}){
 const program={p:{...base,rotaryAngle:angle,...p},origin};
 return checkRotaryCollisions({groups:[{angle,program}],safeZ:z},c,m,
  {createFixtureCollisionQuery,simulationMotionSegments:()=>[{a:model(from),b:model(to),kind,arc}]});
}
const point=(a,options)=>single(a,a,options);
const solids=rotaryFixtureSolids(axis,100,90);
assert.deepEqual(solids.map(f=>[f.part,f.x0,f.x1]),[['chuck',-50,-70],['jaws',-50,-42],['jaws',-50,-42],['jaws',-50,-42],['tip',50,60],['tailstock',60,80]]);
assert.equal(solids[1].sin,1);
assert.equal(rotaryFixtureRadius(axis),25);
assert.equal(rotaryFixtureRadius({...axis,jaws:{...axis.jaws,height:30}}),Math.hypot(40,3));
assert.equal(rotaryFixtureRadius(),0);
assert.equal(point([0,0,0]),null);
assert.equal(point([-60,0,15]).part,'chuck');
assert.equal(point([-60,23,23]),null,'circular section clears its bounding box corner');
assert.equal(point([-60,0,25.0004]).part,'chuck','rounding envelope');
assert.equal(point([-60,0,25.0015]),null);
assert.equal(point([-60,0,25.0015],{arc:true}).part,'chuck','arc sagitta');
assert.equal(point([-44,15,0]).jaw,1);
assert.equal(point([-44,0,15],{angle:90}).jaw,1);
assert.equal(point([-44,0,15],{angle:90,c:{...config,reverse:true}}),null);
assert.equal(point([-44,0,15],{m:{...machine,rotaryA:{...axis,jaws:{...axis.jaws,phase:90}}}}).jaw,1);
assert.equal(point([44,15,0],{m:{...machine,rotaryA:{...axis,side:'x+'}}}).jaw,1);
assert.equal(point([70,0,10]).part,'tailstock');
assert.equal(point([54,0,4.6]).part,'tip');
assert.equal(point([54,0,5.5]),null,'the cone is not a cylinder');
for(const tool of ['ball','tapered-ball','drill','vbit']){
 const p={tool,drillAngle:90,taperAngle:8,tipDiameter:0,vAngle:90};
 assert.equal(point([54,0,4.6],{p}),null,tool+' clears the sloping nose');
 assert.equal(point([54,0,3.9],{p}).part,'tip');
}
assert.equal(point([-48,0,0],{p:{shankDiameter:6}}).tool,'shank');
assert.equal(point([-47,0,0]).tool,'holder');
// The margin is a 3D offset of each swept component, not just an increased
// jaw width or a radial lift. The original shapes have a positive gap.
const marginMachine={...machine,rotaryA:{...axis,safetyMargin:1}};
for(const [coord,tool] of [[[-60,0,25.75],'cutter'],[[-47.5,0,13.5],'shank'],[[-45.5,0,0],'holder']]){
 assert.equal(point(coord),null);
 const hit=point(coord,{m:marginMachine});
 assert.equal(hit.tool,tool);
 assert.equal(hit.safetyMargin,1);
}
assert.equal(point([-60,0,26.002],{m:marginMachine}),null);
assert.equal(point([-60,0,26.002],{m:marginMachine,arc:true}).part,'chuck');
assert.equal(single([-60,-33,25.5],[-60,33,25.5],{kind:'rapid'}),null);
assert.equal(single([-60,-33,25.5],[-60,33,25.5],{kind:'rapid',m:marginMachine}).motion,'rapid');
assert.equal(point([0,0,0],{m:{...machine,rotaryA:{...axis,safetyMargin:Infinity}}}).kind,'invalid');
assert.equal(point([-47,0,0],{m:{...machine,holderDiameter:4},p:{holderDiameter:100}}),null,'machine holder overrides stale tool-local data');
assert.equal(point([0,0,0],{m:{rotaryA:axis},p:{holderDiameter:20,holderLength:25}}).tool,'holder');
assert.equal(point([0,0,0],{p:{shankDiameter:null}}).tool,'shank');
assert.equal(point([0,0,0],{p:{reach:null}}).tool,'reach');
assert.equal(point([0,0,0],{p:{reach:8,shankDiameter:null}}),null,'no exposed shank');
assert.equal(point([0,0,0],{p:{reach:5}}).kind,'invalid');
assert.equal(point([0,0,0],{p:{tool:'drill',drillAngle:1}}).kind,'invalid');
assert.equal(point([0,0,0],{p:{tool:'tapered-ball',taperAngle:90}}).kind,'invalid');
assert.equal(point([0,0,0],{z:29.999}).kind,'unsafe');
assert.equal(point([0,0,0],{p:{safe:19.999}}).kind,'unsafe');
assert.equal(point([0,0,0],{m:{...machine,rotaryA:{...axis,jaws:{...axis.jaws,height:30}}}}).part,'jaws');
assert.equal(point([0,0,0],{c:{...config,fixtureRadius:32}}).part,'fixture');
assert.equal(point([0,0,0],{c:{...config,width:40,height:40}}).part,'stock');
assert.equal(point([0,0,0],{m:{}}),null,'legacy unconfigured setup');
assert.equal(point([0,0,0],{kind:'unknown'}).kind,'invalid');
assert.equal(point([0,0,NaN]).kind,'invalid');
assert.equal(single([-60,-500,2],[-60,500,2]).part,'chuck','interior of a very long segment');
assert.equal(single([-80,-100,0],[-30,0,0]),null,'diagonal feed clears the hardware');
assert.equal(single([-80,-100,0],[-30,0,0],{kind:'rapid'}).part,'chuck','an axis-first rapid can enter the chuck');
assert.equal(single([-44,15,30],[-44,15,-30],{kind:'plunge'}).part,'jaws');

// The real motion generator includes the final rounded entry, arcs, local
// links and the retract. Compare the same path alone and after other cuts.
function result(points,angle=0){
 return {paths:[points.map(model)],origin,p:{...base,rotaryAngle:angle},modelSize:[100,20,20]};
}
const circle=result(Array.from({length:257},(_,i)=>{
 const t=(100+160*i/256)*Math.PI/180;
 return [-41+10*Math.cos(t),10*Math.sin(t),1];
}),90);
circle.pathArcs=[fitMach3Arcs(circle.paths[0],origin,.05,()=>true)];
assert.ok(circle.pathArcs[0].length);
const check=(...results)=>checkRotaryCollisions({safeZ:30,groups:results.map(program=>({angle:program.p.rotaryAngle,program}))},config,machine,helpers);
const clear=result([[0,-8,0],[0,8,0]]),hit=check(clear,circle);
assert.equal(check(clear),null);
assert.equal(hit.kind,'collision');assert.equal(hit.index,2);assert.equal(hit.angle,90);
assert.ok(hit.arc,'rounded G2/G3 is checked rather than skipped');
const grouped=createProgram([clear,result([[70,0,8]])].map((result,i)=>({id:i,name:'op',toolNumber:1,result})));
assert.equal(check(grouped).index,2);
assert.equal(check(grouped).part,'tailstock');

// End-to-end indexed facing with real G54 offsets and common post retract.
const source=demoFaces(),cfg={...indexedDefaults(source),width:38,height:24,length:50,offsetY:1.5,offsetZ:-2,clearance:5,fixtureRadius:25};
const geo=createIndexedGeometry(source,[0,0,0],cfg,rotateModel),pose=geo.pose(-90);
const p=geo.parameters({operation:'face',diameter:6,step:3,resolution:1,feed:800,plunge:150,rpm:10000,
 safe:6,depth:2,flute:50,reach:51,shankDiameter:6,allowance:0,tool:'flat',direction:'x',faceZ:0,faceExtension:1,
 facePattern:'zigzag',pathControl:'continuous',rotaryAngle:-90});
const op={angle:-90,toolNumber:1,parameters:p,result:generate(pose.model,p)};
const nc=createRotaryProgram([op],{...cfg,sweepRadius:sweptRadius(cfg),postProcessor:'mach3'},{createProgram,requiresToolChange,gcodeLines});
// The old facing overrun intersected the jaws beyond the part. Protected
// facing must stay clear. A longer jaw can still reach inside the model.
assert.equal(checkRotaryCollisions(nc,cfg,machine,helpers),null);
const extended={...machine,rotaryA:{...axis,jaws:{...axis.jaws,depth:18,count:4,height:12}}};
assert.equal(checkRotaryCollisions(nc,cfg,extended,helpers).kind,'collision');
assert.equal(checkRotaryCollisions(nc,cfg,{},helpers),null);
// A constructive oracle independent of support mapping: pick an interior
// point of the fixture and of a cutter and align them strictly between
// endpoints of a long move. Vary the orientation, direction and tool.
let seed=1234567;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<300;i++){
 const angle=Math.round((rand()*720-360)*1000)/1000,reverse=!!(i%2),phase=2*Math.PI*rand();
 const tool=['flat','ball','tapered-ball','drill','vbit'][i%5],h=rand()*base.flute;
 const profile=tool==='ball'?Math.sqrt(1-Math.max(1-h,0)**2):
  tool==='tapered-ball'?Math.min(h,1):tool==='flat'?1:Math.min(1,h);
 const r=rand()*profile,ang=(reverse?-angle:angle)*Math.PI/180,u=10+rand()*10,v=6*rand()-3;
 const x=rand(),y=rand(),z=rand(),rho=(i%4===0?25:i%4===1?10*x:18)*y;
 const fixed=[[-50-20*x,0,0],[50+10*x,0,0],[60+20*x,0,0],[-50+8*x,0,0]][i%4];
 if(i%4===3){fixed[1]=Math.cos(ang)*u-Math.sin(ang)*v;fixed[2]=Math.sin(ang)*u+Math.cos(ang)*v;}
 else{fixed[1]=Math.cos(2*Math.PI*z)*rho;fixed[2]=Math.sin(2*Math.PI*z)*rho;}
 const tip=[fixed[0]-r*Math.cos(phase),fixed[1]-r*Math.sin(phase),fixed[2]-h];
 const t=.02+rand()*.96,d=tip.map(()=>1000*(rand()-.5)),at=s=>tip.map((q,j)=>q+d[j]*(s-t));
 const p={tool,drillAngle:90,taperAngle:8,tipDiameter:0,vAngle:90};
 assert.equal(single(at(0),at(1),{angle,c:{...config,reverse},p})?.kind,'collision','swept intersection '+i);
}

console.log('PASS: rotary chuck, oriented jaws, tailstock cone, actual XYZ arcs and rapids, cutter profiles, shank, holder, G54 grouping and index envelope.');
