// @ts-check
// engine.generate, with the setups of 3d/parallel-angle, 3d/z-contour,
// 3d/scallop, adaptive/adaptive-3d and images/photo-finish. Compare full XYZ
// rows and selected planning metadata. No path is supplied to the Rust worker.
import assert from 'node:assert/strict';
import {generate} from '../../../src/cam/engine.js';
import {open39Case} from '../../helpers/open39-cases.mjs';
import {photoBlock,photoEncode} from '../../../src/images/photo-vcarve.js';

const rectangle=(x,y,w,d,z)=>[[x,y,z,x+w,y,z,x+w,y+d,z],[x,y,z,x+w,y+d,z,x,y+d,z]];
const floor={size:[12,8,4],triangles:rectangle(0,0,12,8,-4)};
const ridge={size:floor.size,triangles:[...floor.triangles,[4,0,-4,6,0,-.5,6,8,-.5],[4,0,-4,6,8,-.5,4,8,-4],
 [6,0,-.5,8,0,-4,8,8,-4],[6,0,-.5,8,8,-4,6,8,-.5]]};
const wall={size:floor.size,triangles:[...floor.triangles,[6,0,0,6,8,0,6,8,-4],[6,0,0,6,8,-4,6,0,-4]]};
const base={operation:'parallel',tool:'ball',diameter:2,flute:10,reach:20,step:.7,resolution:.5,feed:1200,
 plunge:300,rpm:18000,safe:7,depth:.8,allowance:0,marginX:1.2,marginY:.8,top:0,direction:'x',areaMode:'stock',
 meshMode:'fixed',meshTolerance:.15,originRef:'custom',originX:.1234,originY:-.2345,originZ:'custom',originZValue:.4567};

