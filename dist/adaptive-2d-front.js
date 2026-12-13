// Travel time spreads from the swept helical opening over legal cutter centers.
// The resulting isolines propose moves. They do not certify stock engagement
// or tool clearance, including at a discretized wall or island boundary.
function arrivalTimes(grid,entry,radius){
 const {nx,ny,hx,hy,x0,y0,allowed,root}=grid,size=nx*ny;
 const time=new Float64Array(size).fill(Infinity),position=new Int32Array(size).fill(-1),heap=new Int32Array(size);
 let count=0,maximum=0;
 const queue=(id,value)=>{
  if(value>=time[id]||position[id]===-2)return;
  time[id]=value;
  let i=position[id];if(i===-1)i=count++;
  while(i>0){
   const parent=(i-1)>>1,above=heap[parent];
   if(time[above]<=value)break;
   heap[i]=above;position[above]=i;i=parent;
  }
  heap[i]=id;position[id]=i;
 };
 const take=()=>{
  const first=heap[0],tail=heap[--count];let i=0;
  if(count){
   while(i*2+1<count){
    let child=i*2+1;
    if(child+1<count&&time[heap[child+1]]<time[heap[child]])child++;
    if(time[tail]<=time[heap[child]])break;
    const next=heap[child];heap[i]=next;position[next]=i;i=child;
   }
   heap[i]=tail;position[tail]=i;
  }
  position[first]=-2;
  return first;
 };
 const [cx,cy]=entry.center,seed=entry.radius-radius;
 if(seed>0){
  const xMin=Math.max(0,Math.floor((cx-seed-x0)/hx)),xMax=Math.min(nx-1,Math.ceil((cx+seed-x0)/hx));
  const yMin=Math.max(0,Math.floor((cy-seed-y0)/hy)),yMax=Math.min(ny-1,Math.ceil((cy+seed-y0)/hy));
  for(let y=yMin;y<=yMax;y++)for(let x=xMin;x<=xMax;x++){
   const id=y*nx+x;
   if(allowed[id]&&(x0+x*hx-cx)**2+(y0+y*hy-cy)**2<=seed*seed)queue(id,0);
  }
 }
 if(!count)queue(root,0);

 const known=id=>position[id]===-2?time[id]:Infinity;
 const invX=1/(hx*hx),invY=1/(hy*hy),sum=invX+invY;
 const update=id=>{
  if(!allowed[id]||position[id]===-2)return;
  const x=id%nx;
  const tx=Math.min(x>0?known(id-1):Infinity,x<nx-1?known(id+1):Infinity);
  const ty=Math.min(id>=nx?known(id-nx):Infinity,id+nx<size?known(id+nx):Infinity);
  const simple=Math.min(tx+hx,ty+hy);
  if(simple<=Math.max(tx,ty)){queue(id,simple);return;}
  // Solving the upwind Eikonal equation from the lower adjacent time keeps
  // rectangular grid cells from skewing the wave toward the coarser axis.
  const base=Math.min(tx,ty),dx=tx-base,dy=ty-base;
  const b=dx*invX+dy*invY,c=dx*dx*invX+dy*dy*invY-1;
  queue(id,base+(b+Math.sqrt(Math.max(0,b*b-sum*c)))/sum);
 };
 while(count){
  const id=take(),x=id%nx;
  maximum=time[id];
  if(x>0)update(id-1);if(x+1<nx)update(id+1);
  if(id>=nx)update(id-nx);if(id+nx<size)update(id+nx);
 }
 return {time,maximum};
}

function simplify(points,tolerance){
 if(points.length<3)return points;
 const keep=new Uint8Array(points.length),ranges=[[0,points.length-1]],limit=tolerance*tolerance;
 keep[0]=1;keep[points.length-1]=1;
 while(ranges.length){
  const [first,last]=ranges.pop(),[x,y]=points[first],dx=points[last][0]-x,dy=points[last][1]-y,length=dx*dx+dy*dy;
  let split=-1,worst=limit;
  for(let i=first+1;i<last;i++){
   const px=points[i][0]-x,py=points[i][1]-y,f=length?Math.max(0,Math.min(1,(px*dx+py*dy)/length)):0;
   const error=(px-dx*f)**2+(py-dy*f)**2;
   if(error>worst){worst=error;split=i;}
  }
  if(split>=0){keep[split]=1;ranges.push([first,split],[split,last]);}
 }
 return points.filter((_,index)=>keep[index]);
}

