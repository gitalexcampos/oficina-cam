import assert from 'node:assert/strict';
import {generate,resolveOrigin} from '../../../src/cam/engine.js';
import {applyFixtureAvoidance} from '../../../src/safety/fixture-paths.js';
import {createFixtureObstacles} from '../../../src/safety/fixture-obstacles.js';
import {validateFixtures,analyzeFixtureCollisions} from '../../../src/safety/fixtures.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';

const p={operation:'face',tool:'flat',diameter:2,flute:5,reach:15,shankDiameter:2,holderDiameter:8,holderLength:10,feed:1200,plunge:300,rpm:15000,safe:4,depth:1,step:1,resolution:.5,top:0,marginX:0,marginY:0,allowance:0,direction:'x',faceZRef:'stock-top',faceExtension:1,facePattern:'zigzag',originRef:'stock',originPoint:4,originZ:'stock-top'};
const model={size:[20,12,8],triangles:[]};
const fixtures=validateFixtures([{id:'clamp',name:'Clamp',type:'cylinder',x:10,y:6,z:-3,height:8,diameter:3,clearance:.5}]);
function check(result,items=fixtures){const report=analyzeFixtureCollisions(result,items,{segments:simulationMotionSegments(result)});assert.equal(report.status,'clear',JSON.stringify(report.collisions));return report;}
const face=generate(model,p),originalLength=face.paths[0].reduce((sum,point,i,row)=>sum+(i?Math.hypot(...point.map((v,k)=>v-row[i-1][k])):0),0);
assert.equal(analyzeFixtureCollisions(face,fixtures,{segments:simulationMotionSegments(face)}).status,'collision');
applyFixtureAvoidance(model,face,createFixtureObstacles(fixtures,p));check(face);
assert(face.fixtureAvoidance.splitPaths>0&&face.fixtureAvoidance.omittedLength>0&&face.fixtureAvoidance.omittedLength<originalLength/2);
assert(face.p.safe>5.5,'rapid safe plane rises above the clamp plus clearance');
assert(face.paths.some(row=>row.some(point=>point[0]<7))&&face.paths.some(row=>row.some(point=>point[0]>13)),'finishing retains both sides of the clamp');
for(const segment of simulationMotionSegments(face))if(segment.kind==='rapid'&&Math.hypot(segment.b[0]-segment.a[0],segment.b[1]-segment.a[1])>.001)assert(segment.a[2]>5.5&&segment.b[2]>5.5,'XY travel is entirely above the fixture');

function manual(paths,parameters={},metadata={}){const tool={...p,operation:'parallel',...parameters};return {paths,p:tool,origin:resolveOrigin(model.size,tool),modelSize:model.size,limits:{stockTop:0,top:0,bottom:-8},...metadata};}
const long=manual([[[-100,6,0],[100,6,0]]]),tiny=validateFixtures([{...fixtures[0],x:13.37,diameter:.001,clearance:0}]);
applyFixtureAvoidance(model,long,createFixtureObstacles(tiny,long.p));check(long,tiny);assert.equal(long.paths.length,2,'continuous clipping detects narrow obstacles between remote endpoints');
const rotated=validateFixtures([{...fixtures[0],type:'box',width:8,depth:1,rotation:45}]),parallel=manual([[[0,6,0],[20,6,0]],[[20,7,0],[0,7,0]]]);
applyFixtureAvoidance(model,parallel,createFixtureObstacles(rotated,parallel.p));check(parallel,rotated);
const taper=manual([[[0,6,-10],[20,6,-10]]],{tool:'tapered-ball',diameter:1,taperAngle:4.18,flute:20,reach:40,shankDiameter:4}),deep=validateFixtures([{...fixtures[0],z:5,height:3}]);
applyFixtureAvoidance(model,taper,createFixtureObstacles(deep,taper.p));check(taper,deep);assert(taper.paths[0].at(-1)[0]<8,'cone/assembly envelope reserves more than a tip-only gap');
const rough=manual([[[0,6,-1],[20,6,-1]],[[0,0,-1],[20,0,-1]],[[0,6,-2],[4,6,-2]],[[0,0,-2],[20,0,-2]]],{operation:'rough'});
assert.throws(()=>applyFixtureAvoidance(model,rough,createFixtureObstacles(fixtures,rough.p)),/Desbaste 3D/,'blocked upper raster row cannot leave a deeper shortened row with an unproven axial plunge');
const profile=manual([[[0,6,.002],[20,6,-2]],[[20,6,-2],[0,6,-2]],[[0,0,.002],[20,0,-2]],[[20,0,-2],[0,0,-2]]],{operation:'profile2d'}, {pathContinuations:[false,true,false,true],pathFeeds:[300,1200,300,1200],pathRampEnds:[1,0,1,0],pathArcs:[[],[],[],[]]});
applyFixtureAvoidance(model,profile,createFixtureObstacles(fixtures,profile.p));check(profile);assert.equal(profile.paths.length,2);assert.deepEqual(profile.pathFeeds,[300,1200]);assert.deepEqual(profile.pathContinuations,[false,true]);assert.equal(profile.fixtureAvoidance.skippedGroups,1,'whole collision-affected ramp chain is omitted');
const blocked=manual([[[0,6,.002],[20,6,-2]],[[20,6,-2],[0,6,-2]]],{operation:'profile2d'},{pathContinuations:[false,true]});
assert.throws(()=>applyFixtureAvoidance(model,blocked,createFixtureObstacles(fixtures,blocked.p)),/todas as cadeias/);
const untouched=generate(model,p),copy=structuredClone(untouched);applyFixtureAvoidance(model,untouched,null);assert.deepEqual(untouched,copy,'absent obstacles preserve the exact legacy result');
const plane={size:[20,12,8],triangles:[[0,0,-8,20,0,-8,20,12,-8],[0,0,-8,20,12,-8,0,12,-8]]};
for(const operation of ['parallel','contours2d']){
 const parameters={...p,flute:12,operation,meshMode:'adaptive',meshTolerance:.05,areaMode:operation==='contours2d'?'silhouette':'stock',contourHeight:'lower',originRef:'custom',originX:.1234,originY:-.2345,originAxis:'y-',originZ:'custom',originZValue:.4567};
 const generated=generate(plane,parameters,undefined,{fixtures});check(generated);assert.equal(generated.fixtureAvoidance.version,1);assert(generated.fixtureAvoidance.omittedLength>0,operation+' excludes affected material');
}
const far=validateFixtures([{...fixtures[0],x:100}]),farBase=generate(plane,{...p,operation:'parallel',meshMode:'adaptive',meshTolerance:.05,areaMode:'stock'}),farDirect=farBase.links.directLinks;
applyFixtureAvoidance(plane,farBase,createFixtureObstacles(far,farBase.p));check(farBase,far);assert(farDirect>0);assert.equal(farBase.links.directLinks,farDirect,'a distant fixture preserves independently validated local links when no cuts changed');
console.log('PASS: face/parallel/flat-finishing exclusion, narrow-cylinder continuous detection, rotated boxes/G54, cone envelope, safe XYZ transfers, blocked layered-roughing entries, preserved distant links and indivisible profile ramp chains.');
