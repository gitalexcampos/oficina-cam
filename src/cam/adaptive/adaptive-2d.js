import {camKernel} from '../cam-kernel.js';
import {createCavityGeometry} from '../3d/cavity.js';
import {adaptive2DFronts} from './adaptive-2d-front.js';
import {traceAdaptive2DWave} from './adaptive-2d-wave.js';
import {adaptive2DHelixOrbit,adaptive2DHelixSteps} from './adaptive-2d-entry.js';
import {traceAdaptive2DOpenSpiral} from './adaptive-2d-open.js';

const epsilon=1e-8;
// Bound legacy grid storage independently of the work to stamp reachable runs.
const adaptive2DMaxGridBytes=64*1024*1024;
const adaptive2DMaxStampRows=80000000;
const directions=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const headingOrder=[0,1,7,2,6,3,5,4];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// One independent instance per blank, including speculative layouts and
// hybrid rechecks. Keep original JS point identity for WeakMap witnesses.
// Only integer IDs and fixed-size samples cross the computation boundary.
function rustStock(radius,bounds){
 const kernel=camKernel();
 if(!kernel?.stock_init(radius,bounds.min[0],bounds.min[1],bounds.max[0],bounds.max[1]))return null;
 const starts=[null],objects=[];
 const add=(a,b,r)=>{
  kernel.stock_add(a[0],a[1],b[0],b[1],r);
  starts.push(a);
 };
 const memory=kernel.memory,offsetAddress=kernel.offsets_ptr();
 new Float64Array(memory.buffer,kernel.widths_ptr(),180).set(sectorWidths);
 let previous,view;
 const stock={
  kernel,radius,
  accept:(a,b)=>add(a,b,radius),
  acceptInset(a,b,inset){if(inset>0&&inset<radius)add(a,b,radius-inset);},
  clear:(x,y)=>!!kernel.stock_clear(x,y),
  clearDisk:(x,y,r)=>!!kernel.stock_disk(x,y,r),
  certifies:(x,y,m)=>!!kernel.stock_certifies(x,y,m),
  coversAxis:(a,b)=>!!kernel.stock_axis(a[0],a[1],b[0],b[1]),
  diskWitness:(x,y,m)=>starts[kernel.stock_witness(x,y,m)],
  nearbySweeps([x,y]){
   const n=kernel.stock_nearby(x,y);
   if(!n)return [];
   // Refresh views after any call that can grow linear memory.
   const ids=new Uint32Array(memory.buffer,kernel.neighbors_ptr(),n);
   const data=new Float64Array(memory.buffer,kernel.sweeps_ptr(),starts.length*6);
   const result=[];
   for(const id of ids){
    const i=id*6;
    result.push(objects[id]??={a:starts[id],dx:data[i+2],dy:data[i+3],den:data[i+4],r:data[i+5],witness:id});
   }
   return result;
  },
  checkCut(a,b,count,half,angular,limit,radial,offsets,tentative){
   if(previous!==offsets){
    if(!view?.length)view=new Float64Array(memory.buffer,offsetAddress,360);
    view.set(offsets);previous=offsets;
   }
   return !!kernel.check_cut(a[0],a[1],b[0],b[1],count,half,angular,limit,radial,!!tentative);
  }
 };
 if(kernel.stock_link_clear){
  // Keep the exact unit vectors of this browser, including axis round-off.
  const probes=new Float64Array(memory.buffer,kernel.passage_probes_ptr(),24);
  for(let j=0;j<12;j++){
   const angle=j*Math.PI/6;
   probes[j*2]=Math.cos(angle);probes[j*2+1]=Math.sin(angle);
  }
  // A wrapped stock can provide a different endpoint or clearance proof.
  // Never bypass a custom predicate by calling the original Wasm index.
  const {clear,certifies,nearbySweeps,coversAxis}=stock;
  stock.passageKernel=function(r,axis=false){
   return r===radius&&this.clear===clear&&this.certifies===certifies&&this.nearbySweeps===nearbySweeps&&
    (!axis||this.coversAxis===coversAxis)?kernel:null;
  };
 }
 return stock;
}

