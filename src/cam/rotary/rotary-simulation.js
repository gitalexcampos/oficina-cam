// One continuous clock, one body-fixed stock. The XYZ engine still owns the
// rounded moves, machine lookahead and all cutter sweeps inside each group.
const eps=1e-8;
const subtract=(p,o)=>p.map((v,i)=>v-o[i]);
const add=(p,o)=>p.map((v,i)=>v+o[i]);
// Stock, contact tests and the machining plan share the axial/transverse
// frame. Rotate it +90° about Z at the view boundary. Merely swapping X/Y
// would mirror the workpiece and reverse the visible rotation of the jaws.
export function rotaryViewPoint(point,machine){
 return machine?.rotaryA?.orientation==='B'?[point[1]===0?0:-point[1],point[0],point[2]]:point;
}
// Time the local paths against the physical machine's axis limits. Keep
// sparse overrides sparse: an omitted axis inherits global timing limits.
export function rotaryTimingMachine(machine){
 if(machine?.rotaryA?.orientation!=='B'||!machine.axes)return machine;
 const axes=Object.fromEntries(Object.entries(machine.axes).map(([key,value])=>
  [key==='x'?'y':key==='y'?'x':key,value]));
 return {...machine,axes};
}
// The projected XY field and the body grid seldom share sample centres.
// A surviving boundary voxel can be a rounding artefact. Only discount a
// possible hit if its exact centre lay inside a completed cutting sweep in
// this pose. Bounded history: evicting evidence can only keep an alert.
function indexedCutHistory(field,stock){
 const bins=new Array(16*16),history=[];
 let proven,serial=0;
 const col=x=>Math.max(0,Math.min(15,Math.floor((x-field.x0)*16/(field.nx*field.dx))));
 const row=y=>Math.max(0,Math.min(15,Math.floor((y-field.y0)*16/(field.ny*field.dy))));
 // Two bounded rings. Bins store only indices, not copies of the tool.
 const capacity=4096,historySize=65536;
 function record(cutter,a,b,arc){
  const r=cutter.radius,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const id=serial++;
  history[id%historySize]={cutter,x:a[0],y:a[1],z:a[2],dx,dy,dz,q:dx*dx+dy*dy,
   // Account for the maximum NC arc sampling error in every direction.
   inset:arc ? .0011 : 1e-7};
  const x1=col(Math.max(a[0],b[0])+r),y1=row(Math.max(a[1],b[1])+r);
  for(let j=row(Math.min(a[1],b[1])-r);j<=y1;j++){
   for(let i=col(Math.min(a[0],b[0])-r);i<=x1;i++){
    const bin=bins[j*16+i]??={ids:new Uint32Array(capacity),count:0};
    bin.ids[bin.count++%capacity]=id;
   }
  }
 }
 field.provenCut=(cell,x,y,z)=>{
  // Once proven, this material point cannot reappear during the same
  // index. The evidence and cache are discarded together on seek/reset.
  const byte=cell>>3,mask=1<<(cell&7);
  if(proven&&(proven[byte]&mask))return true;
  const bin=bins[row(y)*16+col(x)];
  if(!bin)return false;
  for(let i=bin.count-1;i>=Math.max(0,bin.count-capacity);i--){
   const id=bin.ids[i%capacity];
   if(id<serial-historySize)break;
   const s=history[id%historySize],{cutter,dx,dy,dz,inset}=s;
   const h=z-s.z,top=cutter.high-inset;
   if(h-Math.min(0,dz)<inset||h-Math.max(0,dz)>top)continue;
   const u=x-s.x,v=y-s.y;
   // Constrain the witness to a time when this point is between the
   // cutter tip and the end of the flute, never in the shank or holder.
   let lo=0,hi=1;
   if(dz){
    const a=(h-inset)/dz,b=(h-top)/dz;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    if(lo>hi)continue;
   }
   const t=s.q?Math.max(lo,Math.min(hi,(u*dx+v*dy)/s.q)):dz<0?hi:lo;
   const dist2=(u-t*dx)**2+(v-t*dy)**2;
   if(dist2>=cutter.radius*cutter.radius)continue;
   const radius=cutter.radiusAt(Math.max(0,h-t*dz-inset))-inset;
   if(radius>0&&dist2<radius*radius){
    proven??=new Uint8Array(Math.ceil(stock.cells.length/8));
    proven[byte]|=mask;
    return true;
   }
  }
  return false;
 };
 return record;
}
function makePlan(seq,machine,engine,perOperation){
 let time=0,previous=null,angle=0,end=null,count=0;
 // DDCS separates the safe-Z rapid and the turn with G4 P1. The optional
 // spindle stop and settling waits are stationary, not angular travel.
 const beforeIndex=seq.ddcsIndex?(seq.ddcsIndex.stopMs+1)/1000:0;
 const afterIndex=seq.ddcsIndex?seq.ddcsIndex.settleMs/1000:0;
 const groups=seq.groups.map(({angle:to,indexSeconds,program,rampSeconds=0})=>{
  const origin=program.origin.position;
  // A sidebar summary only needs numbers. Use a short-lived cache key so the
  // verified UI sequence does not keep entire playback motion tables alive.
  const timing=engine.simulationTimingSummary(perOperation?{...program}:program,machine);
  const first=program.operations[0],start=subtract(timing.start,origin);
  const before=end??start;
  // Each Mach3 batch ends at the common lift. The next starts there too.
  // Tool changes precede indexing. The spindle dwell precedes the XY rapid.
  const change=engine.requiresToolChange(previous,first)?machine.toolChangeSeconds:0;
  const turnStart=time+change+beforeIndex,turnEnd=turnStart+indexSeconds;
  const transfer=engine.stoppedLinearMotionDuration(before,start,'rapid',machine.rapidFeed,machine);
  const ready=turnEnd+afterIndex,travelStart=ready+3,travelEnd=travelStart+transfer;
  if(perOperation)program.operations.forEach((op,i)=>perOperation.push({
   id:op.id,duration:(timing.operationDurations[i]??0)+(i===0?change+beforeIndex+indexSeconds+afterIndex+transfer:0)
  }));
  const g={program,origin,from:angle,angle:to,rampSeconds,start:time,turnStart,turnEnd,travelStart,travelEnd,
   before,at:start,offset:ready+transfer,cutDuration:timing.duration,
   end:ready+transfer+timing.duration,firstOperation:count};
  time=g.end;count+=program.operations.length;
  end=subtract(timing.end,origin);previous=program.operations.at(-1);angle=to;
  return g;
 });
 return {duration:time,groups,operationCount:count,indexSeconds:seq.indexSeconds,safeZ:seq.safeZ};
}
export function indexedTimingSummary(seq,machine,engine){
 const perOperation=[];
 const {duration}=makePlan(seq,rotaryTimingMachine(machine),engine,perOperation);
 return {duration,perOperation};
}
export function createIndexedSimulation(source,config,options,kit,engine){
 const {machine,quality}=options;
 const timingMachine=rotaryTimingMachine(machine);
 const plan=makePlan(source.rotaryNC,timingMachine,engine);
 const stock=kit.createRotaryVolume(config,quality);
 let inner,group,revision;
 const sim={indexed:true,plan,source,stock,options,config,timingMachine,
  machineAttachment:()=>kit.rotaryFixtureSolids(kit.rotaryStockAxis(machine.rotaryA,config),config.length,0),
  machinePoint:p=>rotaryViewPoint(p,machine),
  get result(){return group.program;},
  get rotation(){return (config.reverse?-1:1)*this.angle*Math.PI/180;},
  get operationIndex(){return inner?.operationIndex??0;},
  get globalOperation(){return group.firstOperation+this.operationIndex;},
  get currentParameters(){return this.result.operations[this.operationIndex].result.p;},
  get currentSegment(){return inner?.currentSegment??null;},
  makeRotaryProbe:()=>kit.createRotarySimulationProbe(config,machine,engine),
  reset(){this.safety?.reset();stock.reset();select(0);this.time=0;this.kind='ready';},
  advance,playTarget,groupTime:i=>plan.groups[i]?.turnEnd
 };
 function select(i){
  group=plan.groups[i];inner=null;
  sim.groupIndex=i;sim.angle=group.from;
  sim.position=add(group.before,group.origin);
  sim.time=group.start;
 }
 function startCut(){
  // No inter-group stock seed: this is just a temporary tool depth mask.
  // The volume is the sole source of truth for both display and volume.
  inner=new engine.Simulation(group.program,{...options,machine:timingMachine,indexedColumns:stock.nx});
  const record=sim.safety?.tool&&indexedCutHistory(inner.stock,stock);
  if(sim.safety)inner.safety={
   swept(p,a,b,arc){if(record)record(sim.safety.tool(p).components[0],a,b,arc);},
   get paused(){return sim.safety.paused;},
   check(p,a,b,kind,_first,_last,_origin,_field,arc){
    return sim.safety.check(p,a,b,kind,group.angle,group.angle,group.origin,inner.stock,arc);
   }
  };
  stock.begin(group.angle,group.origin,inner.stock);revision=inner.stock.revision;
  stock.fieldSpacing=Math.max(inner.stock.dx,inner.stock.dy);
 }
 function advance(target,maxSegments=300,budgetMs=12){
  const stop=Math.max(0,Math.min(plan.duration,target));
  if(stop<sim.time-eps)sim.reset();
  if(sim.safety?.paused)return Math.abs(stop-sim.time)<1e-7;
  const started=performance.now();
  let remaining=maxSegments;
  while(stop>sim.time+eps){
   if(sim.time>=group.end-eps){
    if(sim.groupIndex+1>=plan.groups.length)break;
    select(sim.groupIndex+1);
   }
   const t=Math.min(stop,group.end);
   // Split a scrub or an accelerated frame at the A/XYZ boundaries.
   // Never replace a turn followed by a transfer with a diagonal sweep.
   if(sim.time<group.turnEnd){
    const until=Math.min(t,group.turnEnd);
    const elapsed=Math.max(0,until-group.turnStart),duration=group.turnEnd-group.turnStart,r=group.rampSeconds;
    const distance=elapsed<r?elapsed**2/(2*r):elapsed>duration-r?duration-r-(duration-elapsed)**2/(2*r):elapsed-r/2;
    const f=duration>0?distance/(duration-r):0;
    const next=until===group.turnEnd?group.angle:group.from+(group.angle-group.from)*f;
    sim.kind=until<group.turnStart?'dwell':'index';
    const limit=sim.safety?.check(sim.currentParameters,sim.position,sim.position,sim.kind,sim.angle,next,group.origin)??1;
    sim.angle=limit===1?next:sim.angle+(next-sim.angle)*limit;
    if(limit<1&&group.angle!==group.from){
     const x=(sim.angle-group.from)/(group.angle-group.from)*(duration-r);
     const dt=x<r/2?Math.sqrt(2*r*x):x>duration-1.5*r?duration-Math.sqrt(2*r*Math.max(0,duration-r-x)):x+r/2;
     if(limit>0)sim.time=group.turnStart+dt;
    }else if(limit>0)sim.time=until;
    if(sim.safety?.paused||t<group.turnEnd)break;
   }
   sim.angle=group.angle;
   if(sim.time<group.travelEnd){
    const until=Math.min(t,group.travelEnd);
    const f=until===group.travelEnd?1:until<group.travelStart?0:(until-group.travelStart)/(group.travelEnd-group.travelStart);
    sim.kind=until<group.travelStart?'dwell':'rapid';
    const next=group.before.map((x,i)=>x+f*(group.at[i]-x)+group.origin[i]);
    const limit=sim.safety?.check(sim.currentParameters,sim.position,next,sim.kind,sim.angle,sim.angle,group.origin)??1;
    sim.position=limit===1?next:sim.position.map((x,i)=>x+(next[i]-x)*limit);
    const start=Math.max(sim.time,group.travelStart);
    if(limit>0)sim.time=limit===1?until:start+(until-start)*limit;
    if(sim.safety?.paused||t<group.travelEnd)break;
   }
   if(!inner)startCut();
   const index=inner.index;
   const reached=inner.advance(t>=group.end-eps?group.cutDuration:t-group.offset,remaining,Math.max(0,budgetMs-(performance.now()-started)));
   remaining-=inner.index-index;
   if(inner.stock.revision!==revision){
    stock.apply(inner.stock);revision=inner.stock.revision;
   }
   sim.time=reached?t:group.offset+inner.time;
   sim.position=inner.position;sim.kind=inner.kind;
   if(sim.kind==='done'&&sim.groupIndex+1<plan.groups.length)sim.kind='rapid';
   if(sim.safety?.paused||!reached||remaining<=0||performance.now()-started>=budgetMs)break;
  }
  if(sim.time>=plan.duration-eps)sim.kind='done';
  return Math.abs(sim.time-stop)<1e-7;
 }
 // At accelerated playback, still show intermediate angles. Scrubbing and
 // "view final" use the original time coordinate and skip this presentation cap.
 function playTarget(delta){
  const wanted=Math.min(plan.duration,sim.time+delta);
  for(const g of plan.groups){
   if(g.turnEnd<=sim.time+eps||g.turnStart>=wanted||g.turnEnd<=g.turnStart)continue;
   const frames=Math.max(2,Math.ceil(Math.abs(g.angle-g.from)/8));
   return Math.min(wanted,g.turnEnd,Math.max(sim.time,g.turnStart)+(g.turnEnd-g.turnStart)/frames);
  }
  return wanted;
 }
 select(0);sim.kind='ready';
 return sim;
}


