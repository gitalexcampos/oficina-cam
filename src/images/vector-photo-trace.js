import {meanRasterBand} from './vector-preparation.js';
import {simplifyRasterStroke} from './raster-centerline.js';

// Photo edges are intensity transitions, not the medial axes of filled ink.
// Keep detector parameters in pixels until we emit a native metric drawing.
const profiles={
 light:{blur:1.9,minRun:15,threshold:4.8,weak:.40,contrast:.93,error:.65},
 balanced:{blur:1.45,minRun:10,threshold:4.6,weak:.38,contrast:.83,error:.55},
 detail:{blur:1.05,minRun:6,threshold:4.2,weak:.38,contrast:.80,error:.48}
};
const dense=()=>Error('Hachura muito densa. Aumente o espaçamento ou reduza as dimensões.');
const invalid=()=>Error('Confira as dimensões e os parâmetros do traçado da foto.');

function sample(values,w,h,x,y){
 x=Math.max(0,Math.min(w-1,x));y=Math.max(0,Math.min(h-1,y));
 const x0=Math.min(Math.floor(x),w-2),y0=Math.min(Math.floor(y),h-2);
 const a=y0*w+x0,b=a+w,u=x-x0,v=y-y0;
 return (1-v)*(values[a]*(1-u)+values[a+1]*u)+v*(values[b]*(1-u)+values[b+1]*u);
}

function blurred(input,w,h,sigma){
 const radius=Math.ceil(3*sigma),k=new Float64Array(2*radius+1);
 let sum=0;
 for(let i=-radius;i<=radius;i++)sum+=k[i+radius]=Math.exp(-.5*(i/sigma)**2);
 const temp=new Float32Array(input.length),out=new Float32Array(input.length);
 function convolve(src,dst,start,size,stride){
  for(let i=0;i<size;i++){
   let acc=0;
   for(let j=-radius;j<=radius;j++)acc+=k[j+radius]*src[start+Math.min(size-1,Math.max(0,i+j))*stride];
   dst[start+i*stride]=acc/sum;
  }
 }
 for(let y=0;y<h;y++)convolve(input,temp,y*w,w,1);
 for(let x=0;x<w;x++)convolve(temp,out,x,h,w);
 return out;
}

function maxima(input,w,h,profile,signal){
 const {blur,threshold,weak,contrast}=profile,n=input.length;
 const img=blurred(input,w,h,blur),mag=new Float32Array(n);
 const integral=new Float64Array((w+1)*(h+1)),radius=Math.max(6,Math.round(7*blur));
 for(let y=0;y<h;y++){
  let row=0;
  for(let i=y*w,x=0;x<w;x++,i++){
   if(x&&y&&x<w-1&&y<h-1)mag[i]=Math.hypot(img[i+1]-img[i-1],img[i+w]-img[i-w])*.5;
   row+=mag[i];integral[(y+1)*(w+1)+x+1]=integral[y*(w+1)+x+1]+row;
  }
 }
 const score=new Float32Array(n),px=new Float32Array(n),py=new Float32Array(n);
 const active=new Uint8Array(n),queue=new Int32Array(n);
 let count=0;
 for(let y=2;y<h-2;y++){
  signal?.throwIfAborted();
  const top=Math.max(0,y-radius)*(w+1),bottom=Math.min(h,y+radius+1)*(w+1);
  for(let x=2;x<w-2;x++){
   const i=y*w+x,m=mag[i];if(m<weak*threshold)continue;
   const nx=(img[i+1]-img[i-1])/(2*m),ny=(img[i+w]-img[i-w])/(2*m);
   const left=sample(mag,w,h,x-nx,y-ny),right=sample(mag,w,h,x+nx,y+ny);
   if(m<=left||m<right)continue;
   const x0=Math.max(0,x-radius),x1=Math.min(w,x+radius+1);
   const mean=(integral[bottom+x1]-integral[bottom+x0]-integral[top+x1]+integral[top+x0])*(w+1)/((x1-x0)*(bottom-top));
   const strength=m/(threshold+contrast*mean);
   if(strength<weak)continue;
   // Quadratic peak interpolation across the edge normal.
   const curvature=2*m-left-right,shift=curvature>1e-8?(right-left)*.5/curvature:0;
   px[i]=x+.5+shift*nx;py[i]=y+.5+shift*ny;score[i]=strength;
   if(strength>=1){active[i]=1;queue[count++]=i;}
  }
 }
 const offsets=[1,1+w,w,w-1,-1,-1-w,-w,1-w];
 // Hysteresis follows weaker maxima only if they touch a strong component.
 for(let j=0;j<count;j++)for(const d of offsets){
  const q=Number(queue[j]+d);
  if(q<0||q>=n)continue;
  if(!active[q]&&score[q]){active[q]=1;queue[count++]=q;}
 }
 const links=new Uint8Array(n);
 for(let j=0;j<count;j++){
  const i=queue[j];
  for(let k=0;k<8;k++){
   if(!active[i+offsets[k]])continue;
   if(k%2&&(active[i+offsets[k-1]]||active[i+offsets[(k+1)%8]]))continue;
   links[i]|=1<<k;
  }
 }
 return {px,py,score,links,offsets};
}

