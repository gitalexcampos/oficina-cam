import {roughingKernel} from '../cam/roughing-kernel.js';

// Relief stages run synchronously, return owned arrays, and retain no views.
// Reuse one heap for a same-turn filter, CAM reduction and STL conversion.
// A weak cache lets the browser reclaim it when image editing is done.
let working;
function kernel(relief=false){
 if(typeof process!=='undefined'&&(process.env?.OFICINA_IMAGE_JS==='1'||process.env?.OFICINA_ROUGHING_JS==='1'))return null;
 // A nested call (e.g. an array-like accessor) must get a separate heap.
 const cached=relief&&typeof WeakRef==='function'&&working?.deref();
 if(relief)working=undefined;
 const k=cached||roughingKernel();
 return k?.image_alloc?k:null;
}
function release(k,result){
 if(typeof WeakRef==='function')working=new WeakRef(k);
 return result;
}
const byteArray=v=>v instanceof Uint8Array||v instanceof Uint8ClampedArray;
function put(k,index,array,Type){
 const ptr=k.image_alloc(index,array.length);
 if(!ptr)return false;
 new Type(k.memory.buffer,ptr,array.length).set(array);
 return true;
}
function output(k,index,length,Type=Float64Array){
 return new Type(k.memory.buffer,k.image_buffer(index),length);
}
function fromBytes(bytes){
 if(!byteArray(bytes))return null;
 const k=kernel();
 return k&&put(k,0,bytes,Uint8Array)?k:null;
}

// Keep the JS trig/hypot values used by the cutter profile and the same
// half-cell margin as the reference photo mask.
function mask(k,cols,rows,width,height,tool){
 const dx=width/(cols-1),dy=height/(rows-1),slope=Math.tan(tool.vAngle*Math.PI/360);
 const finish=tool.photo?.finish?.protect?tool.photo.finish:null;
 const guard=Math.hypot(dx,dy)/2+.001+(tool.tipDiameter+(finish?.tipError??0))/2;
 return k.image_photo_mask(cols,rows,dx,dy,guard,slope,.005+(finish?.zError??0));
}
export function nativePhotoMask(bytes,cols,rows,width,height,tool){
 const k=fromBytes(bytes);
 if(!k)return undefined;
 const count=mask(k,cols,rows,width,height,tool);
 return count<0?undefined:count?output(k,5,cols*rows).slice():null;
}

export function createPhotoRaster(p,bytes,height,geometry){
 const k=fromBytes(bytes);
 if(!k)return null;
 const {cols,rows,widthMM,finish,contrast,invert}=p.photo;
 const {spacing,depth,coverage,slope}=geometry;
 if(finish?.protect&&mask(k,cols,rows,widthMM,height,p)<0)return null;
 const weights=[],lengths=[];
 for(const fraction of [.32,1.15]){
  const radius=spacing*fraction;
  for(const [n,size] of [[cols,widthMM],[rows,height]]){
   const sigma=radius*(n-1)/size;
   const count=finish?.filter&&sigma>=.16?Math.min(n,Math.ceil(3*sigma))+1:0;
   lengths.push(count);
   for(let i=0;i<count;i++)weights.push(Math.exp(-.5*(i/sigma)**2));
  }
 }
 if(weights.length&&!put(k,4,weights,Float64Array))return null;
 const mode=finish?(finish.mode==='p2'?2:1):0;
 const protectedSamples=k.image_photo_depth(cols,rows,depth,contrast,invert,mode,spacing,coverage,slope,p.tipDiameter,finish?.minDepth??0,...lengths);
 if(protectedSamples<0)return null;
 return {
  protectedSamples,
  depths:()=>output(k,1,cols*rows).slice(),
  scan(r,dx,dy,half,tolerance,rounding){
   const n=k.image_photo_paths(cols,rows,widthMM,height,r,dx,dy,spacing,half,tolerance,!!rounding,rounding?.top??0,rounding?.zero??0);
   if(n<0)return n;
   const data=output(k,3,n),paths=[];
   let points=0;
   for(let i=1;i<n;){
    const count=data[i++],row=[];
    for(let j=0;j<count;j++)row.push([data[i++],data[i++],data[i++]]);
    paths.push(row);points+=count;
   }
   return {paths,points,peak:data[0]};
  }
 };
}

export function nativeImageGray(rgba,relief,invert){
 const k=fromBytes(rgba);
 if(!k)return null;
 const size=k.image_gray(relief,invert);
 if(relief)return output(k,2,size,Float32Array).slice();
 const data=output(k,6,size*2,Uint8Array);
 return {tones:data.slice(0,size),alpha:data.slice(size)};
}
function fromValues(values){
 const k=kernel(true);
 return k&&put(k,1,values,Float64Array)?k:null;
}

export function nativeImageBalance(tones,rgba,width,height){
 if(!byteArray(rgba))return null;
 const k=fromValues(tones);
 if(!k||!put(k,0,rgba,Uint8Array)||!k.image_balance(width,height))return null;
 const body=output(k,1,tones.length),accent=output(k,3,tones.length),heights=new Float32Array(tones.length);
 for(let i=0;i<heights.length;i++){
  if(rgba[4*i+3])heights[i]=Math.max(0,Math.min(body[i]+.2*Math.tanh(accent[i]),1));
 }
 return release(k,heights);
}
export function nativeImageBlur(values,width,height,rx,ry){
 if(rx>1e9||ry>1e9)return null;
 const k=fromValues(values);
 if(!k||!k.image_blur(width,height,rx,ry))return null;
 return release(k,output(k,2,values.length,Float32Array).slice());
}
export function nativeImageResample(values,width,height,cols,rows){
 const k=fromValues(values);
 if(!k||!k.image_resample(width,height,cols,rows))return null;
 return release(k,output(k,2,cols*rows,Float32Array).slice());
}

// Copy a strip at a time, preserving the caller-owned header and keeping
// the full-size (up to 105 MB) output entirely outside Wasm linear memory.
export function nativeImageSTL(values,width,height,w,h,relief,base,file,error){
 const k=fromValues(values);
 if(!k)return false;
 let position=84;
 for(let first=0;first<height-1;first+=16){
  const end=Math.min(height-1,first+16),size=k.image_stl(width,height,w,h,relief,base,first,end);
  if(!size||position+size>file.length)throw Error(error);
  file.set(output(k,6,size,Uint8Array),position);
  position+=size;
 }
 if(position!==file.length)throw Error(error);
 return release(k,true);
}

export function nativeReliefMesh({width,height,tones,alpha},w,h,relief,base,invert){
 if(!byteArray(tones)||!byteArray(alpha))return null;
 const k=kernel();
 if(!k)return null;
 const ptr=k.image_alloc(0,2*tones.length);
 if(!ptr)return null;
 const input=new Uint8Array(k.memory.buffer,ptr,2*tones.length);
 input.set(tones);input.set(alpha,tones.length);
 const peak=k.image_mesh(width,height,w,h,relief,base,invert);
 if(!peak)return null;
 const count=2*(width+2)*(height+2)-18,data=output(k,3,count*9);
 const triangles=[];
 for(let i=0;i<data.length;i+=9)triangles.push([data[i],data[i+1],data[i+2],data[i+3],data[i+4],data[i+5],data[i+6],data[i+7],data[i+8]]);
 return {size:[w,h,peak],triangles};
}
