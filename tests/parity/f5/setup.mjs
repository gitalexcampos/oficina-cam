// @ts-check
import {readFileSync} from 'node:fs';
import {generate,resolveOrigin,resolveMachiningLimits} from '../../../src/cam/engine.js';

export function cases() {
 const {p:initial,model:mesh}=JSON.parse(readFileSync('artifacts/131/default-face/reference/classic-draft.json','utf8')).worker.request;
 const result=[];
 const model={size:[20,12,8],triangles:[]};
 const defaults={...initial,top:2.5002,bottomMargin:1.25,marginX:1,marginY:3,originX:-2,originY:30,originZValue:-.1135};
 function capture(id,patch,probe=false,piece=model){
  const p={...defaults,...patch};
  const input={model:piece,p,...(probe?{probe:'setup'}:{})};
  try{
   if(probe){
    const origin=resolveOrigin(piece.size,p);
    const limits=resolveMachiningLimits(piece.size,p);
    result.push({id,input,expected:{origin,limits}});
   }else{
    const {paths,limits,face,origin,modelSize,pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks}=generate(piece,{...p});
    // An undefined height or link must not exist in the Rust reply.
    const links={pathEntryHeights,pathRetractHeights,pathDirectLinks,pathSmoothLinks};
    result.push({id,input,expected:{paths,limits,face,origin,modelSize,...links}});
   }
  }catch(e){
   if(!(e instanceof Error))throw e;
   result.push({id,input,error:e.message});
  }
 }
 capture('face-editor',initial,false,mesh);
 const inserts={tool:'face-mill',diameter:40,flute:3,flutes:4,leadAngle:45,bodyLength:10,bodyDiameter:42,shankDiameter:16,reach:24};
 const bull={tool:'bull',diameter:10,cornerRadius:2,flute:8,shankDiameter:10,reach:26};
 const taper={tool:'tapered-flat',diameter:4,taperAngle:10,flute:8};
 for(const [i,tool] of [inserts,{...inserts,leadAngle:90},{...inserts,bodyDiameter:60},bull,taper].entries()){
  for(const direction of ['x','y'])for(const facePattern of ['oneway','zigzag']){
   capture('mill-'+i+'-'+direction+'-'+facePattern,{...tool,direction,facePattern,faceMultiPass:true,depth:.5});
  }
 }
 const invalidMills=[{...bull,cornerRadius:5},{...bull,step:6.01},{...taper,taperAngle:46},{...inserts,leadAngle:43},
  {...inserts,bodyLength:0},{...inserts,bodyDiameter:0},{...inserts,shankDiameter:0},{...inserts,reach:12}];
 invalidMills.forEach((p,i)=>capture('mill-rejection-'+i,p));
 for(const ref of ['model','stock','custom']){
  for(const z of ['model-top','stock-top','bottom','stock-bottom','custom']){
   for(const axis of ['x+','x-','y+','y-']){
    for(let i=0;i<(ref==='custom'?1:9);i++){
     capture(['origin',ref,z,axis,i].join('-'),{originRef:ref,originAxis:axis,originZ:z,originPoint:i},true);
    }
   }
  }
 }
 for(const direction of ['x','y'])for(const facePattern of ['oneway','zigzag']){
  for(const originAxis of ['x+','y-'])for(const faceMultiPass of [true,false]){
   for(const [diameter,step] of [[6.35,2.5],[4,3.2]]){
    capture(['face',direction,facePattern,originAxis,faceMultiPass,diameter].join('-'),{
     direction,facePattern,originAxis,faceMultiPass,faceMarginX:.4,faceMarginY:2,
     faceExtraPasses:3,depth:.7518,originZ:'custom',diameter,step
    });
   }
  }
 }
 const bad=[{rotaryFinish:{}},{faceMultiPass:true,faceExtraPasses:4,depth:1,reach:2,flute:2},
  {step:3.201},{step:0},{diameter:0},{safe:2},{originPoint:9},{originZValue:100001,originZ:'custom'},
  {faceExtension:-1},{faceMultiPass:true,faceExtraPasses:1.5},{faceMultiPass:true,depth:.0009},
  {faceMultiPass:true,faceExtraPasses:11},{faceMultiPass:true,depth:16},{faceMarginY:-1},{step:.000001},
  {limitTopOffset:-1},{limitBottomOffset:-.1},{originAxis:'z+'},{rpm:-4},{meshTolerance:.004}];
 bad.forEach((p,i)=>capture('face-rejection-'+i,p));
 const bottom={limitBottomRef:'stock-bottom',areaMode:'dxf-profile'};
 const spool={operation:'profile2d',limitBottomRef:'spoilboard',limitBottomOffset:.12};
 const indexed={rotaryAngle:90,originZ:'custom',limitBottomRef:'custom',limitBottomOffset:-2};
 const options=[bottom,{...bottom,operation:'drill',tool:'flat',limitBottomOffset:-1},
  {...bottom,operation:'drill',tool:'drill',limitBottomOffset:-1},{...bottom,areaMode:'stock'},
  spool,{...spool,limitBottomOffset:0},{...spool,reach:10},{...spool,rotaryAngle:0},
  {...spool,cylinderTrace:{diameter:22}},{...spool,rotaryFinish:{}},
  {...spool,profilePassMode:'vertical',limitTopOffset:-.1},indexed,{...indexed,indexedDepth:1},
  {limitTopOffset:100001},{limitTopRef:'custom',limitBottomRef:'custom',limitBottomOffset:-.0008},
  {limitTopOffset:-1.0014},{limitBottomOffset:11},{limitTopOffset:10},{limitBottomRef:'custom',limitBottomOffset:4},
  ...['drill','bore','tap','thread','screwSeat'].map(operation=>({operation,limitTopOffset:-.01}))];
 options.forEach((p,i)=>capture('limit-'+i,{operation:'parallel',...p},true));
 return result;
}
