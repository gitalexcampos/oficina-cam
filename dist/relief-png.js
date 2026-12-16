import {sample,reliefPNGCRC} from './relief-core.js';
import {validateImageCrop} from './photo-vcarve.js';

const invalid='Mapa PNG de 16 bits inválido.';
const unsupported='Use PNG de 16 bits em tons de cinza, sem transparência e sem entrelaçamento.';

// The reference bitmap is displayed with its EXIF orientation applied. Read only
// the orientation entry in TIFF's first directory so both grids share a crop.
function orientationOf(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<8)return 1;
 const order=view.getUint16(0),little=order===0x4949;
 if((!little&&order!==0x4d4d)||view.getUint16(2,little)!==42)return 1;
 const start=view.getUint32(4,little);
 if(start+2>bytes.length)return 1;
 const end=Math.min(bytes.length,start+2+12*view.getUint16(start,little));
 for(let i=start+2;i+12<=end;i+=12){
  if(view.getUint16(i,little)!==274||view.getUint16(i+2,little)!==3||view.getUint32(i+4,little)!==1)continue;
  const value=view.getUint16(i+8,little);
  return value>=1&&value<=8?value:1;
 }
 return 1;
}

async function inflate(compressed,expected){
 if(typeof DecompressionStream!=='function')throw Error('Este navegador não oferece descompressão para PNG de 16 bits.');
 const bytes=new Uint8Array(expected);
 const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
 let offset=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   if(value.length>bytes.length-offset){
    await reader.cancel();
    throw Error(invalid);
   }
   bytes.set(value,offset);
   offset+=value.length;
  }
 }catch{throw Error(invalid);}
 finally{reader.releaseLock();}
 if(offset!==expected)throw Error(invalid);
 return bytes;
}

function paeth(left,above,corner){
 const estimate=left+above-corner;
 const a=Math.abs(estimate-left),b=Math.abs(estimate-above),c=Math.abs(estimate-corner);
 if(a<=b&&a<=c)return left;
 return b<=c?above:corner;
}

function decodeRows(bytes,w,h,orientation){
 const stride=2*w+1,heights=new Float32Array(w*h);
 const transpose=orientation>=5,width=transpose?h:w,height=transpose?w:h;
 const flipX=[2,3,6,7].includes(orientation),flipY=[3,4,7,8].includes(orientation);
 for(let y=0;y<h;y++){
  const start=stride*y+1,filter=bytes[start-1];
  if(filter>4)throw Error(invalid);
  // PNG predicts bytes, not words. Reconstruct in place against the previous row.
  if(filter)for(let i=start;i<start+2*w;i++){
   const left=i>=start+2?bytes[i-2]:0,above=y?bytes[i-stride]:0;
   const corner=y&&i>=start+2?bytes[i-stride-2]:0;
   if(filter===1)bytes[i]+=left;
   else if(filter===2)bytes[i]+=above;
   else if(filter===3)bytes[i]+=(left+above)>>1;
   else bytes[i]+=paeth(left,above,corner);
  }
  for(let x=0;x<w;x++){
   const i=start+2*x,col=transpose?y:x,row=transpose?x:y;
   const index=(flipY?height-1-row:row)*width+(flipX?width-1-col:col);
   heights[index]=(bytes[i]*256+bytes[i+1])/65535;
  }
 }
 return {width,height,heights};
}

// The normal image loader handles JPEG and 8-bit PNG. Never silently downgrade
// a high-precision height map to the browser's eight-bit canvas.
export async function decodeReliefPNG16(buffer){
 const bytes=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);
 if(bytes.length>25*1024*1024)throw Error('A imagem excede 25 MB.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
 if(bytes.length<8||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a)return null;
 if(bytes.length<33||view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)throw Error(invalid);
 if(bytes[24]!==16)return null;
 const w=view.getUint32(16),h=view.getUint32(20);
 if(!w||!h||bytes[26]||bytes[27])throw Error(invalid);
 if(w*h>16_000_000)throw Error('Use um mapa PNG de 16 bits de até 16 megapixels.');
 if(bytes[25]!==0||bytes[28])throw Error(unsupported);
 // One bounded buffer even when an encoder splits IDAT into very small chunks.
 const packed=new Uint8Array(bytes.length);
 let size=0,orientation=1,ended=false;
 for(let offset=8;offset+12<=bytes.length;){
  const length=view.getUint32(offset),start=offset+8,end=start+length;
  if(end+4>bytes.length||reliefPNGCRC(bytes.subarray(offset+4,end))!==view.getUint32(end))throw Error(invalid);
  const type=String.fromCharCode(...bytes.subarray(offset+4,start));
  if(type==='tRNS')throw Error(unsupported);
  if(type==='eXIf')orientation=orientationOf(bytes.subarray(start,end));
  if(type==='IDAT'){
   packed.set(bytes.subarray(start,end),size);
   size+=length;
  }else if(type==='IEND'){
   if(length)throw Error(invalid);
   ended=true;
   break;
  }else if(type==='IHDR'&&offset!==8)throw Error(invalid);
  offset=end+4;
 }
 if(!ended||!size)throw Error(invalid);
 const scan=await inflate(packed.subarray(0,size),(2*w+1)*h);
 return decodeRows(scan,w,h,orientation);
}

export function sampleReliefPNG16(decoded,crop,width,height,invert=false){
 const {width:w,height:h,heights}=decoded;
 const area=validateImageCrop(crop??{x:0,y:0,w,h},w,h);
 if(![width,height].every(n=>Number.isInteger(n)&&n>=2&&n<=1025)||heights.length!==w*h)
  throw Error('A grade do relevo é inválida.');
 const mapped=new Float32Array(width*height);
 for(let row=0;row<height;row++){
  const y=area.y+row*(area.h-1)/(height-1);
  for(let col=0;col<width;col++){
   const x=area.x+col*(area.w-1)/(width-1);
   const z=sample(heights,w,h,x,y);
   mapped[row*width+col]=invert?1-z:z;
  }
 }
 return mapped;
}
