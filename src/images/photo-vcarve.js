import {createPhotoRaster} from './image-kernel.js';
import {cutterProfile,validateTaper} from '../tools/cutter.js';
import {photoGrooveGeometry,photoDepthGrid} from './photo-finish.js';

// Depth interpolation error, in mm, before the existing 0.001 mm NC rounding.
export const PHOTO_TOLERANCE=.005;
export const PHOTO_GRID_LIMIT=512;
const maxPoints=200000;
const fail=message=>{throw Error(message);};

export function photoEncode(bytes){
 let parts=[];
 for(let i=0;i<bytes.length;i+=24576)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))));
 return parts.join('');
}
export function photoDecode(text){
 const binary=atob(text),bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes;
}

export function validateImageCrop(crop,w,h){
 if(!crop||![crop.x,crop.y,crop.w,crop.h].every(Number.isSafeInteger)||crop.x<0||crop.y<0||crop.w<1||crop.h<1||crop.x+crop.w>w||crop.y+crop.h>h)fail('O recorte deve ficar dentro da imagem original.');
 return {x:crop.x,y:crop.y,w:crop.w,h:crop.h};
}
export function validatePhoto(p,withOriginal=true,available=Infinity){
 const f=p.photo;
 if(!f||!Number.isFinite(f.widthMM)||f.widthMM<.001||f.widthMM>2000||
  ![f.sourceWidth,f.sourceHeight].every(n=>Number.isSafeInteger(n)&&n>=1)||f.sourceWidth*f.sourceHeight>32000000)fail('Dimensões da foto inválidas.');
 const crop=validateImageCrop(f.crop,f.sourceWidth,f.sourceHeight),height=f.widthMM*crop.h/crop.w;
 if(height<.001||height>2000)fail('A altura da área de gravação deve ficar entre 0,001 e 2000 mm.');
 const scale=Math.min(1,PHOTO_GRID_LIMIT/Math.max(crop.w,crop.h));
 if(f.cols!==Math.max(2,Math.round(crop.w*scale))||f.rows!==Math.max(2,Math.round(crop.h*scale)))fail('Grade da foto incompatível com o recorte.');
 const bytes=f.cols*f.rows*2;
 if(typeof f.pixels!=='string'||f.pixels.length!==4*Math.ceil(bytes/3))fail('Amostras da foto inválidas.');
 if(withOriginal&&photoDecode(f.pixels).length!==bytes)fail('Amostras da foto inválidas.');
 if(withOriginal&&(typeof f.original!=='string'||!f.original.length||f.original.length>4*Math.ceil(25*1024*1024/3)||f.original.length%4||/[^A-Za-z0-9+/=]/.test(f.original)||typeof f.name!=='string'||!f.name.length||f.name.length>255))fail('Imagem original ausente ou inválida.');
 if(!Number.isFinite(f.angle)||Math.abs(f.angle)>360||!Number.isFinite(f.spacing)||f.spacing<.01||f.spacing>2000||!Number.isFinite(f.contrast)||f.contrast<.1||f.contrast>4||typeof f.invert!=='boolean')fail('Confira ângulo, espaçamento e contraste.');
 if(p.tool!=='vbit')fail('Selecione uma fresa em V.');validateTaper(p);
 const profile=cutterProfile(p);
 if(!Number.isFinite(p.depth)||p.depth<.001||p.depth>(f.finish?2000:Math.min(p.flute,profile.coneHeight))+1e-9)fail('A profundidade máxima deve respeitar o corte útil e o diâmetro máximo do V.');
 return {profile,height,geometry:photoGrooveGeometry(p,available)};
}

