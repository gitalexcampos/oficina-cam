// Marching-square front traces. Samples are located at (x0+i*h,y0+j*h).
// Open fronts keep their real endpoints at the grid boundary; no closing link
// is invented. Junctions split into separate rows for the planner to validate.
export function adaptiveFrontIsolines(field,nx,ny,h,level,x0=0,y0=0){
 const vertices=new Map(),edges=[],adjacent=new Map();
 const vertex=(x,y,ax,ay,bx,by,t)=>{
  const key=t<1e-12?'n'+ax+','+ay:t>1-1e-12?'n'+bx+','+by:ay===by?'h'+Math.min(ax,bx)+','+ay:'v'+ax+','+Math.min(ay,by);
  if(!vertices.has(key))vertices.set(key,[x0+x*h,y0+y*h]);return key;
 };
 const connect=(a,b)=>{
  if(a===b)return;const pa=vertices.get(a),pb=vertices.get(b);if(Math.hypot(pa[0]-pb[0],pa[1]-pb[1])<1e-12)return;
  const id=edges.length;edges.push([a,b]);for(const key of [a,b]){if(!adjacent.has(key))adjacent.set(key,[]);adjacent.get(key).push(id);}
 };
 for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const values=[field[y*nx+x],field[y*nx+x+1],field[(y+1)*nx+x+1],field[(y+1)*nx+x]];
  if(!values.every(Number.isFinite))continue;
  const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],hits=[];
  for(let e=0;e<4;e++){
   const next=(e+1)%4;if((values[e]>=level)===(values[next]>=level))continue;
   const [ax,ay]=corners[e],[bx,by]=corners[next],t=(level-values[e])/(values[next]-values[e]);
   hits.push(vertex(ax+t*(bx-ax),ay+t*(by-ay),ax,ay,bx,by,t));
  }
  if(hits.length===2)connect(hits[0],hits[1]);
  else if(hits.length===4){
   const center=values.reduce((sum,value)=>sum+value,0)/4;
   if((values[0]>=level)===(center>=level)){connect(hits[0],hits[1]);connect(hits[2],hits[3]);}
   else{connect(hits[0],hits[3]);connect(hits[1],hits[2]);}
  }
 }
 const used=new Uint8Array(edges.length),rows=[];
 const trace=(start,first)=>{
  const points=[vertices.get(start)];let current=start,edge=first,closed=false;
  while(edge!==undefined&&!used[edge]){
   used[edge]=1;const pair=edges[edge];current=pair[0]===current?pair[1]:pair[0];points.push(vertices.get(current));
   if(current===start){closed=true;break;}
   const next=adjacent.get(current);if(next.length!==2)break;edge=next.find(id=>!used[id]);
  }
  if(points.length>1)rows.push({points,closed});
 };
 for(const [key,ids] of adjacent)if(ids.length!==2)for(const id of ids)if(!used[id])trace(key,id);
 for(let id=0;id<edges.length;id++)if(!used[id])trace(edges[id][0],id);
 return rows;
}

// Conservative distance to protected cells. x0/y0 locate the grid's lower
// corner; samples sit at each cell center. squared fields use grid units.
export function adaptiveClearanceBound(field,nx,ny,h,x0,y0,x,y,squared=false){
 const i=Math.floor((x-x0)/h),j=Math.floor((y-y0)/h);if(i<0||j<0||i>=nx||j>=ny)return -Infinity;
 let bound=0;const diag=h*Math.SQRT2/2;
 // Distance to the nearest blocked-cell center is 1-Lipschitz. Subtracting
 // the cell half-diagonal bounds distance to the full blocked-cell union.
 // Each neighbor supplies a valid lower bound; their maximum stays valid.
 for(let yy=Math.max(0,j-1);yy<=Math.min(ny-1,j+1);yy++)for(let xx=Math.max(0,i-1);xx<=Math.min(nx-1,i+1);xx++){
  const value=field[yy*nx+xx],distance=squared?Math.sqrt(value)*h:value;
  bound=Math.max(bound,distance-diag-Math.hypot(x-(x0+(xx+.5)*h),y-(y0+(yy+.5)*h)));
 }
 return bound;
}

// Geometry proposals only: the planner must recheck cutter clearance and
// engagement before using these points. Averaging never certifies removal.
export function smoothAdaptiveFront(points,closed,spacing,smoothingRadius,{maximumPoints=1500000}={}){
 if(!Number.isFinite(spacing)||spacing<=0||!Number.isFinite(smoothingRadius)||smoothingRadius<0)throw Error('Parâmetros inválidos de suavização do percurso.');
 const source=[];
 for(const point of points){if(!Number.isFinite(point[0])||!Number.isFinite(point[1]))throw Error('Contorno com coordenadas inválidas.');if(!source.length||Math.hypot(point[0]-source.at(-1)[0],point[1]-source.at(-1)[1])>1e-12)source.push(point.slice(0,2));}
 if(closed&&source.length>1&&Math.hypot(source[0][0]-source.at(-1)[0],source[0][1]-source.at(-1)[1])<1e-12)source.pop();
 if(source.length<(closed?3:2))return source;
 const path=closed?[...source,source[0]]:source,cumulative=[0];
 for(let i=1;i<path.length;i++)cumulative.push(cumulative.at(-1)+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 const length=cumulative.at(-1),steps=Math.max(closed?3:1,Math.ceil(length/spacing)),count=closed?steps:steps+1;
 if(!Number.isFinite(count))throw Error('Quantidade de pontos do contorno inválida. Ajuste a escala da geometria ou o espaçamento.');
 if(count>maximumPoints)throw Error('Contorno excede 1,5 milhão de pontos.');
 const sampled=[];let edge=1;
 for(let i=0;i<count;i++){
  const distance=i*length/steps;while(edge<cumulative.length-1&&cumulative[edge]<distance)edge++;
  const t=(distance-cumulative[edge-1])/(cumulative[edge]-cumulative[edge-1]),a=path[edge-1],b=path[edge];sampled.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
 }
 const radius=Math.min(Math.floor((count-1)/2),Math.floor(smoothingRadius/(length/steps)));
 if(radius){
  const extended=closed?[...sampled,...sampled,...sampled]:sampled,sx=[0],sy=[0];
  for(const point of extended){sx.push(sx.at(-1)+point[0]);sy.push(sy.at(-1)+point[1]);}
  for(let i=0;i<count;i++){
   const center=closed?i+count:i,window=closed?radius:Math.min(radius,i,count-1-i),lo=center-window,hi=center+window+1;
   if(window)sampled[i]=[(sx[hi]-sx[lo])/(hi-lo),(sy[hi]-sy[lo])/(hi-lo)];
  }
 }
 if(closed)sampled.push(sampled[0].slice());else{sampled[0]=source[0].slice();sampled[sampled.length-1]=source.at(-1).slice();}
 return sampled;
}
