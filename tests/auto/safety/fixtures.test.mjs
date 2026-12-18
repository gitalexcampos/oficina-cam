import assert from 'node:assert/strict';
import {validateFixtures,createFixture,fixtureMesh,analyzeFixtureCollisions,assertFixtureClearance} from '../../../src/safety/fixtures.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {fitMach3Arcs} from '../../../src/cam/arc-motion.js';
import {resolveOrigin,gcode} from '../../../src/cam/engine.js';

const flat={operation:'parallel',tool:'flat',diameter:2,flute:5,reach:15,shankDiameter:2,holderDiameter:10,holderLength:10,feed:1200,plunge:300,rpm:15000,safe:30,depth:2,step:.5,resolution:.5,top:0,marginX:0,marginY:0,allowance:0,direction:'x',originRef:'custom',originX:0,originY:0,originZ:'custom',originZValue:0};
const f=(changes={})=>validateFixtures([{id:'clamp-1',name:'Grampo',type:'box',x:0,y:0,z:0,width:2,depth:2,height:2,diameter:2,clearance:0,...changes}])[0];
const move=(a,b,kind='cut',extra={})=>({a,b,kind,...extra});
const check=(fixtures,segments,p=flat)=>analyzeFixtureCollisions({p},fixtures,{segments});
const collision=(fixtures,segments,p=flat)=>check(fixtures,segments,p).status==='collision';

assert.deepEqual(validateFixtures(),[]);
for(const value of [null,{},false,new Array(65).fill(f()),[f(),f()],[f({name:'a'}),f({id:'clamp-1',name:'b'})]])assert.throws(()=>validateFixtures(value));
for(const changes of [{x:NaN},{y:Infinity},{z:100001},{width:0},{height:-1},{diameter:10001},{rotation:Infinity},{clearance:-1},{name:' '},{name:'bad\nname'},{id:'../path'},{type:'mesh'}])assert.throws(()=>f(changes),JSON.stringify(changes));
assert.equal(f({rotation:450}).rotation,90);
assert.equal(validateFixtures([{id:'a',name:'A',type:'box',x:0,y:0,z:0}])[0].clearance,2);
assert.deepEqual(analyzeFixtureCollisions({},[]).collisions,[],'legacy no-fixture analysis does not require a tool or motion stream');
assert.throws(()=>analyzeFixtureCollisions({p:flat},[f()]),/percurso final completo/);
assert.throws(()=>check([f()],[move([0,0,0],[NaN,0,0])]),/movimento inválido/);
assert.throws(()=>check([f()],[move([0,0,0],[0,0,0],'unknown')]),/tipo de movimento inválido/);
assert.throws(()=>check([f()],[move([0,0,0],[0,0,0],'cut',{operationIndex:1})]),/índice de operação inválido/);
const created=createFixture('cylinder',{min:[-5,-5,-20],max:[50,30,2]});assert.equal(created.x,62);assert.equal(created.z,-20);assert.equal(createFixture('box',undefined,[created]).id,'fixture-2');

const box=fixtureMesh(f({width:20,depth:10,height:5,rotation:90})),xs=box.flatMap(t=>[t[0],t[3],t[6]]),ys=box.flatMap(t=>[t[1],t[4],t[7]]);
assert.equal(box.length,12);assert(Math.abs(Math.max(...xs)-5)<1e-10);assert(Math.abs(Math.max(...ys)-10)<1e-10);
assert.equal(fixtureMesh(f({type:'cylinder'})).length,192);
assert.throws(()=>fixtureMesh(f({type:'cylinder'}),{segments:3}));

const long=move([-1000,0,0],[1000,0,0]);
assert(collision([f({width:.001,depth:.001})],[long]),'a narrow fixture between distant endpoints is detected continuously');
assert(!collision([f({y:4})],[long]));
assert(collision([f({y:4,clearance:2})],[long]),'configured clearance is included, including tangency');
assert(!collision([f({z:30})],[long]),'obstacle wholly above the entire assembly is clear');
assert(!collision([f({z:-5,height:2})],[long]),'obstacle below the cutter is clear');
assert(collision([f({x:100,width:2})],[move([80,0,0],[120,0,0])]),'fixtures outside the STL bounds remain obstacles');
assert(!collision([f({width:8,depth:1,rotation:0})],[move([0,3,0],[0,4,0])])) ;
assert(collision([f({width:8,depth:1,rotation:90})],[move([0,3,0],[0,4,0])]),'box orientation changes the checked footprint');
assert(!collision([f({type:'cylinder',diameter:2})],[move([1.5,1.5,0],[1.6,1.5,0])]),'cylinder corners are not checked as a rectangular footprint');
assert(collision([f({type:'cylinder',diameter:2})],[move([1.9,0,0],[2,0,0])]));

