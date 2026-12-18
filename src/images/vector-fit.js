import {circular,outlineInkMask} from './raster-vector.js';
import {prepareDXFDrawing,dxfPaths,DXF_ARC_TOLERANCE} from '../importers/dxf.js';
import {vcarveTopology,VCARVE_EDGE_LIMIT} from '../cam/2d/vector-vcarve.js';

const limitError=()=>Error('O vetor excede o limite de segmentos.');
const ambiguous=()=>Error('Contornos ambíguos na imagem. Ajuste o limiar.');
const clamp=(n,hi=1)=>Math.max(0,Math.min(hi,n));
const d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
const det=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function error2(p,a,b){
 const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1];
 const t=clamp((u*x+v*y)/(x*x+y*y||1));
 return (u-t*x)**2+(v-t*y)**2;
}
function signedArea(points){
 // Centre on a vertex to limit cancellation for very small islands.
 let area=0;
 for(let i=2;i<points.length;i++)area+=det(points[0],points[i-1],points[i]);
 return area/2;
}

// A cell stores free ports clockwise (N,E,S,W). Saddle cells keep the two
// diagonal ink samples disconnected, just like the original bitmap importer.
function boundaries({w,h,pitchX,pitchY,field,level}){
 const stride=w+1,ports=new Uint8Array(stride*(h+1));
 const ink=(x,y)=>x<0||y<0||x>=w||y>=h?0:field[y*w+x];
 let rawCount=0,partials=0,adjusted=0;
 for(let y=0;y<=h;y++){
  let nw=false,sw=false;
  for(let x=0;x<=w;x++){
   const ne=ink(x,y-1)>=level,se=ink(x,y)>=level;
   ports[y*stride+x]=(nw!==ne?1:0)|(ne!==se?2:0)|(se!==sw?4:0)|(sw!==nw?8:0);
   nw=ne;sw=se;
  }
 }
 function position(col,row,edge,linear){
  const x=col-(edge===2?0:1),y=row-(edge===4?0:1);
  const dx=edge&5?1:0,dy=1-dx;
  const a=ink(x,y),b=ink(x+dx,y+dy);
  if(a===b)throw ambiguous();
  const t=(level-a)/(b-a);
  if(++rawCount>120000)throw limitError();
  if(a>3&&a<252||b>3&&b<252)partials++;
  // Preserve the original interpolated boundary for circle recognition.
  // Antialias compensation can push a tangent circle just outside the frame
  // or change a concentric pair into a polygon and an unrelated circle.
  const sample=[pitchX*clamp(x+.5+t*dx,w),pitchY*clamp(h-y-.5-t*dy,h)];
  if(!linear.length||d2(linear.at(-1),sample)>1e-20)linear.push(sample);
  if(level===128.25){
   // In a single antialiased transition, the amount of ink in the two
   // boundary pixels locates the edge more accurately than its midpoint.
   const before=ink(x-dx,y-dy),after=ink(x+2*dx,y+2*dy);
   const coverage=(a+b)/255;
   const estimate=a<b&&before<5&&after>250?1.5-coverage:
    a>b&&before>250&&after<5?coverage-.5:NaN;
   if(estimate>=-.005&&estimate<=1.005){
    const refined=Math.max(.001,Math.min(.999,estimate));adjusted++;
    return [pitchX*clamp(x+.5+refined*dx,w),pitchY*clamp(h-y-.5-refined*dy,h)];
   }
  }
  return sample;
 }
 const loops=[],circles=[],step=[-stride,1,stride,-1],opposite=[4,8,1,2];
 for(let start=0;start<ports.length;start++)while(ports[start]){
  const initial=ports[start]&-ports[start],points=[],linear=[];
  let cell=start,entry=initial;
  do{
   const flags=ports[cell],x=cell%stride,y=Math.floor(cell/stride);
   if(!(flags&entry))throw ambiguous();
   const p=position(x,y,entry,linear);
   if(!points.length||d2(points.at(-1),p)>1e-20)points.push(p);
   let pair=flags;
   if(flags===15){
    const firstPair=ink(x-1,y-1)>=level?9:3;
    pair=entry&firstPair?firstPair:15^firstPair;
   }
   const exit=pair^entry;
   if(!exit||(exit&(exit-1)))throw ambiguous();
   ports[cell]^=pair;
   const k=31-Math.clz32(exit);
   cell+=step[k];entry=opposite[k];
  }while(cell!==start||entry!==initial);
  if(points.length>1&&d2(points[0],points.at(-1))<=1e-20)points.pop();
  if(points.length>=3){
   loops.push(points);
   circles.push(circular(linear,Math.min(pitchX,pitchY)));
  }
 }
 if(!loops.length)throw Error('Nenhum contorno encontrado. Ajuste o limiar ou a área mínima.');
 return {loops,circles,rawCount,adjusted,binary:partials<.15*rawCount};
}