export function cases(){
 const rows=[];
 function sample(name,model,params,bad=false){
  const id='surface-'+name;
  const input={model,p:{...base,...params}};
  let result;
  try{
   result=generate(structuredClone(model),structuredClone(input.p));
  }catch(e){
   if(!(e instanceof Error)||!bad)throw e;
   rows.push({id,input,error:e.message});
   return;
  }
  assert(!bad,id+' expected the reference to reject this case');
  const {paths,origin,limits,modelSize,motionOptimization,stockEnvelope,photoInfo,zContour}=result;
  assert(paths.length>0,id);
  // The heights and links are compared in every family, including their
  // absence: an undefined field here must not exist in the Rust reply.
  const {pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks}=result;
  const slot={pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks};
  if(result.adaptive3d)Object.assign(slot,{pathFeeds:result.pathFeeds,pathRampEnds:result.pathRampEnds});
  if(result.adaptive3d?.strategy==='engagement'){
   const {strategy,experimental,spirals,cuts,verifiedLinks,rejected,verifiedLength,mainLayers,fineLayers,
    levels,loops,entries,resolution,stepover,target,unreachableContours}=result.adaptive3d;
   assert(spirals>0,id);
   assert.equal(unreachableContours,0,id);
   if(name==='engaged-retry')assert.equal(rejected,1,id);
   Object.assign(slot,{pathControl:result.p.pathControl,
    pathContinuations:result.pathContinuations,pathSegmentFeeds:result.pathSegmentFeeds,
    adaptive3d:{strategy,experimental,spirals,cuts,verifiedLinks,rejected,verifiedLength,mainLayers,fineLayers,
     levels,loops,entries,resolution,stepover,target,unreachableContours}});
  }
  const expected={...slot,paths,origin,limits,modelSize,motionOptimization,photoInfo,zContour,
   stockEnvelope:stockEnvelope&&{...stockEnvelope,cells:Array.from(stockEnvelope.cells)}};
  rows.push({id,input,expected});
 }
 for(const originAxis of ['x+','y+','x-','y-']){
  for(const parallelAngle of [0,90,180,270,37,123,-45,405]){
   sample('angle-'+originAxis+'-'+parallelAngle,floor,{originAxis,parallelAngle});
  }
  for(const tool of ['ball','flat','tapered-ball']){
   const p={originAxis,tool,taperAngle:4.18,allowance:.1,top:.5};
   sample('ridge-'+originAxis+tool,ridge,p);
   sample('rough-'+originAxis+tool,ridge,{...p,operation:'rough',direction:'y',depth:1.17});
  }
 }
 sample('upper',ridge,{limitTopRef:'custom',limitTopOffset:-1.3,limitBottomOffset:.1,parallelAngle:37});
 sample('lower',ridge,{limitBottomOffset:1.5,limitBottomRef:'model-bottom',parallelAngle:123});
 // The stock replay stops at its work limit and the remaining heights come
 // from the full blank.
 sample('rough-limit',{size:[100,60,6],triangles:rectangle(0,0,100,60,-2)},{operation:'rough',tool:'flat',diameter:10,
  step:.8,resolution:50,depth:.17,marginX:0,marginY:0});
 const refusals=[{step:1.601},{resolution:.0001},{feed:0},{plunge:-1},{diameter:-1},{parallelAngle:null},
  {parallelAngle:'37'},{parallelAngle:100000001},{originAxis:'bad'},{originPoint:9},{safe:.001},
  {top:4,safe:4},{flute:5,reach:4},{flute:2,reach:3},{flute:2,reach:null},{meshMode:'bad'},
  {tool:'tapered-ball',taperAngle:0},{tool:'tapered-ball',taperAngle:3,flute:.1},
  {parallelMultiLayer:true,depth:.0001},{parallelMultiLayer:1},{operation:'rough',depth:11},
  {operation:'rough',smoothPath:true},{operation:'rough',restMachining:true},{step:.00001},
  {limitBottomOffset:1.3},{pathControl:'bad'},{flutes:13},{marginY:-1},{direction:'z'},
  {cadFaces:[1]},{cadFaces:'bad',areaMode:'faces'},{cadFaces:[1],areaMode:'faces',areaFaces:[0]},
  {cadFaces:[1],areaMode:'faces',cadParallelFaces:[2]},{adaptive2dFinish:true},{adaptive2dFinish:'bad'},
  {profilePassMode:'vertical'}];
 refusals.forEach((p,i)=>sample('fixed-invalid-'+i,floor,p,true));

 const z={operation:'zContour',zRegion:[[0,0],[12,8]],zPrecleared:true,depth:.4,shankDiameter:2,holderDiameter:12};
 sample('z-vertical',wall,z);
 sample('z-step',wall,{...z,allowance:.15,depth:.65,zRegion:[[11,7],[1,1]],limitBottomOffset:.6});
 sample('z-ridge',ridge,{...z,zSlopeMin:30,shankDiameter:2.4});
 const zInvalid=[{tool:'flat'},{zPrecleared:false},{depth:.0001},{meshTolerance:.005},{zSlopeMin:0},
  {zSlopeMin:65,zSlopeMax:45},{zRegion:[[-1,1],[2,3]]},{zRegion:[[1,1],[1,7]]},{zRegion:undefined},
  {areaMode:'faces',areaFaces:[1]},{zSlopeMax:60}];
 zInvalid.forEach((v,i)=>sample('z-invalid-'+i,wall,{...z,...v},true));

 const scallop={operation:'scallop',scallopHeight:.05,zRegion:[[1,1],[11,7]],zPrecleared:true,
  originRef:'model',originZ:'model-top'};
 sample('scallop-flat',floor,scallop);
 sample('scallop-height',floor,{...scallop,scallopHeight:.04,allowance:.12,holderDiameter:10,zRegion:[[11,7],[1,1]]});
 // One row keeps the safe plane. The second region has clipped vertices one
 // bit away from its limits, which moved a rounded point by 0.001 mm.
 sample('scallop-single',{size:floor.size,triangles:rectangle(0,0,12,8,-2)},
  {...scallop,diameter:4,scallopHeight:.1,zRegion:[[2,2],[4,3]]});
 sample('scallop-clipped',{size:[8.91,5.16,4.3],triangles:rectangle(0,0,8.91,5.16,-3.771)},
  {...scallop,diameter:3.48,flute:30,reach:40,scallopHeight:.08,allowance:.123,shankDiameter:1.145,meshTolerance:.1,
   originRef:'custom',originX:1.0626,originY:-2.0425,originZ:'custom',originZValue:.4811,originAxis:'x-',
   zRegion:[[.082,.675],[6.177,3.109]]});
 const scallopInvalid=[{tool:'flat'},{zPrecleared:false},{scallopHeight:.002},{scallopHeight:.501},
  {scallopRefine:'yes'},{meshTolerance:.004},{zSlopeMax:86},{zSlopeMin:25,zSlopeMax:15},
  {zRegion:undefined},{zSlopeMin:10}];
 scallopInvalid.forEach((v,i)=>sample('scallop-invalid-'+i,floor,{...scallop,...v},true));

 // tests/auto/3d/open39-3d.test.mjs. Preserve the actual mesh and cap orientation.
 for(const key of ['one','both']){
  for(const meshMode of ['adaptive','fixed']){
   for(const turn of [true,false]){
    const {model:stock,p}=open39Case(key,'3d-regular');
    if(turn){
     stock.size=[stock.size[1],stock.size[0],stock.size[2]];
     stock.triangles=stock.triangles.map(t=>[0,3,6].flatMap(k=>[20-t[k+1],t[k],t[k+2]]));
     Object.assign(p,{originRef:'custom',originX:.1234,originY:-.2345,originAxis:'y-'});
    }
    sample('slot-'+key+'-'+meshMode+'-'+turn,stock,{...p,meshMode});
    if(turn)sample('slot-layers-'+key+'-'+meshMode,stock,{...p,meshMode,depth:.6,safe:3});
   }
  }
 }
 const adaptive={operation:'adaptive3d',tool:'flat',adaptiveLoad:.5,adaptiveFineStep:0,adaptiveRampAngle:4,
  adaptiveHelixDiameter:1,shankDiameter:2,originZ:'model-top'};
 sample('adaptive-no-selection',ridge,{...adaptive,areaMode:'faces',areaFaces:[]},true);
 sample('adaptive-no-face',ridge,{...adaptive,areaMode:'faces',areaFaces:[1,20]},true);
 const invalid=[{contourOrder:'bad'},{adaptiveMotion:'exact'},{adaptiveHybrid:true},{adaptiveStrategy:'auto'},
  {adaptiveEngagement:null},{adaptiveLoad:0},{adaptiveLoad:1.61},{adaptiveFineStep:-1},{adaptiveFineStep:.81},
  {adaptiveHelixDiameter:0},{adaptiveHelixDiameter:1.61},{adaptiveRampAngle:10.01},{tool:'ball'},
  {allowance:4},{depth:11},{depth:.0001},{restMachining:2},{meshMode:null}];
 invalid.forEach((v,i)=>sample('adaptive-invalid-'+i,ridge,{...adaptive,...v},true));
 const engaged=[{restMachining:true},{adaptiveLoad:.01},{adaptiveLoad:1.01},{shankDiameter:2.01},
  {adaptiveFineStep:.0001},{adaptiveMotion:'invalid'},{adaptiveHybrid:true,adaptiveMotion:'continuous'},{depth:.002}];
 engaged.forEach((v,i)=>sample('engaged-invalid-'+i,ridge,{...adaptive,adaptiveEngagement:true,...v},true));

 // adaptive-3d-load.js::tryEnvelope with an empty clipped section. Exercise
 // both major axes, stock margins, fractional origins and step-ups.
 const open={...adaptive,adaptiveEngagement:true,depth:1.7,meshMode:'adaptive',resolution:.25};
 const tall={size:[8,12,4],triangles:rectangle(0,0,8,12,-4)};
 for(const adaptiveMotion of ['exact','continuous']){
  for(const diameter of [2,4,6]){
   const params={...open,adaptiveMotion,diameter,adaptiveLoad:diameter*.45};
   sample('engaged-wide-'+adaptiveMotion+diameter,floor,{...params,originAxis:'y-',adaptiveFineStep:.5});
   sample('engaged-tall-'+adaptiveMotion+diameter,tall,{...params,allowance:.12,top:.32,meshMode:'fixed',marginX:0,marginY:0});
  }
 }
 sample('engaged-default',floor,{...open,adaptiveLoad:1,originZ:'custom'});
 sample('engaged-retry',floor,{...open,diameter:1,shankDiameter:1,adaptiveLoad:.32,adaptiveHelixDiameter:.5,
  marginX:0,marginY:0,originX:0,originY:0,depth:4});
 sample('engaged-ridge-above',ridge,{...open,top:1.4,limitBottomRef:'model-bottom',limitBottomOffset:3.6});
 const model=photoBlock(16,8,4);
 const raster=fn=>{
  const bytes=new Uint8Array(16*8*2);
  for(let i=0;i<16*8;i++)bytes.set(fn(i%16,Math.floor(i/16)),2*i);
  return photoEncode(bytes);
 };
 const pixels=raster((i,j)=>[(19*i+7*j)%256,i===6?0:j===5?120:255]);
 const photo={sourceWidth:16,sourceHeight:8,crop:{x:0,y:0,w:16,h:8},widthMM:16,cols:16,rows:8,
  pixels,angle:0,spacing:.9,contrast:1,invert:false,name:'sample.png',original:'YQ=='};
 const finish={version:1,mode:'p1',lock:'spacing',reserve:.1,zError:.04,tipError:.02,minDepth:.06,filter:true,protect:true};
 const bit={operation:'photo',tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:4,depth:.545,
  limitTopRef:'stock-top',limitBottomRef:'model-bottom',photo};
 for(const angle of [0,37,90,-45]){
  for(const invert of [false,true]){
   const label='photo-'+angle+'-'+invert;
   const f={...photo,angle,invert};
   sample(label,model,{...bit,photo:f});
   sample(label+'-p1',model,{...bit,photo:{...f,finish}});
   sample(label+'-p2',model,{...bit,photo:{...f,finish:{...finish,mode:'p2',lock:'depth',filter:false}}});
  }
 }
 const photoInvalid=[{contrast:0},{angle:361},{spacing:0},{widthMM:0},{cols:0},{pixels:'AA=='},
  {crop:{x:2,y:0,w:16,h:8}},{finish:{...finish,mode:'p3'}},{finish:{...finish,minDepth:0}},
  {finish:{...finish,reserve:.85}},{widthMM:.01},{widthMM:17},{pixels:raster(()=>[255,255])}];
 photoInvalid.forEach((v,i)=>sample('photo-invalid-'+i,model,{...bit,photo:{...photo,...v}},true));
 for(const [i,v] of [{vAngle:0},{tipDiameter:6},{depth:5},{tool:'flat'}].entries()){
  sample('vbit-invalid-'+i,model,{...bit,...v},true);
 }
 return rows;
}