// XY stock is the complement of the union of accepted cutter capsules.
// Bins only accelerate point queries. They do not approximate a capsule.
export function sweptStock(radius,entry,geometry){
 // Only the shared 2D/3D planner uses the same rectangular blank and grid.
 // Pilot-based legacy operations retain their original domain semantics.
 if(entry.stockBounds===geometry){
  const stock=rustStock(radius,geometry);
  if(stock)return stock;
 }
 const bins=new Map(),sweeps=[null],binSize=radius,tile=radius/8,halfTile=tile/2,diagonal=tile*Math.SQRT1_2;
 const start=geometry.min.map(value=>Math.floor((value-radius)/tile)),end=geometry.max.map(value=>Math.ceil((value+radius)/tile));
 const width=end[0]-start[0]+1,height=end[1]-start[1]+1,tiles=new Int32Array(width*height),lastWitness=new Uint32Array(width*height);
 const bucket=(x,y)=>bins.get(y)?.get(x),exactAxes=new Map();
 let indexedAxes=0;
 const knownPoint=([x,y])=>exactAxes.get(x)?.get(y);
 const memoPoint=([x,y])=>{
  let column=exactAxes.get(x);if(!column){column=new Map();exactAxes.set(x,column);}
  let neighbors=column.get(y);if(!neighbors){neighbors=new Set();column.set(y,neighbors);}
  return neighbors;
 };
 const containsDisk=({a,dx,dy,den,r},x,y,margin)=>{
  if(r<margin)return false;
  const px=x-a[0],py=y-a[1],t=den?clamp((px*dx+py*dy)/den,0,1):0;
  return (px-dx*t)**2+(py-dy*t)**2<=(r-margin)**2;
 };
 const add=(a,b,r)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,reach=r;
  const witness=sweeps.length,sweep={a,dx,dy,den,r,witness};
  sweeps.push(sweep);
  if(r>=radius&&indexedAxes<125000){
   const start=memoPoint(a),end=memoPoint(b);
   start.add(end);end.add(start);indexedAxes++;
  }
  for(let y=Math.floor((Math.min(a[1],b[1])-reach)/binSize);y<=Math.floor((Math.max(a[1],b[1])+reach)/binSize);y++){
   let row=bins.get(y);
   if(!row){row=new Map();bins.set(y,row);}
   for(let x=Math.floor((Math.min(a[0],b[0])-reach)/binSize);x<=Math.floor((Math.max(a[0],b[0])+reach)/binSize);x++){
    let cell=row.get(x);
    if(!cell){cell=[];row.set(x,cell);}
    cell.push(sweep);
   }
  }
  // A positive tile stores one capsule that contains the entire tile.
  // Zero means untouched, and negative means a capsule may touch the tile.
  // Distance bounds use the half tile diagonal.
  const ex=r+diagonal,full=Math.max(0,r-diagonal)**2,any=ex*ex;
  for(let y=Math.floor((Math.min(a[1],b[1])-ex)/tile);y<=Math.floor((Math.max(a[1],b[1])+ex)/tile);y++){
   for(let x=Math.floor((Math.min(a[0],b[0])-ex)/tile);x<=Math.floor((Math.max(a[0],b[0])+ex)/tile);x++){
    const tX=x-start[0],tY=y-start[1];if(tX<0||tY<0||tX>=width||tY>=height)continue;
    const index=tY*width+tX;if(tiles[index]>0)continue;
    const px=(x+.5)*tile-a[0],py=(y+.5)*tile-a[1],t=den?clamp((px*dx+py*dy)/den,0,1):0;
    const gap=(px-dx*t)**2+(py-dy*t)**2;
    if(gap<full-1e-10)tiles[index]=witness;
    else if(gap<=any+1e-10)tiles[index]=-1;
   }
  }
 };
 // The coarse bins are append-only. On a busy boundary, narrow a bin to
 // capsules that can touch this tile, checking new arrivals on every lookup.
 // Keep the original bin for ordered witnesses, axis queries and link routes.
 // The extra padding includes clear()'s squared-distance epsilon. No tile
 // approximation is used to accept a point or to certify a disk.
 const cache=entry.stockBounds?new Array(Math.min(65536,tiles.length)):null;
 let cachedItems=0;
 const padding=diagonal+Math.sqrt(epsilon)+1e-9*(1+radius);
 const probeLimit=radius*.2;
 function localSweeps(x,y,index,tx,ty,margin=0){
  const source=bucket(Math.floor(x/binSize),Math.floor(y/binSize));
  if(!cache||index<0||!source||source.length<16||margin>probeLimit)return source;
  const slot=index%cache.length;
  let cell=cache[slot];
  if(!cell||cell.index!==index||cell.source!==source){
   if(cell)cachedItems-=cell.items.length;
   cell=cache[slot]={index,source,seen:0,items:[],floor:0};
  }
  if(cell.floor>=probeLimit)return cell.items;
  if(cell.seen<source.length){
   // Limit retention on dense jobs. Eviction affects only the next lookup.
   if(cachedItems+source.length-cell.seen>1000000){
    cache.fill(undefined);cachedItems=0;return source;
   }
   const cx=(tx+.5)*tile,cy=(ty+.5)*tile;
   const before=cell.items.length;
   for(let i=cell.seen;i<source.length;i++){
    const sweep=source[i],{a,dx,dy,den,r}=sweep;
    const px=cx-a[0],py=cy-a[1],t=den?clamp((px*dx+py*dy)/den,0,1):0;
    const gap=(px-dx*t)**2+(py-dy*t)**2;
    // Distance to a segment changes by at most the tile half-diagonal.
    // A witness that covers every disk up to probeLimit suffices forever.
    // Disks larger than that always use the complete index above.
    if(gap>(r+padding)**2)continue;
    const depth=r-Math.sqrt(gap);
    if(depth+padding<cell.floor)continue;
    cell.floor=Math.max(cell.floor,depth-padding);
    if(cell.floor>=probeLimit){cell.items=[sweep];break;}
    cell.items.push(sweep);
   }
   cachedItems+=cell.items.length-before;
   cell.seen=source.length;
  }
  return cell.items;
 }
 const bounds=entry.stockBounds;
 const air=(x,y,margin)=>{
  if(!bounds)return false;
  const dx=Math.max(bounds.min[0]-x,x-bounds.max[0],0);
  const dy=Math.max(bounds.min[1]-y,y-bounds.max[1],0);
  return dx===0&&dy===0?margin<0:Math.hypot(dx,dy)>margin;
 };
 if(!entry.stockBounds)add(entry.center,entry.center,entry.radius);
 return {
  accept:(a,b)=>add(a,b,radius),
  // Fast rejection for a front buried in an already cleared area. Every
  // tile touching the probe disk must have a full capsule witness. An
  // inconclusive test always falls back to the individual sample points.
  clearDisk(x,y,reach){
   const extent=reach+diagonal+1e-8;
   const yMin=Math.floor((y-reach)/tile),yMax=Math.floor((y+reach)/tile);
   if(yMin<start[1]||yMax>=start[1]+height)return false;
   for(let j=yMin;j<=yMax;j++){
    const dy=(j+.5)*tile-y;
    const span=Math.sqrt(Math.max(0,extent*extent-dy*dy));
    const left=Math.floor((x-span)/tile)-start[0],right=Math.floor((x+span)/tile)-start[0];
    if(left<0||right>=width)return false;
    const base=(j-start[1])*width;
    for(let i=base+left;i<=base+right;i++)if(tiles[i]<=0)return false;
   }
   return true;
  },
  // A rounded centerline can only guarantee the smaller interior capsule.
  // Never index such a sweep as an exact tool axis.
  acceptInset(a,b,inset){
   if(inset>0&&inset<radius)add(a,b,radius-inset);
  },
  diskWitness(x,y,margin){
   const candidates=bucket(Math.floor(x/binSize),Math.floor(y/binSize));
   for(let i=(candidates?.length??0)-1;i>=0;i--){
    if(containsDisk(candidates[i],x,y,margin))return candidates[i].a;
   }
   return null;
  },
  nearbySweeps(point){
   const x=Math.floor(point[0]/binSize),y=Math.floor(point[1]/binSize),nearby=new Set();
   for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)
    for(const sweep of bucket(i,j)??[])if(sweep.r===radius)nearby.add(sweep);
   return [...nearby];
  },
  coversAxis(a,b){
   // Identical or reversed accepted axes carry their original full-radius
   // swept capsule. Other queries still require a geometric witness.
   const start=knownPoint(a),end=knownPoint(b);
   if(start&&end&&(start===end||start.has(end)))return true;
   const candidates=bucket(Math.floor(a[0]/binSize),Math.floor(a[1]/binSize))??[];
   for(const {a:c,dx,dy,r} of candidates){
    const tolerance=r-radius+1e-9;
    if(tolerance<0)continue;
    const d=[c[0]+dx,c[1]+dy];
    if(pointSegmentDistance(a[0],a[1],c,d)<=tolerance&&
       pointSegmentDistance(b[0],b[1],c,d)<=tolerance)return true;
   }
   return false;
  },
  certifies(x,y,margin){
   if(air(x,y,margin))return true;
   const tileX=Math.floor(x/tile),tileY=Math.floor(y/tile),tx=tileX-start[0],ty=tileY-start[1];
   const tileIndex=tx>=0&&ty>=0&&tx<width&&ty<height?ty*width+tx:-1;
   if(tileIndex!==-1){
    const witness=tiles[tileIndex];
    if(!witness)return false;
    if(witness>0){
     const inside=halfTile-margin;
     if(inside>=0&&Math.abs(x-(tileX+.5)*tile)<=inside&&Math.abs(y-(tileY+.5)*tile)<=inside)return true;
     if(containsDisk(sweeps[witness],x,y,margin))return true;
    }
    // A previously useful capsule is a hint. Recheck the full current disk.
    const recent=lastWitness[tileIndex];
    if(recent&&recent!==witness&&containsDisk(sweeps[recent],x,y,margin))return true;
   }
   const candidates=localSweeps(x,y,tileIndex,tileX,tileY,margin);
   for(let i=(candidates?.length??0)-1;i>=0;i--){
    const candidate=candidates[i];
    if(containsDisk(candidate,x,y,margin)){
     if(tileIndex!==-1)lastWitness[tileIndex]=candidate.witness;
     return true;
    }
   }
   return false;
  },
  clear(x,y){
   if(air(x,y,0))return true;
   const tx=Math.floor(x/tile)-start[0],ty=Math.floor(y/tile)-start[1];
   if(tx<0||ty<0||tx>=width||ty>=height)return false;
   const tileState=tiles[ty*width+tx];if(tileState>=0)return tileState>0;
   const candidates=localSweeps(x,y,ty*width+tx,tx+start[0],ty+start[1]);
   if(!candidates)return false;
   for(let i=candidates.length-1;i>=0;i--){
    const {a,dx,dy,den,r}=candidates[i],px=x-a[0],py=y-a[1];
    const t=den?clamp((px*dx+py*dy)/den,0,1):0;
    if((px-dx*t)**2+(py-dy*t)**2<=r*r+epsilon)return true;
   }
   return false;
  }
 };
}