function smoothRing(points,binary){
 const n=points.length;
 if(n<15)return points;
 const inner=binary ? .235 : .145,outer=binary ? .13 : 0;
 return points.map((b,i)=>{
  const u=points[(i+n-2)%n],a=points[(i+n-1)%n],c=points[(i+1)%n],v=points[(i+2)%n];
  const bend=det(u,b,v)**2/Math.max(1e-18,d2(u,b)*d2(b,v));
  const weight=clamp(binary?(.78-bend)/.46:(.34-bend)/.28);
  return b.map((z,k)=>z+weight*(inner*(a[k]+c[k]-2*z)+outer*(u[k]+v[k]-2*z)));
 });
}

// Keep the source interval of every chord. It is also used below to bound
// displacement in both directions instead of comparing just contour areas.
function chordIndices(points,epsilon){
 const n=points.length;
 if(n<7)return null;
 let far=1,budget=100*n;
 for(let i=2;i<n;i++)if(d2(points[0],points[i])>d2(points[0],points[far]))far=i;
 const stack=[[far,n],[0,far]],kept=[];
 while(stack.length){
  const [left,right]=stack.pop(),a=points[left],b=points[right%n];
  if((budget-=right-left)<0)return null;
  let max=epsilon**2,split=0;
  for(let i=left+1;i<right;i++){
   const err=error2(points[i],a,b);
   if(err>max){max=err;split=i;}
  }
  if(split)stack.push([split,right],[left,split]);
  else kept.push(left);
 }
 return kept.length>=4&&kept.length<n?kept:null;
}
function compensate(points,indices,epsilon){
 const ends=indices.map(i=>points[i]),n=ends.length;
 const offsets=indices.map((start,i)=>{
  const a=ends[i],b=ends[(i+1)%n],end=indices[i+1]??points.length,len2=d2(a,b);
  if(end===start+1||len2<epsilon*epsilon)return [0,0];
  let lo=0,hi=0;
  for(let j=start+1;j<end;j++){
   const d=det(a,b,points[j]);lo=Math.min(lo,d);hi=Math.max(hi,d);
  }
  const scale=.48*(hi+lo)/len2;
  return [(a[1]-b[1])*scale,(b[0]-a[0])*scale];
 });
 return ends.map((p,i)=>{
  const prev=(i+n-1)%n,a=ends[prev],b=ends[(i+1)%n];
  if(det(a,p,b)**2>.22*d2(a,p)*d2(p,b))return p;
  return p.map((x,j)=>x+(offsets[prev][j]+offsets[i][j])/2);
 });
}

function preservesShape(raw,fit,indices,mask,epsilon){
 const a=signedArea(raw),b=signedArea(fit);
 if(a*b<=0||Math.abs(a-b)>.035*Math.abs(a))return false;
 const {w,h,pitchX,pitchY}=mask;
 // Allow half a pixel diagonal for edge smoothing plus RDP and its
 // chord correction, in mm. This is not a machining tolerance.
 const bound2=(.5*Math.hypot(pitchX,pitchY)+1.5*epsilon)**2;
 for(let i=0;i<fit.length;i++){
  const from=indices?.[i]??i,to=indices?(indices[i+1]??raw.length):i+1;
  const p=fit[i],q=fit[(i+1)%fit.length];
  if(!p.every(Number.isFinite)||p[0]<0||p[1]<0||p[0]>w*pitchX||p[1]>h*pitchY||d2(p,q)<=1e-20)return false;
  // Each original subchain stays in a convex capsule. Its endpoints
  // are near their matching vertices, so by continuity of projection
  // every point of the fitted chord is near the subchain as well.
  if(d2(raw[from],p)>bound2)return false;
  for(let j=from+1;j<to;j++)if(error2(raw[j],p,q)>bound2)return false;
 }
 return true;
}

