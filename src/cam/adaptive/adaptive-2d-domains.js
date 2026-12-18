import {splitPlanarBoundaries} from '../../geometry/planar-kernel.js';
import {createCavityGeometry,createClosedContourGeometry} from '../3d/cavity.js';
import {closedProfileSeed,profileSilhouetteLoops} from '../2d/profile-2d.js';
import {createSelectionGeometry} from '../../geometry/selection-geometry.js';
import {stockMargins} from '../../geometry/stock.js';

function signedArea(loop){
 const [x,y]=loop[0];
 return loop.reduce((area,a,i)=>{
  const b=loop[(i+1)%loop.length];
  return area+(a[0]-x)*(b[1]-y)-(b[0]-x)*(a[1]-y);
 },0)/2;
}

function contains(loop,[x,y]){
 let inside=false;
 for(let i=0,j=loop.length-1;i<loop.length;j=i++){
  const [ax,ay]=loop[i],[bx,by]=loop[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
 }
 return inside;
}

function trimTangentCorners(loop,epsilon){
 const once=new Set(),repeated=new Set();
 for(const point of loop){
  if(once.has(point))repeated.add(point);
  once.add(point);
 }
 if(!repeated.size)return loop;
 return loop.flatMap((point,i)=>{
  if(!repeated.has(point))return [point];
  const a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length];
  const ax=a[0]-point[0],ay=a[1]-point[1],bx=b[0]-point[0],by=b[1]-point[1];
  if(ay*bx-ax*by<=0)return [point];
  // Clip only convex turns into the machinable region. At a tangent contact,
  // this removes the zero-width corner without opening a path into the part.
  const first=Math.min(.125,16*epsilon/Math.hypot(ax,ay));
  const second=Math.min(.125,16*epsilon/Math.hypot(bx,by));
  return [[point[0]+ax*first,point[1]+ay*first],[point[0]+bx*second,point[1]+by*second]];
 });
}

function closedBoundaries(segments,epsilon){
 const buckets=new Map(),vertices=[],directed=new Map();
 const vertex=point=>{
  const [x,y]=point.map(value=>Math.floor(value/epsilon));
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   for(const v of buckets.get((x+dx)+','+(y+dy))??[]){
    if(Math.hypot(point[0]-v.point[0],point[1]-v.point[1])<=epsilon)return v;
   }
  }
  const key=x+','+y,v={key:vertices.length,point,incoming:[],outgoing:[]};
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(v);
  vertices.push(v);
  return v;
 };
 for(const [a,b] of segments){
  const start=vertex(a),end=vertex(b);
  if(start===end)continue;
  const key=start.key+'>'+end.key,reverse=end.key+'>'+start.key;
  if(!directed.delete(reverse))directed.set(key,{start,end,active:true});
 }
 for(const edge of directed.values()){
  edge.start.outgoing.push(edge);
  edge.end.incoming.push(edge);
 }
 // The projected union can expose dangling floating-point seams. Remove
 // edges that cannot belong to a closed boundary before tracing its rings.
 const queue=vertices.slice();
 for(let i=0;i<queue.length;i++){
  const v=queue[i];
  if(v.incoming.some(edge=>edge.active)&&v.outgoing.some(edge=>edge.active))continue;
  for(const edge of [...v.incoming,...v.outgoing]){
   if(!edge.active)continue;
   edge.active=false;
   queue.push(edge.start===v?edge.end:edge.start);
  }
 }
 const loops=[];
 for(const first of directed.values()){
  if(!first.active)continue;
  const loop=[];
  let edge=first;
  while(edge){
   loop.push(edge.start.point);
   edge.active=false;
   if(edge.end===first.start)break;
   const origin=edge.start.point,point=edge.end.point,dx=point[0]-origin[0],dy=point[1]-origin[1];
   const turn=next=>{
    const nextDx=next.end.point[0]-point[0],nextDy=next.end.point[1]-point[1];
    return Math.atan2(dx*nextDy-dy*nextDx,dx*nextDx+dy*nextDy);
   };
   edge=edge.end.outgoing.filter(next=>next.active).sort((a,b)=>turn(b)-turn(a))[0];
  }
  if(!edge)throw Error('A seleção contém uma cadeia aberta ou ambígua. Selecione novamente.');
  const ring=trimTangentCorners(loop,epsilon),area=signedArea(ring);
  if(ring.length>=3&&Math.abs(area)>epsilon*epsilon)loops.push({loop:ring,area});
 }
 return loops;
}

function groupBoundaries(loops){
 const domains=loops.filter(ring=>ring.area>0).sort((a,b)=>a.area-b.area)
  .map(({loop})=>({outer:loop,islands:[]}));
 for(const {loop,area} of loops){
  if(area>=0)continue;
  const domain=domains.find(({outer})=>contains(outer,loop[0]));
  if(!domain)throw Error('Não foi possível identificar o contorno externo da ilha selecionada.');
  domain.islands.push(loop);
 }
 return domains;
}

