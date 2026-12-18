import {nativeImageGray} from './image-kernel.js';

// Inspect encoded dimensions before asking the browser to allocate a decoded image.
function rasterHeader(buffer){
 const view=new DataView(buffer),n=view.byteLength;
 if(n>=24&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&view.getUint32(12)===0x49484452)
  return {type:'image/png',width:view.getUint32(16),height:view.getUint32(20)};
 if(n>=4&&view.getUint16(0)===0xffd8){
  let p=2;
  while(p+4<=n&&view.getUint8(p++)===255){
   while(p<n&&view.getUint8(p)===255)p++;
   if(p+3>n)break;
   const marker=view.getUint8(p++),length=view.getUint16(p);
   if(marker===0xda||marker===0xd9||length<2||p+length>n)break;
   if([0xc0,0xc1,0xc2].includes(marker)&&length>=8)
    return {type:'image/jpeg',height:view.getUint16(p+3),width:view.getUint16(p+5)};
   p+=length;
  }
 }
 throw Error('Escolha uma imagem PNG ou JPEG válida.');
}

export async function decodeRasterImage(buffer){
 if(buffer.byteLength>25*1024*1024)throw Error('A imagem excede 25 MB.');
 const {type,width,height}=rasterHeader(buffer);
 if(!width||!height||width*height>32000000)throw Error('Use uma imagem de até 32 megapixels.');
 try{return await createImageBitmap(new Blob([buffer],{type}),{imageOrientation:'from-image'});}
 catch{throw Error('Não foi possível decodificar a imagem.');}
}

// Keep opacity separate: inversion changes the tone of a pixel, never its coverage.
export function grayscaleRaster(imageData){
 const {width,height,data}=imageData,count=width*height;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||data.length!==4*count)throw Error('Pixels da imagem inválidos.');
 const native=nativeImageGray(data,false,false);
 if(native)return {width,height,...native};
 const tones=new Uint8Array(count),alpha=new Uint8Array(count);
 for(let i=0;i<count;i++){
  const p=i*4;
  tones[i]=Math.round(.2126*data[p]+.7152*data[p+1]+.0722*data[p+2]);
  alpha[i]=data[p+3];
 }
 return {width,height,tones,alpha};
}

export function sampleRasterImage(bitmap,longEdge,doc=document,crop={x:0,y:0,w:bitmap.width,h:bitmap.height}){
 const scale=Math.min(1,longEdge/Math.max(crop.w,crop.h));
 const canvas=doc.createElement('canvas');
 canvas.width=Math.max(2,Math.round(crop.w*scale));
 canvas.height=Math.max(2,Math.round(crop.h*scale));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,0,0,canvas.width,canvas.height);
 return grayscaleRaster(ctx.getImageData(0,0,canvas.width,canvas.height));
}