function tracePolylines(nodes,edges,tolerance){
 const paths=[];
 const trace=(first,initial)=>{
  const points=[first.point];let node=first,edge=initial;
  while(edge&&!edge.used){
   edge.used=true;node=edge.a===node?edge.b:edge.a;points.push(node.point);
   if(node===first||node.edges.length!==2)break;
   edge=node.edges.find(candidate=>!candidate.used);
  }
  if(points.length>1)paths.push(simplify(points,tolerance));
 };
 for(const node of nodes.values())if(node.edges.length!==2)for(const edge of node.edges)if(!edge.used)trace(node,edge);
 for(const edge of edges)if(!edge.used)trace(edge.a,edge);
 return paths;
}

// Extract all bands in one scan. A cell contributes only to the levels it
// intersects. Trim partially blocked cells to their legal triangle, and
// never invent a closing edge across a wall or an island.
function extractBands(grid,time,levels,tolerance){
 const {nx,ny,hx,hy,x0,y0}=grid,vertexBase=(nx*ny)**2,point=id=>[x0+(id%nx)*hx,y0+Math.floor(id/nx)*hy];
 const bands=levels.map(()=>({nodes:new Map(),edges:[]}));
 const crossing=(nodes,idA,idB,level)=>{
  const fraction=(level-time[idA])/(time[idB]-time[idA]);
  const key=fraction<=1e-12?vertexBase+idA:fraction>=1-1e-12?vertexBase+idB:Math.min(idA,idB)*(nx*ny)+Math.max(idA,idB);
  let node=nodes.get(key);
  if(!node){
   const a=point(idA),b=point(idB);
   node={point:[a[0]+fraction*(b[0]-a[0]),a[1]+fraction*(b[1]-a[1])],edges:[]};nodes.set(key,node);
  }
  return node;
 };
 const connect=(edges,a,b)=>{
  if(a===b)return;
  const edge={a,b,used:false};edges.push(edge);a.edges.push(edge);b.edges.push(edge);
 };
 const firstLevel=value=>{
  let lo=0,hi=levels.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(levels[mid]<=value)lo=mid+1;else hi=mid;}
  return lo;
 };
 for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const id=y*nx+x,ta=time[id],tb=time[id+1],tc=time[id+nx+1],td=time[id+nx];
  if(ta===tb&&tb===tc&&tc===td)continue;
  const ring=[id,id+1,id+nx+1,id+nx].filter(pointId=>Number.isFinite(time[pointId]));
  if(ring.length<3)continue;
  const times=ring.map(pointId=>time[pointId]),low=Math.min(...times),high=Math.max(...times);
  for(let i=firstLevel(low);i<levels.length&&levels[i]<=high;i++){
   const {nodes,edges}=bands[i],level=levels[i],hits=[];
   for(let j=0;j<ring.length;j++){
    const next=(j+1)%ring.length;
    if((times[j]>=level)!==(times[next]>=level))hits.push(crossing(nodes,ring[j],ring[next],level));
   }
   if(hits.length===2)connect(edges,hits[0],hits[1]);
   if(hits.length===4){
    const inside=(times[0]+times[1]+times[2]+times[3])/4>=level;
    if(inside===(times[0]>=level)){connect(edges,hits[0],hits[1]);connect(edges,hits[2],hits[3]);}
    else{connect(edges,hits[0],hits[3]);connect(edges,hits[1],hits[2]);}
   }
  }
 }
 return bands.map(({nodes,edges})=>tracePolylines(nodes,edges,tolerance));
}

export function adaptive2DFronts(grid,entry,radius,radialEngagement){
 const {time,maximum}=arrivalTimes(grid,entry,radius),levels=[];
 // Early rings curve tightly around the pilot. Grow towards the wider
 // open-region spacing as the geodesic front moves away from the entry.
 for(let level=0;;){
  level+=radialEngagement*(.14+.18*level/(radius+level));
  if(level>=maximum)break;
  levels.push(level);
 }
 const last=maximum-Math.min(grid.h*.30,radialEngagement*.15);
 if(last>(levels.at(-1)??0)+1e-8)levels.push(last);
 if(!levels.length)return [];
 return extractBands(grid,time,levels,Math.min(grid.h*.30,radialEngagement*.08));
}
