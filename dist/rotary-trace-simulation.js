// Follow the same rounded XYZ/A blocks as the cylindrical Mach3 post.
// G54 stays on the cylinder axis. The material grid never rotates: for a
// signed angle a, the point under the tip has (Y,Z) = r (sin a,cos a).
const rad=Math.PI/180,eps=1e-9;
const origin={position:[0,0,0],axisX:'x+',axes:[[1,0,0],[0,1,0],[0,0,1]]};
const lerp=(a,b,t)=>a+(b-a)*t;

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
function makeSweeper(stock,config,operations,engine){
 const {nx,ny,nz,dx,dy,dz,x0,y0,z0,cells}=stock;
 const cx=x0+dx*.5,cy=y0+dy*.5,cz=z0+dz*.5,R=config.width/2;
 const tools=operations.map(({result:{p}})=>{
  const shape=engine.cutterProfile(p);
  const radius=p.tool==='ball'?h=>h>=shape.radius?shape.radius:Math.sqrt(Math.max(0,h*(2*shape.radius-h))):
   shape.radiusAtHeight??(()=>shape.radius);
  return {radius,flute:p.flute};
 });
 let count=0;
 function sweep(op,x1,x2,z,a){
  if(z>=R)return;
  const {radius,flute}=tools[op],c=Math.cos(a),s=Math.sin(a);
  const depth=Math.min(flute,R-z),mid=z+depth/2,b=radius(depth);
  const yc=s*mid,zc=c*mid,hy=Math.abs(c)*b+Math.abs(s)*depth/2,hz=Math.abs(s)*b+Math.abs(c)*depth/2;
  const ylo=Math.max(0,Math.ceil((yc-hy-cy-eps)/dy)),yhi=Math.min(ny-1,Math.floor((yc+hy-cy+eps)/dy));
  const zlo=Math.max(0,Math.ceil((zc-hz-cz-eps)/dz)),zhi=Math.min(nz-1,Math.floor((zc+hz-cz+eps)/dz));
  const left=Math.min(x1,x2),right=Math.max(x1,x2);
  let first=nx,last=-1;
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
  stock.removed=count*dx*dy*dz;stock.revision++;
 }
 return {sweep,reset(){count=0;stock.reset();}};
}

function cylinderModel(config){
 const l=config.length/2,r=config.width/2,n=128;
 const triangles=[],ring=Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
 for(let i=0;i<n;i++){
  const a=ring[i],b=ring[(i+1)%n];
  triangles.push([-l,...a,-l,...b,l,...b],[-l,...a,l,...b,l,...a],
   [-l,0,0,-l,...b,-l,...a],[l,0,0,l,...a,l,...b]);
 }
 return {size:[config.length,config.width,config.width],triangles};
}

export function createCylindricalPreview(source,config,kit){
 const {operations,moves,safeZ,duration}=source.rotaryNC;
 const groups=operations.map((entry,i)=>({firstOperation:i,program:{operations:[entry],origin,p:entry.result.p}}));
 for(const m of moves){
  const g=groups[m.operationIndex];
  g.start??=m.start;g.end=m.end;
  if(g.turnEnd===undefined&&(m.kind==='plunge'||m.kind==='cut')){
   g.angle=m.a[3];g.turnEnd=m.start;
  }
 }
 const plan={groups,operationCount:groups.length,duration,safeZ};
 const view={model:cylinderModel(config),angle:0,setup:{originX:0,originY:0,originZValue:0}};
 return {indexed:true,cylindrical:true,view,frame:kit.indexedFrame,plan,source,config,
  angle:groups[0].angle??0,operationIndex:0,groupIndex:0,kind:'ready',
  result:{origin,operations,p:operations[0].result.p},
  get rotation(){return (config.reverse?-1:1)*this.angle*rad;},
  get globalOperation(){return this.operationIndex;},
  get currentParameters(){return operations[this.operationIndex].result.p;},
  groupTime:i=>groups[i]?.turnEnd};
}