function fitStroke(points,error){
 const line=points.map(([x,y],i)=>i&&i+1<points.length?
  [.5*x+.25*(points[i-1][0]+points[i+1][0]),.5*y+.25*(points[i-1][1]+points[i+1][1])]:[x,y]);
 return simplifyRasterStroke(line,error,{remaining:100*line.length,keepOriginal:true});
}

function traceEdges(input,w,h,profile,emit,signal){
 const {px,py,score,links,offsets}=maxima(input,w,h,profile,signal);
 const turn=offsets.map((_,k)=>Math.cos(k*Math.PI/4));
 let discarded=0;
 function follow(start){
  let i=start,previous=-1,length=0;
  const points=[[px[i],py[i]]];
  do{
   let best=-Infinity,next=-1;
   for(let k=0;k<8;k++)if(links[i]&(1<<k)){
    const weight=(previous<0?0:turn[(k-previous+8)%8])+.08*Math.min(3,score[i+offsets[k]]);
    if(weight>best){next=k;best=weight;}
   }
   if(best<-.2)break;
   const current=Number(i),neighbor=Number(current+offsets[next]);
   if(!Number.isInteger(neighbor)||neighbor<0||neighbor>=links.length)throw Error('Confira o perfil, o corte e a limpeza da foto.');
   links[current]&=~(1<<next);
   links[neighbor]&=~(1<<((next+4)%8));
   i=neighbor;
   previous=next;length+=next%2?Math.SQRT2:1;
   points.push([px[i],py[i]]);
   if(points.length>150000)throw Error('O vetor excede o limite de segmentos.');
  }while(i!==start&&links[i]);
  if(length<profile.minRun||points.length<3){discarded++;return;}
  const fitted=fitStroke(points,profile.error);
  if(i===start&&fitted.length<4){discarded++;return;}
  emit(fitted,i===start);
 }
 // Start with endpoints, then exhaust remaining edges, including loops.
 for(let i=0;i<links.length;i++)if(links[i]&&!(links[i]&(links[i]-1)))follow(i);
 for(let i=0;i<links.length;i++)while(links[i])follow(i);
 return discarded;
}

