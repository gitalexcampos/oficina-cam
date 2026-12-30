// Follow the same rounded XYZ/A blocks as the cylindrical Mach3 post.
// G54 stays on the cylinder axis. The material grid never rotates: for a
// signed angle a, the point under the tip has (Y,Z) = r (sin a,cos a).
const rad=Math.PI/180,eps=1e-9;
const origin={position:[0,0,0],axisX:'x+',axes:[[1,0,0],[0,1,0],[0,0,1]]};
// Pin commanded endpoints exactly. A rounding residual in X or A would
// otherwise turn a pure Z retraction into a spurious simultaneous move.
const lerp=(a,b,t)=>t===1?b:a+(b-a)*t;

// Integrate the symmetric trapezoid, including triangular short moves.
// Position and angle must use exactly the same interpolation parameter.
function fraction(m,time){
 if(time>=m.end)return 1;
 if(time<=m.start)return 0;
 const u=time-m.start,d=m.end-m.start,r=m.rampSeconds||0;
 return (u<r?u*u/(2*r):u>d-r?d-r-(d-u)**2/(2*r):u-r/2)/(d-r);
}
function timeAt(m,f){
 if(f>=1)return m.end;
 if(f<=0)return m.start;
 const d=m.end-m.start,r=m.rampSeconds||0,s=f*(d-r);
 return m.start+(s<r/2?Math.sqrt(2*r*s):s>d-1.5*r?d-Math.sqrt(2*r*Math.max(0,d-r-s)):s+r/2);
}

// Sweep an exact axial interval at a given rotation. The cylinder restricts
// the highest material to R, so even a long tool tests only its immersed tip.
// A rectangular bound in the local YZ plane is rotated back into the grid.
// Check voxel centres against the actual cutter cross section, not a flat
// footprint of constant width on the unwrapped drawing.
function makeSweeper(stock,config,operations,engine,record){
 const {nx,ny,nz,dx,dy,dz,x0,y0,z0,cells}=stock;
 const cx=x0+dx*.5,cy=y0+dy*.5,cz=z0+dz*.5,R=config.width/2;
 const tools=operations.map(({result:{p}})=>{
  if(p.rotaryFinish)return null;
  const shape=engine.cutterProfile(p);
  const radius=p.tool==='ball'?h=>h>=shape.radius?shape.radius:Math.sqrt(Math.max(0,h*(2*shape.radius-h))):
   shape.radiusAtHeight??(()=>shape.radius);
  return {radius,flute:p.flute};
 });
 function sweep(op,x1,x2,z,a){
  if(z>=R)return;
  const {radius,flute}=tools[op],c=Math.cos(a),s=Math.sin(a);
  const depth=Math.min(flute,R-z),mid=z+depth/2,b=radius(depth);
  const yc=s*mid,zc=c*mid,hy=Math.abs(c)*b+Math.abs(s)*depth/2,hz=Math.abs(s)*b+Math.abs(c)*depth/2;
  const ylo=Math.max(0,Math.ceil((yc-hy-cy-eps)/dy)),yhi=Math.min(ny-1,Math.floor((yc+hy-cy+eps)/dy));
  const zlo=Math.max(0,Math.ceil((zc-hz-cz-eps)/dz)),zhi=Math.min(nz-1,Math.floor((zc+hz-cz+eps)/dz));
  const left=Math.min(x1,x2),right=Math.max(x1,x2);
  let first=nx,last=-1,count=0;
  for(let k=zlo;k<=zhi;k++){
   const Z=cz+k*dz;
   for(let j=ylo;j<=yhi;j++){
    const Y=cy+j*dy,h=s*Y+c*Z-z;
    if(h<0||h>flute)continue;
    const lateral=c*Y-s*Z,r=radius(h),d2=r*r-lateral*lateral;
    if(d2< -eps)continue;
    const half=Math.sqrt(Math.max(0,d2));
    const lo=Math.max(0,Math.ceil((left-half-cx-eps)/dx)),hi=Math.min(nx-1,Math.floor((right+half-cx+eps)/dx));
    const base=(k*ny+j)*nx;
    for(let i=lo;i<=hi;i++){
     if(!cells[base+i])continue;
     cells[base+i]=0;count++;
     if(i<first)first=i;
     if(i>last)last=i;
    }
   }
  }
  if(last<first)return;
  const d=stock.dirty;
  stock.dirty={x0:Math.min(d?.x0??nx,first),x1:Math.max(d?.x1??0,last+1),
   y0:Math.min(d?.y0??ny,ylo),y1:Math.max(d?.y1??0,yhi+1),
   z0:Math.min(d?.z0??nz,zlo),z1:Math.max(d?.z1??0,zhi+1)};
  record(op,count);stock.revision++;
 }
 return {sweep};
}