const stationary=move([0,0,0],[0,0,0]);
const nearTip=f({type:'cylinder',x:1.5,diameter:.1,z:0,height:.1});
assert(!collision([nearTip],[stationary],{...flat,tool:'ball',diameter:4}), 'spherical tip uses its real small radius near Z0');
assert(collision([nearTip],[stationary],{...flat,diameter:4}));
const taper={...flat,tool:'tapered-ball',diameter:1,flute:20,reach:40,taperAngle:4.18};
assert(!collision([nearTip],[stationary],taper));
assert(collision([f({type:'cylinder',x:1.5,diameter:.1,z:18,height:.5})],[stationary],taper),'cone side collides while R0.5 tip fits');
const shaft=check([f({x:2.5,z:8,width:.1,depth:.1,height:1})],[stationary],{...flat,shankDiameter:6});assert(shaft.collisions.some(h=>h.component==='shank'));assert(!shaft.collisions.some(h=>h.component==='cutter'));
const holder=check([f({x:5.5,z:17,width:.1,depth:.1,height:1})],[stationary],{...flat,holderDiameter:12});assert(holder.collisions.some(h=>h.component==='holder'));
const incomplete=check([f({x:1000})],[stationary],{...flat,shankDiameter:null,holderDiameter:null});assert.equal(incomplete.status,'incomplete');assert(incomplete.missingComponents.some(m=>m.component==='shank'));assert(incomplete.missingComponents.some(m=>m.component==='holder'));assert.doesNotThrow(()=>assertFixtureClearance(incomplete));
assert.throws(()=>assertFixtureClearance(holder),e=>e.code==='FIXTURE_COLLISION'&&e.fixtureReport===holder);

const diagonal=move([-10,-10,0],[10,10,0]),corner=f({x:-8,y:8,width:1,depth:1});
assert(!collision([corner],[diagonal]));const rapid=check([corner],[{...diagonal,kind:'rapid'}]);assert.equal(rapid.status,'collision');assert(rapid.collisions[0].rapidEnvelope,'G0 checks monotone dog-leg envelope, not only the displayed diagonal');
assert(!collision([corner],[move([-10,-10,40],[10,10,40],'rapid')]));

// Feed geometry uses the full correlated XYZ segment. A fixture under the high
// end of a slope is clear even though a single XYZ bounding box would hit it.
assert(!collision([f({x:9,z:0,height:1,width:.1,depth:.1})],[move([0,0,0],[10,0,20])],{...flat,diameter:.2}));