function pocketGeometry(outer,islands){
 if(!Array.isArray(outer)||!Array.isArray(islands))throw Error('A closed outer boundary and an island list are required.');
 const rings=[outer,...islands],loops=[],min=[Infinity,Infinity],max=[-Infinity,-Infinity];
 for(const ring of rings){
  if(!Array.isArray(ring)||ring.length<3||!ring.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error('Invalid pocket boundary.');
  const loop=length(ring[0],ring.at(-1))===0?ring.slice(0,-1):ring;
  if(loop.length<3)throw Error('Invalid pocket boundary.');
  loops.push(loop);
  for(const point of loop)for(let axis=0;axis<2;axis++){
   min[axis]=Math.min(min[axis],point[axis]);max[axis]=Math.max(max[axis],point[axis]);
  }
 }
 const size=max.map((v,i)=>v-min[i]),local=(x,y)=>[x-min[0],y-min[1]];
 const outerMin=loops[0][0].slice(),outerMax=loops[0][0].slice();
 for(const point of loops[0])for(let axis=0;axis<2;axis++){
  outerMin[axis]=Math.min(outerMin[axis],point[axis]);outerMax[axis]=Math.max(outerMax[axis],point[axis]);
 }
 const pocket=createCavityGeometry({size:[...size,0]},{
  areaCavity:{loops:loops.map(loop=>loop.map(p=>local(...p))),bounds:{min:local(...outerMin),max:local(...outerMax)},planeZ:0}
 },{checkSeed:false});
 return {min:outerMin,max:outerMax,query:p=>pocket.query(...local(...p)).distance,
  segment:(a,b)=>pocket.segmentClearance(local(...a),local(...b))};
}

// Planar engagement needs only the union of reachable scanline intervals.
export function planarCoverageGrid(bounds,room,entry,radius,clearance,tolerance,lattice){
 return centerGrid({...bounds,query:point=>room(...point)},entry,radius,clearance,tolerance,lattice,true);
}

function centerGrid(geometry,entry,radius,clearance,tolerance,lattice,planar=false){
 const pitch=tolerance*.75,axes=geometry.min.map((min,i)=>{
  if(lattice){
   const base=lattice[i],maxPitch=Math.floor(pitch*1000);
   if(maxPitch<1)throw Error("Tolerância inferior à resolução de exportação.");
   const lo=base+Math.ceil((min+clearance-base)*1000-1e-8)/1000;
   const span=Math.floor((geometry.max[i]-clearance-lo)*1000+1e-8);
   if(span<=0)throw Error('A fresa não cabe na cavidade.');
   let pitchUnits=maxPitch;
   for(let n=maxPitch-1;n>=Math.max(1,Math.ceil(maxPitch*.9));n--)if(span%n<span%pitchUnits)pitchUnits=n;
   const step=pitchUnits/1000,pad=Math.ceil(clearance/step);
   return {step,origin:lo-pad*step,count:Math.floor(span/pitchUnits)+2*pad+1};
  }
  const span=geometry.max[i]-min-2*clearance;
  if(span<=0)throw Error('The flat-end mill and radial allowance do not fit inside the pocket.');
  const intervals=Math.ceil(span/pitch),step=span/intervals,pad=Math.ceil(clearance/step);
  return {step,origin:min+clearance-pad*step,count:intervals+2*pad+1};
 });
 const [{step:hx,origin:x0,count:nx},{step:hy,origin:y0,count:ny}]=axes,h=Math.max(hx,hy),count=nx*ny;
 const reachRows=Math.floor(radius/hy),diskHeight=2*reachRows+1;
 // Budget even the fronts strategy: allowed, visited and flags (3 bytes),
 // target, reachable and next (12), time, heap and position (16), plus
 // both row sentinels and the disk profile. Some arrays have disjoint lives.
 const gridBytes=31*count+8*ny+4*diskHeight;
 const overLimit=()=>{
  if(entry.stockBounds)return null;
  throw Error('A grade do Adaptativo 2D excede o limite de cálculo. Reduza a região selecionada ou aumente a tolerância da operação.');
 };
 if(!Number.isSafeInteger(count)||(planar?count>8000000:gridBytes>adaptive2DMaxGridBytes))return overLimit();
 const allowed=planar?null:new Uint8Array(count),point=id=>[x0+id%nx*hx,y0+Math.floor(id/nx)*hy];
 const reachable=new Int32Array(ny*(nx+1));
 const diskRows=Uint32Array.from({length:diskHeight},(_,i)=>
  Math.floor(Math.sqrt(Math.max(0,radius*radius-((i-reachRows)*hy)**2))/hx));
 // Consecutive centers cover one continuous grid interval on each disk row.
 // Reachability only uses the union, so stamp each run instead of every disk.
 let stampRows=0;
 const stampRun=(y,first,last)=>{
  if((stampRows+=diskHeight)>adaptive2DMaxStampRows)return false;
  for(let dy=-reachRows;dy<=reachRows;dy++){
   const row=y+dy;if(row<0||row>=ny)continue;
   const half=diskRows[dy+reachRows],base=row*(nx+1);
   reachable[base+Math.max(0,first-half)]++;reachable[base+Math.min(nx,last+half+1)]--;
  }
  return true;
 };
 let root=-1,pilotDistance=Infinity;
 for(let y=0;y<ny;y++){
  let first=-1;
  for(let x=0;x<nx;x++){
   const id=y*nx+x,p=point(id);
   const distance=geometry.query(p);
   if(distance>=clearance-1e-9){
    if(first<0)first=x;
    if(!planar){
     allowed[id]=1;
     const d=length(p,entry.center);
     if(d<pilotDistance&&d+radius<=entry.radius+1e-9){root=id;pilotDistance=d;}
    }
   }else if(first>=0){
    if(!stampRun(y,first,x-1))return overLimit();
    first=-1;
   }
   // Only planar coverage can skip interior samples. Legacy planning
   // needs every permitted center to select the pilot and walk the grid.
   if(planar)x+=Math.min(nx-1-x,Math.max(0,Math.floor((Math.abs(distance-clearance)-1e-8)/hx)));
  }
  if(first>=0&&!stampRun(y,first,nx-1))return overLimit();
 }
 if(!planar&&root<0&&!entry.stockBounds)throw Error('The planning grid could not reach the verified pilot. Reduce tolerance or provide a wider opening.');
 const targets=new Uint32Array(count);let targetCount=0;
 for(let y=0;y<ny;y++){
  let count=0;for(let x=0;x<nx;x++){
   count+=reachable[y*(nx+1)+x];if(!count)continue;
   const id=y*nx+x;
   if(entry.stockBounds&&point(id).some((v,i)=>v<entry.stockBounds.min[i]||v>entry.stockBounds.max[i]))continue;
   targets[targetCount++]=id;
  }
 }
 return {h,hx,hy,nx,ny,x0,y0,allowed,point,root,target:targets.subarray(0,targetCount)};
}
// Raster samples measure progress toward the reachable area. Exact swept
// capsules remain the source for the engagement and clearance decisions.
export function coverageLedger(grid,entry,radius,tolerance){
 const {hx,hy,nx,ny,x0:originX,y0:originY,target}=grid,flags=new Uint8Array(nx*ny);
 // Low bit tracks physical stock; high bit tracks stock outside the tolerance band.
 for(const id of target)flags[id]=3;
 // A row index skips unreachable and already cut cells. Leaving the tolerance
 // band alone does not remove a cell from the index or from the stock count.
 const rowWidth=nx+1,next=new Uint32Array(ny*rowWidth);
 for(let y=0;y<ny;y++){
  const start=y*rowWidth;next[start+nx]=start+nx;
  for(let x=nx-1;x>=0;x--)next[start+x]=flags[y*nx+x]?start+x:next[start+x+1];
 }
 const firstActive=index=>{
  while(next[index]!==index){next[index]=next[next[index]];index=next[index];}
  return index;
 };
 let remaining=target.length,beyond=remaining;
 const mark=(a,b,r)=>{
  const reach=r+tolerance,dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
  const x0=Math.max(0,Math.ceil((Math.min(a[0],b[0])-reach-originX)/hx));
  const x1=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+reach-originX)/hx));
  const y0=Math.max(0,Math.ceil((Math.min(a[1],b[1])-reach-originY)/hy));
  const y1=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+reach-originY)/hy));
  if(x0>x1||y0>y1)return;
  for(let row=y0;row<=y1;row++){
   const start=row*rowWidth,y=originY+row*hy-a[1];
   for(let index=firstActive(start+x0);index<=start+x1;index=firstActive(index+1)){
    const col=index-start,id=row*nx+col;
    const x=originX+col*hx-a[0];
    const t=q?clamp((x*dx+y*dy)/q,0,1):0,gap=(x-t*dx)**2+(y-t*dy)**2;
    if((flags[id]&2)&&gap<=reach**2+epsilon){flags[id]&=1;beyond--;}
    if(gap<=r*r+epsilon){flags[id]=0;next[index]=firstActive(index+1);remaining--;}
   }
  }
 };
 if(!entry.stockBounds)mark(entry.center,entry.center,entry.radius);
 return {accept:(a,b)=>mark(a,b,radius),
  complete:()=>!beyond&&remaining<=target.length*.0025,
  requires:id=>flags[id]&(beyond?2:1),
  stranded(limit){
   if(beyond>limit||remaining>target.length*.02)return [];
   return target.filter(id=>flags[id]&(beyond?2:1)).slice(0,limit);
  },
  areas:()=>({reachableArea:target.length*hx*hy,remainingArea:remaining*hx*hy,remainingBeyondTolerance:beyond*hx*hy})};
}

function engagementEstimator(radius,target,spacing,bins=60,margin=9){
 const angle=180/bins,guard=margin,steps=Array.from({length:bins},(_,i)=>{
  const theta=Math.PI*((i+.5)/bins-.5);return [radius*Math.cos(theta),radius*Math.sin(theta)];
 });
 const limit=Math.floor((target-guard)/angle);
 return (stock,a,b)=>{
  const distance=length(a,b),ux=(b[0]-a[0])/distance,uy=(b[1]-a[1])/distance,count=Math.max(1,Math.ceil(distance/spacing));
  const offsets=steps.map(([u,v])=>[ux*u-uy*v,uy*u+ux*v]);
  let peak=0;
  // Include the leading edge just after entry and the end of the move. On a
  // straight move, its own prefix cannot clear its forward semicircle.
  for(let i=0;i<=count;i++){
   const t=i?i/count:Math.min(.001/distance,.01),x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
   let engaged=0;
   for(const [dx,dy] of offsets)if(!stock.clear(x+dx,y+dy)&&++engaged>limit)return null;
   peak=Math.max(peak,engaged);
  }
  return peak*angle;
 };
}

// Near a corner the direct extension toward a missed sample may cross a
// wall. Find a nearby allowed center that reaches it, then shorten the move
// on the export lattice. This is a proposal only, checked on the full chord.
function flowRepairPoint(grid,near,target,reach,snap){
 const {hx,hy,x0,y0,nx,ny,allowed}=grid;
 const cx=Math.round((near[0]-x0)/hx),cy=Math.round((near[1]-y0)/hy);
 let witness,best=reach;
 for(let y=Math.max(0,cy-8);y<=Math.min(ny-1,cy+8);y++){
  for(let x=Math.max(0,cx-8);x<=Math.min(nx-1,cx+8);x++){
   const id=y*nx+x;if(!allowed[id])continue;
   const point=grid.point(id).map(snap),d=length(point,target);
   if(d<best){witness=point;best=d;}
  }
 }
 if(!witness)return null;
 const at=t=>near.map((v,i)=>snap(v+(witness[i]-v)*t,i));
 let lo=0,hi=1;
 for(let i=0;i<10;i++){
  const mid=(lo+hi)/2;
  if(length(at(mid),target)<=reach)hi=mid;else lo=mid;
 }
 return at(hi);
}

