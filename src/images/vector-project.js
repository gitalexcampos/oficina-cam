import {validateImageCrop} from './photo-vcarve.js';
import {reliefHeightMM} from './heightmap.js';

export const vectorGrids=[48,64,80,96,112,128,144,160,192,224,256,288,320,384,512,768,1024];
const fail=()=>{throw Error('Dados de edição da vetorização inválidos.');};
const number=(value,min=-Infinity,max=Infinity)=>{
 if(!Number.isFinite(value)||value<min||value>max)fail();
 return value;
};
const oneOf=(value,choices)=>{
 if(!choices.includes(value))fail();
 return value;
};

// Store only the controls that describe the imported drawing. Zoom, inspection
// tools, comparisons and the inactive method's fields are preview state.
export function vectorSettings(input){
 const method=oneOf(input?.method,['logo','mixed','fine','local','tones','light','balanced','detail','hatch']);
 const result={method,grid:oneOf(input.grid,vectorGrids),stock:number(input.stock,.001,2000)};
 const trace=['light','balanced','detail','hatch'].includes(method);
 if(!['local','tones'].includes(method))result.invert=oneOf(input.invert,[true,false]);
 if(trace){
  if(result.grid>768)fail();
  if(method==='hatch'){
   result.spacing=number(input.spacing,.01);
   result.angle=number(input.angle,-360,360);
  }
  return result;
 }
 result['min-area']=number(input['min-area'],0);
 if(method==='logo'){
  result.output=oneOf(input.output,['edges','center']);
  result.preparation=oneOf(input.preparation,['original','paper','auto']);
  if(result.preparation!=='auto'){
   if(!Number.isInteger(input.threshold))fail();
   result.threshold=number(input.threshold,1,254);
  }
  if(result.output==='center'){
   result.center=oneOf(input.center,['original','adjusted']);
   result.spur=number(input.spur,0,20);
   return result;
  }
 }else if(method==='mixed'||method==='fine'){
  result.cut=number(input.cut);
  result.cleanup=number(input.cleanup,0);
  if(method==='mixed'&&input.focus!=null){
   const f=input.focus;
   if(!Array.isArray(f)||f.length!==4||!f.every(Number.isFinite)||f[0]<0||f[1]<0||
      f[2]<=0||f[3]<=0||f[0]+f[2]>1+1e-12||f[1]+f[3]>1+1e-12)fail();
   result.focus=f.slice();
  }
 }else{
  result.smooth=oneOf(input.smooth,[0,2,4,8]);
  result.contrast=number(input.contrast,.25,4);
  if(method==='tones'){
   result.levels=oneOf(input.levels,[2,3,4]);
   if(!Number.isInteger(input.band)||!Number.isInteger(input.pivot))fail();
   result.band=number(input.band,0,result.levels-1);
   result.pivot=number(input.pivot,1,254);
  }else{
   result.window=number(input.window,.01);
   result.offset=number(input.offset,0,64);
  }
 }
 result.quality=oneOf(input.quality,['original','compact','faithful']);
 if(result.quality!=='original')result.tolerance=number(input.tolerance,.0001,2);
 return result;
}

export function validateVectorEditor(record,drawing){
 if(record?.version!==1||drawing?.sourceFormat!=='bitmap'||drawing.unit!=='mm')fail();
 const {original,sourceWidth,sourceHeight}=record;
 if(![sourceWidth,sourceHeight].every(n=>Number.isSafeInteger(n)&&n>0)||sourceWidth*sourceHeight>32000000)fail();
 const crop=validateImageCrop(record.crop,sourceWidth,sourceHeight);
 const widthMM=number(record.widthMM,.001,2000);
 reliefHeightMM({widthMM},crop.h/crop.w);
 const settings=vectorSettings(record.settings);
 if(drawing.thickness!==settings.stock)fail();
 const max=25*1024*1024;
 if(typeof original!=='string'||original.length<12||original.length%4||original.length>4*Math.ceil(max/3))fail();
 const padding=original.endsWith('==')?2:original.endsWith('=')?1:0;
 if(original.length/4*3-padding>max||/[^A-Za-z0-9+/]/.test(original.slice(0,original.length-padding)))fail();
 const header=atob(original.slice(0,12));
 if(!header.startsWith('\x89PNG\r\n\x1a\n')&&!header.startsWith('\xff\xd8'))fail();
 return {version:1,original,sourceWidth,sourceHeight,crop,widthMM,settings};
}

export function sameVectorSettings(a,b){
 // Re-decoding a JPEG in another browser can yield slightly different pixels.
 // On an unchanged confirmation retain the exact vectors embedded in the file.
 const key=record=>JSON.stringify([record.crop,record.widthMM,record.settings]);
 return key(a)===key(b);
}