// Roughing / finishing: sweep a flat, ball or tapered ball mill along
// each XZA block. For a fixed row of cells (Y,Z), pull the row into the tool
// frame. There X, lateral offset u and height v relative to the cutter
// are linear in time, except for the holder-frame rotation. Subdivide only A
// (never at playback frame boundaries), using chord error <= 1/8 of a cell.
function makeSurfaceSweeper(stock,config,operations,engine,record,budget=null){
 const {nx,ny,nz,dx,dy,dz,x0,y0,z0,cells}=stock;
 const cx=x0+dx/2,cy=y0+dy/2,cz=z0+dz/2,R=config.width/2;
 const signed=(config.reverse?-1:1)*rad;
 const tools=operations.map(({result:{p}})=>({
  r:p.diameter/2,flat:p.tool==='flat',flute:p.flute,
  cone:p.tool==='tapered-ball'?engine.cutterProfile(p):null,
  slope:p.tool==='tapered-ball'?Math.tan(p.taperAngle*rad):0
 }));
 const step=Math.min(Math.PI/18,Math.sqrt(Math.min(dy,dz)/R));
 // Repeated finishing passes overlap substantially. Remember the most recent
 // contiguous cleared interval in each row, never a hull across uncut gaps.
 const start=new Uint16Array(ny*nz),end=new Uint16Array(ny*nz);
 function reset(){end.fill(0);}
 const bins=m=>Math.max(1,Math.ceil(Math.abs(m.a[3]-m.b[3])*rad/step));
 function sweep(m,at,goal,bin,n){
  const {a,b,operationIndex}=m,{r,flat,flute,cone,slope}=tools[operationIndex];
  const next=(bin+1)/n,f=Math.min(next,goal);
  const x=lerp(a[0],b[0],at),x2=lerp(a[0],b[0],f),vx=x2-x;
  const z=lerp(a[2],b[2],at),z2=lerp(a[2],b[2],f),low=Math.min(z,z2);
  if(low>=R)return f;
  const a0=lerp(a[3],b[3],bin/n)*signed,a1=lerp(a[3],b[3],next)*signed;
  const co=Math.cos(a0),si=Math.sin(a0),dc=Math.cos(a1)-co,ds=Math.sin(a1)-si;
  const from=at*n-bin,to=f*n-bin;
  const c=co+dc*from,s=si+ds*from,vc=dc*(to-from),vs=ds*(to-from);
  // A row that can touch lies in the tool's radial strip. Enclose that
  // strip in the midpoint frame, allowing for the chord and both endpoints.
  const half=Math.abs(a1-a0)*.5,pad=R*half*half/2;
  const bound=cone?cone.radiusAtHeight(Math.min(flute,R-low)):r;
  const base=Math.min(low-pad,(low-pad)*Math.cos(half))-(bound+pad)*Math.sin(half);
  const mid=(base+R)*.5,depth=(R-base)*.5,width=bound+pad+R*Math.sin(half);
  const C=Math.cos((a0+a1)/2),S=Math.sin((a0+a1)/2);
  const hy=Math.abs(C)*width+Math.abs(S)*depth,hz=Math.abs(S)*width+Math.abs(C)*depth;
  const ylo=Math.max(0,Math.ceil((S*mid-hy-cy-eps)/dy)),yhi=Math.min(ny-1,Math.floor((S*mid+hy-cy+eps)/dy));
  const zlo=Math.max(0,Math.ceil((C*mid-hz-cz-eps)/dz)),zhi=Math.min(nz-1,Math.floor((C*mid+hz-cz+eps)/dz));
  const lower=Math.max(0,Math.ceil((Math.min(x,x2)-bound-cx-eps)/dx)),upper=Math.min(nx,Math.floor((Math.max(x,x2)+bound-cx+eps)/dx)+1);
  if(budget){
   budget.remaining-=Math.max(0,zhi-zlo+1)*Math.max(0,yhi-ylo+1);
   if(budget.remaining<0)return null;
  }
  let first=nx,last=-1,left,right,count=0;
  // Project the swept disk onto the row. Its half-width at t is
  // sqrt(r²-(u+t du)²-(v+t dv)²). Extremise x+t vx +/- that width.
  function interval(u,v,du,dv,t0,t1){
   const d2=du*du+dv*dv;
   if(d2<1e-24){
    const w=r*r-u*u-v*v;
    if(w< -eps)return;
    const h=Math.sqrt(Math.max(0,w));
    left=Math.min(left,x+vx*(vx<0?t1:t0)-h);
    right=Math.max(right,x+vx*(vx<0?t0:t1)+h);return;
   }
   const t=-(u*du+v*dv)/d2,near=Math.max(t0,Math.min(t1,t));
   const w=r*r-(u+du*near)**2-(v+dv*near)**2;
   if(w< -eps)return;
   if(!vx){
    const h=Math.sqrt(Math.max(0,w));left=Math.min(left,x-h);right=Math.max(right,x+h);return;
   }
   const peak=Math.max(0,r*r-(u*dv-v*du)**2/d2);
   const dt=vx*Math.sqrt(peak/(d2*(d2+vx*vx)));
   const ta=Math.max(t0,Math.min(t1,t-dt)),tb=Math.max(t0,Math.min(t1,t+dt));
   left=Math.min(left,x+vx*ta-Math.sqrt(Math.max(0,r*r-(u+du*ta)**2-(v+dv*ta)**2)));
   right=Math.max(right,x+vx*tb+Math.sqrt(Math.max(0,r*r-(u+du*tb)**2-(v+dv*tb)**2)));
  }
  // Above the sphere/cone tangent, the available squared half-width is
  // Q(t) = (radius + dr*t)^2 - (u + du*t)^2 = A*t^2 + B*t + C.
  // Check the ends and all stationary points of x + vx*t +/- sqrt(Q).
  // The swept section is convex, so its projection is a single interval.
  function conePoint(radius,dr,u,du,t){
   const w=(radius+dr*t)**2-(u+du*t)**2;
   if(w< -eps)return;
   const half=Math.sqrt(Math.max(0,w)),centre=x+vx*t;
   left=Math.min(left,centre-half);right=Math.max(right,centre+half);
  }
  function coneInterval(u,h,du,dv,t0,t1){
   const radius=cone.tangentRadius+(h-cone.tangentZ)*slope,dr=dv*slope;
   conePoint(radius,dr,u,du,t0);
   conePoint(radius,dr,u,du,t1);
   const A=dr*dr-du*du,B=2*(radius*dr-u*du),D=vx*vx-A;
   if(D<=0)return;
   // Q' = +/- |vx| sqrt((B²-4AC)/D). Evaluate the discriminant
   // as a square and rationalise the root prone to cancellation.
   const root=2*Math.abs(vx*(radius*du-u*dr))/Math.sqrt(D);
   const sum=B+(B<0?-root:root);
   if(!sum)return;
   const C=radius*radius-u*u;
   const t=(B*B-4*vx*vx*C)/(2*D*sum);
   if(t>t0&&t<t1)conePoint(radius,dr,u,du,t);
   if(A!==0){
    const other=-sum/(2*A);
    if(other>t0&&other<t1)conePoint(radius,dr,u,du,other);
   }
  }
  for(let k=zlo;k<=zhi;k++){
   const Z=cz+k*dz;
   for(let j=ylo;j<=yhi;j++){
    const row=k*ny+j;
    if(start[row]<=lower&&end[row]>=upper)continue;
    const Y=cy+j*dy;
    if(Y*Y+Z*Z>R*R+eps)continue;
    const u=c*Y-s*Z,du=vc*Y-vs*Z;
    if(Math.min(u,u+du)>bound||Math.max(u,u+du)<-bound)continue;
    const h=s*Y+c*Z-z,dv=vs*Y+vc*Z-(z2-z),h1=h+dv;
    if(Math.max(h,h1)<0||Math.min(h,h1)>flute)continue;
    left=Infinity;right=-Infinity;
    // First clip the time interval to the cutting length. A flat end
    // clears the full disk the instant the face reaches this row. A ball
    // transitions from the lower hemisphere to the cylindrical flank.
    const t0=h>flute?(flute-h)/dv:0,t1=h1>flute?(flute-h)/dv:1;
    if(flat)interval(u,0,du,0,h<0?-h/dv:t0,h1<0?-h/dv:t1);
    else if(cone){
     const split=cone.tangentZ;
     if(Math.min(h,h1)<=split)interval(u,h-r,du,dv,h>split?(split-h)/dv:t0,h1>split?(split-h)/dv:t1);
     if(Math.max(h,h1)>split)coneInterval(u,h,du,dv,h<split?(split-h)/dv:t0,h1<split?(split-h)/dv:t1);
    }else{
     const v=h-r;
     if(Math.max(h,h1)<=r)interval(u,v,du,dv,t0,t1);
     else if(Math.min(h,h1)>=r)interval(u,0,du,0,t0,t1);
     else{
      const t=-v/dv;
      interval(u,v,du,dv,v<0?t0:t,v<0?t:t1);
      interval(u,0,du,0,v<0?t:t0,v<0?t1:t);
     }
    }
    let lo=Math.max(0,Math.ceil((left-cx-eps)/dx)),hi=Math.min(nx,Math.floor((right-cx+eps)/dx)+1);
    if(hi<=lo||start[row]<=lo&&end[row]>=hi)continue;
    const l=start[row],past=end[row],merge=past>0&&lo<=past&&hi>=l;
    start[row]=merge?Math.min(l,lo):lo;end[row]=merge?Math.max(past,hi):hi;
    if(merge){if(lo>=l)lo=past;else if(hi<=past)hi=l;}
    const offset=row*nx;
    for(let i=lo;i<hi;i++)if(cells[offset+i]){cells[offset+i]=0;count++;}
    if(lo<first)first=lo;if(hi>last)last=hi;
   }
  }
  if(count){
   record(operationIndex,count);stock.revision++;
   const d=stock.dirty;
   stock.dirty={x0:Math.min(d?.x0??nx,first),x1:Math.max(d?.x1??0,last),
    y0:Math.min(d?.y0??ny,ylo),y1:Math.max(d?.y1??0,yhi+1),
    z0:Math.min(d?.z0??nz,zlo),z1:Math.max(d?.z1??0,zhi+1)};
  }
  return f;
 }
 return {sweep,reset,bins};
}