// Recover isolated tolerance samples by extending a previously cleared
// sweep a small distance toward the stock, with a full new cut certificate.
function repairStrandedStock(grid,geometry,p,stock,coverage,position,z,append,flow=false){
 const radius=p.radius,estimate=flow?null:engagementEstimator(radius,p.engagementDegrees,.11);
 let added=0,cutLength=0,retracts=0;
 for(const id of coverage.stranded(64)){
  const required=coverage.requires(id);
  if(!required||flow&&required!==2)continue;
  const reach=radius+(required===2?p.tolerance-grid.h*.4:0);
  const target=grid.point(id),nearby=stock.nearbySweeps(target).map(sweep=>{
   const {a,dx,dy,den}=sweep,px=target[0]-a[0],py=target[1]-a[1];
   const t=den?clamp((px*dx+py*dy)/den,0,1):0,nearest=[a[0]+t*dx,a[1]+t*dy];
   return {sweep,nearest,distance:length(nearest,target)};
  }).sort((a,b)=>a.distance-b.distance);
  let done=false;
  const witness=flow&&nearby.length?flowRepairPoint(grid,nearby[0].nearest,target,reach,p.snap):null;
  for(const {sweep,nearest,distance} of nearby.slice(0,flow?64:16)){
   if(distance<=reach+1e-9||distance>reach+p.radialEngagement*.5)continue;
   const advance=(distance-reach+.012)/distance;
   const to=witness??nearest.map((v,axis)=>p.snap(v+(target[axis]-v)*advance,axis));
   if(length(target,to)>reach)continue;
   for(const endpoint of [sweep.a,[sweep.a[0]+sweep.dx,sweep.a[1]+sweep.dy]]){
    const from=flow?endpoint.map(p.snap):endpoint;
    const span=length(from,to);
    if(span<.001||geometry.segment(from,to)<p.clearance-1e-9)continue;
    if(flow&&!stock.coversAxis(from,from))continue;
    if(estimate&&estimate(stock,from,to)===null)continue;
    if(!certifyTransferEngagement(stock,from,to,radius,p.engagementDegrees))continue;
    if(length(position,from)>1e-9){
     retracts++;
     append('retract',[...position.slice(0,2),p.safeZ]);
     append('rapid',[...from.slice(0,2),p.safeZ]);append('entry',[...from.slice(0,2),z]);
    }
    append('cut',[...to,z],{continuousEngagement:true});stock.accept(from,to);coverage.accept(from,to);
    position=to;cutLength+=span;added++;done=true;break;
   }
   if(done)break;
  }
 }
 return {position,added,cutLength,retracts};
}

function growCircularFront(geometry,p,stock,coverage,root,z,append,maxOrbit=Infinity){
 const {radius,entry,radialEngagement,engagementDegrees,clearance,tolerance,snap}=p;
 const center=entry.center,seedRadius=entry.radius-radius-.004;
 if(seedRadius<=.01)return {position:root,count:0,distance:0,peak:0};
 const sample=engagementEstimator(radius,engagementDegrees,.10);
 const chordError=Math.min(tolerance/3,radialEngagement/8);
 const polar=(r,angle)=>[snap(center[0]+r*Math.cos(angle),0),snap(center[1]-r*Math.sin(angle),1)];
 const geometryAllows=(a,b)=>geometry.segment(a,b)>=clearance-1e-9;
 const lead=polar(seedRadius,0);
 if(!geometryAllows(root,lead)||!stock.coversAxis(root,lead))return {position:root,count:0,distance:0,peak:0};
 // Retry with less outward advance, then retreat slightly into cleared stock
 // when the preceding turn left an uneven edge.
 const growthRates=[1,.65,.35,0,-.5,-1,-2],fullTurn=2*Math.PI;
 let position=root,r=seedRadius,angle=0,nominal=seedRadius;
 let count=0,distance=0,peak=0,lastTurn=0,turnRadius=seedRadius;
 for(let i=0;i<12000&&!coverage.complete();i++){
  const angleStep=Math.min(Math.PI/6,2*Math.acos(1-chordError/Math.max(radius,r+radialEngagement)));
  const nextAngle=angle+angleStep,advance=radialEngagement*angleStep/fullTurn;
  nominal+=advance;
  // The radial guide clips the outward front to the first wall or island.
  // The chord between rays still needs its own clearance and load checks.
  let guide=nominal;
  if(!geometryAllows(center,polar(guide,nextAngle))){
   let lo=seedRadius,hi=guide;
   for(let j=0;j<14&&hi-lo>.002;j++){
    const mid=(lo+hi)/2;
    if(geometryAllows(center,polar(mid,nextAngle)))lo=mid;
    else hi=mid;
   }
   guide=lo;
  }
  const from=count?position:lead;
  let candidate;
  for(const rate of growthRates){
   const nextRadius=Math.max(seedRadius,Math.min(guide,r+advance*rate));
   const to=polar(nextRadius,nextAngle),span=length(from,to);
   if(span<.004||!geometryAllows(from,to))continue;
   const load=sample(stock,from,to);
   // Certify the actual chord, including coordinate rounding, before its
   // swept disk becomes part of the cleared stock for the next candidate.
   if(load===null||!certifyTransferEngagement(stock,from,to,radius,engagementDegrees))continue;
   candidate={to,span,load,nextRadius};break;
  }
  if(!candidate)break;
  if(!count&&length(root,lead)>1e-9){
   append('cut',[...lead,z],{continuousEngagement:true});
   stock.accept(root,lead);coverage.accept(root,lead);
  }
  append('cut',[...candidate.to,z],{continuousEngagement:true,circularFront:true});
  stock.accept(from,candidate.to);coverage.accept(from,candidate.to);
  count++;distance+=candidate.span;peak=Math.max(peak,candidate.load);
  position=candidate.to;r=candidate.nextRadius;angle=nextAngle;
  if(r>=maxOrbit)break;
  if(angle>=lastTurn+fullTurn){
   if(r-turnRadius<radialEngagement*.10)break;
   lastTurn=angle;turnRadius=r;
  }
 }
 return {position,count,distance,peak};
}

// Front geometry proposes the direction of travel. Each segment is chosen
// and certified against the stock left by the moves actually accepted.
function followStockFronts(geometry,p,stock,coverage,initial,z,append){
 const {radius,engagementDegrees,clearance}=p,estimate=engagementEstimator(radius,engagementDegrees,.12,60,3);
 let position=initial,count=0,distance=0,peak=0;
 const certifiesGeometry=(a,b)=>geometry.segment(a,b)>=clearance-1e-9;
 const snap=point=>point.map((value,axis)=>p.snap(value,axis));
 const engagement=(a,b)=>{
  if(length(a,b)<.004||!certifiesGeometry(a,b))return null;
  const sampled=estimate(stock,a,b);
  return sampled!==null&&certifyTransferEngagement(stock,a,b,radius,engagementDegrees)?sampled:null;
 };
 const cutTo=(start,to,load)=>{
  if(length(position,start)>1e-9){
   append('retract',[...position,p.safeZ]);append('rapid',[...start,p.safeZ]);append('entry',[...start,z]);
  }
  append('cut',[...to,z],{continuousEngagement:true,stockFront:true});
  stock.accept(start,to);coverage.accept(start,to);
  count++;distance+=length(start,to);peak=Math.max(peak,load);position=to;
 };
 const tryTarget=(to,tangent)=>{
  const gap=length(position,to);
  if(gap<.004||stock.coversAxis(to,to))return true;
  if(gap<=radius*4){
   const load=engagement(position,to);
   if(load!==null){cutTo(position,to,load);return true;}
  }
  const direction=length(tangent,[0,0]);
  const lead=direction?to.map((value,axis)=>value-tangent[axis]*radius/direction):to;
  const candidates=[...new Set([...stock.nearbySweeps(lead),...stock.nearbySweeps(to)])].flatMap(sweep=>[sweep.a,[sweep.a[0]+sweep.dx,sweep.a[1]+sweep.dy]]);
  const tried=new Set();
  candidates.sort((a,b)=>length(a,lead)-length(b,lead));
  for(const point of candidates){
   const start=snap(point),span=length(start,to),key=start.join(',');
   if(span<.004||span>radius*3||tried.has(key)||!stock.coversAxis(start,start))continue;
   if(tried.size>=9)break;
   tried.add(key);
   const load=engagement(start,to);
   if(load!==null){cutTo(start,to,load);return true;}
  }
  return false;
 };
 for(const fronts of p.fronts){
  for(const front of fronts){
   const closed=length(front[0],front.at(-1))<1e-9;
   let points=front;
   if(closed){
    let nearest=0;
    for(let i=1;i<front.length-1;i++)if(length(position,front[i])<length(position,front[nearest]))nearest=i;
    points=[...front.slice(nearest,-1),...front.slice(0,nearest+1)];
   }else if(length(position,front.at(-1))<length(position,front[0]))points=front.slice().reverse();
   for(let i=0;i<points.length;i++){
    const point=points[i],to=snap(point),previous=points[i-1],next=points[i+1];
    const tangent=next?next.map((value,axis)=>value-point[axis]):point.map((value,axis)=>value-previous[axis]);
    if(tryTarget(to,tangent)||length(position,to)>radius*2)continue;
    // A reduced advance is a new cut proposal, verified from scratch.
    for(const advance of [.65,.35]){
     const nearer=snap(position.map((value,axis)=>value+(to[axis]-value)*advance));
     const load=engagement(position,nearer);
     if(load!==null){cutTo(position,nearer,load);break;}
    }
   }
   if(coverage.complete())return {position,count,distance,peak};
  }
 }
 return {position,count,distance,peak};
}