export function createCylindricalSimulation(source,config,options,kit,engine){
 const sim=createCylindricalPreview(source,config,kit);
 const {moves,operations,duration}=source.rotaryNC;
 const stock=kit.createRotaryVolume(config,options.quality);
 const tool=makeSweeper(stock,config,operations,engine);
 const signed=(config.reverse?-1:1)*rad;
 const spacing=Math.min(stock.dy,stock.dz)/3;
 let i=0,at=0,bin=0;
 function reset(){
  i=at=bin=0;tool.reset();start();
 }
 function start(){
  const p=moves[0].a;
  sim.time=0;sim.angle=p[3];sim.position=p.slice(0,3);
  sim.operationIndex=sim.groupIndex=0;sim.currentSegment=null;sim.kind='ready';
 }
 function advance(target,maxSegments=300,budgetMs=12){
  const stop=Math.max(0,Math.min(duration,target));
  if(stop<sim.time-eps)reset();
  const began=performance.now();
  let work=0;
  while(i<moves.length&&stop>sim.time+eps){
   const m=moves[i],{a,b,kind,operationIndex:op}=m;
   const t=Math.min(stop,m.end),goal=fraction(m,t);
   let f=goal;
   if(kind==='cut'){
    // A is discretized on a *block-anchored* lattice, not once per frame.
    // Each orientation owns its nearest interval of exact X motion. The
    // maximum tangential displacement of the approximation is 1/6 voxel,
    // and the first/last contact and all axial-only sweeps are exact.
    const n=Math.ceil(Math.abs(b[3]-a[3])*rad*config.width/(2*spacing));
    const edge=n?(bin+.5)/n:Infinity;
    f=Math.min(goal,edge);
    const angle=n?lerp(a[3],b[3],bin/n):a[3];
    tool.sweep(op,lerp(a[0],b[0],at),lerp(a[0],b[0],f),a[2],angle*signed);
    if(f>=edge)bin++;
   }else if(kind==='plunge'){
    tool.sweep(op,b[0],b[0],lerp(a[2],b[2],f),b[3]*signed);
   }
   sim.currentSegment=m;
   sim.kind=kind;sim.groupIndex=sim.operationIndex=op;
   sim.position=[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
   sim.angle=lerp(a[3],b[3],f);
   sim.time=f===goal?t:timeAt(m,f);
   at=f;
   if(sim.time===m.end){i++;at=bin=0;}
   if(++work>=maxSegments||performance.now()-began>=budgetMs)break;
  }
  if(i===moves.length){sim.kind='done';sim.time=duration;}
  return Math.abs(sim.time-stop)<1e-7;
 }
 // At high playback speeds keep angular motion legible, including reversals
 // within a frame. Direct seeking and final inspection bypass this cap.
 function playTarget(delta){
  const stop=Math.min(duration,sim.time+delta);
  let degrees=10;
  for(let j=i;j<moves.length&&moves[j].start<stop;j++){
   const m=moves[j],span=Math.abs(m.b[3]-m.a[3]),first=j===i?at:0;
   if(!span)continue;
   const turn=(fraction(m,stop)-first)*span;
   if(turn>degrees)return timeAt(m,first+degrees/span);
   degrees-=turn;
  }
  return stop;
 }
 Object.assign(sim,{stock,options,reset,advance,playTarget});
 start();
 return sim;
}

// Draw the uncut, front-facing surface trace, never the disconnected rapids.
// Split long moves in angular space rather than drawing a chord through the
// body. Back-side lines are clipped where the surface normal meets the eye.
function drawTrace(sim,ctx,project){
 const {moves}=sim.source.rotaryNC;
 const r=sim.config.width/2,signed=(sim.config.reverse?-1:1)*rad;
 const z=project([0,0,0])[2],vy=project([0,1,0])[2]-z,vz=project([0,0,1])[2]-z;
 const point=(x,a)=>{
  const theta=(a-sim.angle)*signed;
  const y=r*Math.sin(theta),h=r*Math.cos(theta);
  const p=project([x,y,h]);
  return [p[0],p[1],vy*y+vz*h];
 };
 ctx.save();ctx.lineWidth=1.9;ctx.strokeStyle='#5ff6c5';ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();
 for(const m of moves){
  if(m.kind!=='cut')continue;
  const {a,b}=m,n=Math.max(1,Math.ceil(Math.abs(b[3]-a[3])/3));
  let p=point(a[0],a[3]);
  for(let j=1;j<=n;j++){
   const q=point(lerp(a[0],b[0],j/n),lerp(a[3],b[3],j/n));
   if(p[2]>=0||q[2]>=0){
    const f=p[2]/(p[2]-q[2]);
    if(p[2]<0)ctx.moveTo(lerp(p[0],q[0],f),lerp(p[1],q[1],f));else ctx.moveTo(p[0],p[1]);
    if(q[2]<0)ctx.lineTo(lerp(p[0],q[0],f),lerp(p[1],q[1],f));else ctx.lineTo(q[0],q[1]);
   }
   p=q;
  }
 }
 ctx.stroke();ctx.restore();
}
export function cylindricalFrame(sim,renderer,host){
 return sim.frame(sim,sim.view,renderer,{...host,limits:null,
  paths:(_,project)=>{if(host.showPaths)drawTrace(sim,host.ctx,project);}});
}