function stockGeometry(model,p){
 const [mx,my]=stockMargins(p),[w,d]=model.size;
 const corners=[[-mx,-my],[w+mx,-my],[w+mx,d+my],[-mx,d+my]];
 const query=(x,y)=>({distance:Math.min(x+mx,w+mx-x,y+my,d+my-y)});
 return {boundarySegments:segmentsForLoop(corners),query,segmentClearance(a,b){
  return Math.min(query(...a).distance,query(...b).distance);
 }};
}

function segmentsForLoop(loop){return loop.map((a,i)=>[a,loop[(i+1)%loop.length]]);}

function filledSilhouetteGeometry(model,p){
 const loops=profileSilhouetteLoops(model,p);
 const batch={},regions=loops.map(loop=>createClosedContourGeometry(loop.slice(0,-1),closedProfileSeed(loop),false,batch));
 return {boundarySegments:loops.flatMap(loop=>segmentsForLoop(loop.slice(0,-1))),query(x,y){
  let distance=-Infinity;
  for(const region of regions)distance=Math.max(distance,region.query(x,y).distance);
  return {distance};
 }};
}

function segmentRecord([a,b]){
 return {a,b,min:[Math.min(a[0],b[0]),Math.min(a[1],b[1])],
  max:[Math.max(a[0],b[0]),Math.max(a[1],b[1])],cuts:[0,1]};
}

function boundaryIndex(records){
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 for(const record of records)for(let axis=0;axis<2;axis++){
  min[axis]=Math.min(min[axis],record.min[axis]);
  max[axis]=Math.max(max[axis],record.max[axis]);
 }
 if(records.length<=12)return {min,max,records};
 const axis=max[0]-min[0]>=max[1]-min[1]?0:1;
 records.sort((a,b)=>a.min[axis]+a.max[axis]-b.min[axis]-b.max[axis]);
 const middle=records.length>>1;
 return {min,max,left:boundaryIndex(records.slice(0,middle)),right:boundaryIndex(records.slice(middle))};
}

function findIntersections(a,b,epsilon){
 const [x,y]=a.a,[u,v]=b.a;
 const ax=a.b[0]-x,ay=a.b[1]-y,bx=b.b[0]-u,by=b.b[1]-v;
 const aLength=Math.hypot(ax,ay),bLength=Math.hypot(bx,by),dx=u-x,dy=v-y;
 if(aLength<=epsilon||bLength<=epsilon)return;
 const cross=ax*by-ay*bx;
 if(Math.abs(cross)<=epsilon*Math.min(aLength,bLength)){
  if(Math.abs(ax*dy-ay*dx)>epsilon*aLength)return;
  const at=(ax*dx+ay*dy)/aLength**2,bt=-(bx*dx+by*dy)/bLength**2;
  const dot=ax*bx+ay*by;
  a.cuts.push(at,at+dot/aLength**2);
  b.cuts.push(bt,bt+dot/bLength**2);
  return;
 }
 const at=(dx*by-dy*bx)/cross,bt=(dx*ay-dy*ax)/cross;
 if(at>=-epsilon/aLength&&at<=1+epsilon/aLength&&bt>=-epsilon/bLength&&bt<=1+epsilon/bLength){
  a.cuts.push(at);
  b.cuts.push(bt);
 }
}

function boundarySlices(records,other,reverse,epsilon){
 const segments=[];
 for(const record of records){
  const [x,y]=reverse?record.b:record.a,end=reverse?record.a:record.b;
  const dx=end[0]-x,dy=end[1]-y,length=Math.hypot(dx,dy);
  if(length<=epsilon)continue;
  const cuts=record.cuts.map(value=>Math.max(0,Math.min(1,reverse?1-value:value))).sort((a,b)=>a-b);
  let start=0;
  for(const stop of cuts){
   if((stop-start)*length<=epsilon)continue;
   const middle=(start+stop)/2,mx=x+dx*middle,my=y+dy*middle;
   let distance=other.query(mx,my).distance;
   // A coincident interval belongs only to the solid on its left.
   if(Math.abs(distance)<=epsilon){
    const inset=Math.min(epsilon*4,(stop-start)*length/4);
    distance=other.query(mx-dy/length*inset,my+dx/length*inset).distance;
   }
   if(reverse?distance>0:distance<0)segments.push([[x+dx*start,y+dy*start],[x+dx*stop,y+dy*stop]]);
   start=stop;
  }
 }
 return segments;
}

