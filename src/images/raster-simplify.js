// Edge-aware smoothing in the cropped sample grid. Alpha weights prevent invisible
// RGB values from bleeding into adjacent visible areas. The source is read-only.
export function simplifyPhotoTones(raster,{smoothing,contrast,levels,band,pivot}){
 if(!Number.isInteger(smoothing)||smoothing<0||smoothing>8||!Number.isInteger(levels)||levels<2||levels>4||
    !Number.isInteger(band)||band<0||band>=levels||!(contrast>=.25&&contrast<=4)||!(pivot>=1&&pivot<=254))
  throw Error('Confira os ajustes de simplificação.');
 const {width,height,alpha}=raster;
 let values=Float32Array.from(raster.tones),next=new Float32Array(values.length);
 const weight=Float32Array.from({length:256},(_,d)=>Math.exp(-d*d/(2*32*32)));
 for(let pass=0;pass<smoothing;pass++){
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=y*width+x,center=values[i];
   if(!alpha[i]){next[i]=center;continue;}
   let sum=0,mass=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy;
    if(xx<0||yy<0||xx>=width||yy>=height)continue;
    const j=yy*width+xx,w=(dx===0?2:1)*(dy===0?2:1)*alpha[j]*weight[Math.round(Math.abs(values[j]-center))];
    sum+=w*values[j];mass+=w;
   }
   next[i]=sum/mass;
  }
  [values,next]=[next,values];
 }
 const shades=new Uint8Array(values.length),tones=new Uint8Array(values.length);
 for(let i=0;i<values.length;i++){
  // A fixed contrast pivot and a separate tone boundary keep both controls
  // effective even when the palette contains just two colors.
  const adjusted=(values[i]-100)*contrast+100+128-pivot;
  const k=Math.min(levels-1,Math.max(0,Math.floor(adjusted*levels/256)));
  shades[i]=Math.round(k*255/(levels-1));
  tones[i]=k===band?0:255;
 }
 return {width,height,alpha,tones,shades};
}

// Exact squared Euclidean distance transform on a rectangular physical grid.
function transformLine(src,dst,n,step,sites,cuts){
 let k=0;sites[0]=0;cuts[0]=-Infinity;cuts[1]=Infinity;
 const step2=step*step;
 for(let q=1;q<n;q++){
  let cross;
  do{
   const p=sites[k];
   cross=(src[q]-src[p])/(2*step2*(q-p))+(q+p)/2;
   if(cross>cuts[k])break;
   k--;
  }while(k>=0);
  sites[++k]=q;cuts[k]=cross;cuts[k+1]=Infinity;
 }
 k=0;
 for(let q=0;q<n;q++){
  while(cuts[k+1]<q)k++;
  const d=(q-sites[k])*step;
  dst[q]=src[sites[k]]+d*d;
 }
}
function distances(values,w,h,dx,dy){
 const n=Math.max(w,h),src=new Float64Array(n),dst=new Float64Array(n),sites=new Int32Array(n),cuts=new Float64Array(n+1);
 for(let y=0;y<h;y++){
  src.set(values.subarray(y*w,(y+1)*w));
  transformLine(src,dst,w,dx,sites,cuts);values.set(dst.subarray(0,w),y*w);
 }
 for(let x=0;x<w;x++){
  for(let y=0;y<h;y++)src[y]=values[y*w+x];
  transformLine(src,dst,h,dy,sites,cuts);
  for(let y=0;y<h;y++)values[y*w+x]=dst[y];
 }
}
// Raster opening by the chosen flat tip. This overlay is advisory, never applied
// to geometry. At least one sample of radius is used to identify sub-grid detail.
export function narrowInkPixels(mask,tipDiameter){
 const {w,h,pitchX,pitchY,field,level}=mask,cols=w+2,rows=h+2;
 const radius=Math.max(Math.min(pitchX,pitchY),tipDiameter/2),r2=radius*radius;
 const far=1e12,grid=new Float64Array(cols*rows);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(field[y*w+x]>=level)grid[(y+1)*cols+x+1]=far;
 distances(grid,cols,rows,pitchX,pitchY);
 for(let i=0;i<grid.length;i++)grid[i]=grid[i]>r2?0:far;
 distances(grid,cols,rows,pitchX,pitchY);
 const narrow=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;narrow[i]=field[i]>=level&&grid[(y+1)*cols+x+1]>r2?1:0;
 }
 return narrow;
}
