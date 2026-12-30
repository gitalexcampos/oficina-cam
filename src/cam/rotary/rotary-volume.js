// One occupancy grid in the spindle's material coordinates. The cutting field
// is temporary, local to an index. Never rotate or interpolate the surviving
// material when changing A: only the query into the cutter field rotates.
const MiB=1024*1024; // one byte per material cell
const levels={
 standard:{mm:.50,minAxis:48,maxAxis:192,budget:2*MiB},
 detail:  {mm:.25,minAxis:96,maxAxis:480,budget:10*MiB},
 finish:  {mm:.125,minAxis:144,maxAxis:768,budget:20*MiB}
};
function sampling(dimensions,quality){
 const {mm,minAxis,maxAxis,budget}=levels[quality];
 const size=Math.max(...dimensions),requestedSpacing=Math.min(mm,size/minAxis);
 const shape=h=>dimensions.map(v=>Math.max(1,Math.min(maxAxis,Math.ceil(v/h))));
 const count=h=>shape(h).reduce((n,v)=>n*v,1);
 let h=Math.max(requestedSpacing,size/maxAxis);
 if(count(h)>budget){
  let lo=h,hi=size;
  for(let i=0;i<36;i++){
   const mid=(lo+hi)/2;
   if(count(mid)>budget)lo=mid;else hi=mid;
  }
  h=hi;
 }
 const [nx,ny,nz]=shape(h);
 return {nx,ny,nz,requestedSpacing,samplingLimited:h>requestedSpacing*(1+1e-9)};
}