// Read the actual final arc stream, with its rounded custom G54 coordinates.
const row=Array.from({length:181},(_,i)=>[20+10*Math.cos(Math.PI*i/180),20+10*Math.sin(Math.PI*i/180),0]);
const p={...flat,originAxis:'y-',originX:.1234,originY:-.2345,originZValue:.4567},origin=resolveOrigin([60,40,10],p),arcs=fitMach3Arcs(row,origin,.1,()=>true);
assert(arcs.length>0);
const result={p,origin,modelSize:[60,40,10],paths:[row],pathArcs:[arcs],pathEntryHeights:[.5]};
const ncBefore=gcode(result),arcFixture=f({x:20,y:30,z:0,width:.1,depth:.1,height:.1}),arcReport=analyzeFixtureCollisions(result,[arcFixture],{segments:simulationMotionSegments(result)});
assert.equal(arcReport.status,'collision');assert(arcReport.collisions.some(hit=>hit.arcEnvelope));assert.equal(gcode(result),ncBefore,'analysis never mutates geometry or NC');
const centerReport=analyzeFixtureCollisions(result,[f({x:20,y:20,width:1,depth:1})],{segments:simulationMotionSegments(result)});assert.equal(centerReport.status,'clear','arc is not replaced with the long diameter chord');
for(const plane of ['G18','G19']){
 const planeOrigin=resolveOrigin([60,40,20],flat),row=Array.from({length:91},(_,i)=>{const a=Math.PI*i/90;return plane==='G18'?[20+5*Math.cos(a),20,-10+5*Math.sin(a)]:[20,20+5*Math.cos(a),-10+5*Math.sin(a)];}),arcs=fitMach3Arcs(row,planeOrigin,.1,()=>true,{planes:[plane]});assert(arcs.length>0);
 const r={p:flat,origin:planeOrigin,modelSize:[60,40,20],paths:[row],pathArcs:[arcs],pathEntryHeights:[0]},report=analyzeFixtureCollisions(r,[f({x:20,y:20,z:-4.99,width:.01,depth:.01,height:.01})],{segments:simulationMotionSegments(r)});assert.equal(report.status,'collision');assert(report.collisions.some(hit=>hit.arcEnvelope),plane+' curved Z positions are tested, not endpoint-only heights');
}

// The maximum sagitta of an analytic arc cannot pass through the gap between
// checked chords. A collision inside the extra 0.0011 mm is conservatively kept.
const tiny={...flat,diameter:.02,flute:1,reach:2,shankDiameter:.02,holderDiameter:.02,holderLength:1};
const sagittaFixture=f({type:'cylinder',x:0,y:.0115,diameter:.001,height:.1});
assert(!collision([sagittaFixture],[move([-.1,0,0],[.1,0,0])],tiny));
assert(collision([sagittaFixture],[move([-.1,0,0],[.1,0,0],'cut',{arc:true})],tiny));

const composite={operations:[{name:'Fresa pequena',result:{p:flat}},{name:'Porta maior',result:{p:{...flat,holderDiameter:20}}}]};
const compositeReport=analyzeFixtureCollisions(composite,[f({x:8,z:17,width:.1,depth:.1,height:1})],{segments:[{...stationary,operationIndex:0},{...stationary,operationIndex:1}]});
assert.equal(compositeReport.collisions.length,1);assert.equal(compositeReport.collisions[0].operationIndex,1);assert.equal(compositeReport.collisions[0].operationName,'Porta maior');
const stopped={p:{...flat,safe:0},paths:[[[0,0,0]]]};const stoppedReport=analyzeFixtureCollisions(stopped,[f()],{segments:[]});assert.equal(stoppedReport.status,'collision');assert.equal(stoppedReport.checkedSegments,1,'stationary initial position checked even without movement');
assert.equal(analyzeFixtureCollisions({p:flat},[f()],{segments:[]}).status,'incomplete','missing motion must never produce clear');

// Independent sampled contact probes guard against false negatives on sloped
// paths for spheres/cones. The solver must find any sampled penetrating pose.
let probes=0;
for(const tool of [{...flat,tool:'ball',diameter:4},taper])for(let n=0;n<80;n++){
 const t=(n+.5)/80,z=12*t,tip=[-6+12*t,0,z],h=tool.tool==='ball'?.2+3*(n%7)/6:1+18*(n%7)/6,r=tool.tool==='ball'?(h>=2?2:Math.sqrt(4*h-h*h)):h<.46355?Math.sqrt(h-h*h):.5*Math.cos(4.18*Math.PI/180)+(h-.5*(1-Math.sin(4.18*Math.PI/180)))*Math.tan(4.18*Math.PI/180);
 const obstacle=f({type:'cylinder',x:tip[0],y:Math.max(0,r-.02),z:tip[2]+h,diameter:.01,height:.01});
 assert(collision([obstacle],[move([-6,0,0],[6,0,12])],tool));probes++;
}
console.log('PASS: fixture validation/persistence shape, oriented meshes, continuous box/cylinder sweeps, real ball/cone profiles, shaft/holder, external clamps, G0 dog-leg enclosure, final G54 arcs and sagitta, composite tools, incomplete data and stationary starts. '+JSON.stringify({profileProbes:probes,arcSegments:arcReport.checkedSegments,arcHits:arcReport.collisions.length}));
