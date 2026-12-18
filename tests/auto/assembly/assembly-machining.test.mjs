import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generate,gcode,parseSTL,resolveMachiningLimits,validate} from '../../../src/cam/engine.js';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {assemblyCamModel} from '../../../src/assembly/assembly-cam.js';
import {assemblyHeightParameters} from '../../../src/assembly/assembly-machining.js';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {Simulation,simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createProgram,programGcode} from '../../../src/postprocessors/program.js';

const base={operation:'adaptive3d',tool:'flat',diameter:4,flute:15,reach:40,shankDiameter:4,step:1,resolution:.4,feed:1800,plunge:300,rpm:15000,safe:5,depth:6,allowance:.4,marginX:0,marginY:0,top:0,direction:'x',areaMode:'stock',adaptiveLoad:1.2,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,originRef:'stock',originPoint:0,originZ:'stock-top',originAxis:'x+',meshMode:'adaptive',meshTolerance:.1,pathControl:'continuous'};
const machine=defaultMachineProfile();
function scene(size,source,other,positions,rotation=[0,0,0]){
 return assemblyCamModel({size,selectedId:'i1',
  sources:[{id:'s1',name:'Repeated',model:source},{id:'s2',name:'Separate',model:other}],
  instances:positions.map((position,i)=>({id:'i'+(i+1),name:'Part '+(i+1),sourceId:i===2?'s2':'s1',rotation,position}))
 });
}
const fixtures=validateFixtures([{type:'box',id:'f1',name:'Clamp',x:90,y:80,z:-12,height:14,width:4,depth:4}]);
const positions=[[3,3,0],[48,3,0],[22,46,0]];
const model=scene([96,88,12],demoFaces(),demoFaces(),positions);
const setup={...base,originPoint:4,originAxis:'y+',depth:3,assemblyIds:['i1','i2']};
const profile={...setup,operation:'profile2d',areaMode:'silhouette',silhouetteSide:'outside'};

function simulated(result){
 const sim=new Simulation(result,{machine});
 assert(sim.advance(sim.plan.duration,Infinity,Infinity));
 assert.equal(sim.kind,'done');
 assert(sim.stock.removed>0);
 return sim;
}
function workedOn(stock,part){
 for(let y=0;y<stock.ny;y++){
  const yy=stock.y0+(y+.5)*stock.dy;
  if(yy<part.min[1]||yy>part.max[1])continue;
  for(let x=0;x<stock.nx;x++){
   const xx=stock.x0+(x+.5)*stock.dx;
   if(xx>=part.min[0]&&xx<=part.max[0]&&stock.heights[y*stock.nx+x]<-.01)return true;
  }
 }
 return false;
}
function pair(model,p,fixtures=[]){
 const operations=[];
 for(const params of [p,{...p,assemblyIds:['i3'],operation:'parallel',tool:'ball',flute:12,step:.4,allowance:0}]){
  const result=generate(model,params,undefined,{machine,fixtures});
  assert.deepEqual(result.p.assemblyIds,params.assemblyIds);
  assert.equal(result.p.areaMode,'stock');
  assert.equal(result.p.areaFaces,undefined);
  assert.deepEqual(result.modelSize,model.size);
  assert.equal(result.fixtureFingerprint,fixtures.length?JSON.stringify(fixtures):undefined);
  assert.match(gcode(result),/G54/);
  const sim=simulated(result);
  for(const part of model.assemblyParts)assert.equal(workedOn(sim.stock,part),params.assemblyIds.includes(part.id));
  operations.push({name:params.operation,toolNumber:operations.length+1,result});
 }
 const program=createProgram(operations),nc=programGcode(program),both=simulated(program);
 assert.deepEqual(operations[0].result.origin,operations[1].result.origin);
 assert.match(nc,/G64/);
 assert.match(nc,/T2\b/);
 for(const part of model.assemblyParts)assert(workedOn(both.stock,part));
 return {operations,both};
}
const {operations}=pair(model,setup,fixtures);
assert.deepEqual(operations[0].result.origin.position,[48,44,0]);
const patch=generate(model,{...setup,operation:'parallel',assemblyIds:['i1'],areaMode:'faces',areaFaces:[0,1]});
assert.deepEqual(patch.p.areaFaces,[0,1]);
for(const row of patch.paths)for(const [x,y] of row)assert(x>=3&&x<=43&&y>=3&&y<=11);
const layers=generate(model,{...setup,operation:'contours2d',allowance:0,contourMultiLayer:true,limitBottomOffset:6});
const layerSim=simulated(layers);
assert.deepEqual(model.assemblyParts.map(part=>workedOn(layerSim.stock,part)),[true,true,false]);
assert.equal(layers.p.silhouetteSide,undefined);
const drill={...setup,operation:'drill',tool:'drill',drillAngle:118,drillCycle:'peck',drillPeck:4,drillRetract:2,
 drillHoles:[{kind:'manual',xy:[23,19]},{kind:'manual',xy:[68,19]}]};
