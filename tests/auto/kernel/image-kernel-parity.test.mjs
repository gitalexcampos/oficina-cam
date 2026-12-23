import assert from 'node:assert/strict';
import {grayPNG16,balance,beginStroke,applyBrush,camGrid,binarySTL} from '../../../src/images/relief-core.js';
import {reliefSource} from '../../../src/images/relief-session.js';
import {reliefMesh} from '../../../src/images/heightmap.js';
import {grayscaleRaster} from '../../../src/images/raster-image.js';
import {photoDepthGrid,photoGrooveGeometry} from '../../../src/images/photo-finish.js';
import {photoMaskLimits} from '../../../src/images/photo-mask.js';
import {photoEncode,photoPaths,photoMachiningPaths,photoBlock} from '../../../src/images/photo-vcarve.js';
import {generate,gcode} from '../../../src/cam/engine.js';

const Instance=WebAssembly.Instance,prior=process.env.OFICINA_IMAGE_JS,camCoreFlag=process.env.OFICINA_CAM_CORE_JS;
const counts={image_photo_depth:0,image_photo_mask:0,image_photo_paths:0,image_balance:0,
 image_blur:0,image_resample:0,image_mesh:0,image_stl:0,image_gray:0};
WebAssembly.Instance=new Proxy(Instance,{construct(target,args){
 const instance=Reflect.construct(target,args);
 if(!instance.exports.image_alloc)return instance;
 const api={...instance.exports};
 for(const name in counts)api[name]=(...values)=>{
  const result=instance.exports[name](...values);
  // Every output read must use the current buffer, including later STL strips.
  if(++counts[name]===2)api.memory.grow(1);
  return result;
 };
 return {exports:api};
}});
function compare(label,names,run){
 const before={...counts};
 process.env.OFICINA_IMAGE_JS='1';
 const expected=run();
 assert.deepEqual(counts,before,label+' must use the JS reference');
 delete process.env.OFICINA_IMAGE_JS;
 const actual=run();
 for(const name of names)assert(counts[name]>before[name],label+' must use '+name);
 assert.deepEqual(actual,expected,label);
 return actual;
}

const cols=57,rows=41,widthMM=35.1,height=widthMM*rows/cols;
const bytes=new Uint8Array(2*cols*rows);
for(let i=0;i<cols*rows;i++){
 const x=i%cols,y=Math.floor(i/cols);
 bytes[2*i]=(x*17+13*y+5*x*y)%256;
 bytes[2*i+1]=x===13||y===10&&x>35?0:(i%3===0?114:255);
}
const photo={sourceWidth:cols,sourceHeight:rows,crop:{x:0,y:0,w:cols,h:rows},widthMM,cols,rows,pixels:photoEncode(bytes),
 angle:32,spacing:.87,contrast:1.12,invert:false};
const params={tool:'vbit',diameter:6,vAngle:60,tipDiameter:.1,flute:4,flutes:2,operation:'photo',areaMode:'stock',
 direction:'x',safe:5,depth:.47,feed:500,plunge:100,rpm:12000,resolution:.2,allowance:0,marginX:0,marginY:0,top:0,step:1,
 limitTopRef:'stock-top',limitBottomRef:'model-bottom',photo};
const finish={version:1,mode:'p1',lock:'spacing',reserve:.1,zError:.04,tipError:.02,minDepth:.06,filter:true,protect:true};
try{
 delete process.env.OFICINA_CAM_CORE_JS;
 for(const [i,angle] of [0,90,-90,45,22.37,-29.3,179.99,270,360].entries()){
  const options=i%3===0?undefined:{...finish,mode:i%2?'p1':'p2',filter:i!==2,protect:i!==4,lock:i%2?'spacing':'depth'};
  const p={...params,tipDiameter:i%2?0:.1,photo:{...photo,invert:i%2===0,angle,finish:options}};
  compare('photo '+i,['image_photo_mask','image_photo_depth','image_photo_paths'],()=>{
   const mask=photoMaskLimits(bytes,cols,rows,widthMM,height,p);
   const grid=options&&photoDepthGrid(p,bytes,height,photoGrooveGeometry(p));
   const plan=photoPaths(p),rounded=photoMachiningPaths(p,.234567,-.0832);
   return {mask,grid,plan,rounded};
  });
 }
 compare('photo NC',['image_photo_paths'],()=>{
  const result=generate(photoBlock(widthMM,height,4),{...params,photo:{...photo,finish}});
  return {result,nc:gcode(result,{postProcessor:'mach3'})};
 });
 for(const [width,height] of [[2,2],[83,33],[301,193]]){
  const data=Uint8ClampedArray.from({length:width*height*4},(_,i)=>(29*i+Math.floor(i/31))%256);
  const doc={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data})})})};
  const crop={x:0,y:0,w:width,h:height};
  const names=['image_gray','image_balance','image_blur','image_stl'];
  if(width>2)names.push('image_resample');
  compare('relief '+width,names,()=>{
   const {tones}=reliefSource({width,height},crop,true,null,doc);
   const heights=balance(tones,data,width,height);
   const stroke=beginStroke(heights);
   applyBrush(heights,width,height,stroke,.37*width,.24*height,{mode:'smooth',radiusX:4.1,radiusY:2.8});
   const grid=camGrid(heights,width,height,2250);
   return {tones,heights,grid,png:grayPNG16(heights,width,height),
    stl:new Uint8Array(binarySTL(heights,width,height,73.31,2.625,4.8,52.9))};
  });
  if(width<257)compare('height-map '+width,['image_gray','image_mesh'],()=>{
   const raster=grayscaleRaster({width,height,data});
   return {raster,model:reliefMesh(raster,height/width,{widthMM,baseMM:4.4,reliefMM:3.5,invert:true,samples:257})};
  });
 }
 const previous=globalThis.WeakRef;
 try{
  globalThis.WeakRef=undefined;
  const input=Float32Array.from({length:105},(_,i)=>(i*31%125)/125);
  compare('without WeakRef',['image_balance','image_resample','image_stl'],()=>{
   const z=balance(input,new Uint8Array(input.length*4).fill(255),15,7);
   return {grid:camGrid(z,15,7,90),stl:new Uint8Array(binarySTL(z,15,7,90,4,3))};
  });
 }finally{globalThis.WeakRef=previous;}
 // Array-like callers can re-enter while copying coordinates into Wasm.
 compare('nested raster processing',['image_balance','image_resample'],()=>{
  const values=Array.from({length:125},(_,i)=>i/125);
  let visits=0;
  Object.defineProperty(values,52,{get(){
   if(++visits===2)balance(new Float32Array(64).fill(.3),new Uint8Array(256).fill(255),8,8);
   return 52/125;
  }});
  return camGrid(values,25,5,90);
 });
 const wide={...params,photo:{...photo,widthMM:300,spacing:.01}};
 assert.throws(()=>photoPaths(wide),/5000/);
 const blank=bytes.slice().fill(0);
 const empty=compare('transparent',['image_photo_paths'],()=>photoPaths({...params,photo:{...photo,finish,pixels:photoEncode(blank)}}));
 assert.equal(empty.points,0);
 console.log('PASS: Photo V-Carve, grids, transparent masks, NC, relief filtering, height map and STL byte parity.',counts);
}finally{
 WebAssembly.Instance=Instance;
 if(prior===undefined)delete process.env.OFICINA_IMAGE_JS;else process.env.OFICINA_IMAGE_JS=prior;
 if(camCoreFlag!==undefined)process.env.OFICINA_CAM_CORE_JS=camCoreFlag;
}
