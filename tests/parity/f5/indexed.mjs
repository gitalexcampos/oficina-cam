// @ts-check
import {normalize,rotateModel} from '../../../src/cam/engine.js';
import {createIndexedGeometry,indexedDefaults} from '../../../src/cam/rotary/rotary-geometry.js';
import {rotaryGrip,checkAxisTravel} from '../../../src/cam/rotary/rotary-guards.js';

export function cases(){
 const result=[];
 const points=[[0,0,0],[34,1,3],[5,19,6],[9,5,12]];
 const model=normalize([[0,2,1],[0,1,3],[1,2,3],[2,0,3]].map(face=>face.flatMap(i=>points[i])));
 model.cadFaceRanges=[{id:'occt:0123456789abcdef',first:0,last:1}];
 model.cadTessellationToleranceMM=.01;
 const cfg={...indexedDefaults(model),length:64,width:58,height:48,offsetY:1.25,offsetZ:-2.5,clearance:5.37,fixtureRadius:28};
 function sample(input,fn){
  const id='indexed-'+result.length;
  try{
   result.push({id,input,expected:fn()});
  }catch(e){
   if(!(e instanceof Error))throw e;
   result.push({id,input,error:e.message});
  }
 }
 function pose(rotation,config,patch){
  const p={operation:'face',safe:10,rotaryAngle:0,...patch};
  sample({probe:'pose',model,rotation,config,p},()=>{
   const geo=createIndexedGeometry(model,rotation,config,rotateModel);
   const view=geo.pose(p.rotaryAngle);
   return {view,safety:geo.safety,radius:geo.radius,parameters:geo.parameters(p,view)};
  });
 }
 for(const rotation of [[0,0,0],[17,0,0],[26,31,-49],[-15,82,113],[47,0,90],[35,0,-90],[0,-90,0],[35,90,90]]){
  for(const reverse of [false,true])for(const rotaryAngle of [0,90,180,270,-90,37.123,-137.99,360,-360]){
   pose(rotation,{...cfg,reverse},{rotaryAngle});
  }
 }
 for(const extra of [{length:25},{width:0},{shape:'cylinder'},{shape:'cylinder',width:48},
  {axis:'B'},{clearance:.09},{degreesPerMinute:0},{offsetZ:20},{fixtureRadius:80}]){
  pose([0,0,0],{...cfg,...extra},{rotaryAngle:37});
 }
 for(const patch of [{rotaryAngle:360.001},{rotaryAngle:2.00001},{operation:'photo'},{operation:'trace'},{operation:'contours2d'},
  {operation:'contours2d',contourMultiLayer:true},{restMachining:true},{assemblyIds:['01']},{rotarySides:{left:3,right:8}}]){
  pose([0,0,0],cfg,patch);
 }
 for(const orientation of ['A','B'])for(const angle of [-91,-90,0,270,271]){
  for(const gripDiameter of [50,58,90]){
   const axis={orientation,minAngle:-90,maxAngle:270,jaws:{count:4,phase:0,depth:4,width:8,gripDiameter}};
   sample({probe:'grip',axis,config:cfg,angle},()=>{
    checkAxisTravel(axis,angle,k=>k);
    return rotaryGrip(cfg,axis,k=>k);
   });
  }
 }
 return result;
}