function clearLayer(grid,geometry,p,z,append,entryTop){
 const {h,nx,ny,allowed,point,root}=grid;
 const stock=sweptStock(p.radius,p.entry,geometry),coverage=coverageLedger(grid,p.entry,p.radius,p.tolerance-h*.4),visited=new Uint8Array(allowed.length);
 const estimate=engagementEstimator(p.radius,p.engagementDegrees,Math.min(h/2,p.radius/20));
 const verifyCut=p.transfers?engagementEstimator(p.radius,p.engagementDegrees,.027,180,1):null;
 let pending=[root];visited[root]=1;
 let heading=0,rejectedForEngagement=0,shortenedCuts=0,redirectedCuts=0,peakDegrees=0,tested=0,cutLength=0,accepted=0;
 const maxRun=Math.max(1,Math.floor(Math.min(p.radius*1.5,p.radialEngagement*3)/h));
 const runs=Array.from({length:maxRun+1},(_,n)=>n?[...new Set([n,Math.ceil(n*.75),Math.ceil(n*.5),Math.ceil(n*.25),1])]:[]);
 if(p.helix)appendHelix(p,entryTop,z,point(root),append);
 else{append('rapid',[...point(root),p.safeZ]);append('entry',[...point(root),z]);}
 const front=p.circular||p.fronts?growCircularFront(geometry,p,stock,coverage,point(root),z,append,p.fronts?p.radius*10:Infinity):null;
 let position=front?.position??point(root);
 if(front){cutLength=front.distance;accepted=front.count;peakDegrees=front.peak;}
 const wave=p.fronts?followStockFronts(geometry,p,stock,coverage,position,z,append):null;
 if(wave){position=wave.position;cutLength+=wave.distance;accepted+=wave.count;peakDegrees=Math.max(peakDegrees,wave.peak);}
 let deferred=[],lastRetry=-1;
 while(pending.length&&!coverage.complete()){
  const from=pending.pop(),a=point(from),x=from%nx,y=Math.floor(from/nx);
  let earlierBearingBlocked=false,chosen;
  for(let d=0;d<directions.length&&!chosen;d++){
   const direction=(heading+headingOrder[d])%8,[dx,dy]=directions[direction],stride=dx+dy*nx;
   let far=0;
   for(let n=1;n<=maxRun;n++){
    const tx=x+dx*n,ty=y+dy*n;if(tx<0||tx>=nx||ty<0||ty>=ny||!allowed[from+n*stride])break;
    if(!visited[from+n*stride])far=n;
   }
   let loadLimited=false;
   for(const n of runs[far]){
    const to=from+n*stride;if(visited[to])continue;
    const b=point(to);
    if(geometry.segment(a,b)<p.clearance-1e-9)continue;
    if(++tested>1200000)throw Error('Adaptive clearing exceeded its planning work limit.');
    const peak=estimate(stock,a,b);
    if(peak===null||verifyCut?.(stock,a,b)===null){rejectedForEngagement++;loadLimited=true;continue;}
    chosen={to,b,direction,stride,n,peak,shortened:loadLimited,redirected:earlierBearingBlocked};
    break;
   }
   if(loadLimited)earlierBearingBlocked=true;
  }
  if(!chosen){if(earlierBearingBlocked)deferred.push(from);}
  else{
   if(length(position,a)>1e-9){
    append('retract',[...position,p.safeZ]);
    append('rapid',[...a,p.safeZ]);
    append('entry',[...a,z]);
   }
   const adjustment=chosen.shortened||chosen.redirected?{shortened:chosen.shortened,redirected:chosen.redirected}:null;
   append('cut',[...chosen.b,z],adjustment);
   stock.accept(a,chosen.b);coverage.accept(a,chosen.b);
   accepted++;cutLength+=length(a,chosen.b);peakDegrees=Math.max(peakDegrees,chosen.peak);
   if(chosen.shortened)shortenedCuts++;
   if(chosen.redirected)redirectedCuts++;
   // Each intermediate lattice center shares the verified sweep and is a safe re-entry site.
   pending.push(from);
   for(let n=1;n<=chosen.n;n++){
    const id=from+n*chosen.stride;
    if(!visited[id]){visited[id]=1;pending.push(id);}
   }
   position=chosen.b;heading=chosen.direction;
  }
  if(!pending.length&&deferred.length&&accepted!==lastRetry){
   pending=deferred;deferred=[];lastRetry=accepted;
  }
 }
 if(p.transfers&&!coverage.complete()){
  const repair=repairStrandedStock(grid,geometry,p,stock,coverage,position,z,append);
  position=repair.position;accepted+=repair.added;cutLength+=repair.cutLength;
 }
 append('retract',[...position,p.safeZ]);
 return {z,peakDegrees,rejectedForEngagement,shortenedCuts,redirectedCuts,cutLength,accepted,frontCuts:wave?.count??0,frontLength:wave?.distance??0,
  circularCuts:front?.count??0,circularLength:front?.distance??0,...coverage.areas()};
}

const pointSegmentDistance=(x,y,a,b)=>{
 const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
 const t=q?clamp(((x-a[0])*dx+(y-a[1])*dy)/q,0,1):0;
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
};

// Cover the continuous swept disk with bounded squares. A square is safe
// only if an earlier capsule contains it in full, or it lies outside the
// proposed sweep. An unresolved square keeps the original feed move.
export function sweepAlreadyClear(stock,a,b,radius,extra=null){
 const kernel=stock.passageKernel?.(radius);
 if(kernel){
  if(!extra)return !!kernel.stock_sweep_clear(a[0],a[1],b[0],b[1],false,0,0,0,0);
  const [c,d]=extra;
  return !!kernel.stock_sweep_clear(a[0],a[1],b[0],b[1],true,c[0],c[1],d[0],d[1]);
 }
 for(let i=0;i<=8;i++){
  const t=i/8,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
  for(let j=0;j<12;j++){
   const u=j*Math.PI/6,px=x+radius*Math.cos(u),py=y+radius*Math.sin(u);
   if(!stock.clear(px,py)&&!(extra&&pointSegmentDistance(px,py,...extra)<=radius))return false;
  }
 }
 const tile=radius/4,stack=[];
 for(let x=Math.min(a[0],b[0])-radius;x<Math.max(a[0],b[0])+radius;x+=tile)
  for(let y=Math.min(a[1],b[1])-radius;y<Math.max(a[1],b[1])+radius;y+=tile)stack.push([x+tile/2,y+tile/2,tile/2]);
 while(stack.length){
  const [x,y,h]=stack.pop(),diagonal=h*Math.SQRT2;
  if(pointSegmentDistance(x,y,a,b)>radius+diagonal)continue;
  if(stock.certifies(x,y,diagonal)||extra&&pointSegmentDistance(x,y,...extra)+diagonal<=radius)continue;
  if(h<.016)return false;
  const k=h/2;
  for(const dx of [-k,k])for(const dy of [-k,k])stack.push([x+dx,y+dy,k]);
 }
 return true;
}

// Tool-center edges are retained only after their complete cutter sweep is
// known clear. Route over those edges when a direct same-depth link fails.
function clearedRoutes(grid){
 const nodes=new Map(),key=p=>p.slice(0,2).map(v=>Math.round(v*1e9)).join(',');
 const node=p=>{const id=key(p);if(!nodes.has(id))nodes.set(id,{p,edges:new Set()});return nodes.get(id);};
 const add=(a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],axis=Math.abs(dx)>=Math.abs(dy)?0:1,delta=b[axis]-a[axis];
  if(Math.abs(delta)<1e-10)return;
  const origin=axis?grid.y0:grid.x0,step=axis?grid.hy:grid.hx,low=Math.ceil((Math.min(a[axis],b[axis])-origin)/step),high=Math.floor((Math.max(a[axis],b[axis])-origin)/step);
  const points=[{t:0,p:a},{t:1,p:b}];
  for(let i=low;i<=high;i++){
   const t=(origin+i*step-a[axis])/delta;if(t<=0||t>=1)continue;
   const p=[a[0]+dx*t,a[1]+dy*t,a[2]],other=axis?grid.x0:grid.y0,gap=axis?grid.hx:grid.hy;
   if(Math.abs((p[1-axis]-other)/gap-Math.round((p[1-axis]-other)/gap))*gap<1e-9)points.push({t,p});
  }
  points.sort((x,y)=>x.t-y.t);
  for(let i=1;i<points.length;i++){
   const before=node(points[i-1].p),after=node(points[i].p);
   if(before!==after){before.edges.add(after);after.edges.add(before);}
  }
 };
 return {add,find(a,b){
  const start=nodes.get(key(a)),goal=nodes.get(key(b));if(!start||!goal||length(a,b)>12)return null;
  const pending=[{node:start,cost:0}],history=new Map([[start,{cost:0,parent:null}]]);
  for(let visited=0;pending.length&&visited<220;visited++){
   pending.sort((x,y)=>(y.cost+length(y.node.p,b))-(x.cost+length(x.node.p,b)));
   const item=pending.pop(),current=item.node;if(item.cost!==history.get(current).cost)continue;
   if(current===goal){const path=[];for(let n=goal;n!==start;n=history.get(n).parent)path.push(n.p);return path.reverse();}
   for(const next of current.edges){
    const cost=item.cost+length(current.p,next.p);
    if(cost+length(next.p,b)>12||cost>=(history.get(next)?.cost??Infinity))continue;
    history.set(next,{cost,parent:current});pending.push({node:next,cost});
   }
  }
  return null;
 }};
}