export function createRotaryVolume(config,quality='detail'){
 const {length,width,height,shape,reverse}=config;
 if(!Object.hasOwn(levels,quality)||!['box','cylinder'].includes(shape)||
    ![length,width,height].every(v=>Number.isFinite(v)&&v>0&&v<=10000)||
    shape==='cylinder'&&width!==height)throw Error('Invalid 3+1 volume');
 const grid=sampling([length,width,height],quality),{nx,ny,nz}=grid;
 const dx=length/nx,dy=width/ny,dz=height/nz,x0=-length/2,y0=-width/2,z0=-height/2;
 const cells=new Uint8Array(nx*ny*nz),cellVolume=dx*dy*dz;
 const volume={...grid,quality,dx,dy,dz,x0,y0,z0,cells,revision:0,removed:0,
  effectiveSpacing:Math.max(dx,dy,dz),reset,begin,apply};
 let cutCount=0,projection=null;
 function reset(){
  projection=null;cutCount=0;volume.removed=0;
  if(shape==='box')cells.fill(1);
  else{
   // Each cylindrical slice is a single span of full rows in memory.
   cells.fill(0);
   for(let k=0;k<nz;k++){
    const z=z0+(k+.5)*dz,r=Math.sqrt(Math.max(0,width*width/4-z*z));
    const lo=Math.max(0,Math.ceil((-r-y0)/dy-.5-1e-10));
    cells.fill(1,(k*ny+lo)*nx,((k+1)*ny-lo)*nx);
   }
  }
  volume.dirty={x0:0,y0:0,z0:0,x1:nx,y1:ny,z1:nz};
  volume.revision++;
 }
 function begin(angle,origin,field){
  const [ox,oy,oz]=origin;
  const {nx:sx,ny:sy,dx:hx,dy:hy,x0:left,y0:front}=field;
  if(![angle,ox,oy,oz,left,front,hx,hy].every(Number.isFinite)||
     !Number.isInteger(sx)||!Number.isInteger(sy)||sx<1||sy<1||hx<=0||hy<=0||
     sx*sy!==field.heights.length||sx*sy!==field.initialHeights.length)
   throw Error('Invalid 3+1 cutting field');
  const a=(reverse?-angle:angle)*Math.PI/180;
  const snap=v=>Math.abs(v)<1e-12?0:v,cs=snap(Math.cos(a)),sn=snap(Math.sin(a));
  const halfY=shape==='cylinder'?width/2:(Math.abs(cs)*width+Math.abs(sn)*height)/2;
  const halfZ=shape==='cylinder'?width/2:(Math.abs(sn)*width+Math.abs(cs)*height)/2;
  if(left>ox-length/2+1e-6||left+sx*hx<ox+length/2-1e-6||
     front>oy-halfY+1e-6||front+sy*hy<oy+halfY-1e-6)
   throw Error('Incomplete 3+1 cutting field');
  // createStock may have seeded an envelope or rest material. We need only
  // the deepest actual sweep. Its bottom was also captured by the Wasm kernel.
  // Fall back to the existing JS kernel if that binding would clip a cut.
  if(field.bottom>oz-halfZ+1e-7){
   field.bottom=oz-halfZ;
   field.heights=field.initialHeights.slice();
  }
  field.maxInitialHeight=field.top=oz+halfZ;
  field.initialHeights.fill(field.top);
  field.heights.fill(field.top);
  field.removed=0;field.revision++;

  // A is parallel to X. Every X slice therefore shares one mapping of all
  // YZ centres to tool-space Y columns. Order each column from high to low
  // so each physical cell is visited at most once during this entire index.
  const bins=Array.from({length:sy},()=>[]);
  const depth=new Float64Array(ny*nz),xs=new Uint32Array(nx);
  for(let i=0;i<nx;i++)xs[i]=Math.max(0,Math.min(sx-1,Math.floor((ox+x0+(i+.5)*dx-left)/hx+1e-10)));
  for(let k=0;k<nz;k++){
   const z=z0+(k+.5)*dz;
   for(let j=0;j<ny;j++){
    const y=y0+(j+.5)*dy;
    if(shape==='cylinder'&&y*y+z*z>width*width/4+1e-9)continue;
    const row=k*ny+j;
    depth[row]=oz+sn*y+cs*z;
    const col=Math.floor((oy+cs*y-sn*z-front)/hy+1e-10);
    bins[Math.max(0,Math.min(sy-1,col))].push(row);
   }
  }
  for(const bin of bins)bin.sort((a,b)=>depth[b]-depth[a]);
  projection={field,depth,bins,xs,cursor:new Uint32Array(nx*sy)};
 }
 function apply(field){
  if(!projection||projection.field!==field)throw Error('Stale 3+1 cutting field');
  const {depth,bins,xs,cursor}=projection,{heights}=field;
  let loX=nx,hiX=-1,loY=ny,hiY=-1,loZ=nz,hiZ=-1,changed=0;
  for(let j=0;j<bins.length;j++){
   const bin=bins[j],size=bin.length;
   if(!size)continue;
   const sample=j*field.nx,base=j*nx;
   for(let i=0;i<nx;i++){
    let q=cursor[base+i];
    if(q===size)continue;
    const limit=heights[sample+xs[i]];
    if(depth[bin[q]]<=limit)continue;
    do{
     const row=bin[q++],index=row*nx+i;
     if(!cells[index])continue;
     cells[index]=0;changed++;
     const k=Math.floor(row/ny),y=row-k*ny;
     loX=Math.min(loX,i);hiX=Math.max(hiX,i);
     loY=Math.min(loY,y);hiY=Math.max(hiY,y);
     loZ=Math.min(loZ,k);hiZ=Math.max(hiZ,k);
    }while(q<size&&depth[bin[q]]>limit);
    cursor[base+i]=q;
   }
  }
  if(changed){
   cutCount+=changed;volume.removed=cutCount*cellVolume;volume.revision++;
   // Exclusive maxima. Several budget-limited advance() calls can occur
   // between draws; the consumer clears dirty only after updating its cache.
   const d=volume.dirty;
   volume.dirty={x0:Math.min(d?.x0??nx,loX),x1:Math.max(d?.x1??0,hiX+1),
    y0:Math.min(d?.y0??ny,loY),y1:Math.max(d?.y1??0,hiY+1),
    z0:Math.min(d?.z0??nz,loZ),z1:Math.max(d?.z1??0,hiZ+1)};
  }
  return changed;
 }
 reset();
 return volume;
}