// The original is retained for editing. Only the luminance/alpha grid is sampled by CAM.
export function photoPaths(p,available=Infinity){return buildPhoto(p,available,null);}
function buildPhoto(p,available,rounding){
 const {profile,height,geometry}=validatePhoto(p,false,available),f=p.photo,w=f.widthMM,h=height,nx=f.cols,ny=f.rows;
 const bytes=photoDecode(f.pixels),{spacing,depth}=geometry;
 if(bytes.length!==nx*ny*2)fail('Amostras da foto inválidas.');
 const rim=f.finish?(f.finish.tipError+geometry.slope*f.finish.zError)/2:0;
 const r=profile.radiusAtHeight(depth)+.0015+rim,hw=w/2-r,hh=h/2-r;
 if(hw<=0||hh<=0)fail('O sulco não cabe na área de gravação.');
 const rad=f.angle*Math.PI/180,dx=Math.cos(rad),dy=Math.sin(rad);
 const reach=Math.abs(dy)*hw+Math.abs(dx)*hh,half=Math.floor(reach/spacing);
 if(2*half+1>5000)fail('Mais de 5000 linhas. Aumente o espaçamento ou reduza a área.');
 const native=createPhotoRaster(p,bytes,height,geometry);
 if(native){
  const plan=native.scan(r,dx,dy,half,PHOTO_TOLERANCE,rounding);
  if(plan===-1)fail('O percurso excede 200 mil pontos. Reduza a área ou aumente o espaçamento.');
  if(plan===-2)fail('A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.');
  const {paths,points,peak}=plan;
  return {paths,points,width:w,height:h,geometry,protectedSamples:native.protectedSamples,maxWidth:peak?2*profile.radiusAtHeight(peak):0};
 }
 const {values,protectedSamples}=f.finish?photoDepthGrid(p,bytes,height,geometry):{values:new Float64Array(nx*ny),protectedSamples:0};
 if(!f.finish)for(let i=0;i<values.length;i++){
  const tone=Math.max(0,Math.min(1,.5+(bytes[2*i]/255-.5)*f.contrast));
  values[i]=p.depth*(f.invert?tone:1-tone)*bytes[2*i+1]/255;
 }
 // Pixels with zero engraving form a mask. Splitting at their half-cell
 // boundaries preserves even an isolated transparent or unengraved pixel.
 const hasMask=values.includes(0);
 const masked=(x,y)=>values[Math.round((1-y/h)*(ny-1))*nx+Math.round(x*(nx-1)/w)]===0;
 const at=(x,y)=>{
  const u=Math.max(0,Math.min(nx-1,x*(nx-1)/w)),v=Math.max(0,Math.min(ny-1,(1-y/h)*(ny-1)));
  const i=Math.min(nx-2,Math.floor(u)),j=Math.min(ny-2,Math.floor(v)),a=u-i,b=v-j,k=j*nx+i;
  return (1-b)*((1-a)*values[k]+a*values[k+1])+b*((1-a)*values[k+nx]+a*values[k+nx+1]);
 };
 const paths=[];let points=0,work=0,peak=0;
 for(let k=-half;k<=half;k++){
  const x=w/2-dy*k*spacing,y=h/2+dx*k*spacing;
  let lo=-Infinity,hi=Infinity;
  for(const [c,d,max] of [[x,dx,w],[y,dy,h]]){
   if(Math.abs(d)<1e-12){if(c<r-1e-9||c>max-r+1e-9)hi=-Infinity;continue;}
   const a=(r-c)/d,b=(max-r-c)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  if(hi-lo<.001)continue;
  const knots=[lo,hi];
  for(const [c,d,size,n] of [[x,dx,w,nx],[y,dy,h,ny]]){
   if(Math.abs(d)<1e-12)continue;
   for(let j=1;j<n-1;j++){const t=(j*size/(n-1)-c)/d;if(t>lo&&t<hi)knots.push(t);}
   if(hasMask)for(let j=.5;j<n-1;j++){const t=(j*size/(n-1)-c)/d;if(t>lo&&t<hi)knots.push(t);}
  }
  knots.sort((a,b)=>a-b);
  if(k%2)knots.reverse();
  let row=[],anchor=null,last=null,minSlope=-Infinity,maxSlope=Infinity;
  function finish(){
   if(last&&anchor!==last)row.push(last.point);
   if(row.length>1){paths.push(row);points+=row.length;if(points>maxPoints)fail('O percurso excede 200 mil pontos. Reduza a área ou aumente o espaçamento.');}
   row=[];anchor=last=null;minSlope=-Infinity;maxSlope=Infinity;
  }
  const value=t=>at(x+dx*t,y+dy*t);
  function append(t,z){
   const sample={t,z,point:[x+dx*t,y+dy*t,-z]};peak=Math.max(peak,z);
   if(!anchor){anchor=last=sample;row.push(sample.point);return;}
   // Half the error budget bounds interpolation inside a cell. The other
   // half bounds the chord at every discarded vertex along this scanline.
   let distance=Math.abs(t-anchor.t),slope=(z-anchor.z)/distance;
   if(slope<minSlope||slope>maxSlope){
    row.push(last.point);anchor=last;distance=Math.abs(t-anchor.t);slope=(z-anchor.z)/distance;
    minSlope=-Infinity;maxSlope=Infinity;
   }
   const delta=PHOTO_TOLERANCE/(2*distance);
   minSlope=Math.max(minSlope,slope-delta);maxSlope=Math.min(maxSlope,slope+delta);last=sample;
  }
  function interval(a,b,za,zb){
   if(++work>1500000)fail('A área excede o limite de cálculo. Reduza a área ou aumente o espaçamento.');
   const m=(a+b)/2;
   if(hasMask&&masked(x+dx*m,y+dy*m)){finish();return;}
   const zm=value(m);
   // Within one pixel cell depth is quadratic along a straight line. Its
   // greatest departure from the endpoint chord occurs at the midpoint.
   if(Math.abs(zm-(za+zb)/2)>PHOTO_TOLERANCE/2||(za===0&&zb===0&&zm>.0005)){
    interval(a,m,za,zm);interval(m,b,zm,zb);return;
   }
   if(Math.max(za,zm,zb)<.0005){finish();return;}
   if(!anchor)append(a,za);
   append(b,zb);
  }
  for(let j=1;j<knots.length;j++)if(Math.abs(knots[j]-knots[j-1])>1e-10)interval(knots[j-1],knots[j],value(knots[j-1]),value(knots[j]));
  finish();
 }
 const plan={paths,points,width:w,height:h,geometry,protectedSamples,maxWidth:peak?2*profile.radiusAtHeight(peak):0};
 return rounding?roundPhoto(plan,profile,rounding.top,rounding.zero):plan;
}

// Apply the postprocessor's Z precision before displaying or simulating a groove.
export function photoMachiningPaths(p,stockTop=0,workZero=0,available=Infinity){
 return buildPhoto(p,available,{top:stockTop,zero:workZero});
}
function roundPhoto(plan,profile,stockTop,workZero){
 let peak=0,points=0;
 plan.paths=plan.paths.filter(row=>{
  let cut=false;
  for(const point of row){
   point[2]=workZero+Math.ceil((stockTop+point[2]-workZero)*1000-1e-8)/1000;
   if(point[2]<stockTop-1e-10){peak=Math.max(peak,stockTop-point[2]);cut=true;}
  }
  if(cut)points+=row.length;return cut;
 });
 return {...plan,points,maxWidth:peak?2*profile.radiusAtHeight(peak):0};
}
export function photoBlock(w,h,thickness){
 const bottom=-thickness,a=[0,0,0],b=[w,0,0],c=[w,h,0],d=[0,h,0];
 const base=q=>[q[0],q[1],bottom],triangles=[[...a,...b,...c],[...a,...c,...d],[...base(a),...base(c),...base(b)],[...base(a),...base(d),...base(c)]];
 for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]])triangles.push([...base(u),...base(v),...v],[...base(u),...v,...u]);
 return {size:[w,h,thickness],triangles};
}