// The preview is not evidence of a bridge. For a signed program, repeat the
// fixed-angle sweeps in a separate volume with the entire cell diagonal and
// the full tool envelope protected. Do not rely on the single-radius rest map.
export function surfaceBridge(plan,kit,engine){
 const {config,operations,moves}=plan;
 const volume=kit.createRotaryVolume(config,'standard');
 const {dx,dy,dz,nx,ny,nz,y0,z0,cells}=volume;
 const R=config.width/2,pad=Math.hypot(dx,dy,dz)/2+.003;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++){
  if(Math.hypot(y0+(j+.5)*dy,z0+(k+.5)*dz)+pad>R)cells.fill(0,(k*ny+j)*nx,(k*ny+j+1)*nx);
 }
 const tools=operations.map(({result:{p}})=>{
  const radius=Math.max(p.diameter/2,engine.cutterProfile(p).radius);
  return {result:{p:{tool:'flat',diameter:(radius+pad)*2,flute:config.width*2}}};
 });
 const cutter=makeSurfaceSweeper(volume,config,tools,engine,()=>{},{remaining:350000000});
 const lower=([x,y,z,a])=>[x,y,z-pad,a];
 for(const m of moves){
  if(m.kind!=='cut'&&m.kind!=='plunge')continue;
  if(m.a[3]!==m.b[3])return false;
  if(cutter.sweep({...m,a:lower(m.a),b:lower(m.b)},0,1,0,1)==null)return false;
 }
 return kit.hasAxialBridge(volume);
}

