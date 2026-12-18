// Recover only the two mesh layouts written by Oficina CAM. A bounding box,
// triangle count or regular-looking top surface alone is not sufficient.
export function recoverReliefGrid(model,source){
 if(!model||model.dxf||model.cadFaceRanges||source?.solidcraft||source?.solidcraftOrigin||source?.step)return null;
 const image=source?.format==='image';
 if(!image&&source?.format!==undefined)return null;
 const {triangles,size}=model;
 if(!Array.isArray(size)||size.length!==3||!size.every(n=>Number.isFinite(n)&&n>=.001&&n<=2000))return null;
 if(!Array.isArray(triangles)||triangles.length<14||triangles.length>250000)return null;
 const [widthMM,heightMM,peak]=size;
 // The old image importer starts with the top-left cell. The editor STL
 // starts with the first segment of the back wall in reverse order.
 const pitch=triangles[0]?.[image?6:0];
 if(!Number.isFinite(pitch)||pitch<=0)return null;
 const width=Math.round(widthMM/pitch)+1;
 const height=(triangles.length+18)/(2*(width+2))-2;
 if(![width,height].every(n=>Number.isInteger(n)&&n>=2&&n<=1025))return null;
 const settings=image?source.relief:null;
 if(image&&(!settings||settings.widthMM!==widthMM||!Number.isInteger(settings.samples)||Math.max(width,height)>settings.samples))return null;
 const count=width*height,center=-1-count;
 const xs=new Float64Array(width).fill(NaN),ys=new Float64Array(height).fill(NaN);
 const top=new Float64Array(count).fill(NaN);
 // The STL writer rounds once for each coordinate and once for the overall
 // size. Adjacent triangles must still share exactly the same vertex.
 const eps=image?1e-12:1.5e-7;
 function vertex(t,k,id){
  const x=t[k],y=t[k+1],z=t[k+2];
  if(id===center)return x===widthMM/2&&y===heightMM/2&&z===-peak;
  const index=id<0?-1-id:id,col=index%width,row=Math.floor(index/width);
  if(Number.isNaN(xs[col])){
   if(!Number.isFinite(x)||Math.abs(x-widthMM*col/(width-1))>eps*widthMM)return false;
   xs[col]=x;
  }
  if(Number.isNaN(ys[row])){
   if(!Number.isFinite(y)||Math.abs(y-heightMM*(1-row/(height-1)))>eps*heightMM)return false;
   ys[row]=y;
  }
  if(x!==xs[col]||y!==ys[row])return false;
  if(id<0)return z===-peak;
  if(!Number.isFinite(z)||z<=-peak||z>0)return false;
  if(Number.isNaN(top[id]))top[id]=z;
  return z===top[id];
 }
 let cursor=0;
 function face(a,b,c){
  const t=triangles[cursor++];
  return t?.length===9&&vertex(t,0,a)&&vertex(t,3,b)&&vertex(t,6,c);
 }
 function wall(a,b){
  const lowA=-1-a,lowB=-1-b;
  if(!face(lowA,lowB,b))return false;
  return image?face(lowA,b,a)&&face(center,lowB,lowA):face(b,a,lowA)&&face(lowA,center,lowB);
 }
 const end=width-1,last=count-width;
 if(!image)for(let x=1;x<width;x++)if(!wall(x,x-1))return null;
 for(let row=0;row<last;row+=width){
  if(!image&&(!wall(row,row+width)||!wall(row+width+end,row+end)))return null;
  for(let i=row;i<row+end;i++){
   if(!face(i,i+width,i+width+1)||!face(i,i+width+1,i+1))return null;
  }
 }
 for(let i=last;i<count-1;i++)if(!wall(i,i+1))return null;
 if(image){
  for(let i=count-1;i>end;i-=width)if(!wall(i,i-width))return null;
  for(let i=end;i>0;i--)if(!wall(i,i-1))return null;
  for(let i=0;i<last;i+=width)if(!wall(i,i+width))return null;
 }
 if(cursor!==triangles.length||xs[0]!==0||xs[end]!==widthMM||ys[0]!==heightMM||ys[height-1]!==0)return null;
 let lowest=0,highest=-Infinity;
 for(const z of top){lowest=Math.min(lowest,z);highest=Math.max(highest,z);}
 if(highest!==0)return null;
 // Without image metadata the unused part of the original Z range is lost.
 // Use the actual top span, leaving an editable range even on a flat map.
 const baseMM=image?settings.baseMM:Math.min(peak+lowest,2000-.001);
 const reliefMM=image?settings.reliefMM:Math.max(.001,peak-baseMM);
 if(![baseMM,reliefMM].every(n=>Number.isFinite(n)&&n>=.001)||baseMM+reliefMM>2000||
    peak+lowest<baseMM-1e-9||peak>baseMM+reliefMM+1e-9)return null;
 const heights=Float32Array.from(top,z=>Math.max(0,Math.min(1,(z+peak-baseMM)/reliefMM)));
 return {width,height,heights,widthMM,heightMM,baseMM,reliefMM};
}
