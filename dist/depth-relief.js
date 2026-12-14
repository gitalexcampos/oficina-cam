// Depth Anything V2 takes RGB patches of 14 pixels. Limit extreme aspect
// ratios to bound attention memory on the single-threaded offline WASM backend.
export function depthInputSize(crop) {
 const scale=Math.min(518/Math.min(crop.w,crop.h),700/Math.max(crop.w,crop.h));
 return [crop.w,crop.h].map(n=>Math.max(14,14*Math.round(n*scale/14)));
}

export function depthReliefSession(bitmap,doc,refresh) {
 let key,worker,timer,map,failed=false;
 function close() {
  clearTimeout(timer);worker?.terminate();worker=null;key=null;map=null;failed=false;
 }
 function get(crop) {
  const next=JSON.stringify(crop);
  if(key!==next){
   close();key=next;
   timer=setTimeout(()=>{
    try{
     const embedded=doc.getElementById('depth-worker-source');
     const url=embedded?URL.createObjectURL(new Blob([embedded.textContent],{type:'text/javascript'})):null;
     try {worker=new Worker(url??'depth-worker.js');} finally {if(url)URL.revokeObjectURL(url);}
     const active=worker;
     function done(result){
      if(worker!==active)return;
      failed=!!result.error;map=result;active.terminate();worker=null;refresh();
     }
     active.onmessage=e=>done(e.data);
     active.onerror=e=>{e.preventDefault();done({error:true});};
     const [width,height]=depthInputSize(crop),canvas=doc.createElement('canvas');
     canvas.width=width;canvas.height=height;
     const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
     ctx.drawImage(bitmap,crop.x,crop.y,crop.w,crop.h,0,0,width,height);
     const rgba=ctx.getImageData(0,0,width,height).data;
     active.postMessage({width,height,rgba},[rgba.buffer]);
    }catch{worker?.terminate();worker=null;failed=true;refresh();}
   },180);
  }
  if(failed)throw Error('Falha ao estimar profundidade. Confira a imagem e o suporte a WebAssembly SIMD.');
  return map;
 }
 return {get,close};
}

// Smooth weighted luminance and coverage separately, so the background cannot
// imprint a rim on the foreground. Kernel widths are specified in model mm.
function localLuminance(raster, weights, sigma) {
 const {width,height,tones}=raster;
 const radius=Math.ceil(3*sigma);
 const kernel=Array.from({length:radius+1},(_,i)=>Math.exp(-.5*(i/sigma)**2));
 const horizontal=new Float32Array(tones.length),coverage=new Float32Array(tones.length);
 const mean=new Float32Array(tones.length);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x;
  for(let dx=Math.max(-x,-radius);dx<=Math.min(width-1-x,radius);dx++){
   const w=kernel[Math.abs(dx)]*weights[i+dx];
   horizontal[i]+=w*tones[i+dx];coverage[i]+=w;
  }
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x;
  let sum=0,mass=0;
  for(let dy=Math.max(-y,-radius);dy<=Math.min(height-1-y,radius);dy++){
   const j=i+dy*width,w=kernel[Math.abs(dy)];
   sum+=w*horizontal[j];mass+=w*coverage[j];
  }
  mean[i]=mass?sum/mass:tones[i];
 }
 return mean;
}

function addPhotoDetail(raster,depth,amount,widthMM){
 const pxPerMM=(raster.width-1)/widthMM;
 // Bound the window on miniature parts. Only local tonal variation adds height.
 const maxSigma=Math.max(.5,Math.min(raster.width,raster.height)*.055);
 const weights=Float32Array.from(depth,(v,i)=>Math.min(1,v/20)*raster.alpha[i]/255);
 const narrow=localLuminance(raster,weights,Math.min(maxSigma,.38*pxPerMM));
 const broad=localLuminance(raster,weights,Math.min(maxSigma,2.4*pxPerMM));
 for(let i=0;i<depth.length;i++){
  if(!weights[i])continue;
  const base=depth[i],fade=Math.min(1,base/20,(255-base)/10);
  const change=34*(amount/100)*fade*Math.tanh((narrow[i]-broad[i])/32);
  depth[i]=Math.max(0,Math.min(255,Math.round(base+change)));
 }
}

export function depthReliefRaster(raster,map,background,volume,detail=0,widthMM) {
 const tones=new Uint8Array(raster.width*raster.height),floor=background/100;
 for(let j=0;j<raster.height;j++)for(let i=0;i<raster.width;i++){
  const x=Math.max(0,Math.min(map.width-1,(i+.5)*map.width/raster.width-.5));
  const y=Math.max(0,Math.min(map.height-1,(j+.5)*map.height/raster.height-.5));
  const x0=Math.floor(x),x1=Math.min(x0+1,map.width-1),y0=Math.floor(y),y1=Math.min(y0+1,map.height-1);
  const a=map.values[y0*map.width+x0]*(1-x+x0)+map.values[y0*map.width+x1]*(x-x0);
  const b=map.values[y1*map.width+x0]*(1-x+x0)+map.values[y1*map.width+x1]*(x-x0);
  const v=a*(1-y+y0)+b*(y-y0);
  tones[j*raster.width+i]=Math.round(255*Math.pow(Math.max(0,Math.min(1,(v-floor)/(1-floor))),1/volume));
 }
 if(detail>0)addPhotoDetail(raster,tones,detail,widthMM);
 return {...raster,tones};
}