const engagementSectorAngle=Math.PI/180;
// The width swept per unit of forward motion is the projection of the
// engaged sectors onto the axis normal to travel. A short central contact
// can remove more than a longer tangential one at the same programmed feed.
const sectorWidths=Float64Array.from({length:180},(_,i)=>
 Math.sin((i-89)*engagementSectorAngle)-Math.sin((i-90)*engagementSectorAngle));
let engagementOffsetRadius;
const engagementOffsetCache=new Map();
function engagementOffsets(radius,heading){
 if(radius!==engagementOffsetRadius){engagementOffsetCache.clear();engagementOffsetRadius=radius;}
 const cached=engagementOffsetCache.get(heading);
 if(cached)return cached;
 const offsets=new Float64Array(360);
 for(let i=0;i<180;i++){
  const theta=heading+(i-89.5)*engagementSectorAngle;
  offsets[2*i]=radius*Math.cos(theta);offsets[2*i+1]=radius*Math.sin(theta);
 }
 if(engagementOffsetCache.size>=1024)engagementOffsetCache.delete(engagementOffsetCache.keys().next().value);
 engagementOffsetCache.set(heading,offsets);return offsets;
}

// Each angular bin is bounded across a complete interval of tool travel.
// Unresolved bins count as stock, even when the midpoint looks clear.
export function certifyTransferEngagement(stock,a,b,radius,target,radialLimit=Infinity){
 const distance=length(a,b),heading=Math.atan2(b[1]-a[1],b[0]-a[0]),count=Math.max(1,Math.ceil(distance/.027));
 const halfInterval=distance/(2*count),angularMargin=2*radius*Math.sin(engagementSectorAngle/4),limit=Math.floor(target+1e-8);
 const offsets=engagementOffsets(radius,heading);
 if(stock.checkCut&&stock.radius===radius&&count<=0x7ffffff0)
  return stock.checkCut(a,b,count,halfInterval,angularMargin,limit,radialLimit,offsets,stock.tentative);
 const certifySpan=(first,end)=>{
  const span=end-first,t=(first+span/2)/count,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
  // The larger disk encloses the original certificates for this entire
  // span. Subdivide where there is not enough clearance to prove it at once.
  const margin=span*halfInterval+angularMargin+(span>1?1e-10:0);
  let unresolved=0,clearNeeded=180-limit,width=0;
  for(let i=0;i<offsets.length;i+=2){
   if(stock.certifies(x+offsets[i],y+offsets[i+1],margin)){
    if(--clearNeeded===0&&radialLimit===Infinity)return true;
    continue;
   }
   if(radialLimit!==Infinity)width+=radius*sectorWidths[i/2];
   if(++unresolved>limit||width>radialLimit+1e-10){
    if(span===1)return false;
    const mid=first+Math.floor(span/2);
    return certifySpan(mid,end)&&certifySpan(first,mid);
   }
  }
  return true;
 };
 // The tip of a proposed move is commonly where a widened cut first
 // overloads. Check the same intervals in reverse to reject it sooner.
 for(let first=Math.floor((count-1)/8)*8;first>=0;first-=8)if(!certifySpan(first,Math.min(count,first+8)))return false;
 return true;
}

function shortenLayer(moves,geometry,p,start,grid){
 const stock=sweptStock(p.radius,p.entry,geometry),result=[],cuts=[],routes=clearedRoutes(grid);
 let previous=start,root=null;
 for(const move of moves){
  if(!root){result.push(move);if(['entry','entry-transit'].includes(move.kind))root=move.to;}
  else if(move.kind==='cut')cuts.push({a:previous,move});
  previous=move.to;
 }
 let position=root,cutLength=0,omitted=0,shortcuts=0,airTrimmed=0,cuttingTransfers=0;
 const append=(kind,to,continuousEngagement=false)=>result.push(continuousEngagement?{kind,to,continuousEngagement}:{kind,to});
 const estimate=p.transfers?engagementEstimator(p.radius,p.engagementDegrees,.027,180,1):engagementEstimator(p.radius,p.engagementDegrees,.027);
 const certify=(a,b)=>geometry.segment(a,b)>=p.clearance-1e-9;
 const estimateTransfer=engagementEstimator(p.radius,p.engagementDegrees,.13);
 for(let i=0;i<cuts.length;i++){
  const {a,move}=cuts[i];
  if(!move.circularFront&&!move.stockFront&&sweepAlreadyClear(stock,a,move.to,p.radius)){omitted++;continue;}
  let b=move.to,end=i,oldLength=length(a,b);
  // Shorten consecutive low-bite detours only if the new capsule and
  // prior stock fully cover every swept capsule being replaced.
  for(let j=i+1;j<Math.min(cuts.length,i+5)&&length(cuts[j-1].move.to,cuts[j].a)<1e-9;j++){
   if(move.continuousEngagement||cuts[j].move.continuousEngagement)break;
   const c=cuts[j].move.to;oldLength+=length(cuts[j].a,c);
   if(length(a,c)+.08>=oldLength||length(a,c)<1e-9||!certify(a,c)||estimate(stock,a,c)===null)continue;
   const span=cuts.slice(i,j+1);
   if(span.every(({a:from,move:item})=>sweepAlreadyClear(stock,from,item.to,p.radius,[a,c]))){b=c;end=j;}
  }
  const at=t=>a.map((value,axis)=>axis===2?a[2]:p.snap((1-t)*value+t*b[axis],axis));
  let from=a,to=b;
  for(const t of move.continuousEngagement?[]:[.75,.5,.25]){
   if(t*length(a,b)<.15)break;
   const pivot=at(t);
   if(sweepAlreadyClear(stock,a,pivot,p.radius)&&(!p.transfers||estimate(stock,pivot,b)!==null)){from=pivot;airTrimmed+=length(a,pivot);break;}
  }
  for(const t of move.continuousEngagement?[]:[.25,.5,.75]){
   const pivot=at(t);
   if(length(pivot,b)<.15||length(from,pivot)<.1||length(a,pivot)<=length(a,from))continue;
   if(sweepAlreadyClear(stock,pivot,b,p.radius,[from,pivot])&&(!p.transfers||estimate(stock,from,pivot)!==null)){to=pivot;airTrimmed+=length(pivot,b);break;}
  }
  if(length(position,from)>1e-9){
   const direct=certify(position,from);
   if(direct&&(p.transfers&&stock.coversAxis(position,from)||sweepAlreadyClear(stock,position,from,p.radius))){
    append('link',from);routes.add(position,from);
   }else if(p.transfers&&direct&&length(position,from)<=p.radius*8&&estimateTransfer(stock,position,from)!==null&&
      certifyTransferEngagement(stock,position,from,p.radius,p.engagementDegrees)){
    // This is a feed cut, never a rapid or a link through uncleared stock.
    append('cut',from,true);stock.accept(position,from);routes.add(position,from);
    cutLength+=length(position,from);cuttingTransfers++;
   }else{
    const route=routes.find(position,from);
    if(route){for(const point of route)append('link',point);}
    else{append('retract',[...position.slice(0,2),p.safeZ]);append('rapid',[...from.slice(0,2),p.safeZ]);append('entry',from);}
   }
  }
  if(end!==i)shortcuts++;
  result.push({...move,to});
  stock.accept(from,to);routes.add(from,to);cutLength+=length(from,to);position=to;i=end;
 }
 append('retract',[...position.slice(0,2),p.safeZ]);
 return {moves:result,cutLength,omitted,shortcuts,airTrimmed,cuttingTransfers};
}

// Polygonal helix with a full level revolution. Because the orbit radius is
// smaller than the tool radius, the bottom sweep fills the polygon and its
// cutter-radius offset. Its inscribed disk is the certified starting stock.
function helixSetup(entry,radius,geometry,stockToLeave,snap,lattice){
 const steps=adaptive2DHelixSteps,orbit=adaptive2DHelixOrbit(entry,radius,lattice),angle=entry.rampAngle;
 if(!(angle>0&&angle<=10)||!(orbit>0&&orbit<radius)||geometry.query(entry.center)<radius+orbit+stockToLeave+.003)
  throw Error('No valid helical entry fits at this center with the given tool, ramp angle and allowance.');
 const polygon=Array.from({length:steps},(_,i)=>{
  const a=-i*2*Math.PI/steps;return [snap(entry.center[0]+orbit*Math.cos(a),0),snap(entry.center[1]+orbit*Math.sin(a),1)];
 });
 return {steps,polygon,maxDrop:2*orbit*Math.sin(Math.PI/steps)*Math.tan(angle*Math.PI/180)};
}

