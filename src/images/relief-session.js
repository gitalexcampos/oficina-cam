import {nativeImageGray} from './image-kernel.js';
import {balance,beginStroke,applyBrush,camGrid,binarySTL,grayPNG16} from './relief-core.js';
import {sampleReliefPNG16} from './relief-png.js';
import {parseSTL} from '../cam/engine.js';
import {MODEL_MAX_BYTES,RELIEF_MAX_TRIANGLES} from '../importers/model-limits.js';
import {stlExportFilename} from '../importers/stl-export.js';
import {reliefHeightMM,reliefSettings} from './heightmap.js';

// The grid is a sampling of the crop. Its rounded aspect must never change the part size.
export function reliefSource(bitmap,crop,invert,exact,doc){
 const scale=Math.min(1,1025/Math.max(crop.w,crop.h));
 const width=Math.max(2,Math.round(crop.w*scale)),height=Math.max(2,Math.round(crop.h*scale));
 const canvas=doc.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,0,0,width,height);
 const reference=ctx.getImageData(0,0,width,height).data;
 canvas.width=canvas.height=1;
 if(exact&&(exact.width!==bitmap.width||exact.height!==bitmap.height))throw Error('Orientação do mapa de 16 bits incompatível.');
 let tones=exact?sampleReliefPNG16(exact,crop,width,height,invert):nativeImageGray(reference,true,invert);
 if(!tones){
  tones=new Float32Array(width*height);
  for(let i=0;i<tones.length;i++){
   const p=4*i;
   const light=.2126*reference[p]+.7152*reference[p+1]+.0722*reference[p+2];
   tones[i]=(invert?255-light:light)*reference[p+3]/65025;
  }
 }
 return {width,height,reference,tones,crop,invert,exact:!!exact};
}

export function reliefDimensions(widthMM,reliefMM,baseMM,crop,pixelAspect=1){
 reliefSettings({widthMM,reliefMM,baseMM,samples:129,invert:false});
 return {widthMM,heightMM:reliefHeightMM({widthMM},crop.h/crop.w*pixelAspect),reliefMM,baseMM};
}

export function createReliefSession(source,resume,preferTones=false){
 const {width,height,reference,tones,exact}=source;
 const initial=exact||preferTones?'tones':'balanced';
 let preset=resume?.record.preset??initial,balanced,stroke;
 const base=()=>preset==='tones'?tones:(balanced??=balance(tones,reference,width,height));
 if(resume&&resume.heights.length!==width*height)throw Error('Dados de edição do relevo inválidos.');
 let heights=(resume?.heights??base()).slice();
 const undo=[],redo=[];
 const maxSteps=Math.min(25,Math.floor(48*1024*1024/heights.byteLength));
 function record(before){
  undo.push(before);
  if(undo.length>maxSteps)undo.shift();
  redo.length=0;
 }
 function snapshot(){return {heights,preset};}
 function changePreset(next){
  if(stroke)return;
  record(snapshot());
  preset=next;
  heights=base().slice();
 }
 function moveHistory(from,to){
  if(stroke||!from.length)return;
  to.push(snapshot());
  ({heights,preset}=from.pop());
 }
 function stamp(x,y){
  if(applyBrush(heights,width,height,stroke.data,x,y,stroke.options))stroke.changed=true;
 }
 function start(x,y,{mode,radius,strength,detail},d){
  if(stroke)return;
  const options={mode,detail,strength,delta:1.15/d.reliefMM,
   radiusX:radius*(width-1)/d.widthMM,radiusY:radius*(height-1)/d.heightMM};
  stroke={x,y,options,data:beginStroke(heights),changed:false};
  stamp(x,y);
 }
 function drag(x,y){
  if(!stroke)return;
  const {radiusX,radiusY}=stroke.options;
  const dx=x-stroke.x,dy=y-stroke.y;
  const spacing=Math.max(.5,.21*Math.min(radiusX,radiusY));
  const steps=Math.min(700,Math.ceil(Math.hypot(dx,dy)/spacing));
  for(let step=1;step<=steps;step++)stamp(stroke.x+dx*step/steps,stroke.y+dy*step/steps);
  stroke.x=x;stroke.y=y;
 }
 function finish(){
  if(!stroke)return;
  if(stroke.changed)record({heights:stroke.data.original,preset});
  stroke=null;
 }
 function stl(d,forCAM){
  const grid=forCAM?camGrid(heights,width,height,RELIEF_MAX_TRIANGLES,MODEL_MAX_BYTES):{values:heights,width,height};
  return binarySTL(grid.values,grid.width,grid.height,d.widthMM,d.reliefMM,d.baseMM,d.heightMM);
 }
 function model(d,name){
  const buffer=stl(d,true);
  const fileName=stlExportFilename(name.replace(/\.(png|jpe?g)$/i,''));
  return {mode:'editor',model:parseSTL(buffer),buffer,name:fileName};
 }
 return {
  source,get heights(){return heights;},get preset(){return preset;},get base(){return base();},
  get drawing(){return !!stroke;},get canUndo(){return undo.length>0;},get canRedo(){return redo.length>0;},
  get hasWork(){return !!resume||undo.length>0||redo.length>0||!!stroke;},
  cancel(){
   if(!stroke)return;
   heights=stroke.data.original;
   stroke=null;
  },
  start,drag,finish,changePreset,undo:()=>moveHistory(undo,redo),redo:()=>moveHistory(redo,undo),
  reset:()=>changePreset(initial),model,stl:d=>stl(d,false),png:()=>grayPNG16(heights,width,height)
 };
}
