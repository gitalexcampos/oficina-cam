import {nativeReliefMesh} from './image-kernel.js';

export const RELIEF_SAMPLES=[65,129,257];

export function reliefSettings(input){
 const {widthMM,reliefMM,baseMM,samples,invert}=input??{};
 if(![widthMM,reliefMM,baseMM].every(n=>Number.isFinite(n)&&n>=.001&&n<=2000)||baseMM+reliefMM>2000)
  throw Error('Informe dimensões de 0,001 a 2000 mm. A base mais o relevo deve caber em 2000 mm.');
 if(!RELIEF_SAMPLES.includes(samples)||typeof invert!=='boolean')throw Error('Opções do mapa de altura inválidas.');
 const out={widthMM,reliefMM,baseMM,samples,invert};
 if(input.method && !['depth-v2-small','heightmap'].includes(input.method))throw Error('Método de relevo inválido.');
 if(input.method==='depth-v2-small'){
  const {background,volume}=input;
  if(!Number.isFinite(background)||background<0||background>90||!Number.isFinite(volume)||volume<.25||volume>4)
   throw Error('Confira os ajustes de fundo e volume.');
  const detail=input.detail??0;
  if(!Number.isInteger(detail)||detail<0||detail>100)throw Error('O detalhe da foto deve estar entre 0 e 100%.');
  Object.assign(out,{method:input.method,background,volume,invert:false});
  if(detail)out.detail=detail;
 }
 if(input.crop){
  const {x,y,w,h}=input.crop;
  if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1)throw Error('Recorte inválido.');
  out.crop={x,y,w,h};
 }
 return out;
}

export function reliefHeightMM(settings,aspect){
 const height=settings.widthMM*aspect;
 if(!Number.isFinite(height)||height<.001||height>2000)throw Error('Ajuste a largura para manter a altura da imagem entre 0,001 e 2000 mm.');
 return height;
}

export function reliefFraction(raster,i,invert){
 return (invert?255-raster.tones[i]:raster.tones[i])*raster.alpha[i]/65025;
}

export function reliefMesh(raster,aspect,options){
 const settings=reliefSettings(options),{widthMM,baseMM,reliefMM,invert,samples}=settings;
 const heightMM=reliefHeightMM(settings,aspect),{width:nx,height:ny}=raster;
 if(![nx,ny].every(n=>Number.isInteger(n)&&n>=2&&n<=samples)||raster.tones.length!==nx*ny||raster.alpha.length!==nx*ny)
  throw Error('A grade do relevo é inválida.');
 const native=nativeReliefMesh(raster,widthMM,heightMM,reliefMM,baseMM,invert);
 if(native)return native;
 const vertices=[],triangles=[];
 let peak=0;
 for(let row=0;row<ny;row++)for(let col=0;col<nx;col++){
  const z=baseMM+reliefMM*reliefFraction(raster,row*nx+col,invert);
  vertices.push([widthMM*col/(nx-1),heightMM*(1-row/(ny-1)),z]);
  peak=Math.max(peak,z);
 }
 // CAM models use Z=0 at their highest point. The base retains its physical thickness.
 for(const point of vertices)point[2]-=peak;
 const tri=(a,b,c)=>triangles.push([...a,...b,...c]);
 for(let row=0;row<ny-1;row++)for(let col=0;col<nx-1;col++){
  const i=row*nx+col,tl=vertices[i],tr=vertices[i+1],bl=vertices[i+nx],br=vertices[i+nx+1];
  tri(tl,bl,br);tri(tl,br,tr);
 }
 // Counterclockwise perimeter, shared by the side walls and the bottom fan.
 const boundary=[];
 for(let col=0;col<nx;col++)boundary.push(vertices[(ny-1)*nx+col]);
 for(let row=ny-2;row>=0;row--)boundary.push(vertices[row*nx+nx-1]);
 for(let col=nx-2;col>=0;col--)boundary.push(vertices[col]);
 for(let row=1;row<ny-1;row++)boundary.push(vertices[row*nx]);
 const center=[widthMM/2,heightMM/2,-peak];
 for(let i=0;i<boundary.length;i++){
  const a=boundary[i],b=boundary[(i+1)%boundary.length],lowA=[a[0],a[1],-peak],lowB=[b[0],b[1],-peak];
  tri(lowA,lowB,b);tri(lowA,b,a);tri(center,lowB,lowA);
 }
 return {size:[widthMM,heightMM,peak],triangles};
}