assert.equal(generate(model,drill).paths.length,6);
assert.throws(()=>generate(model,{...drill,assemblyIds:['i1']}),/assembly\.wrongArea/);
const all=generate(model,{...setup,operation:'parallel',tool:'ball',assemblyIds:['i1','i2','i3']});
for(const row of all.paths)for(const [x,y] of row){
 assert(model.assemblyParts.some(part=>x>=part.min[0]-.01&&x<=part.max[0]+.01&&y>=part.min[1]-.01&&y<=part.max[1]+.01));
}

// Each outline is compensated independently and the move to the next copy
// must return to safe Z. A near neighbor is protected even when selected.
function checkProfiles(model,p,fixtures=[]){
 const r=generate(model,p,undefined,{machine,fixtures});
 // A projected mesh can contain coincident boundary segments. Count the
 // actual tool loops, not the number of unoffset projection outlines.
 assert.equal(r.profile2d.cutLoops,r.profile2d.layers*2);
 assert.equal(r.fixtureFingerprint,fixtures.length?JSON.stringify(fixtures):undefined);
 if(fixtures.length)assert.equal(r.fixtureReport.collisions.length,0);
 assert.match(gcode(r),/G54/);
 const mid=(model.assemblyParts[0].max[0]+model.assemblyParts[1].min[0])/2;
 let traversals=0;
 for(const s of simulationMotionSegments(r)){
  if((s.a[0]-mid)*(s.b[0]-mid)<0){
   assert.equal(s.kind,'rapid');assert(Math.min(s.a[2],s.b[2])>=r.p.safe-.001);traversals++;
  }
 }
 assert.equal(traversals,1);
 return r;
}
const block=demoFaces();
// Use an unsplit rectangle for the profile test. The raised island fixture's
// T junctions make its triangulation unsuitable for a closed contour.
block.triangles=[...block.triangles.slice(10,12),[0,0,0,40,0,0,40,32,0],[0,0,0,40,32,0,0,32,0]];
const separated=scene(model.size,block,block,positions);
checkProfiles(separated,profile,fixtures);
const manual={...profile,areaMode:'faces',areaFaces:[2,3,6,7]};
const picked=checkProfiles(separated,manual);
assert.deepEqual(picked.p.areaFaces,manual.areaFaces);
const one=generate(separated,{...manual,areaFaces:[6,7]});
assert.deepEqual(one.p.areaFaces,[6,7]);
assert.equal(one.profile2d.cutLoops,one.profile2d.layers);
assert.throws(()=>generate(separated,{...profile,assemblyIds:['i1'],flute:6,shankDiameter:10}),/assembly\.partCollision/);
const close=scene(model.size,block,block,[positions[0],[44,3,0],positions[2]]);
assert.throws(()=>generate(close,{...manual,areaFaces:[2,3]}),/assembly\.partCollision/);
for(const assemblyIds of [['i1'],['i1','i2']])assert.throws(()=>generate(close,{...profile,assemblyIds}),/assembly\.partCollision/);
for(const assemblyIds of [[],undefined,['i3','i3'],['missing']])assert.throws(()=>generate(model,{...setup,assemblyIds}),/assembly\.selectParts/);
for(const m of [undefined,demoFaces(),{...model,assemblyParts:[]},{...model,assemblyParts:model.assemblyParts.slice(1)},
 {...model,triangles:[model.triangles.at(-1),...model.triangles.slice(1)]},
 scene(model.size,demoFaces(),demoFaces(),[positions[0],[42,3,0],positions[2]]),
 scene(model.size,demoFaces(),demoFaces(),[positions[0],[75,3,0],positions[2]])]){
 assert.throws(()=>generate(m,setup),/assembly\.invalidLayout/);
}
assert.throws(()=>generate(model,{...setup,areaMode:'faces',areaFaces:[model.assemblyParts[2].start]}),/assembly\.wrongArea/);
assert.throws(()=>generate(model,{...setup,operation:'contours2d',areaMode:'silhouette',silhouetteSide:'outside'}),/assembly\.externalArea/);
const face={...setup,operation:'face',depth:1,faceMultiPass:true,faceExtraPasses:1,faceExtension:2};
assert.throws(()=>generate(model,face),/assembly\.facingDepth/);
const top=generate(model,{...face,faceMultiPass:false});
assert.equal(top.face.target,0);
assert.deepEqual(top.p.assemblyIds,['i1','i2','i3']);
const lower=scene([96,88,15],demoFaces(),demoFaces(),positions);
assert.equal(generate(lower,face).face.target,-1);
const mixed=scene([96,88,40],demoFaces(),block,[[3,3,20],[48,3,15],[22,46,28]]);
const recessed={...setup,limitTopRef:'model-top',limitTopOffset:1,limitBottomOffset:.4};
const limits=resolveMachiningLimits(mixed.size,assemblyHeightParameters(mixed,recessed));
assert.equal(limits.top,-7);
assert.equal(limits.bottom,-24.6);
const cleared=generate(mixed,recessed);
assert.deepEqual(cleared.limits,limits);
assert.equal(cleared.p.limitTopRef,'model-top');
assert.equal(cleared.p.limitBottomRef,'model-bottom');
assert.equal(cleared.p.limitBottomOffset,.4);
assert.equal(cleared.p.limitTopOffset,1);
assert.equal(assemblyHeightParameters(mixed,face),face);
const shallow={...drill,assemblyIds:['i3'],drillHoles:[{kind:'manual',xy:[42,62]}]};
validate(shallow,mixed);
const drilled=generate(mixed,shallow);
assert.equal(drilled.limits.bottom,-12);
assert.match(gcode(drilled),/Z-12\b/);
const raisedProfile=generate(mixed,{...profile,assemblyIds:['i3'],originZ:'stock-bottom'});
assert.equal(raisedProfile.limits.bottom,-12);
assert.equal(raisedProfile.origin.position[2],-40);
assert.equal(raisedProfile.profile2d.levels.at(-1),-12);

// Optional regression with the two local STL sources. Neither file is bundled.
if(process.argv.length===4){
 const [hand,cross]=process.argv.slice(2).map(file=>{
  const bytes=readFileSync(file);
  return parseSTL(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
 });
 const real=scene([150,200,40],hand,cross,[[0,0,0],[77,0,0],[34,75,24.363402366638184]],[-90,0,0]);
 const {operations,both}=pair(real,{...base,assemblyIds:setup.assemblyIds});
 assert.equal(operations[1].result.limits.bottom,-15.636);
 const r=checkProfiles(real,{...profile,originPoint:0,originAxis:'x+',depth:6});
 console.log('Local STL assembly:',operations.map(op=>op.result.paths.length),'paths,',both.plan.duration.toFixed(2),'simulated seconds,',r.paths.length,'profile paths');
}
console.log('Assembly machining, selection, safe motion, stock simulation and NC passed.');