// Each line has a different tonal threshold. Only the occupied length changes,
// never the Z depth. Work in millimetres and flip Y once at the drawing boundary.
function hatch(tones,alpha,w,h,width,height,{spacing,angle,ratio,minLength},emit,signal){
 const theta=(angle%360)*Math.PI/180,dx=Math.cos(theta),dy=-Math.sin(theta);
 const extent=(Math.abs(dy)*width+Math.abs(dx)*height)/2;
 const limit=Math.ceil(extent/spacing),hasHoles=alpha.includes(0);
 const maxStep=Math.min(spacing/2,.18);
 let budget=12000000,discarded=0;
 if(2*limit+1>100000||width*height/(spacing*maxStep)>budget)throw dense();
 const blurred=meanRasterBand(tones,w,h,Math.max(1,Math.round(3*Math.max(w,h)/600)),2);
 const density=Float32Array.from(tones,(t,i)=>Math.min(1,Math.max(0,(255-t-.23*(t-blurred[i]))/(255*ratio)))*alpha[i]/255);
 const rank=[0,4,2,6,1,5,3,7];
 for(let line=-limit;line<=limit;line++){
  signal?.throwIfAborted();
  const x=width/2-dy*line*spacing,y=height/2+dx*line*spacing;
  let start=-Infinity,end=Infinity;
  for(const [o,d,size] of [[x,dx,width],[y,dy,height]]){
   if(Math.abs(d)<1e-12){if(o<0||o>size)end=-Infinity;continue;}
   const a=-o/d,b=(size-o)/d;
   start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  }
  if(end<=start)continue;
  const steps=Math.ceil((end-start)/maxStep),step=(end-start)/steps;
  if((budget-=steps+1)<0)throw dense();
  // Scanning backwards on alternating rows also reverses interval order.
  const reverse=line%2!==0,cut=(rank[line&7]+.5)/8;
  const point=t=>{
   const s=reverse?end-t:start+t;
   return [Math.max(0,Math.min(width,x+s*dx)),Math.max(0,Math.min(height,y+s*dy))];
  };
  let previous=null,from=null,to=null;
  function interval(a,b){
   if(b-a>=minLength&&b>a)emit([point(a),point(b)],false);
   else discarded++;
  }
  function flush(){
   if(from===null)return;
   if(!hasHoles||to-from<minLength)interval(from,to);
   else{
    // Clip the merged stroke against every crossed pixel cell. Sampling
    // density alone can miss tiny transparent corners on diagonal lines.
    const [ax,ay]=point(from),[bx,by]=point(to),cuts=[0,1];
    for(const [p,q] of [[ax*w/width,bx*w/width],[ay*h/height,by*h/height]]){
     for(let k=Math.floor(Math.min(p,q))+1;k<Math.max(p,q);k++)cuts.push((k-p)/(q-p));
    }
    if((budget-=cuts.length)<0)throw dense();
    cuts.sort((p,q)=>p-q);
    let begin=null;
    for(let j=1;j<cuts.length;j++){
     if(cuts[j]<=cuts[j-1])continue;
     const a=from+cuts[j-1]*(to-from),b=from+cuts[j]*(to-from);
     const [u,v]=point((a+b)/2);
     if(alpha[Math.min(h-1,Math.floor(v*h/height))*w+Math.min(w-1,Math.floor(u*w/width))]){
      begin??=a;
     }else if(begin!==null){interval(begin,a);begin=null;}
    }
    if(begin!==null)interval(begin,to);
   }
   from=to=null;
  }
  for(let i=0;i<=steps;i++){
   const t=step*i,[u,v]=point(t),cx=u*w/width,cy=v*h/height;
   const value=sample(density,w,h,cx-.5,cy-.5)-cut;
   if(value>=0){
    if(previous===null||previous<0){
     const entrance=previous===null?t:t-step*value/(value-previous);
     if(from!==null&&entrance-to>=.85*spacing)flush();
     if(from===null)from=entrance;
    }
    to=t;
   }else if(previous!==null&&previous>=0)to=t-step*value/(value-previous);
   previous=value;
  }
  flush();
 }
 return discarded;
}

export function photoTrace(raster,widthMM,heightMM,{method='balanced',spacing=.42,invert=false,angle=27,ratio=.85,minLength=.72,signal}={}){
 signal?.throwIfAborted();
 const {width:w,height:h,tones,alpha}=raster??{},isHatch=method==='hatch';
 if(![w,h].every(n=>Number.isInteger(n)&&n>=6&&n<=768))throw Error('Use uma imagem com pelo menos 6 pixels por lado e grade máxima de 768 pixels.');
 if(tones?.length!==w*h||alpha?.length!==w*h)throw Error('Pixels da imagem inválidos.');
 if(![widthMM,heightMM].every(v=>Number.isFinite(v)&&v>=.001&&v<=2000)||typeof invert!=='boolean'||
    !isHatch&&!Object.hasOwn(profiles,method)||isHatch&&(![spacing,angle,ratio,minLength].every(Number.isFinite)||spacing<=0||ratio<=0||minLength<0))throw invalid();
 const values=new Float32Array(w*h);
 for(let i=0;i<values.length;i++){
  const a=alpha[i],gray=tones[i];
  if(!Number.isFinite(a)||a<0||a>255||!Number.isFinite(gray)||gray<0||gray>255)throw Error('Pixels da imagem inválidos.');
  const t=invert?255-gray:gray;
  values[i]=isHatch&&a?t:255-(255-t)*a/255;
 }
 const segments=[],vectorPaths=[];
 let length=0;
 const place=isHatch?p=>[p[0],heightMM-p[1]]:p=>[p[0]*widthMM/w,(h-p[1])*heightMM/h];
 function emit(points,closed){
  const first=segments.length;let a=place(points[0]);
  for(let i=1;i<points.length;i++){
   const b=place(points[i]),d=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(!d)continue;
   if(segments.length>=40000)throw Error('O vetor excede o limite de segmentos.');
   segments.push({a,b});length+=d;a=b;
  }
  const count=segments.length-first;
  if(closed&&count<3)throw invalid();
  if(count)vectorPaths.push({first,count,closed,group:first,rule:'none'});
 }
 const discarded=isHatch?hatch(values,alpha,w,h,widthMM,heightMM,{spacing,angle,ratio,minLength},emit,signal):
  traceEdges(values,w,h,profiles[method],emit,signal);
 if(!segments.length)throw Error('Nenhum traço encontrado. Ajuste a imagem ou o nível de detalhe.');
 return {parsed:{sourceFormat:'bitmap',unit:'mm',segments,vectorPaths},length,entries:vectorPaths.length,discarded};
}
