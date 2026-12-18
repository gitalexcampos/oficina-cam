import assert from 'node:assert/strict';
import {createFixtureCollisionQuery} from '../../../src/safety/fixtures.js';
import {checkCylindricalCollisions} from '../../../src/cam/rotary/rotary-collisions.js';

const helpers={createFixtureCollisionQuery};
const config={shape:'cylinder',length:100,width:20,height:20,fixtureRadius:0,clearance:5,reverse:false};
const axis={side:'x-',minAngle:-360,maxAngle:360,maxFeed:800,acceleration:90,
 chuck:{diameter:50,length:20},jaws:{count:2,phase:0,depth:8,gripDiameter:20,width:2,height:3},
 tailstock:{diameter:40,length:22,tipDiameter:20,tipLength:5}};
const machine={rotaryA:axis,holderDiameter:8,holderLength:10};
const tool={operation:'trace',tool:'flat',diameter:2,flute:8,reach:14,shankDiameter:4};
function program(...ops){
 const operations=[],moves=[];
 let position=[0,0,30,0];
 for(const [operationIndex,[a,b,p=tool]] of ops.entries()){
  operations.push({name:'mark '+operationIndex,result:{p}});
  const add=(kind,b)=>{moves.push({kind,a:position,b,operationIndex,pathIndex:0});position=b;};
  add('index',[position[0],0,30,a[3]]);
  add('rapid',[a[0],0,30,a[3]]);
  add('dwell',position);
  add('plunge',a);add('cut',b);add('rapid',[b[0],0,30,b[3]]);
 }
 return {operations,moves,safeZ:30};
}
const evaluate=(plan,m=machine,c=config)=>checkCylindricalCollisions(plan,c,m,helpers);
const run=(a,b,m=machine,c=config,p)=>evaluate(program([a,b,p]),m,c);
const point=(x,A,z=9)=>[x,0,z,A];
const fixed=(x,A,z)=>run(point(x,A,z),point(x+.01,A,z));
function modified(fn){
 const input=program([point(0,0),point(5,50)],[point(6,90),point(9,110)]);
 fn(input);
 return evaluate(input);
}

// Both ends are clear. The jaw passes through the cutter between NC points,
// even across a complete turn with the same physical orientation at both ends.
assert.equal(fixed(-44,0),null);
assert.equal(fixed(-44,180),null);
const from=point(-44,0),to=point(-44,180),hit=run(from,to);
assert.equal(hit.kind,'collision');assert.equal(hit.part,'jaws');assert.equal(hit.jaw,1);
assert.equal(hit.tool,'cutter');assert.equal(hit.motion,'cut');
assert(hit.angle>70&&hit.angle<90);
assert.equal(run(from,point(-44,360)).jaw,1);
assert.equal(run(from,point(-44,-180)).jaw,2);
assert.equal(run(from,to,machine,{...config,reverse:true}).jaw,2);
assert.equal(run(point(44,0),point(44,180),{...machine,rotaryA:{...axis,side:'x+'}}).jaw,1);
assert.equal(run(point(-44,350),point(-44,-350)).kind,'collision','do not take a shortcut across the seam');
assert.equal(run(point(-44,350),point(-44,360)),null);

