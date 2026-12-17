// The fixture primitives come directly from the collision module, in G54.
// Use separate back/front passes around the existing mesh or voxel renderer.
// No material cells, temporary meshes or additional WebGL contexts are needed.
const tau=2*Math.PI;
const dot=([u,v],[x,y])=>u*x+v*y;
function nearerThanStock(j,c,rot,eye){
 // A jaw may be in front of the stock even when its chuck is behind it.
 // A separating plane in YZ orders all shared orthographic rays, unlike
 // sorting the centres in camera space (which breaks on long blanks).
 const n=[j.cos,j.sin],v=[-j.sin,j.cos];
 if(c.shape==='box'){
  const a=[Math.cos(rot),Math.sin(rot)],b=[-a[1],a[0]];
  for(const d of [n,a,b]){
   const m=dot(n,d);
   if(Math.abs(m)<1e-9)continue;
   const stock=(c.width*Math.abs(dot(a,d))+c.height*Math.abs(dot(b,d)))/2;
   if(j.inner*Math.abs(m)-j.halfWidth*Math.abs(dot(v,d))>=stock-1e-7)return dot(eye,d)*m>0;
  }
 }
 return dot(eye,n)>0;
}

const steel=['#26313b','#627182','#adbdc9','#edf4fc','#92a2b1','#51616f','#27333d','#576573'];
const danger=['#56191d','#b33738','#fc6353','#ffc3a6','#fa5e50','#ab3236','#771c24','#bd4640'];
function painter(ctx,world,hit){
 const at=(x,y=0,z=0)=>world([x,y,z]);
 const origin=at(0),axis=(...p)=>at(...p).map((x,i)=>x-origin[i]);
 const X=axis(1),Y=axis(0,1),Z=axis(0,0,1);
 const scale=Math.hypot(X[0],Y[0],Z[0]),theta=Math.atan2(X[1],X[0]);
 const u=Math.cos(theta),v=Math.sin(theta),facing=Math.min(1,Math.abs(X[2]));
 const eye=[Y[2],Z[2]];
 function finish(fill,stroke,width=.8){
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 }
 function polygon(points,fill,stroke,width){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();finish(fill,stroke,width);
 }
 function disk(p,r,fill,stroke,width){
  if(facing<.00001)return;
  ctx.beginPath();ctx.ellipse(p[0],p[1],r*scale*facing,r*scale,theta,0,tau);
  finish(fill,stroke,width);
 }
 function tint(p,r,alert,flat=false){
  const [x,y]=p,k=r*scale,colors=alert?danger:steel;
  const gradient=ctx.createLinearGradient(x+v*k,y-u*k,x-v*k,y+u*k);
  const stops=flat?[[0,5],[.36,2],[.65,4],[1,6]]:[[0,0],[.08,1],[.24,2],[.32,3],[.41,4],[.64,5],[.9,6],[1,7]];
  for(const [t,i] of stops)gradient.addColorStop(u<0?1-t:t,colors[i]);
  return gradient;
 }
 // Exact projected silhouette of the two tangent half-ellipses of a barrel.
 function barrel(s,jaws,rot){
  const alert=hit===s.part,r=s.r0,ry=r*scale,rx=Math.max(.0001,ry*facing);
  const a=at(Math.min(s.x0,s.x1)),b=at(Math.max(s.x0,s.x1));
  ctx.beginPath();
  ctx.ellipse(b[0],b[1],rx,ry,theta,-tau/4,tau/4);
  ctx.ellipse(a[0],a[1],rx,ry,theta,tau/4,tau*.75);
  ctx.closePath();finish(tint(a,r,alert),'#1c2633');
  const near=(s.x0-s.x1)*X[2]>=0?s.x0:s.x1,p=at(near);
  if(facing<.99999){
   // Only the visible half of the turned grooves is drawn on the barrel.
   for(const f of (s.part==='chuck'?[.07,.92]:[.12,.17,.83])){
    const [cx,cy]=at(s.x0+(s.x1-s.x0)*f);
    const start=X[2]<0?-tau/4:tau/4;
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,theta,start,start+Math.PI);
    finish(null,'#101d3099',1.3);
   }
  }
  if(facing<.00001)return;
  disk(p,r,tint(p,r,alert,true),alert?'#ff9180':'#d4e3eecc',1);
  const chuck=s.part==='chuck',face=chuck&&near===s.x0;
  for(const f of (chuck?[.955,.72,.47]:[.89,.55])){
   disk(p,r*f,null,'#131d2b80');
   if(ry>34)disk(p,r*f-.7/scale,null,'#ffffff54',.55);
  }
  if(!chuck)return;
  disk(p,r*.24,face?'#293441':'#34404d','#7d8c99');
  disk(p,r*.19,'#131c25','#10161a');
  ctx.save();disk(p,r*.976);ctx.clip();
  if(face)for(const j of jaws){
   const coord=(d,w)=>at(near,d*j.cos-w*j.sin,d*j.sin+w*j.cos);
   const w=Math.min(.19*r,j.halfWidth*1.1);
   polygon([coord(0,-w),coord(r,-w),coord(r,w),coord(0,w)],'#24323e','#c2ced978');
   polygon([coord(0,-.6*w),coord(r,-.6*w),coord(r,.6*w),coord(0,.6*w)],'#10191f');
  }
  const count=jaws.length||4,phase=jaws.length?Math.atan2(jaws[0].sin,jaws[0].cos):rot;
  for(let i=0;i<count;i++){
   const t=phase+tau*(i+.5)/count;
   const y=r*.82*Math.cos(t),z=r*.82*Math.sin(t),q=at(near,y,z);
   disk(q,r*.062,'#222d39','#d7dfe88a');
   disk(q,r*.047,'#6e7e8d','#101a24');
   polygon(Array.from({length:6},(_,k)=>at(near,y+r*.027*Math.cos(t+k*tau/6),z+r*.027*Math.sin(t+k*tau/6))),'#151e26');
  }
  ctx.restore();
 }
 function cone(s){
  // The pointed end is at x0. Map the tangent points of the projected
  // base ellipse, including end-on views where the point projects inside it.
  const alert=hit==='tip',p=at(s.x1),q=at(s.x0),ry=s.r1*scale,rx=Math.max(.0001,ry*facing);
  const d=Math.hypot(p[0]-q[0],p[1]-q[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0]);
  const half=Math.acos(Math.min(1,rx/(d||1e-9)));
  ctx.beginPath();
  if(half>0)ctx.moveTo(q[0],q[1]);
  ctx.ellipse(p[0],p[1],rx,ry,a,half,tau-half);
  ctx.closePath();finish(tint(p,s.r1,alert),'#1c2835');
  if((s.x0-s.x1)*X[2]<0)disk(p,s.r1,tint(p,s.r1,alert,true),'#293842');
 }
 function jaw(j){
  const alert=hit==='jaws'||hit?.jaw===j.jaw,palette=alert?danger:steel;
  const {cos:c,sin:s,inner,outer,halfWidth:w,x0,x1}=j;
  const pos=(x,h,t)=>at(x,h*c-t*s,h*s+t*c);
  const u=c*eye[0]+s*eye[1],v=-s*eye[0]+c*eye[1];
  function plate(coords,base){
   const p=coords.map(row=>pos(...row));
   polygon(p,palette[base],'#141c24',1.1);
   const middle=p.reduce((a,b)=>[a[0]+b[0]*.25,a[1]+b[1]*.25],[0,0]);
   polygon(p.map(([x,y])=>[x*.93+middle[0]*.07,y*.93+middle[1]*.07]),null,'#f4fdff60',.65);
  }
  if(Math.abs(u)>1e-7){
   const h=u>0?outer:inner;
   plate([[x0,h,-w],[x1,h,-w],[x1,h,w],[x0,h,w]],u>0?4:6);
   for(const f of [.22,.4,.58,.76]){
    const x=x0+f*(x1-x0);
    const a=pos(x,h,-.72*w),b=pos(x,h,.72*w);
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);finish(null,'#121c2a99',.85);
   }
  }
  if(Math.abs(v)>1e-7){
   const t=v>0?w:-w;
   plate([[x0,inner,t],[x1,inner,t],[x1,outer,t],[x0,outer,t]],(v>0?c:-c)>.35?2:5);
  }
  if(facing>.00001){
   const x=(x0-x1)*X[2]>0?x0:x1;
   plate([[x,inner,-w],[x,outer,-w],[x,outer,w],[x,inner,w]],x===x1?1:5);
   if(x===x1){
    const p=pos(x,(outer+inner)*.5,0),r=Math.min(outer-inner,2*w)*.19;
    disk(p,r,'#2a3541','#c1cedb99');
    disk(p,r*.6,'#0d1722');
   }
  }
 }
 return {barrel,cone,jaw,eye,side:X[2]};
}

