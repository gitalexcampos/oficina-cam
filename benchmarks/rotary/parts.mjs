// @ts-check
// Synthetic stock and design in millimetres. G54 is the stock centre.
// The middle ring is translated in Z. The end rings of a leg stay on the spindle.
import {generate,rotateModel,gcodeLines} from '../../src/cam/engine.js';
import {defaultMachineProfile} from '../../src/machines/machine-profile.js';
import {createProgram,requiresToolChange,validateControllerProgram,validateMach4Tools} from '../../src/postprocessors/program.js';
import {getPostProcessor,postRotaryLines} from '../../src/postprocessors/post-processors.js';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {createFixtureCollisionQuery} from '../../src/safety/fixtures.js';
import {cutterProfile} from '../../src/tools/cutter.js';
import {createIndexedGeometry,indexedDefaults,sweptRadius} from '../../src/cam/rotary/rotary-geometry.js';
import {createRotaryProgram} from '../../src/cam/rotary/rotary-nc.js';
import {createCylindricalProgram} from '../../src/cam/rotary/rotary-trace-plan.js';
import {rotarySurfacePaths} from '../../src/cam/rotary/rotary-surface.js';
import * as guards from '../../src/cam/rotary/rotary-guards.js';
import * as collisions from '../../src/cam/rotary/rotary-collisions.js';

const kit={...guards,...collisions,sweptRadius};
const engine={createProgram,requiresToolChange,gcodeLines,getPostProcessor,postRotaryLines,
 validateControllerProgram,validateMach4Tools,cutterProfile,createFixtureCollisionQuery,simulationMotionSegments};
const tool={tool:'ball',diameter:6,flute:36,reach:42,shankDiameter:6,feed:800,plunge:160,rpm:12000,safe:7,top:0};
export const cases=[
 {id:'center',offset:0},{id:'eccentric',offset:4},
 ...[5,9,14].map(offset=>({id:'leg-'+offset,offset,curved:true})),{id:'indexed',offset:0,indexed:true}
];
export function reference(spec){
 const {offset,curved}=spec;
 const count=curved?16:1;
 const size=[48,20,20+(curved?offset:0)];
 const triangles=[];
 const slices=Array.from({length:count+1},(_,i)=>({
  x:48*i/count,z:curved?offset*(1-Math.cos(2*Math.PI*i/count))/2:offset
 }));
 const centre=i=>[slices[i].x,spec.asymmetric?11.2+1.2*Math.sin(i*Math.PI/8):10,slices[i].z-10-offset];
 if(spec.asymmetric)size[1]=22.4;
 const ring=(i,j)=>{
  const [x,y,z]=centre(i);
  const a=2*Math.PI*(j%48)/48;
  return [x,y+10*Math.sin(a),z+10*Math.cos(a)];
 };
 for(let j=0;j<48;j++){
  for(let i=0;i<count;i++){
   const a=ring(i,j),b=ring(i+1,j),c=ring(i+1,j+1),d=ring(i,j+1);
   triangles.push([...a,...b,...c],[...a,...c,...d]);
  }
  triangles.push([...centre(0),...ring(0,j),...ring(0,j+1)]);
  triangles.push([...centre(count),...ring(count,j+1),...ring(count,j)]);
 }
 return {size,triangles,offsetZ:curved?-offset/2:-offset};
}

export function program(spec,roughing,{post='mach3',orientation='A',reverse=false}={}){
 const model=reference(spec);
 const diameter=spec.indexed?28:60;
 const stock={length:80,offsetY:0,offsetZ:model.offsetZ,clearance:5,reverse};
 const rotaryA={orientation,side:'x-',maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,continuous:true,
  chuck:{length:20,diameter:72},jaws:{count:4,phase:0,depth:5,width:5,height:7,gripDiameter:diameter},
  tailstock:{diameter:26,length:22,tipLength:12,tipDiameter:12}};
 const machine={...defaultMachineProfile(),holderDiameter:18,holderLength:25,rotaryA};
 const name=roughing?'Rough':'Finish';
 if(spec.indexed){
  const config={...indexedDefaults(model),...stock,shape:'cylinder',width:diameter,height:diameter};
  const guard=guards.guardRotarySetup(config,machine,kit,k=>guards.rotaryGuardText(k,'en'));
  const geo=createIndexedGeometry(model,[0,0,0],guard.effective,rotateModel);
  const entries=[0,90,180,270].map(angle=>{
   const parameters=geo.parameters({...tool,operation:roughing?'rough':'parallel',rotaryAngle:angle,
    step:roughing?2:1,depth:3,resolution:.25,allowance:roughing?.5:0,direction:'x',
    areaMode:'silhouette',pathControl:'continuous'});
   const result=generate(geo.pose(angle).model,parameters);
   return {id:1+angle/90,angle,name,toolNumber:1,parameters,result};
  });
  return createRotaryProgram(entries,{...guard.effective,rotaryA,guard,sweepRadius:guard.sweepRadius,
   degreesPerMinute:guard.degreesPerMinute,acceleration:guard.acceleration,postProcessor:post,language:'en'},engine);
 }
 const parameters={...tool,operation:'parallel',rotaryFinish:{...stock,mode:'model',diameter,offsetX:0,angle:0,
  strategy:'longitudinal',step:roughing?3:1.5,scallop:.08,tolerance:.05,depth:1,prepared:!roughing,
  roughing,stepDown:5,allowance:roughing?.5:0,useRest:false}};
 const raw=rotarySurfacePaths(model,parameters);
 const result={p:parameters,paths:raw.paths,modelSize:model.size,surfaceStats:raw.stats,rotaryId:'pass-1',rotarySources:[]};
 return createCylindricalProgram([{name,toolNumber:1,parameters,result}],machine,kit,engine,'en',post);
}
