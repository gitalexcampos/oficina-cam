import {createPhotoRaster} from './image-kernel.js';
import {photoMaskLimits} from './photo-mask.js';

export function photoFinishSettings(input){
 if(input===undefined)return undefined; // The original linear mapping is kept verbatim.
 if(input?.version!==1||!['p1','p2'].includes(input.mode)||!['spacing','depth'].includes(input.lock)||
   typeof input.filter!=='boolean'||typeof input.protect!=='boolean')throw Error('Perfil de gravação da foto inválido.');
 const {mode,lock,filter,protect,reserve,zError,tipError,minDepth}=input;
 if(![reserve,zError,tipError,minDepth].every(v=>Number.isFinite(v)&&v>=0&&v<=2000)||minDepth<.001)
  throw Error('Confira a reserva, as tolerâncias e o corte mínimo da foto.');
 return {version:1,mode,lock,reserve,zError,tipError,minDepth,filter,protect};
}

// The user supplies limits, not a nominal tip. The actual included angle and
// flat end always come from the selected V-bit. Round towards more clearance.
export function photoGrooveGeometry(p,available=Infinity){
 const options=photoFinishSettings(p.photo.finish);
 const slope=2*Math.tan(p.vAngle*Math.PI/360),tip=p.tipDiameter;
 let spacing=p.photo.spacing,depth=p.depth;
 const down=z=>Math.floor(z*1000+1e-8)/1000,up=z=>Math.ceil(z*1000-1e-8)/1000;
 const loss=options?options.tipError+options.zError*slope+.002:0;
 let minimumSpacing;
 if(options){
  const {minDepth,reserve,lock,tipError,zError}=options;
  const stockLimit=Math.min(p.flute,available,(p.diameter-tip-tipError)/slope)-zError;
  const toolLimit=down(Math.min(depth,stockLimit));
  minimumSpacing=up(tip+up(minDepth)*slope+loss+reserve);
  if(toolLimit<minDepth)throw Error('O corte mínimo não cabe no limite de profundidade, na fresa ou no bloco.');
  if(lock==='spacing'){
   depth=down(Math.min(toolLimit,(spacing-tip-loss-reserve)/slope));
   if(depth<minDepth)throw Error(minimumSpacing>2000?'O passo calculado excede a área permitida. Reduza a profundidade.':
    'O passo não comporta a ponta e a reserva. Aumente o passo ou fixe a profundidade. Passo mínimo necessário · '+minimumSpacing+' mm');
  }else{
   if(depth>stockLimit+1e-9)throw Error('A profundidade fixa excede o limite da ferramenta ou do bloco com a margem de erro.');
   depth=toolLimit;
   spacing=Math.max(spacing,up(tip+depth*slope+loss+reserve));
   if(spacing>2000)throw Error('O passo calculado excede a área permitida. Reduza a profundidade.');
  }
 }
 const width=tip+depth*slope,gap=spacing-width;
 return {depth,spacing,width,gap,worstGap:gap-loss,coverage:Math.min(1,width/spacing),slope,minimumSpacing};
}

// Smooth one uninterrupted opaque/partially opaque span at a time. At each
// edge, extend its last sample, never the RGB hidden behind a transparent gap.
function smoothAxis(src,alpha,cols,rows,vertical,sigma){
 if(sigma<.16)return src;
 const length=vertical?rows:cols,count=vertical?cols:rows,stride=vertical?cols:1;
 const dst=new Float64Array(src.length),window=Math.min(length,Math.ceil(3*sigma));
 // A wide blur on a small workpiece is bounded by the grid size.
 const weight=Float64Array.from({length:window+1},(_,i)=>Math.exp(-.5*(i/sigma)**2));
 for(let line=0;line<count;line++){
  const base=vertical?line:line*cols;
  let x=0;
  while(x<length){
   if(!alpha[base+x*stride]){x++;continue;}
   const start=x;
   while(x<length&&alpha[base+x*stride])x++;
   const end=x-1;
   for(let q=start;q<=end;q++){
    const k=base+q*stride;
    let sum=0,total=0;
    for(let d=-window;d<=window;d++){
     const j=base+Math.max(start,Math.min(end,q+d))*stride,factor=weight[Math.abs(d)]*alpha[j];
     sum+=src[j]*factor;total+=factor;
    }
    dst[k]=sum/total;
   }
  }
 }
 return dst;
}

export function photoDepthGrid(p,bytes,height,geometry){
 const native=createPhotoRaster(p,bytes,height,geometry);
 if(native)return {values:native.depths(),protectedSamples:native.protectedSamples};
 const {cols,rows,widthMM,finish,contrast,invert}=p.photo;
 const {spacing,depth,coverage,slope}=geometry;
 const size=cols*rows,ink=new Float64Array(size),alpha=new Uint8Array(size);
 for(let i=0;i<size;i++){
  const y=bytes[2*i]/255;
  ink[i]=Math.max(0,Math.min(1,.5+((invert?y:1-y)-.5)*contrast));
  alpha[i]=bytes[2*i+1];
 }
 function blur(values,fraction){
  const radius=spacing*fraction;
  const horizontal=smoothAxis(values,alpha,cols,rows,false,radius*(cols-1)/widthMM);
  return smoothAxis(horizontal,alpha,cols,rows,true,radius*(rows-1)/height);
 }
 const near=finish.filter?blur(ink,.32):ink,far=finish.filter?blur(near,1.15):near;
 const limits=finish.protect?photoMaskLimits(bytes,cols,rows,widthMM,height,p):null;
 const values=new Float64Array(size);
 // Above 2/3 coverage this cubic preserves midtones. Below that threshold
 // cap the curvature and renormalize so increasing darkness never reduces Z.
 const bend=Math.min(1/3,1-coverage),gain=coverage/(1-bend);
 let protectedSamples=0;
 for(let i=0;i<size;i++){
  if(!alpha[i])continue;
  const edge=Math.max(-.048,Math.min(.048,.23*(near[i]-far[i])));
  const tone=Math.max(0,Math.min(1,near[i]+edge));
  if(ink[i]===0||tone<=1e-12||finish.mode==='p2'&&tone<.095&&far[i]<.12)continue;
  const width=spacing*gain*tone*(1-bend*tone*tone);
  const z=Math.max(finish.minDepth,Math.min(depth,(width-p.tipDiameter)/slope))*alpha[i]/255;
  if(limits&&z>limits[i])protectedSamples++;
  values[i]=limits?Math.min(z,limits[i]):z;
 }
 return {values,protectedSamples};
}
