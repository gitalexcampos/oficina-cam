import assert from 'node:assert/strict';
import {demoFaces} from '../../../src/cam/2d/area.js';
import {generate,rotateModel,gcodeLines,resolveMachiningLimits} from '../../../src/cam/engine.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {createProgram,requiresToolChange} from '../../../src/postprocessors/program.js';
import {simulationMotionSegments} from '../../../src/simulation/simulation.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../../src/cam/rotary/rotary-nc.js';

const source=demoFaces();
const config={...indexedDefaults(source),length:50,width:40,height:24,offsetY:1.5,offsetZ:-2,clearance:5};
const geo=createIndexedGeometry(source,[0,0,0],config,rotateModel);
const deps={createProgram,requiresToolChange,gcodeLines,cutterProfile,simulationMotionSegments};
const post=entries=>createRotaryProgram(entries,{...config,sweepRadius:sweptRadius(config),postProcessor:'mach3'},deps);
const entries=[];
for(const angle of [0,90,180,270]){
 const {model}=geo.pose(angle);
 const base=geo.parameters({operation:'face',rotaryAngle:angle,diameter:4,flute:45,reach:60,shankDiameter:4,
  tool:'flat',step:1.5,safe:7,feed:800,plunge:150,rpm:10000,resolution:.25,depth:2,allowance:0,
  direction:'x',faceExtension:3,facePattern:'zigzag',pathControl:'continuous'});
 const oz=base.originZValue,hold=(config.length-model.size[0])/2;
 assert.deepEqual(base.rotarySides,{left:hold,right:hold});
 // Do not assume the centre of the bounding box lies on the physical axis.
 assert.notEqual(oz,-model.size[2]/2);
 for(const operation of ['face','contours2d','adaptive2d','profile2d','adaptive3d','parallel','zContour','scallop','drill']){
  const limits=overrides=>resolveMachiningLimits(model.size,{...base,operation,...overrides});
  assert.equal(limits({}).bottom,oz,operation);
  assert.equal(limits({limitBottomRef:'custom',limitBottomOffset:-2}).bottom,oz);
  assert.equal(limits({limitBottomRef:'custom',limitBottomOffset:1.2341}).bottom,oz+1.235);
  assert(Math.abs(limits({rotaryAngle:undefined,rotarySides:undefined,limitBottomRef:'model-bottom'}).bottom+model.size[2])<1e-8);
 }
 for(const [left,right] of [[hold-.1,hold],[hold,hold-.1],[24,24],[NaN,hold]])
  assert.throws(()=>generate(model,{...base,rotarySides:{left,right}}),/laterais/);
 const parameters={...base,rotarySides:{left:hold+1.125,right:hold+2.275}};
 const result=generate(model,parameters);
 assert(result.paths.length);
 for(const m of simulationMotionSegments(result)){
  if(m.kind==='dwell'||m.kind==='rapid')continue;
  for(const pt of [m.a,m.b]){
   assert(pt[0]-base.diameter/2>=1.125-1e-7);
   assert(pt[0]+base.diameter/2<=model.size[0]-2.275+1e-7);
   assert(pt[2]>=oz-1e-7);
  }
 }
 entries.push({id:entries.length+1,angle,name:'Face',toolNumber:1,parameters,result});
}
assert.equal(post(entries).groups.length,4);
for(const [axis,value] of [[0,2],[0,source.size[0]-2],[2,entries[0].result.origin.position[2]-.01]]){
 const entry=structuredClone(entries[0]);
 entry.result.paths[0][0][axis]=value;
 assert.throws(()=>post([entry]),/outside the side limits/);
}
console.log('PASS: physical A pivot at four angles, protected ends, asymmetric cutter extents, 3-axis depths and NC rejection.');