export function createRotaryHardware(config,machine,part,solids){
 if(!machine?.chuck&&!machine?.tailstock)return null;
 const bounds=[],initial=solids(machine,config.length,0);
 const chuck=initial.find(s=>s.part==='chuck');
 for(const s of initial){
  // Keep framing stable throughout indexing. Include the outer jaw corners
  // over the entire sweep, not just the positions at A0.
  const r=s.part==='jaws'?Math.hypot(s.outer,s.halfWidth):Math.max(s.r0,s.r1);
  if(s.part==='jaws'&&s.jaw!==1)continue;
  for(const x of [s.x0,s.x1])for(const y of [-r,r])for(const z of [-r,r])bounds.push([x,y,z]);
 }
 function paint(ctx,world,rot,front){
  const items=solids(machine,config.length,rot*180/Math.PI);
  const find=part=>items.find(s=>s.part===part);
  const chuck=find('chuck'),tail=find('tailstock'),tip=find('tip');
  const p=painter(ctx,world,part);
  const jaws=items.filter(s=>s.part==='jaws');
  const depth=s=>s.cos*p.eye[0]+s.sin*p.eye[1];
  const drawEnd=()=>{
   if(chuck&&((chuck.x1-chuck.x0)*p.side>0)===front)p.barrel(chuck,jaws,rot);
   if(tail&&((tail.x1-tail.x0)*p.side>0)===front){
    if(front&&tip)p.cone(tip);
    p.barrel(tail,[],rot);
    if(!front&&tip)p.cone(tip);
   }
  };
  ctx.save();ctx.lineJoin='round';ctx.setLineDash([]);
  if(!front)drawEnd();
  for(const jaw of jaws.sort((a,b)=>depth(a)-depth(b))){
   if(nearerThanStock(jaw,config,rot,p.eye)===front)p.jaw(jaw);
  }
  if(front)drawEnd();
  ctx.restore();
 }
 return {bounds,paint,registration:chuck?[chuck.x1,0,chuck.r1*.87]:null};
}