export function cylinderModel(config){
 const l=config.length/2,r=config.width/2,n=128;
 const triangles=[],ring=Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
 for(let i=0;i<n;i++){
  const a=ring[i],b=ring[(i+1)%n];
  triangles.push([-l,...a,-l,...b,l,...b],[-l,...a,l,...b,l,...a],
   [-l,0,0,-l,...b,-l,...a],[l,0,0,l,...a,l,...b]);
 }
 return {size:[config.length,config.width,config.width],triangles};
}

// A model preview, not the removal verifier. Retain the deepest cutter
// centre per operation in each fine (X, angle) bin, then intersect each
// radial display ray with nearby tools. Layers share the radial envelope,
// including when switching from a flat to a ball of the same diameter.
// Generate triangles on first model draw only: stock playback never needs them.
function finishModel(config,source,engine){
 const {length:L,width:D}=config,R=D/2,tau=2*Math.PI;
 const pitch=Math.sqrt(L*Math.PI*D/18000);
 const nx=Math.min(240,Math.max(20,Math.round(L/pitch)));
 const na=Math.min(240,Math.max(48,4*Math.round(Math.PI*D/(4*pitch))));
 const dx=L/nx,da=tau/na,stride=nx+1;
 let cached;
 function build(){
  const {operations,moves}=source.rotaryNC;
  const heights=new Float64Array(stride*na).fill(R);
  const bins=(2*nx+1)*2*na,low=new Float64Array(bins).fill(Infinity);
  const x=new Float64Array(bins),a=new Float64Array(bins),occupied=[];
  function envelope(id){
   if(id<0)return;
   const p=operations[id].result.p,r=p.diameter/2;
   const taper=p.tool==='tapered-ball'?engine.cutterProfile(p):null;
   const v=p.tool==='vbit'&&engine?.cutterProfile?.(p);
   function project(n,z,ball,tip,top,edge){
    const c=z+r,slope=top>0?(edge-tip)/top:0;
    const span=ball?Math.asin(Math.min(1,r/c)):Math.max(Math.atan2(tip,z),Math.atan2(edge,z+top));
    const lo=Math.ceil((a[n]-span)/da),hi=Math.floor((a[n]+span)/da);
    for(let j=lo;j<=hi;j++){
     const delta=j*da-a[n],cos=Math.cos(delta);
     if(cos<=0)continue;
     // In a flat or conical cutter, the squared available axial reach
     // at height h is (tip + slope*h)^2 - ((z+h)*tan(delta))^2.
     const t2=ball?0:Math.tan(delta)**2;
     const A=slope*slope-t2,B=2*(tip*slope-z*t2),C=tip*tip-z*z*t2;
     const peak=A<0?Math.min(top,Math.max(0,-B/(2*A))):top;
     const w=ball?r*r-(c*Math.sin(delta))**2:Math.max(C,C+peak*(B+A*peak));
     if(w<0)continue;
     const q=x[n]+L/2,e=Math.sqrt(w),row=((j+na)%na)*stride;
     const left=Math.max(0,Math.ceil((q-e)/dx)),right=Math.min(nx,Math.floor((q+e)/dx));
     for(let i=left;i<=right;i++){
      const d2=(i*dx-q)**2;
      let radial;
      if(ball){
       radial=c*cos-Math.sqrt(Math.max(0,w-d2));
       if(taper&&radial*cos-z>taper.tangentZ+eps)continue;
      }
      else if(d2<=C)radial=z/cos;
      else if(top>0){
       const gap=d2-C,root=Math.sqrt(Math.max(0,B*B+4*A*gap));
       const h=B<0?(root-B)/(2*A):2*gap/(root+B);
       radial=(z+h)/cos;
      }else continue;
      if(radial<heights[row+i])heights[row+i]=radial;
     }
    }
   }
   for(const n of occupied){
    const z=low[n];
    low[n]=Infinity;
    if(taper){
     // Intersect the same lower spherical cap and tangent frustum as the
     // material sweep. The shallower radial entry wins for each ray.
     project(n,z,true,r,0,r);
     const h=Math.min(p.flute,R-z);
     if(h>taper.tangentZ)project(n,z+taper.tangentZ,false,taper.tangentRadius,h-taper.tangentZ,taper.radiusAtHeight(h));
    }else if(v){
     const h=Math.min(p.flute,v.coneHeight,R-z);
     project(n,z,false,v.radiusAtHeight(0),h,v.radiusAtHeight(h));
    }else if(p.tool==='ball'||p.tool==='flat')project(n,z,p.tool==='ball',r,0,r);
   }
   occupied.length=0;
  }
  let prev=-1;
  for(const move of moves){
   if(move.kind!=='cut')continue;
   const {a:p,b:q,operationIndex:id}=move;
   if(prev!==id){envelope(prev);prev=id;}
   const count=Math.max(1,Math.ceil(2*Math.max(Math.abs(q[0]-p[0])/dx,Math.abs(q[3]-p[3])*rad/da)));
   for(let i=0;i<=count;i++){
    const t=i/count,z=lerp(p[2],q[2],t);
    if(z>=R)continue;
    const angle=(lerp(p[3],q[3],t)%360)*(config.reverse?-rad:rad);
    const col=lerp(p[0],q[0],t);
    const ia=(Math.round(2*angle/da)+2*na)%(2*na),ix=Math.round(2*(col+L/2)/dx);
    if(ix<0||ix>2*nx)continue;
    const k=ia*(2*nx+1)+ix;
    if(z>=low[k])continue;
    if(low[k]===Infinity)occupied.push(k);
    low[k]=z;a[k]=angle<0?angle+tau:angle;x[k]=col;
   }
  }
  envelope(prev);
  const triangles=[];
  const rings=Array.from({length:na},(_,j)=>{
   const sn=Math.sin(j*da),cs=Math.cos(j*da);
   return Array.from({length:stride},(_,i)=>{
    const radius=heights[j*stride+i];
    return [i*dx-L/2,radius*sn,radius*cs];
   });
  });
  for(let j=0;j<na;j++){
   const p=rings[j],q=rings[(j+1)%na];
   for(let i=0;i<nx;i++)triangles.push([...p[i],...p[i+1],...q[i+1]],[...p[i],...q[i+1],...q[i]]);
   triangles.push([-L/2,0,0,...p[0],...q[0]],[L/2,0,0,...q[nx],...p[nx]]);
  }
  return triangles;
 }
 return {size:[L,D,D],get triangles(){return cached??=build();}};
}

