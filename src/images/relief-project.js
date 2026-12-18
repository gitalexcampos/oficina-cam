import {photoEncode,photoDecode,validateImageCrop} from './photo-vcarve.js';
import {reliefSettings} from './heightmap.js';
import {grayPNG16} from './relief-core.js';
import {recoverReliefGrid} from './relief-recovery.js';

// Keep the editing grid independent from the reduced CAM triangulation. This
// also preserves small strokes that do not survive the reduction to STL.
const invalid='Dados de edição do relevo inválidos.';
const bad=()=>{throw Error(invalid);};
function checkBytes(text,max,expected){
 if(typeof text!=='string'||!text.length||text.length%4||text.length>4*Math.ceil(max/3))bad();
 const padding=text.endsWith('==')?2:text.endsWith('=')?1:0;
 const size=text.length/4*3-padding;
 if(size>max||(expected!==undefined&&size!==expected)||/[^A-Za-z0-9+/]/.test(text.slice(0,text.length-padding)))bad();
}
function encodeHeights(heights){
 const bytes=new Uint8Array(heights.length*4),view=new DataView(bytes.buffer);
 for(let i=0;i<heights.length;i++)view.setFloat32(4*i,heights[i],true);
 return photoEncode(bytes);
}
function decodeHeights(text){
 const bytes=photoDecode(text),view=new DataView(bytes.buffer),values=new Float32Array(bytes.length/4);
 for(let i=0;i<values.length;i++){
  const z=view.getFloat32(i*4,true);
  if(!(z>=0&&z<=1))bad();
  values[i]=z;
 }
 return values;
}

export function validateReliefEditor(record){
 if(record?.version!==1)bad();
 const {name,original,sourceWidth,sourceHeight,cols,rows,widthMM,reliefMM,baseMM,invert,preset,field,pixelAspect}=record;
 if(typeof name!=='string'||!name.length||name.length>255||/[\\/\x00-\x1f]/.test(name))bad();
 if(![sourceWidth,sourceHeight].every(n=>Number.isSafeInteger(n)&&n>0)||sourceWidth*sourceHeight>32000000)bad();
 const crop=validateImageCrop(record.crop,sourceWidth,sourceHeight);
 const scale=Math.min(1,1025/Math.max(crop.w,crop.h));
 if(cols!==Math.max(2,Math.round(crop.w*scale))||rows!==Math.max(2,Math.round(crop.h*scale)))bad();
 if(!['balanced','tones'].includes(preset)||!Number.isFinite(pixelAspect)||pixelAspect<=0)bad();
 reliefSettings({widthMM,reliefMM,baseMM,invert,samples:129});
 const height=widthMM*(crop.h/crop.w)*pixelAspect;
 if(height<.001||height>2000)bad();
 checkBytes(original,25*1024*1024);
 const signature=atob(original.slice(0,12));
 if(!signature.startsWith('\x89PNG\r\n\x1a\n')&&!signature.startsWith('\xff\xd8'))bad();
 checkBytes(field,4*1025*1025,cols*rows*4);
 decodeHeights(field);
 return {version:1,name,original,sourceWidth,sourceHeight,crop,cols,rows,widthMM,reliefMM,baseMM,invert,preset,field,pixelAspect};
}

export function reliefRecord(session,d,bitmap,buffer,name,previous){
 const {width:cols,height:rows,crop,invert}=session.source;
 const {widthMM,baseMM,reliefMM}=d;
 return {version:1,name,original:previous?.original??photoEncode(new Uint8Array(buffer)),
  sourceWidth:bitmap.width,sourceHeight:bitmap.height,crop,cols,rows,widthMM,baseMM,reliefMM,invert,
  preset:session.preset,field:encodeHeights(session.heights),pixelAspect:previous?.pixelAspect??1};
}

const recognized=new WeakMap();
function legacyGrid(model,source){
 if(!model||!source||source.solidcraft||source.solidcraftOrigin||source.step||source.format&&source.format!=='image')return null;
 const cached=recognized.get(model);
 if(cached?.source===source)return cached.grid;
 const grid=recoverReliefGrid(model,source);
 recognized.set(model,{source,grid});
 return grid;
}

export function canEditRelief(model,source){
 return !!source?.reliefEditor||!!legacyGrid(model,source);
}

export function reopenRelief(model,source){
 const saved=source?.reliefEditor;
 if(saved)return {buffer:photoDecode(saved.original).buffer,record:saved,heights:decodeHeights(saved.field)};
 const grid=legacyGrid(model,source);
 if(!grid)bad();
 // A former mesh can serve as the new height reference, but it cannot
 // reconstruct the original photo, its lost resolution or its crop margins.
 const {width:w,height:h,widthMM,heightMM,baseMM,reliefMM,heights}=grid;
 const bytes=grayPNG16(heights,w,h);
 const record={name:source.name.replace(/\.[^.]*$/,'')+'.png',sourceWidth:w,sourceHeight:h,
  widthMM,baseMM,reliefMM,invert:false,crop:{x:0,y:0,w,h},preset:'tones',
  pixelAspect:(heightMM/widthMM)/(h/w)};
 return {buffer:bytes instanceof ArrayBuffer?bytes:bytes.buffer,record,heights,recovered:true};
}