const unknown=edges=>({verified:false,components:null,holes:null,islands:null,signature:null,edges});
function inspect(drawing){
 const paths=dxfPaths(drawing).filter(p=>p.kind==='closed'&&p.rule!=='none');
 const edges=paths.reduce((count,p)=>count+p.chains[0].length-1,0);
 if(!paths.length||edges>VCARVE_EDGE_LIMIT)return {topology:unknown(edges)};
 const rings=vcarveTopology(drawing);
 if(rings.length!==paths.length||rings.some(r=>r.invalid))return {rings,topology:unknown(edges)};
 const indices=new Map(rings.map((r,i)=>[r.id,i]));
 const parents=rings.map(r=>indices.get(r.parent)??-1);
 const holes=rings.filter(r=>r.level%2).length;
 const islands=rings.filter(r=>r.level>0&&r.level%2===0).length;
 return {rings,parents,topology:{verified:true,components:rings.length-holes,holes,islands,signature:parents.join(','),edges}};
}
export function vectorTopology(drawing){
 return inspect(drawing).topology;
}

function parsedRings(rings,removed){
 const segments=[],vectorPaths=[];
 for(const ring of rings){
  const first=segments.length;
  if(ring.full)segments.push(ring);
  else for(let i=0;i<ring.length;i++)segments.push({a:ring[i],b:ring[(i+1)%ring.length]});
  if(segments.length>40000)throw limitError();
  vectorPaths.push({first,count:segments.length-first,closed:true,group:0,rule:'evenodd'});
 }
 return {segments,vectorPaths,sourceFormat:'bitmap',unit:'mm',skipped:{},removed};
}
function parentIndices(loops){
 // Input boundaries from the same four-connected mask cannot intersect.
 // Determine their nesting without imposing V-Carve's tessellated edge
 // limit on the (often much denser) raw pixel crossing sequence.
 const boxes=loops.map(ring=>{
  const box={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity,area:Math.abs(signedArea(ring))};
  for(const [x,y] of ring){
   box.x0=Math.min(box.x0,x);box.x1=Math.max(box.x1,x);
   box.y0=Math.min(box.y0,y);box.y1=Math.max(box.y1,y);
  }
  return box;
 });
 let budget=8000000;
 const parents=[];
 for(const [i,loop] of loops.entries()){
  const [x,y]=loop[0];
  let parent=-1;
  for(let j=0;j<loops.length;j++){
   if(--budget<0)return null;
   const b=boxes[j];
   if(b.area<=boxes[i].area||parent!==-1&&b.area>=boxes[parent].area||x<b.x0||y<b.y0||x>b.x1||y>b.y1)continue;
   const ring=loops[j];
   if((budget-=ring.length)<0)return null;
   let odd=false,p=ring.at(-1);
   for(const q of ring){
    if((p[1]>y)!==(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0])odd=!odd;
    p=q;
   }
   if(odd)parent=j;
  }
  parents.push(parent);
 }
 return parents;
}
function reviewGeometry(parsed){
 const drawing=prepareDXFDrawing(parsed,{unit:'mm',thickness:1,name:'bitmap'});
 return {...inspect(drawing),drawing};
}
// Large outlines can still be useful in other operations. Check spacing
// with a bounded sweep, without raising the V-Carve limit or reporting a
// successful CAM topology check for geometry the engine cannot inspect.
function largeDrawingSafe(drawing,parents){
 const paths=dxfPaths(drawing),loops=paths.map(p=>p.chains[0].slice(0,-1));
 const fittedParents=parentIndices(loops);
 if(!fittedParents||parents.some((p,i)=>p!==fittedParents[i]))return false;
 const edges=[];
 for(const [ring,loop] of loops.entries()){
  const pad=paths[ring].circle?DXF_ARC_TOLERANCE:1e-8;
  for(let i=0;i<loop.length;i++){
   const a=loop[i],b=loop[(i+1)%loop.length],c=loop[(i+2)%loop.length];
   if(d2(a,b)<1e-16||Math.abs(det(a,b,c))<1e-12&&d2(a,c)<d2(a,b)+d2(b,c))return false;
   edges.push({a,b,i,ring,pad,x0:Math.min(a[0],b[0])-pad,x1:Math.max(a[0],b[0])+pad,
    y0:Math.min(a[1],b[1])-pad,y1:Math.max(a[1],b[1])+pad});
  }
 }
 edges.sort((a,b)=>a.x0-b.x0);
 let budget=6000000;
 for(let i=0;i<edges.length;i++){
  const a=edges[i];
  for(let j=i+1;j<edges.length&&edges[j].x0<=a.x1;j++){
   if(--budget<0)return false;
   const b=edges[j],apart=Math.abs(b.i-a.i);
   if(a.y1<b.y0||b.y1<a.y0||a.ring===b.ring&&(apart===1||apart===loops[a.ring].length-1))continue;
   if(det(a.a,a.b,b.a)*det(a.a,a.b,b.b)<=0&&det(b.a,b.b,a.a)*det(b.a,b.b,a.b)<=0)return false;
   const gap2=(a.pad+b.pad)**2;
   if(Math.min(error2(a.a,b.a,b.b),error2(a.b,b.a,b.b),error2(b.a,a.a,a.b),error2(b.b,a.a,a.b))<=gap2)return false;
  }
 }
 return true;
}
const unverified='Não foi possível verificar a topologia dos contornos.';
function originalResult(mask,fallback=false){
 const parsed=outlineInkMask(mask),{topology,drawing}=reviewGeometry(parsed);
 // Count exposed pixel sides rather than the entity count: a fitted circle
 // represents many raster crossings, even in the original importer.
 const {w,h,field,level}=mask;
 let rawCount=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x;
  if(field[k]>=level)rawCount+=4-(x&&field[k-1]>=level?2:0)-(y&&field[k-w]>=level?2:0);
 }
 return {parsed,drawing,topology,rawCount,adjusted:0,binary:null,epsilon:0,restored:0,fallback,
  warning:fallback?'O ajuste alteraria os contornos. Mantido o traçado original.':topology.verified?'':unverified};
}