export function createCylindricalPreview(source,config,kit,engine){
 const {operations,moves,safeZ,duration}=source.rotaryNC;
 const rotaryFinish=source.externalSurface===true||operations.some(e=>e.result.p.rotaryFinish);
 const groups=operations.map((entry,i)=>({firstOperation:i,program:{operations:[entry],origin,p:entry.result.p}}));
 for(const m of moves){
  const g=groups[m.operationIndex];
  g.start??=m.start;g.end=m.end;
  if(g.turnEnd===undefined&&(m.kind==='plunge'||m.kind==='cut')){
   g.angle=m.a[3];g.turnEnd=m.start;
  }
 }
 const plan={groups,operationCount:groups.length,duration,safeZ};
 const model=source.rotaryNC.bandModel;
 const f=operations[0].result.p.rotaryFinish;
 const view=model?{model,angle:(f.reverse?-1:1)*f.angle,
  setup:{originX:model.size[0]/2-f.offsetX,originY:model.size[1]/2+f.offsetY,originZValue:-model.size[2]/2+f.offsetZ}}:
  {model:rotaryFinish&&!source.externalSurface?finishModel(config,source,engine):cylinderModel(config),
   angle:0,setup:{originX:0,originY:0,originZValue:0}};
 return {indexed:true,cylindrical:true,rotaryFinish,view,frame:kit.indexedFrame,plan,source,config,
  angle:groups[0].angle??0,operationIndex:0,groupIndex:0,kind:'ready',
  result:{origin,operations,p:operations[0].result.p},
  get rotation(){return (config.reverse?-1:1)*this.angle*rad;},
  get globalOperation(){return this.operationIndex;},
  get currentParameters(){return operations[this.operationIndex].result.p;},
  groupTime:i=>groups[i]?.turnEnd};
}