// A full sweep envelope would wrongly reject this diagonal. The tool leaves
// the jaw slab in X before the jaw reaches the top.
assert.equal(run(from,point(-25,180)),null);
assert.equal(run(from,point(-42,180)).part,'jaws');
assert.equal(run(point(-40.998,0),point(-40.998,180)),null);
assert.equal(run(point(-41,0),point(-41,180)).part,'jaws','tangency');
const protectedMachine={...machine,rotaryA:{...axis,safetyMargin:1}};
assert.equal(run(point(-40.5,0),point(-40.5,180)),null);
const withinMargin=run(point(-40.5,0),point(-40.5,180),protectedMachine);
assert.equal(withinMargin.part,'jaws');
assert.equal(withinMargin.tool,'cutter');
assert.equal(withinMargin.safetyMargin,1);
assert.equal(run(point(-39.99,0),point(-39.99,180),protectedMachine),null);
assert.equal(run(point(-45.5,0),point(-45.5,0)),null);
assert.equal(run(point(-45.5,0),point(-45.5,0),protectedMachine).tool,'holder');
assert.equal(run(point(0,0),point(1,90),{...machine,rotaryA:{...axis,safetyMargin:6}}).kind,'unsafe');
assert.equal(run(point(0,0),point(1,90),{...machine,rotaryA:{...axis,safetyMargin:-1}}).kind,'invalid');
assert.equal(run(point(-48,0),point(-48,180)).tool,'shank');
assert.equal(run(point(-47,0),point(-47,180)).tool,'holder');
assert.equal(fixed(-49,0).part,'chuck');
assert.equal(fixed(49.7,0,1).part,'tip');
const wide={...machine,holderDiameter:16};
assert.equal(run(point(49,0,3),point(49,45,3),wide).part,'tailstock');
assert.equal(run(point(49,0,3),point(49,45,3),wide).tool,'holder');
for(const p of [
 {tool:'ball'}, {tool:'tapered-ball',taperAngle:6}, {tool:'vbit',tipDiameter:0,vAngle:60},
 {tool:'vbit',tipDiameter:.4,vAngle:60}
])assert.equal(run(from,to,machine,config,{...tool,...p}).part,'jaws');
const clear=[point(-15,-30),point(10,180)];
assert.equal(evaluate(program(clear,[from,to])).index,2);
assert.equal(evaluate(program(clear,clear)),null);
assert.equal(evaluate(program(clear),{...machine,holderLength:null}).tool,'holder');
assert.equal(evaluate(program([...clear,{...tool,reach:null}])).tool,'reach');
assert.equal(evaluate(program([...clear,{...tool,shankDiameter:null}])).tool,'shank');
assert.equal(evaluate(program(clear),{rotaryA:{...axis,chuck:undefined,jaws:undefined,tailstock:undefined}}),null);
assert.equal(evaluate(program(clear),machine,{...config,fixtureRadius:28}).kind,'unsafe');
assert.equal(evaluate(program(clear),{...machine,rotaryA:{...axis,maxAngle:179}}).kind,'invalid');
assert.equal(modified(p=>p.safeZ=29.999).kind,'unsafe');
assert.equal(modified(p=>p.moves.at(-1).b[2]=10).kind,'unsafe');
assert.equal(modified(p=>p.moves[5].b[2]=10).kind,'unsafe','tool change below the clearance plane');
assert.equal(modified(p=>p.moves[4].a=[0,0,9,5]).kind,'invalid','gap in the motion stream');
assert.equal(modified(p=>p.moves[4].kind='rapid').kind,'unsafe','diagonal rapid at cutting height');
assert.equal(modified(p=>p.moves[4].b[3]=NaN).kind,'invalid');
assert.equal(modified(p=>p.moves.length=0).kind,'invalid');
assert.equal(modified(p=>p.moves.pop()).kind,'unsafe');
assert.equal(modified(p=>p.moves[4].kind='arc').kind,'invalid');
assert.equal(modified(p=>p.moves[4].operationIndex=1).kind,'invalid');
assert.equal(modified(p=>p.moves[4].b[1]=1).kind,'invalid');
assert.equal(checkCylindricalCollisions(program(clear),config,machine,{}).kind,'invalid');

// Independently place a very narrow jaw directly under a thin cutter at a
// known fractional time, with neither endpoint inside the fixture's path.
// Its ~0.1° contact window may be anywhere inside the full 147° block.
for(let i=0;i<240;i++){
 const t=.1+((i*137)%241)/302;
 const dir=i%2?1:-1,reverse=!!(i&2),turn=(i&4)?147:-147;
 const start=-turn/3,theta=start+turn*t,phase=90-(reverse?-theta:theta);
 const jaws={...axis.jaws,phase,width:.01,height:.5};
 const m={holderDiameter:.02,holderLength:5,rotaryA:{...axis,side:dir>0?'x+':'x-',jaws}};
 const p={...tool,diameter:.01,flute:.8,reach:.8};
 const a=point(dir*(46-t*3),start,9.95),b=point(dir*(49-t*3),start+turn,9.95);
 const collision=run(a,b,m,{...config,reverse},p);
 assert.equal(collision?.part,'jaws');
 assert.equal(collision.jaw,1);
 assert.equal(collision.motion,'cut');
 assert(Math.abs(collision.angle-theta)<.07,'narrow intermediate hit at '+theta+' got '+collision.angle);
}
console.log('PASS: continuous XA jaw contacts, narrow mid-block interference, profile/shaft/holder, X sides, safe transitions, limits, invalid and missing data.');