function appendHelix(p,fromZ,toZ,root,append){
 const {steps,polygon,maxDrop}=p.helix,turns=Math.max(1,Math.ceil((fromZ-toZ)/(steps*(maxDrop-(p.lattice?.0015:0)))));
 if(!Number.isSafeInteger(turns)||turns*steps>20000)throw Error('Helical entry exceeds its move limit.');
 const count=turns*steps;
 append('rapid',[...polygon[0],p.safeZ]);
 // The first approach ends on top of stock. For later layers this is the
 // exact start/end point of the previous level revolution.
 append('entry-approach',[...polygon[0],fromZ]);
 for(let i=1;i<=count+steps;i++){
  const z=i<count?p.snap(fromZ+(toZ-fromZ)*i/count,2):toZ;
  append(i<=count?'helix':'helix-floor',[...polygon[i%steps],z]);
 }
 append('entry-transit',[...root,toZ]);
}

/**
 * Plan a vertically extruded pocket from polygon rings, in work coordinates.
 * All lengths are in mm. radialEngagement is a width, normalized to the
 * straight-pass engagement angle. topZ and bottomZ are already resolved cut
 * limits, including any axial allowance. stockToLeave is radial only.
 *
 * entry describes either a verified pilot through bottomZ or a helix with a
 * caller-supplied tool-compatible rampAngle (degrees). safeZ must
 * clear the stock and the setup. Cut moves are feed moves. Entry and retract
 * moves stay vertical in a cleared column, with XY travel at safeZ only.
 * The shortened strategy removes redundant sweeps. The transfers strategy
 * additionally searches for load-verified cuts between same-depth passes. An incomplete result
 * clears only the reported layers.
 */
// Coordinates have already been rounded to the export lattice. Use integer
// direction tests so the swept capsule is unchanged by joining straight moves.
export function sameRoundedDirection(a,b,c){
 if(a[2]!==b[2]||b[2]!==c[2])return false;
 const ux=Math.round((b[0]-a[0])*1000),uy=Math.round((b[1]-a[1])*1000);
 const vx=Math.round((c[0]-b[0])*1000),vy=Math.round((c[1]-b[1])*1000);
 return ux*vy===uy*vx&&ux*vx+uy*vy>0;
}

const adaptivePlaneStarts=new Set(['entry-transit','open-entry']);
const adaptiveHelixMoves=new Set(['rapid','entry-approach','helix','helix-floor']);
const adaptivePlaneMoves=new Set(['entry-transit','open-entry','cut','link','entry','rapid','retract']);
const adaptiveAtClearance=move=>move.kind==='rapid'||move.kind==='retract';

function adaptivePlanarRanges(plan){
 if(!plan.layers||plan.layers.length<2)return [];
 const ranges=[];
 let offset=0;
 for(const layer of plan.layers){
  const end=offset+layer.moveCount;
  if(layer.firstMove!==offset||!Number.isSafeInteger(end)||end<=offset||end>plan.moves.length||
     plan.moves[end-1].kind!=='retract')return [];
  let start=offset;
  while(start<end&&adaptiveHelixMoves.has(plan.moves[start].kind))start++;
  if(start===end||!adaptivePlaneStarts.has(plan.moves[start].kind))return [];
  for(let i=start;i<end;i++){
   const move=plan.moves[i];
   if(!adaptivePlaneMoves.has(move.kind)||i>start&&adaptivePlaneStarts.has(move.kind)||
      !adaptiveAtClearance(move)&&move.to[2]!==layer.z)return [];
  }
  ranges.push({start,end,z:layer.z});offset=end;
 }
 return offset===plan.moves.length?ranges:[];
}

function sameAdaptivePlane(template,source,start,end,z){
 if(end-start!==template.input.length)return false;
 return template.input.every((before,i)=>{
  const after=source[start+i];
  return before.kind===after.kind&&before.continuousEngagement===after.continuousEngagement&&
   before.to[0]===after.to[0]&&before.to[1]===after.to[1]&&
   after.to[2]===(adaptiveAtClearance(before)?before.to[2]:z);
 });
}

export function verifyAdaptive2DMoves(plan,pocket,entry,radius,{certifyStraight,compactCertifiedCuts=false,reusePlanarLayers=false}={}){
 const geometry=pocketGeometry(pocket.outer,pocket.islands),stockForLayer=()=>sweptStock(radius,entry,geometry),estimate=engagementEstimator(radius,plan.engagementTargetDegrees,.027,180,1);
 const moves=[],planes=reusePlanarLayers?adaptivePlanarRanges(plan):[];
 let a=plan.start,stock,plane,template,planeIndex=0;
 const clear=(from,to)=>stock&&(stock.coversAxis(from,to)||sweepAlreadyClear(stock,from,to,radius));
 for(let i=0;i<plan.moves.length;i++){
  const move=plan.moves[i],b=move.to;
  if(i===planes[planeIndex]?.start){
   const range=planes[planeIndex++];
   if(template&&sameAdaptivePlane(template,plan.moves,i,range.end,range.z)){
    // A full-level helix establishes the same pilot at each depth. Exact
    // rounded XY repeats encounter the same starting stock and fixed limits.
    // Each layer's helix still goes through its own 3D checks in the caller.
    for(const saved of template.output)
     moves.push(adaptiveAtClearance(saved)?saved:{...saved,to:[saved.to[0],saved.to[1],range.z]});
    i=range.end-1;a=plan.moves[i].to;stock=undefined;
    continue;
   }
   plane={...range,outputStart:moves.length};
  }
  if(adaptivePlaneStarts.has(move.kind))stock=stockForLayer();
  if(move.kind==='open-entry'&&(!entry.stockBounds||!stock?.certifies(b[0],b[1],radius+.002)||!certifyStraight?.(b,b)))
   throw Error('A entrada pela borda não ficou livre no percurso arredondado.');
  if(move.kind==='entry'||move.kind==='link'){
   if(!clear(move.kind==='entry'?b:a,b))throw Error('Não foi possível verificar a ligação ou descida no percurso arredondado.');
  }
  if(move.kind==='cut'&&length(a,b)>1e-9){
   const verified=move.continuousEngagement
    ?certifyTransferEngagement(stock,a,b,radius,plan.engagementTargetDegrees)
    :estimate(stock,a,b)!==null;
   if(!verified)throw Error('O percurso arredondado excede o engajamento verificado.');
  }
  let end=i,to=b;
  if(certifyStraight&&(!move.continuousEngagement||compactCertifiedCuts&&move.kind==='cut')&&(move.kind==='cut'||move.kind==='link')){
   for(let j=i+1;j<plan.moves.length;j++){
    const next=plan.moves[j];
    if(next.kind!==move.kind||!!next.continuousEngagement!==!!move.continuousEngagement||!sameRoundedDirection(a,to,next.to))break;
    // The union of the verified collinear links covers the full longer sweep.
    if(move.kind==='link'&&!clear(to,next.to))break;
    end=j;to=next.to;
   }
   const certifiesCut=()=>move.continuousEngagement?certifyTransferEngagement(stock,a,to,radius,plan.engagementTargetDegrees):estimate(stock,a,to)!==null;
   if(end!==i&&(!certifyStraight(a,to)||move.kind==='cut'&&!certifiesCut())){
    end=i;to=b;
   }
  }
  if(move.kind==='cut')stock.accept(a,to);
  moves.push(end===i?move:{...move,to});
  if(plane?.end===end+1){
   template={input:plan.moves.slice(plane.start,plane.end),output:moves.slice(plane.outputStart)};
   plane=null;
  }
  i=end;a=to;
 }
 return moves;
}