function subtractBoundaries(subject,avoid,epsilon){
 const source=subject.boundarySegments.map(segmentRecord),blockers=avoid.boundarySegments.map(segmentRecord);
 if(!splitPlanarBoundaries(source,blockers,epsilon)){
  const index=boundaryIndex(blockers.slice());
  const intersects=(a,b)=>a.min[0]<=b.max[0]+epsilon&&a.max[0]>=b.min[0]-epsilon&&
   a.min[1]<=b.max[1]+epsilon&&a.max[1]>=b.min[1]-epsilon;
  let checks=0;
  for(const record of source){
   const stack=[index];
   while(stack.length){
    const node=stack.pop();
    if(!intersects(record,node))continue;
    if(!node.records){stack.push(node.left,node.right);continue;}
    for(const other of node.records){
     if(++checks>25_000_000)throw Error('O recorte da seleção excede o limite geométrico. Reduza a área selecionada.');
     if(intersects(record,other))findIntersections(record,other,epsilon);
    }
   }
  }
 }
 return {boundarySegments:[...boundarySlices(source,avoid,false,epsilon),...boundarySlices(blockers,subject,true,epsilon)],
  query(x,y){return {distance:Math.min(subject.query(x,y).distance,-avoid.query(x,y).distance)};},
  segmentClearance:subject.segmentClearance
 };
}

function boundedDomain({outer,islands},source,selection){
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 for(const point of outer)for(let axis=0;axis<2;axis++){
  min[axis]=Math.min(min[axis],point[axis]);
  max[axis]=Math.max(max[axis],point[axis]);
 }
 const toLocal=point=>[point[0]-min[0],point[1]-min[1]];
 const width=max[0]-min[0],height=max[1]-min[1];
 const geometry=createCavityGeometry({size:[width,height,1]},
  {areaCavity:{loops:[outer,...islands].map(loop=>loop.map(toLocal)),
   bounds:{min:[0,0],max:[width,height]},planeZ:0}},{checkSeed:false});
 const boundary={
  query(x,y){
   const local=geometry.query(x-min[0],y-min[1]).distance;
   return {distance:Math.min(local,selection.query(x,y).distance)};
  },
  segmentClearance(a,b){
   const local=geometry.segmentClearance(toLocal(a),toLocal(b));
   return local>0&&selection.segmentClearance?Math.min(local,selection.segmentClearance(a,b)):local;
  }
 };
 let seed=null,best=0;
 const consider=point=>{
  const distance=boundary.query(...point).distance;
  if(distance>best){best=distance;seed=point;}
 };
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)consider([min[0]+(x+.5)*width/9,min[1]+(y+.5)*height/9]);
 if(!seed)for(let i=0;i<outer.length;i++){
  const a=outer[i],b=outer[(i+1)%outer.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  for(let inset=Math.min(length/4,.01);inset>1e-9;inset/=10){
   consider([(a[0]+b[0])/2-dy/length*inset,(a[1]+b[1])/2+dx/length*inset]);
   if(seed)break;
  }
  if(seed)break;
 }
 if(!seed)throw Error('O contorno da seleção não possui uma região interna válida.');
 return {outer,islands,bounds:{min,max},seed,planeZ:0,boundary,source};
}

export function adaptive2DMeshDomains(model,p,{projectedTriangles,obstacleTriangles}={}){
 const epsilon=Math.max(1e-7,Math.max(...model.size)*1e-9);
 const outside=p.areaMode==='silhouette'&&p.silhouetteSide==='outside';
 const projection=projectedTriangles===undefined?model:{...model,triangles:projectedTriangles};
 const parameters=projectedTriangles===undefined?p:
  {...p,cadFaces:undefined,areaFaces:projectedTriangles.map((_,index)=>index)};
 let selection=outside||p.areaMode==='stock'?stockGeometry(model,p):createSelectionGeometry(projection,parameters);
 if(outside)selection=subtractBoundaries(selection,filledSilhouetteGeometry(projection,parameters),epsilon);
 if(obstacleTriangles?.length){
  const triangles=obstacleTriangles.filter(t=>(t[3]-t[0])*(t[7]-t[1])!==(t[4]-t[1])*(t[6]-t[0]));
  if(triangles.length)selection=subtractBoundaries(selection,
   createSelectionGeometry({...model,triangles},{areaMode:'silhouette'}),epsilon);
 }
 const domains=groupBoundaries(closedBoundaries(selection.boundarySegments,epsilon));
 if(!domains.length)throw Error(outside
  ?'Não há espaço externo entre a silhueta e o bloco. Aumente as margens X/Y do bloco.'
  :'Não foi encontrado um contorno fechado na seleção.');
 const source=outside?'silhouette-outside':p.areaMode;
 return domains.map(domain=>boundedDomain(domain,source,selection));
}