export function fitVectorContours(mask,quality='faithful',tolerance=.035){
 const {w,h,field,level,pitchX,pitchY}=mask??{};
 if(![w,h].every(n=>Number.isSafeInteger(n)&&n>0)||field?.length!==w*h||!(level>0&&level<=255)||
  ![pitchX,pitchY,tolerance].every(n=>Number.isFinite(n)&&n>0)||!['faithful','compact','original'].includes(quality))
  throw Error('Confira a máscara e a tolerância da vetorização.');
 if(quality==='original')return originalResult(mask);
 const {loops,circles,binary,rawCount,adjusted}=boundaries(mask);
 const pixel=Math.min(pitchX,pitchY);
 const epsilon=Math.min(tolerance,pixel*(binary ? .33 : quality==='compact' ? .23 : .082));
 let restored=0;
 const rings=loops.map((raw,index)=>{
  const circle=circles[index]??circular(raw,pixel);
  if(circle&&circle.c[0]>=circle.r&&circle.c[1]>=circle.r&&circle.c[0]+circle.r<=w*pitchX&&circle.c[1]+circle.r<=h*pitchY)return circle;
  const smooth=smoothRing(raw,binary),indices=chordIndices(smooth,epsilon);
  const fit=indices?compensate(smooth,indices,epsilon):smooth;
  if(preservesShape(raw,fit,indices,mask,epsilon))return fit;
  restored++;
  return raw;
 });
 const original=()=>({...originalResult(mask,true),rawCount,binary});
 const parents=parentIndices(loops);
 if(!parents)return original();
 for(let pass=0;pass<2;pass++){
  const parsed=parsedRings(rings,mask.removed),review=reviewGeometry(parsed);
  const {topology}=review;
  if(topology.edges>VCARVE_EDGE_LIMIT&&largeDrawingSafe(review.drawing,parents))
   return {parsed,drawing:review.drawing,rawCount,binary,epsilon,adjusted,restored,fallback:false,topology,warning:unverified};
  if(!review.rings||review.rings.length!==rings.length)return original();
  const bad=[];
  for(const [i,r] of review.rings.entries()){
   if(r.invalid||review.parents&&review.parents[i]!==parents[i]||Math.sign(r.area)!==Math.sign(signedArea(loops[i])))bad.push(i);
  }
  if(!bad.length&&topology.verified)return {parsed,drawing:review.drawing,rawCount,binary,epsilon,adjusted,restored,fallback:false,topology,
   warning:restored?'Alguns contornos foram preservados para proteger detalhes.':''};
  if(pass||!bad.length)return original();
  for(const i of bad)if(rings[i]!==loops[i]){rings[i]=loops[i];restored++;}
 }
 return original();
}