export function tryAdaptive2DOpenPlan(pocket,stockBounds,{diameter,stepdown,radialEngagement,stockToLeave,topZ,bottomZ,safeZ,tolerance,lattice,certifyStraight}){
 const radius=diameter/2,clearance=radius+stockToLeave+.003,entry={stockBounds,center:stockBounds.min,radius:0};
 const snap=(v,i)=>lattice[i]+Math.round((v-lattice[i])*1000)/1000;
 const {engagementDegrees}=adaptive2DPrecision(diameter,radialEngagement,tolerance);
 const pad=clearance+radius+.03,[x0,y0]=stockBounds.min.map(v=>v-pad),[x1,y1]=stockBounds.max.map(v=>v+pad);
 const geometry=pocketGeometry([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],pocket.islands);
 const count=Math.ceil((topZ-bottomZ)/stepdown-1e-10);
 if(count<1||count>1000)return null;
 const grid=centerGrid(geometry,entry,radius,clearance,tolerance,lattice);
 if(!grid?.target.length)return null;
 // Try wider passes first. If a corner cannot be certified, restart from
 // untouched stock with a smaller advance per turn.
 for(const advanceFactor of [.95,.65,.45]){
  const stock=sweptStock(radius,entry,geometry),coverage=coverageLedger(grid,entry,radius,tolerance-grid.h*.4),layout=[];
  const enter=point=>{
   if(!stock.certifies(point[0],point[1],radius+.002)||!certifyStraight(point,point))return false;
   layout.push({kind:'open-entry',to:point});return true;
  };
  const cut=to=>{
   const from=layout.at(-1).to;
   if(length(from,to)<1e-9)return true;
   if(!certifyStraight(from,to)||!certifyTransferEngagement(stock,from,to,radius,engagementDegrees))return false;
   layout.push({kind:'cut',to,continuousEngagement:true});
   stock.accept(from,to);coverage.accept(from,to);return true;
  };
  if(!traceAdaptive2DOpenSpiral({stockBounds,radius,radialEngagement,clearance,tolerance,snap,enter,cut,advanceFactor})||!coverage.complete())continue;
  layout.push({kind:'retract',to:layout.at(-1).to});
  if(layout.length*count>250000)return null;
  const layers=[],moves=[],areas=coverage.areas();
  for(let i=1;i<=count;i++){
   const z=snap(Math.max(bottomZ,topZ-i*stepdown),2);
   layers.push({z,firstMove:moves.length,moveCount:layout.length,...areas});
   for(const move of layout)moves.push({...move,to:[...move.to,move.kind==='retract'?safeZ:z]});
  }
  entry.center=layout[0].to.slice();
  return {entry,plan:{start:[...entry.center,safeZ],moves,layers,engagementTargetDegrees:engagementDegrees,coverageResolution:grid.h,complete:true}};
 }
 return null;
}

export function adaptive2DPrecision(diameter,radialEngagement,requestedTolerance){
 if(!Number.isFinite(diameter)||diameter<=0)throw Error('Diâmetro da fresa inválido.');
 if(!Number.isFinite(radialEngagement)||radialEngagement<=0||radialEngagement>diameter/2)
  throw Error('No Adaptativo 2D, a carga ótima deve ser maior que zero e até metade do diâmetro da fresa.');
 if(!Number.isFinite(requestedTolerance)||requestedTolerance<=0)throw Error('Informe uma tolerância do percurso maior que zero.');
 const radius=diameter/2,minimumAngle=12,engagementDegrees=Math.acos(1-radialEngagement/radius)*180/Math.PI;
 const minimum=radius*(1-Math.cos(minimumAngle*Math.PI/180));
 if(radialEngagement<minimum){
  throw Error('Carga ótima insuficiente para esta fresa. Carga ótima mínima · '+(Math.ceil(minimum*1000)/1000).toFixed(3)+' mm.');
 }
 return {engagementDegrees,tolerance:Math.min(requestedTolerance,diameter/8,radialEngagement/2)};
}

export function planAdaptive2D({outer,islands=[]},{tool,diameter,stepdown,radialEngagement,stockToLeave=0,topZ,bottomZ,safeZ,entry,tolerance=.2,strategy='baseline',lattice,linkTiming,waveLayout},progress){
 if(!['baseline','shortened','transfers','circular','fronts','flow'].includes(strategy))throw Error('Unknown adaptive simulation strategy.');
 if(tool!=='flat')throw Error('Adaptive 2D requires a flat-end mill.');
 if(![stepdown,stockToLeave,topZ,bottomZ,safeZ].every(Number.isFinite)||
    stepdown<=0||stockToLeave<0||bottomZ>=topZ||safeZ<=topZ)throw Error('Invalid Adaptive 2D cutting parameters.');
 const precision=adaptive2DPrecision(diameter,radialEngagement,tolerance),{engagementDegrees}=precision;
 if(tolerance>precision.tolerance)throw Error('Tolerância acima do limite do Adaptativo 2D.');
 const radius=diameter/2,clearance=radius+stockToLeave+.003,geometry=pocketGeometry(outer,islands);
 if(!entry||!Array.isArray(entry.center)||entry.center.length!==2||!entry.center.every(Number.isFinite)||!Number.isFinite(entry.radius)||entry.radius<=radius)
  throw Error('A valid helix or verified pilot opening is required.');
 const snap=(v,i)=>lattice?lattice[i]+Math.round((v-lattice[i])*1000)/1000:v;
 const helix=entry.mode==='helix'?helixSetup(entry,radius,geometry,stockToLeave,snap,lattice):null;
 if(!helix&&(!Number.isFinite(entry.bottomZ)||entry.bottomZ>bottomZ||geometry.query(entry.center)<entry.radius+stockToLeave+.003))
  throw Error('A verified pilot opening inside the pocket is required through the final depth.');
 const layers=[],moves=[];
 const count=Math.ceil((topZ-bottomZ)/stepdown-1e-10);
 if(count<1||count>1000)throw Error('Too many Adaptive 2D layers.');
 const params={radius,clearance,radialEngagement,engagementDegrees,tolerance,safeZ,entry,helix,snap,lattice,linkTiming,waveLayout,
  transfers:['transfers','circular','fronts'].includes(strategy),circular:strategy==='circular'};
 const grid=centerGrid(geometry,entry,radius,clearance,tolerance,lattice);
 if(strategy==='fronts'){
  params.fronts=adaptive2DFronts(grid,entry,radius,radialEngagement);
 }
 let layerTemplate;
 for(let i=1;i<=count;i++){
  progress?.({message:'Calculando camadas do Adaptativo 2D…',current:i,total:count,gridCells:grid.nx*grid.ny});
  const z=snap(Math.max(bottomZ,topZ-i*stepdown),2),original=[],start=moves.at(-1)?.to??[...entry.center,safeZ],firstMove=moves.length;
  const append=(kind,to,adjustment)=>original.push(adjustment?.continuousEngagement?{kind,to,...adjustment}:adjustment?{kind,to,adjustment}:{kind,to});
  let layer;
  if(layerTemplate)layer={...layerTemplate.layer,z};
  else if(strategy==='flow'){
   const root=grid.point(grid.root).map(snap);
   if(helix)appendHelix(params,topZ,z,root,append);
   else{append('rapid',[...root,safeZ]);append('entry',[...root,z]);}
   const stock=sweptStock(radius,entry,geometry),coverage=coverageLedger(grid,entry,radius,tolerance-grid.h*.4);
   const wave=traceAdaptive2DWave({geometry,stock,coverage,p:params,root,z,append,
    certifyEngagement:certifyTransferEngagement,clearedSweep:(stock,a,b,r)=>stock.coversAxis(a,b)||sweepAlreadyClear(stock,a,b,r)});
   // Only retry a failed wave. A first cut can open a certified approach
   // to a neighboring sample. Keep the final retract after both passes.
   const residual=coverage.areas();
   if(residual.remainingBeyondTolerance>0&&residual.remainingArea<=residual.reachableArea*.0025&&original.at(-1)?.kind==='retract'){
    let position=original.pop().to.slice(0,2);
    for(let pass=0;pass<2;pass++){
     const repair=repairStrandedStock(grid,geometry,params,stock,coverage,position,z,append,true);
     position=repair.position;
     wave.frontCuts+=repair.added;wave.frontLength+=repair.cutLength;wave.retracts+=repair.retracts;
     if(!repair.added||!coverage.areas().remainingBeyondTolerance)break;
    }
    append('retract',[...position,safeZ]);
   }
   layer={z,...wave,...coverage.areas()};
  }else layer=clearLayer(grid,geometry,params,z,append,layers.at(-1)?.z??topZ);
  if(layerTemplate){
   // The protected XY pocket is the same at every layer. Regenerate the
   // helix for this actual depth, then reuse the certified cutting layout.
   appendHelix(params,layers.at(-1).z,z,grid.point(grid.root),append);
   for(const move of original)moves.push(move);
   for(const move of layerTemplate.clearing){
    moves.push(move.kind==='rapid'||move.kind==='retract'?move:{...move,to:[...move.to.slice(0,2),z]});
   }
  }else if(strategy==='flow'){
   for(const move of original)moves.push(move);
   if(helix)layerTemplate={layer,clearing:original.slice(original.findIndex(move=>move.kind==='entry-transit')+1)};
  }else if(strategy!=='baseline'){
   const reduced=shortenLayer(original,geometry,params,start,grid);
   for(const move of reduced.moves)moves.push(move);
   Object.assign(layer,{cutLength:reduced.cutLength,omittedAirSweeps:reduced.omitted,shortcuts:reduced.shortcuts,airTrimmed:reduced.airTrimmed,cuttingTransfers:reduced.cuttingTransfers});
   if(helix){
    const startClearing=reduced.moves.findIndex(move=>move.kind==='entry-transit')+1;
    layerTemplate={layer,clearing:reduced.moves.slice(startClearing)};
   }
  }else for(const move of original)moves.push(move);
  layers.push({...layer,firstMove,moveCount:moves.length-firstMove});
  // A deeper pass may exceed stepdown if the previous layer stalled.
  if(layer.remainingBeyondTolerance>0)break;
 }
 return {start:[...entry.center,safeZ],moves,layers,engagementTargetDegrees:engagementDegrees,coverageResolution:grid.h,
  complete:layers.length===count&&layers.at(-1).remainingBeyondTolerance===0};
}