// All screen coordinates, including the moving stock, are derived from the
// same fixed G54. The camera does not follow the bounding box as the part turns.
export function indexedFrame(sim,view,renderer,host){
 const {W,H,ctx,yaw,pitch,roll,panX,panY,zoom,projectViewDirection,showTool}=host;
 const c=sim.config,[ox,oy,oz]=sim.result.origin.position;
 const rot=sim.rotation,cs=Math.cos(rot),sn=Math.sin(rot);
 const radius=c.shape==='box'?Math.hypot(c.width,c.height)/2:c.width/2;
 const length=c.length/2;
 const machine=sim.options?.machine??host.machine;
 const lateral=machine?.rotaryA?.orientation==='B';
 const place=p=>rotaryViewPoint(p,machine);
 const raw=p=>projectViewDirection(place(p),yaw,pitch,roll);
 const scene=host.machineScene;
 const assembly=showTool?sim.safety?.bounds:null;
 const rx=length*1.12+(assembly?.radius??0),ry=radius*1.08;
 const extra=showTool?(assembly?.height??Math.max(...sim.plan.groups.flatMap(g=>g.program.operations.map(({result:r})=>r.p.flute)))):0;
 const top=showTool?sim.plan.safeZ+extra:host.limits?Math.max(ry,sim.plan?.safeZ??0):ry;
 const points=[];
 for(const x of [-rx,rx])for(const y of [-ry,ry])for(const z of [-ry,top])points.push(place([x,y,z]));
 if(host.hardware)for(const p of host.hardware.bounds)points.push(place(p));
 if(scene)for(const p of scene.bounds)points.push(place(p));
 const bounds=points.map(p=>projectViewDirection(p,yaw,pitch,roll));
 const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
 const midX=(Math.min(...xs)+Math.max(...xs))/2,midY=(Math.min(...ys)+Math.max(...ys))/2;
 const scale=Math.max(.001,Math.min((W-84)/(Math.max(...xs)-Math.min(...xs)||1),(H-100)/(Math.max(...ys)-Math.min(...ys)||1))*zoom);
 // The whole turning envelope, centered on the axis like everything drawn below.
 const model=[place([-length,-radius,-radius]),place([length,radius,radius])];
 const frame={width:W,height:H,center:[0,0,0],midX,midY,scale,points,padding:[84,100],model};
 const world=p=>{const [a,b,z]=raw(p);return [W/2+panX+(a-midX)*scale,H/2+panY+(b-midY)*scale,z];};
 const body=([x,y,z])=>world([x,cs*y-sn*z,sn*y+cs*z]);
 const project=([x,y,z])=>world([x-ox,y-oy,z-oz]);
 function lineFor(fn){
  return (a,b,color,width=1)=>{
   const u=fn(a),v=fn(b);
   ctx.strokeStyle=color;ctx.lineWidth=width;
   ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1]);ctx.stroke();
  };
 }
 const line=lineFor(project),baseLine=lineFor(world);
 const floor=host.hardware?Math.min(-ry,...host.hardware.bounds.map(p=>p[2])):-ry;
 const span=Math.max(rx,-floor)*1.55;
 if(!scene)for(let i=-10;i<=10;i++){
  const d=i*span/10;
  baseLine([d,-span,floor],[d,span,floor],'#34454a55');
  baseLine([-span,d,floor],[span,d,floor],'#34454a55');
 }
 ctx.setLineDash([6,5]);
 baseLine([-rx,0,0],[rx,0,0],'#eeb253cc',1.6);
 ctx.setLineDash([]);
 if(!scene)host.hardware?.paint(ctx,world,rot,false);
 if(host.stock){
  // The renderer shades in stock coordinates. Transform the fixed world
  // light into the same frame as the camera before undoing the actual turn.
  const lightAngle=(host.visual?.lightAngle??-.8)-(lateral?Math.PI/2:0);
  const z=bounds.map(p=>p[2]);
  const mid=(Math.max(...z)+Math.min(...z))/2;
  const depth=Math.max(1,(Math.max(...z)-Math.min(...z))*.55);
  renderer.draw(ctx,sim.stock,body,W,H,{...host.visual,rotation:rot,lightAngle,scene,world,mid,depth});
  if(scene&&renderer.getStats?.().backend==='cpu')scene.unavailable();
 }else{
  // The model in the editor may already be oriented at a nonzero index.
  const a=rot-(c.reverse?-1:1)*view.angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);
  const {originX:x,originY:y,originZValue:z}=view.setup;
  const modelPoint=([u,v,w])=>world([u-x,(v-y)*cos-(w-z)*sin,(v-y)*sin+(w-z)*cos]);
  const overlay=scene&&{unavailable:scene.unavailable,
   bounds:scene.bounds.map(([u,v,w])=>[u+x,v*cos+w*sin+y,w*cos-v*sin+z]),
   draw:(gl,_,w,h,middle,span)=>scene.draw(gl,world,w,h,middle,span)
  };
  host.drawModel(view.model,modelPoint,null,overlay);
 }
 if(!scene)host.hardware?.paint(ctx,world,rot,true);
 if(sim.kind!=='index'||sim.cylindrical){
  host.paths(sim.result,project);
  const active=sim.result.operations?.[sim.operationIndex??0]?.result;
  if(active?.rotaryExclusion)host.highlight?.(ctx,project,active,c);
 }
 if(host.limits){
  // Z stays in the machine frame. The end planes stay perpendicular to
  // the physical spindle, regardless of the current index or direction.
  const {y,z}=host.envelope(c,sim.angle);
  const active=sim.result.operations?.[sim.operationIndex??0]?.result??sim.result;
  const plane={p:active.p,config:c,halfHeight:z,safeZ:sim.plan.safeZ,
   limits:sim.cylindrical||sim.kind==='index'?null:active.limits};
  host.limits(project,[[ox-length,oy-y],[ox+length,oy-y],[ox+length,oy+y],[ox-length,oy+y]],sim.result.origin,plane);
 }
 if(showTool&&!scene)host.drawTool(project,line,scale);
 // Register the rotation on the chuck itself when its rear face hides
 // the end of the blank, including a completely round uncut cylinder.
 const end=world([length,0,0])[2]>world([-length,0,0])[2]?1:-1;
 const reg=host.hardware?.registration;
 const mark=reg&&reg[0]*end>0?reg:[length*end,0,c.height/2],tick=body(mark);
 lineFor(body)([mark[0],0,mark[2]*.78],mark,'#ffbe55',2.5);
 ctx.fillStyle='#ffbe55';ctx.beginPath();ctx.arc(tick[0],tick[1],3,0,2*Math.PI);ctx.fill();
 ctx.save();
 const label=(lateral?'B  ':'A  ')+Number(sim.angle.toFixed(3))+'°';
 ctx.font='600 13px system-ui';const width=Math.ceil(ctx.measureText(label).width)+49;
 const x=Math.round((W-width)/2),y=W<690?112:32;
 ctx.fillStyle='#101a22e8';ctx.beginPath();ctx.roundRect(x,y-18,width,36,8);ctx.fill();
 ctx.lineWidth=1.4;ctx.strokeStyle='#6e8493';ctx.beginPath();ctx.arc(x+19,y,10,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ffbd55';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x+19,y);ctx.lineTo(x+19-sn*10,y-cs*10);ctx.stroke();
 ctx.fillStyle='#ffcf82';ctx.fillText(label,x+38,y+5);ctx.restore();
 return frame;
}
