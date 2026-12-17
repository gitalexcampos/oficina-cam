// One continuous clock, one body-fixed stock. The XYZ engine still owns the
// rounded moves, machine lookahead and all cutter sweeps inside each group.
const eps=1e-8;
const subtract=(p,o)=>p.map((v,i)=>v-o[i]);
const add=(p,o)=>p.map((v,i)=>v+o[i]);
function makePlan(seq,machine,engine){
 let time=0,previous=null,angle=0,end=null,count=0;
 const groups=seq.groups.map(({angle:to,indexSeconds,program,rampSeconds=0})=>{
  const origin=program.origin.position;
  const timing=engine.simulationTimingSummary(program,machine);
  const first=program.operations[0],start=subtract(timing.start,origin);
  const before=end??start;
  // Each Mach3 batch ends at the common lift. The next starts there too.
  // Tool changes precede indexing. The spindle dwell precedes the XY rapid.
  const change=engine.requiresToolChange(previous,first)?machine.toolChangeSeconds:0;
  const turnStart=time+change,turnEnd=turnStart+indexSeconds;
  const transfer=engine.stoppedLinearMotionDuration(before,start,'rapid',machine.rapidFeed,machine);
  const travelStart=turnEnd+3,travelEnd=travelStart+transfer;
  const g={program,origin,from:angle,angle:to,rampSeconds,start:time,turnStart,turnEnd,travelStart,travelEnd,
   before,at:start,offset:turnEnd+transfer,cutDuration:timing.duration,
   end:turnEnd+transfer+timing.duration,firstOperation:count};
  time=g.end;count+=program.operations.length;
  end=subtract(timing.end,origin);previous=program.operations.at(-1);angle=to;
  return g;
 });
 return {duration:time,groups,operationCount:count,indexSeconds:seq.indexSeconds,safeZ:seq.safeZ};
}
export function createIndexedSimulation(source,config,options,kit,engine){
 const {machine,quality}=options;
 const plan=makePlan(source.rotaryNC,machine,engine);
 const stock=kit.createRotaryVolume(config,quality);
 let inner,group,revision;
 const sim={indexed:true,plan,source,stock,options,config,
  get result(){return group.program;},
  get rotation(){return (config.reverse?-1:1)*this.angle*Math.PI/180;},
  get operationIndex(){return inner?.operationIndex??0;},
  get globalOperation(){return group.firstOperation+this.operationIndex;},
  get currentParameters(){return this.result.operations[this.operationIndex].result.p;},
  get currentSegment(){return inner?.currentSegment??null;},
  reset(){stock.reset();select(0);this.time=0;this.kind='ready';},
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
  inner=new engine.Simulation(group.program,options);
  stock.begin(group.angle,group.origin,inner.stock);revision=inner.stock.revision;
  stock.fieldSpacing=Math.max(inner.stock.dx,inner.stock.dy);
 }
 function advance(target,maxSegments=300,budgetMs=12){
  const stop=Math.max(0,Math.min(plan.duration,target));
  if(stop<sim.time-eps)sim.reset();
  const started=performance.now();
  let remaining=maxSegments;
  while(stop>sim.time+eps){
   if(sim.time>=group.end-eps){
    if(sim.groupIndex+1>=plan.groups.length)break;
    select(sim.groupIndex+1);
   }
   const t=Math.min(stop,group.end);
   if(t<group.turnEnd){
    // Integrate the same triangular/trapezoidal A move as the NC timing.
    const elapsed=Math.max(0,t-group.turnStart),duration=group.turnEnd-group.turnStart,r=group.rampSeconds;
    const distance=elapsed<r?elapsed**2/(2*r):elapsed>duration-r?duration-r-(duration-elapsed)**2/(2*r):elapsed-r/2;
    const f=duration>0?distance/(duration-r):0;
    sim.angle=group.from+(group.angle-group.from)*f;
    sim.kind=t<group.turnStart?'dwell':'index';
    sim.time=t;break;
   }
   sim.angle=group.angle;
   if(t<group.travelEnd){
    const f=t<group.travelStart?0:(t-group.travelStart)/(group.travelEnd-group.travelStart);
    sim.kind=t<group.travelStart?'dwell':'rapid';
    sim.position=group.before.map((x,i)=>x+f*(group.at[i]-x)+group.origin[i]);
    sim.time=t;break;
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
   if(!reached||remaining<=0||performance.now()-started>=budgetMs)break;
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
 const {W,H,ctx,yaw,pitch,roll,panX,panY,zoom,projectViewDirection,showTool,frameOnly}=host;
 const c=sim.config,[ox,oy,oz]=sim.result.origin.position;
 const rot=sim.rotation,cs=Math.cos(rot),sn=Math.sin(rot);
 const radius=c.shape==='box'?Math.hypot(c.width,c.height)/2:c.width/2;
 const length=c.length/2;
 const raw=p=>projectViewDirection(p,yaw,pitch,roll);
 const rx=length*1.12,ry=radius*1.08;
 const extra=showTool?Math.max(...sim.plan.groups.flatMap(g=>g.program.operations.map(({result:r})=>
  ['drill','tapered-ball','vbit'].includes(r.p.tool)?r.p.flute:Math.min(r.p.flute,Math.max(...view.model.size)*.32)))):0;
 const top=showTool?sim.plan.safeZ+extra:ry;
 const bounds=[];
 for(const x of [-rx,rx])for(const y of [-ry,ry])for(const z of [-ry,top])bounds.push(raw([x,y,z]));
 if(host.hardware)for(const p of host.hardware.bounds)bounds.push(raw(p));
 const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
 const midX=(Math.min(...xs)+Math.max(...xs))/2,midY=(Math.min(...ys)+Math.max(...ys))/2;
 const scale=Math.max(.001,Math.min((W-84)/(Math.max(...xs)-Math.min(...xs)||1),(H-100)/(Math.max(...ys)-Math.min(...ys)||1))*zoom);
 const frame={width:W,height:H,center:[0,0,0],midX,midY,scale};
 if(frameOnly)return frame;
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
 for(let i=-10;i<=10;i++){
  const d=i*span/10;
  baseLine([d,-span,floor],[d,span,floor],'#34454a55');
  baseLine([-span,d,floor],[span,d,floor],'#34454a55');
 }
 ctx.setLineDash([6,5]);
 baseLine([-rx,0,0],[rx,0,0],'#eeb253cc',1.6);
 ctx.setLineDash([]);
 host.hardware?.paint(ctx,world,rot,false);
 if(host.stock){
  renderer.draw(ctx,sim.stock,body,W,H,{...host.visual,rotation:rot});
 }else{
  // The model in the editor may already be oriented at a nonzero index.
  const a=rot-(c.reverse?-1:1)*view.angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);
  const {originX:x,originY:y,originZValue:z}=view.setup;
  const modelPoint=([u,v,w])=>world([u-x,(v-y)*cos-(w-z)*sin,(v-y)*sin+(w-z)*cos]);
  host.drawModel(view.model,modelPoint);
 }
 host.hardware?.paint(ctx,world,rot,true);
 if(sim.kind!=='index'||sim.cylindrical){
  host.paths(sim.result,project);
  if(host.limits){
   const {y}=host.envelope(c,sim.angle);
   host.limits(project,[[ox-length,oy-y],[ox+length,oy-y],[ox+length,oy+y],[ox-length,oy+y]],sim.result.origin);
  }
 }
 if(showTool)host.drawTool(project,line,scale);
 // Register the rotation on the chuck itself when its rear face hides
 // the end of the blank, including a completely round uncut cylinder.
 const end=world([length,0,0])[2]>world([-length,0,0])[2]?1:-1;
 const reg=host.hardware?.registration;
 const mark=reg&&reg[0]*end>0?reg:[length*end,0,c.height/2],tick=body(mark);
 lineFor(body)([mark[0],0,mark[2]*.78],mark,'#ffbe55',2.5);
 ctx.fillStyle='#ffbe55';ctx.beginPath();ctx.arc(tick[0],tick[1],3,0,2*Math.PI);ctx.fill();
 ctx.save();
 const label='A  '+Number(sim.angle.toFixed(3))+'°';
 ctx.font='600 13px system-ui';const width=Math.ceil(ctx.measureText(label).width)+49;
 const x=Math.round((W-width)/2),y=W<690?112:32;
 ctx.fillStyle='#101a22e8';ctx.beginPath();ctx.roundRect(x,y-18,width,36,8);ctx.fill();
 ctx.lineWidth=1.4;ctx.strokeStyle='#6e8493';ctx.beginPath();ctx.arc(x+19,y,10,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ffbd55';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(x+19,y);ctx.lineTo(x+19-sn*10,y-cs*10);ctx.stroke();
 ctx.fillStyle='#ffcf82';ctx.fillText(label,x+38,y+5);ctx.restore();
 return frame;
}