export function createCylindricalSimulation(source,config,options,kit,engine){
 const sim=createCylindricalPreview(source,config,kit,engine);
 sim.machineClock=timeAt;
 sim.machineAttachment=()=>kit.rotaryFixtureSolids(kit.rotaryStockAxis(options.machine.rotaryA,config),config.length,0);
 sim.machinePoint=p=>kit.rotaryViewPoint(p,options.machine);
 sim.makeRotaryProbe=()=>kit.createRotarySimulationProbe(config,options.machine,engine);
 const {moves,operations,duration}=source.rotaryNC;
 const stock=kit.createRotaryVolume(config,options.quality);
 // One material grid for the entire program. Only occupied -> empty
 // transitions count. Keep integer totals so seeking and long sequences
 // of overlapping layers cannot introduce rounding drift.
 const counts=new Uint32Array(operations.length),removedByOperation=Array(operations.length).fill(0);
 const unit=stock.dx*stock.dy*stock.dz;
 let total=0;
 function record(op,count){
  counts[op]+=count;total+=count;
  removedByOperation[op]=counts[op]*unit;
  stock.removed=total*unit;
 }
 const surface=sim.rotaryFinish?makeSurfaceSweeper(stock,config,operations,engine,record):null;
 const trace=!source.externalSurface&&operations.some(e=>!e.result.p.rotaryFinish)?makeSweeper(stock,config,operations,engine,record):null;
 const signed=(config.reverse?-1:1)*rad;
 const spacing=Math.min(stock.dy,stock.dz)/3;
 let i=0,at=0,bin=0,clearMove=null;
 function reset(){
  sim.safety?.reset();
  clearMove=null;i=at=bin=total=0;counts.fill(0);removedByOperation.fill(0);
  stock.reset();surface?.reset();start();
 }
 function start(){
  const p=moves[0].a;
  sim.time=0;sim.angle=p[3];sim.position=p.slice(0,3);
  sim.operationIndex=sim.groupIndex=0;sim.currentSegment=null;sim.kind='ready';
 }
 function advance(target,maxSegments=300,budgetMs=12){
  const stop=Math.max(0,Math.min(duration,target));
  if(stop<sim.time-eps)reset();
  if(sim.safety?.paused)return Math.abs(stop-sim.time)<1e-7;
  const began=performance.now();
  let work=0;
  while(i<moves.length&&stop>sim.time+eps){
   const m=moves[i],{a,b,kind,operationIndex:op}=m;
   const t=Math.min(stop,m.end),goal=fraction(m,t);
   const finish=(source.externalSurface||operations[op].result.p.rotaryFinish)&&(kind==='cut'||kind==='plunge');
   const n=finish?surface.bins(m):kind==='cut'?Math.ceil(Math.abs(b[3]-a[3])*rad*config.width/(2*spacing)):0;
   const edge=n?(bin+(finish?1:.5))/n:Infinity;
   let f=Math.min(goal,edge);
   if(sim.safety&&m!==clearMove&&sim.safety.clearCylinder(operations[op].result.p,m)){
    clearMove=m;sim.safety.clear();
   }
   if(sim.safety&&m!==clearMove){
    const next=[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
    const limit=sim.safety.check(operations[op].result.p,sim.position,next,kind,sim.angle,lerp(a[3],b[3],f),origin.position);
    if(limit<1)f=at+(f-at)*limit;
   }
   if(f>at){
    if(finish)surface.sweep(m,at,f,bin,n);
    else if(kind==='cut'){
     // Each angular bin owns an exact axial sweep, also after a pause.
     const angle=n?lerp(a[3],b[3],bin/n):a[3];
     trace.sweep(op,lerp(a[0],b[0],at),lerp(a[0],b[0],f),a[2],angle*signed);
    }else if(kind==='plunge'){
     trace.sweep(op,b[0],b[0],lerp(a[2],b[2],f),b[3]*signed);
    }
   }
   if(f>=edge)bin++;
   sim.currentSegment=m;
   sim.kind=kind;sim.groupIndex=sim.operationIndex=op;
   sim.position=[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
   sim.angle=lerp(a[3],b[3],f);
   sim.time=f===goal?t:timeAt(m,f);
   at=f;
   if(sim.time===m.end){i++;at=bin=0;}
   if(sim.safety?.paused)break;
   if(++work>=maxSegments||performance.now()-began>=budgetMs)break;
  }
  if(i===moves.length){sim.kind='done';sim.time=duration;}
  return Math.abs(sim.time-stop)<1e-7;
 }
 // At high playback speeds keep angular motion legible, including reversals
 // within a frame. Direct seeking and final inspection bypass this cap.
 function playTarget(delta){
  const stop=Math.min(duration,sim.time+delta);
  // A long spiral can contain hundreds of turns. Permit larger strides
  // at accelerated rates without ever skipping the stock sweeps.
  let degrees=sim.rotaryFinish?Math.max(10,Math.min(72,delta*16)):10;
  for(let j=i;j<moves.length&&moves[j].start<stop;j++){
   const m=moves[j],span=Math.abs(m.b[3]-m.a[3]),first=j===i?at:0;
   if(!span)continue;
   const turn=(fraction(m,stop)-first)*span;
   if(turn>degrees)return timeAt(m,first+degrees/span);
   degrees-=turn;
  }
  return stop;
 }
 Object.assign(sim,{stock,removedByOperation,options,reset,advance,playTarget});
 start();
 return sim;
}

// Draw front-facing surface passes, never the disconnected rapids.
// Split long moves in angular space rather than drawing a chord through the
// body. Back-side lines are clipped where the surface normal meets the eye.
function drawTrace(sim,ctx,project){
 const {moves}=sim.source.rotaryNC;
 const r=sim.config.width/2,signed=(sim.config.reverse?-1:1)*rad;
 // The indexed camera is orthographic. Compute its basis once per frame:
 // a finish program can have hundreds of thousands of adjacent short cuts.
 const O=project([0,0,0]),X=project([1,0,0]),Y=project([0,1,0]),Z=project([0,0,1]);
 for(const basis of [X,Y,Z])for(let j=0;j<3;j++)basis[j]-=O[j];
 let prev=null,pen=false,px,py,depth;
 function point(x,a,h,first){
  const theta=(a-sim.angle)*signed;
  const y=h*Math.sin(theta),z=h*Math.cos(theta);
  const u=O[0]+x*X[0]+y*Y[0]+z*Z[0],v=O[1]+x*X[1]+y*Y[1]+z*Z[1],d=y*Y[2]+z*Z[2];
  if(first)pen=false;
  else if(sim.source.rotaryNC.bandModel){
   if(!pen)ctx.moveTo(px,py);
   ctx.lineTo(u,v);
   pen=true;
  }else if(depth>=0||d>=0){
   if(depth<0){
    const f=depth/(depth-d);
    ctx.moveTo(lerp(px,u,f),lerp(py,v,f));
   }else if(!pen)ctx.moveTo(px,py);
   if(d<0){
    const f=depth/(depth-d);
    ctx.lineTo(lerp(px,u,f),lerp(py,v,f));
   }else ctx.lineTo(u,v);
   pen=d>=0;
  }
  px=u;py=v;depth=d;
 }
 ctx.save();ctx.lineWidth=sim.rotaryFinish ? .85 : 1.9;ctx.strokeStyle=sim.rotaryFinish?'#3bb697b8':'#5ff6c5';ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();
 for(const m of moves){
  if(m.kind!=='cut'||sim.pathIndices&&!sim.pathIndices.has(m.operationIndex)){prev=null;continue;}
  const {a,b}=m,n=Math.max(1,Math.ceil(Math.abs(b[3]-a[3])/3));
  if(prev!==a)point(a[0],a[3],sim.rotaryFinish?a[2]:r,true);
  for(let j=1;j<n;j++)point(lerp(a[0],b[0],j/n),lerp(a[3],b[3],j/n),sim.rotaryFinish?lerp(a[2],b[2],j/n):r,false);
  point(b[0],b[3],sim.rotaryFinish?b[2]:r,false);
  prev=b;
 }
 ctx.stroke();ctx.restore();
}
export function cylindricalFrame(sim,renderer,host){
 return sim.frame(sim,sim.view,renderer,{...host,
  paths:(_,project)=>{
   if(host.showPaths&&(sim.source.rotaryNC.bandModel||!host.cylinderPaths?.(sim,project)))drawTrace(sim,host.ctx,project);
  }});
}
