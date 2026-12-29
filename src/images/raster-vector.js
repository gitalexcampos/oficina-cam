// Marching squares on pixel centres, padded with transparent background.
// Four-connected foreground keeps diagonal components and their contours separate.
const tooComplex=()=>Error('O vetor excede o limite de segmentos.');
export function circular(points,pixel){
 const n=points.length;if(n<32)return null;
 const mean=points.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
 let xx=0,xy=0,yy=0,ux=0,uy=0;
 for(const p of points){const x=p[0]-mean[0],y=p[1]-mean[1],d=x*x+y*y;xx+=x*x;xy+=x*y;yy+=y*y;ux+=x*d/2;uy+=y*d/2;}
 const det=xx*yy-xy*xy;if(det<=0)return null;
 const c=[mean[0]+(ux*yy-uy*xy)/det,mean[1]+(uy*xx-ux*xy)/det];
 const radius=p=>Math.hypot(p[0]-c[0],p[1]-c[1]),r=points.reduce((s,p)=>s+radius(p)/n,0);
 if(r<10*pixel)return null;
 let turn=0;
 for(let i=0;i<n;i++){
  const a=points[i],b=points[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
  const t=len?Math.min(1,Math.max(0,((c[0]-a[0])*dx+(c[1]-a[1])*dy)/len)):0;
  if(Math.abs(radius(a)-r)>.25*pixel||Math.abs(radius([a[0]+dx*t,a[1]+dy*t])-r)>.25*pixel)return null;
  const cross=(a[0]-c[0])*(b[1]-c[1])-(a[1]-c[1])*(b[0]-c[0]);
  if(!cross||turn&&Math.sign(cross)!==turn)return null;turn=Math.sign(cross);
 }
 const a=[c[0]+r,c[1]];return {a,b:a,c,r,t:0,s:turn*2*Math.PI,full:true};
}
export function rasterInkMask(raster,widthMM,heightMM,{threshold,invert,minArea}){
 if(!Number.isInteger(threshold)||threshold<1||threshold>254||typeof invert!=='boolean'||!Number.isFinite(minArea)||minArea<0||![widthMM,heightMM].every(v=>v>0&&v<=2000))throw Error('Confira o limiar, o tamanho e a área mínima.');
 const {width:w,height:h,tones,alpha}=raster,pitchX=widthMM/w,pitchY=heightMM/h,level=threshold+.25;
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h!==tones.length||w*h!==alpha.length)
  throw Error('Confira o limiar, o tamanho e a área mínima.');
 const field=new Float32Array(w*h),visited=new Uint8Array(w*h);
 for(let i=0;i<field.length;i++)field[i]=(invert?tones[i]:255-tones[i])*alpha[i]/255;
 let removed=0;
 const removedPixels=new Uint8Array(w*h);
 if(minArea>0){
  const queue=new Int32Array(w*h);
  for(let i=0;i<field.length;i++){
   if(visited[i]||field[i]<level)continue;
   let end=1;queue[0]=i;visited[i]=1;
   for(let j=0;j<end;j++){
    const k=queue[j],x=k%w;
    for(const neighbor of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){
     const index=Number(neighbor);
     if(index<0||index>=field.length||visited[index]||!(field[index]>=level))continue;
     visited[index]=1;
     queue[end++]=index;
    }
   }
   if(end*pitchX*pitchY<minArea){removed++;for(let j=0;j<end;j++){field[queue[j]]=0;removedPixels[queue[j]]=1;}}
  }
 }
 return {w,h,pitchX,pitchY,field,level,removed,removedPixels};
}

export function vectorizeRaster(raster,widthMM,heightMM,options){
 return outlineInkMask(rasterInkMask(raster,widthMM,heightMM,options));
}

export function outlineInkMask(mask){
 const {w,h,pitchX,pitchY,field,level,removed}=mask;
 const at=(x,y)=>x>=0&&x<w&&y>=0&&y<h?field[y*w+x]:0,vertices=new Map(),links=new Map();
 const id=(x,y,vertical)=>2*((y+1)*(w+2)+x+1)+vertical;
 function crossing(x,y,vertical){
  const key=id(x,y,vertical);
  if(!vertices.has(key)){
   const a=at(x,y),b=at(x+1-vertical,y+vertical),t=(level-a)/(b-a);
   vertices.set(key,[Math.max(0,Math.min(w,x+.5+(1-vertical)*t))*pitchX,Math.max(0,Math.min(h,h-y-.5-vertical*t))*pitchY]);
   if(vertices.size>120000)throw tooComplex();
  }
  return key;
 }
 function link(a,b){for(const [u,v] of [[a,b],[b,a]]){if(!links.has(u))links.set(u,[]);links.get(u).push(v);}}
 for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){
  const a=at(x,y)>=level,b=at(x+1,y)>=level,c=at(x+1,y+1)>=level,d=at(x,y+1)>=level;
  if(a===b&&a===c&&a===d)continue;
  const cuts=[];if(a!==b)cuts.push(crossing(x,y,0));if(b!==c)cuts.push(crossing(x+1,y,1));if(c!==d)cuts.push(crossing(x,y+1,0));if(d!==a)cuts.push(crossing(x,y,1));
  if(cuts.length===2)link(cuts[0],cuts[1]);
  else if(a){link(cuts[3],cuts[0]);link(cuts[1],cuts[2]);}else{link(cuts[0],cuts[1]);link(cuts[2],cuts[3]);}
 }
 const segments=[],vectorPaths=[],seen=new Set();
 for(const start of links.keys()){
  if(seen.has(start))continue;
  let prev=null,key=start;const points=[];
  do{
   if(seen.has(key)||links.get(key)?.length!==2)throw Error('Contornos ambíguos na imagem. Ajuste o limiar.');
   seen.add(key);const point=vertices.get(key),last=points.at(-1);
   if(!last||Math.hypot(point[0]-last[0],point[1]-last[1])>1e-10)points.push(point);
   const [a,b]=links.get(key),next=a===prev?b:a;prev=key;key=next;
  }while(key!==start);
  if(points.length<3)continue;
  const first=segments.length,circle=circular(points,Math.min(pitchX,pitchY));
  if(circle)segments.push(circle);
  else{
   const corners=points.filter((p,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-12*pitchX*pitchY;
   });
   if(corners.length<3)continue;
   for(let i=0;i<corners.length;i++)segments.push({a:corners[i],b:corners[(i+1)%corners.length]});
  }
  if(segments.length>40000)throw tooComplex();
  vectorPaths.push({first,count:segments.length-first,closed:true,group:0,rule:'evenodd'});
 }
 if(!segments.length)throw Error('Nenhum contorno encontrado. Ajuste o limiar ou a área mínima.');
 return {sourceFormat:'bitmap',unit:'mm',skipped:{},segments,vectorPaths,removed};
}
