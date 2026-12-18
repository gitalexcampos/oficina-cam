import assert from 'node:assert/strict';
import {normalize,generate,gcode} from '../../../src/cam/engine.js';
import {createAssembly,duplicateInstance,assemblyWarnings,instanceFootprint,rotateInstance} from '../../../src/assembly/assembly.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {createFootprintXY,footprintsConflict,footprintSweepConflict} from '../../../src/assembly/assembly-clearance.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';

const square=(x,y,w,h)=>[x,y,x+w,y,x+w,y+h,x,y,x+w,y+h,x,y+h];
const shape=(xy,w,h,padding=0)=>createFootprintXY(new Float64Array(xy),[w,h],padding);
const box=shape(square(0,0,3,3),3,3);
assert.equal(box.solidBox,true);
const outline=shape([...square(0,0,40,7),...square(0,7,7,33)],40,40);
const ring=shape([...square(0,0,20,3),...square(0,17,20,3),...square(0,3,3,14),...square(17,3,3,14)],20,20);
const triangle=shape([0,0,30,0,0,40],30,40);
const origin=[0,0];
assert(!outline.solidBox&&!ring.solidBox&&!triangle.solidBox);
function check(expected,a,b,position,gap=0){
 assert.equal(footprintsConflict(a,origin,b,position,gap),expected);
 assert.equal(footprintsConflict(b,position,a,origin,gap),expected);
 const shift=[1234,5678];
 assert.equal(footprintsConflict(a,shift,b,shift.map((v,i)=>v+position[i]),gap),expected);
}
check(false,outline,box,[7,7]); // both inner edges just touch
check(true,outline,box,[6.99,7]); // positive overlap
check(true,outline,box,[1,10]); // fully contained
check(false,outline,box,[11,11],4);
check(true,outline,box,[11,11],4.001);
check(false,ring,box,[7,7],4);
check(true,ring,box,[7,7],4.001);
check(true,ring,box,[1,7]);
check(false,triangle,box,[15,20]);
check(true,triangle,box,[14.99,20]);
check(false,triangle,box,[20,20],4);
check(true,triangle,box,[20,20],4.001);
check(false,box,box,[6,7],5);
check(true,box,box,[6,7],5.001);
check(false,outline,box,[43,11],5); // 3-4-5 corner, not a square expansion
check(true,outline,box,[43,11],5.001);
check(true,outline,shape(square(0,0,3,3),3,3,.05),[7.03,7.03]);
const crossing=shape([0,16,1,16,0,17,0,0,1,0,0,1,0,0,1,16,1,16],1,17);
check(true,outline,crossing,[11,-5],.1); // crossing by a projected edge only
assert(!footprintSweepConflict(outline,origin,[10,10],[35,37],2));
assert(footprintSweepConflict(outline,origin,[10,10],[35,37],3)); // true tangency
assert(footprintSweepConflict(outline,origin,[17,-1],[17,10],1)); // clear endpoints, occupied middle
assert(!footprintSweepConflict(ring,origin,[8,8],[12,12],2));
assert(footprintSweepConflict(ring,origin,[9,9],[9,9],6)); // plunge
assert(!footprintSweepConflict(triangle,origin,[3,42],[33,2],.5));
assert(footprintSweepConflict(triangle,origin,[3,42],[33,2],.5,true)); // G0 dog-leg footprint
assert.throws(()=>footprintsConflict(ring,origin,box,[0,0],-1),/invalidLayout/);

// Actual L-shaped, watertight extrusion, 40 by 40 with a 7 mm leg.
const points=[[0,0],[40,0],[40,7],[7,7],[7,40],[0,40]];
const base=[];
for(const [a,b,c] of [[0,1,3],[1,2,3],[0,3,5],[3,4,5]]){
 const tri=(i,j,k,z)=>[...points[i],z,...points[j],z,...points[k],z];
 base.push(tri(a,b,c,0),tri(c,b,a,-8));
}
for(let i=0;i<points.length;i++){
 const a=points[i],b=points[(i+1)%points.length];
 base.push([...a,0,...a,-8,...b,-8],[...a,0,...b,-8,...b,0]);
}
const model=normalize(base),one=createAssembly({model,size:[70,70,8],position:[5,5,0]});
const pair=duplicateInstance(one,'i1');
assert.equal(instanceFootprint(pair,pair.instances[0]),instanceFootprint(pair,pair.instances[1]));
function layout(step){
 const turned=rotateInstance(pair,'i2',[0,0,180]);
 return {...turned,instances:[turned.instances[0],{...turned.instances[1],position:[5+step,5,0]}]};
}
const l=layout(12),m=assemblyCamModel(l);
assert.deepEqual(m.assemblyIssues,{outside:[],overlaps:[]});
const packed=l.instances.map(i=>instanceFootprint(l,i));
assert(!footprintsConflict(packed[0],l.instances[0].position,packed[1],l.instances[1].position,5));
assert(footprintsConflict(packed[0],l.instances[0].position,packed[1],l.instances[1].position,5.01));
assert.deepEqual(assemblyWarnings(layout(6)).overlaps,[['i1','i2']]);
const p={assemblyIds:['i1','i2'],operation:'profile2d',areaMode:'silhouette',tool:'flat',
 diameter:4,flute:12,reach:40,shankDiameter:4,step:1.6,resolution:.4,depth:4,feed:1800,plunge:300,rpm:15000,
 marginX:0,marginY:0,top:0,direction:'x',safe:5,allowance:0,meshMode:'adaptive',meshTolerance:.1,
 originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',limitBottomRef:'model-bottom',silhouetteSide:'outside'};
const job=generate(m,p);
assert.equal(job.profile2d.cutLoops,4);
assert.match(gcode(job),/G54/);
let checks=0;
for(const {a,b,kind,pathIndex} of simulationMotionSegments(job)){
 if(Math.min(a[2],b[2])>0)continue;
 const other=pathIndex<2?1:0;
 assert(!footprintSweepConflict(packed[other],l.instances[other].position,a,b,2.002,kind==='rapid'));
 checks++;
}
assert(checks>0);
const drill={...p,operation:'drill',areaMode:'stock',tool:'drill',drillAngle:118,drillCycle:'peck',
 drillPeck:4,drillRetract:2,drillHoles:[{kind:'manual',xy:[28,8.5]},{kind:'manual',xy:[28,41.5]}]};
// Both centers are in both bounding rectangles, but on opposite L arms.
assert.equal(generate(m,drill).paths.length,4);
assert.throws(()=>generate(m,{...drill,drillHoles:[{kind:'manual',xy:[28,25]}]}),/assembly.wrongArea/);
const stale=assemblyCamModel(layout(6));
stale.assemblyIssues.overlaps=[]; // worker independently rejects tampered layout metadata
assert.throws(()=>generate(stale,p),/assembly.invalidLayout/);
assert.throws(()=>generate(assemblyCamModel(layout(10)),p),/assembly.partCollision/);
const fitted=assemblyCamModel(layout(11.08));
assert.equal(generate(fitted,p).profile2d.cutLoops,4);
fitted.assemblyParts[1].cadPadding=.05;
assert.throws(()=>generate(fitted,p),/assembly.partCollision/,'leave room for CAD tessellation error');
assert.throws(()=>generate(m,{...p,flute:6,shankDiameter:8}),/assembly.partCollision/);
assert.throws(()=>generate(m,{...p,flute:6,reach:8,holderDiameter:16,holderLength:30}),/assembly.partCollision/);
console.log('PASS: projected silhouette clearance, through holes, circular sweep, G0 envelopes, nested L profiles and tool assembly protection.');