// Only face neighbours transfer load. A shared corner or edge is not a bridge.
// This consumes a private proof volume, never the display or collision stock.
export function hasAxialBridge({cells,nx,ny,nz}){
 const queue=new Uint32Array(cells.length);
 const plane=nx*ny;
 let end=0;
 function visit(k){
  if(cells[k]!==1)return;
  cells[k]=2;
  queue[end++]=k;
 }
 for(let i=0;i<cells.length;i+=nx)visit(i);
 for(let head=0;head<end;head++){
  const k=queue[head],x=k%nx,y=Math.floor(k/nx)%ny;
  if(x===nx-1)return true;
  if(x)visit(k-1);
  visit(k+1);
  if(y)visit(k-nx);
  if(y<ny-1)visit(k+nx);
  if(k>=plane)visit(k-plane);
  if(k+plane<cells.length)visit(k+plane);
 }
 return false;
}

// For a support proof err on the side of removing too much. Keep only whole
// stock cells. Cover the rounded tool sweep with overlapping boxes, including
// the full tip radius, chord and output rounding, and half a projected cell.
export function indexedBridge(sequence,config,engine){
 const v=createRotaryVolume(config,'standard');
 const {nx,ny,nz,x0,y0,z0,dx,dy,dz}=v;
 const pitch=Math.hypot(dy,dz)/2;
 const half=Math.hypot(config.width,config.height)/2;
 const rows=Math.ceil(2*half/v.effectiveSpacing);
 const field={nx,ny:rows,dx,dy:2*half/rows,x0,y0:-half,bottom:-half,
  initialHeights:new Float64Array(nx*rows),heights:new Float64Array(nx*rows),revision:0};
 if(config.shape==='cylinder'){
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){
   const cy=Math.abs(y0+(j+.5)*dy)+dy/2,cz=Math.abs(z0+(k+.5)*dz)+dz/2;
   const row=(k*ny+j)*nx;
   if(Math.hypot(cy,cz)>config.width/2)v.cells.fill(0,row,row+nx);
  }
 }
 let remaining=40000000;
 for(const {program,angle} of sequence.groups){
  const [ox,oy,oz]=program.origin.position;
  v.begin(angle,[0,0,0],field);
  const radii=program.operations.map(e=>engine.cutterProfile(e.result.p).radius);
  let cuts=0;
  for(const m of engine.simulationMotionSegments(program)){
   if(m.kind==='dwell'||m.kind==='rapid')continue;
   const r=radii[m.operationIndex??0]+.003;
   if(!Number.isFinite(r)||r<=.003||![...m.a,...m.b].every(Number.isFinite))return false;
   cuts++;
   const [ax,ay,az]=m.a,[bx,by,bz]=m.b;
   const steps=Math.max(1,Math.ceil(Math.min(Math.abs(bx-ax),Math.abs(by-ay))/r));
   if(steps>remaining)return false;
   for(let s=0;s<steps;s++){
    const x=ax+(bx-ax)*(s+.5)/steps-ox,y=ay+(by-ay)*(s+.5)/steps-oy;
    const rx=r+Math.abs(bx-ax)/(2*steps),ry=r+Math.abs(by-ay)/(2*steps)+pitch;
    const i0=Math.max(0,Math.floor((x-rx-x0)/dx)),i1=Math.min(nx-1,Math.floor((x+rx-x0)/dx));
    const j0=Math.max(0,Math.floor((y-ry+half)/field.dy)),j1=Math.min(rows-1,Math.floor((y+ry+half)/field.dy));
    const floor=Math.min(az,bz)-oz-pitch-.003;
    remaining-=1+Math.max(0,i1-i0+1)*Math.max(0,j1-j0+1);
    if(remaining<0)return false;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const index=j*nx+i;
     if(floor<field.heights[index])field.heights[index]=floor;
    }
   }
  }
  if(!cuts)return false;
  v.apply(field);
 }
 return hasAxialBridge(v);
}
