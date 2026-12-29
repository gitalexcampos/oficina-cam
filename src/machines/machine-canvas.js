// @ts-check
import {createMachinePainter} from '../simulation/machine-scene.js';
import {machineLimits,previewAxes} from '../simulation/machine-mount.js';

const color={tableX:[.25,.86,.65],tableY:[.23,.6,.98],gantry:[.23,.6,.98],carriage:[.25,.86,.65],head:[.98,.62,.21]};
const dot=(q,...p)=>q[0]*p[0]+q[1]*p[1]+q[2]*p[2];

// Orthographic triangle picking uses the same view and the same articulated pose as the preview.
export function pickMachinePart(model,world,visible,u,v,n,x,y){
 const a=model.vertices;
 let depth=-Infinity;
 /** @type {{id:number,tri:number}|null} */
 let hit=null;
 for(const r of model.ranges){
  if(!visible(r.id))continue;
  const m=world.get(r.id);
  const dx=m[12],dy=m[13],dz=m[14];
  for(let i=r.first*9,end=i+r.count*9;i<end;i+=27){
   const px=a[i]+dx,py=a[i+1]+dy,pz=a[i+2]+dz;
   const ax=a[i+9]-a[i],ay=a[i+10]-a[i+1],az=a[i+11]-a[i+2];
   const bx=a[i+18]-a[i],by=a[i+19]-a[i+1],bz=a[i+20]-a[i+2];
   const au=dot(u,ax,ay,az),av=dot(v,ax,ay,az),bu=dot(u,bx,by,bz),bv=dot(v,bx,by,bz);
   const det=au*bv-av*bu;
   if(Math.abs(det)<1e-10)continue;
   const s=x-dot(u,px,py,pz),t=y-dot(v,px,py,pz);
   const l=(s*bv-t*bu)/det,h=(t*au-s*av)/det;
   if(l<0||h<0||l+h>1)continue;
   const d=dot(n,px+l*ax+h*bx,py+l*ay+h*by,pz+l*az+h*bz);
   if(d>depth){
    depth=d;
    hit={id:r.id,tri:(i-r.first*9)/27};
   }
  }
 }
 return hit;
}

export function machineCanvas(canvas,overlay,model,state,pick,fail){
 const gl=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl',{antialias:true});
 const ink=overlay.getContext('2d');
 if(!gl||!ink)throw Error('graphics');
 const painter=createMachinePainter(gl);
 let {center,size}=machineLimits(model.ranges);
 let span=Math.hypot(...size);
 let yaw=.62,pitch=.55,zoom=1,dx=0,dy=0,pointer,disposed=false,request=0,select;
 const visible=id=>state.mode==='table'?state.groups.get(id)===(state.y!=='gantry'?'tableY':'base'):
  state.mode==='nose'?state.groups.get(id)==='head':!state.solo||state.selected.has(id);
 function draw(){
  request=0;
  if(disposed)return;
  const W=canvas.clientWidth,H=canvas.clientHeight;
  if(!W||!H)return;
  try{
   const scale=Math.min(2,devicePixelRatio,Math.sqrt(2500000/(W*H)));
   const w=Math.round(W*scale),h=Math.round(H*scale);
   if(canvas.width!==w||canvas.height!==h){
    canvas.width=overlay.width=w;
    canvas.height=overlay.height=h;
   }
   const cos=Math.cos(yaw),sin=Math.sin(yaw),c=Math.cos(pitch),s=Math.sin(pitch);
   const u=[cos,sin,0],v=[-sin*s,cos*s,c],n=[sin*c,-cos*c,s];
   const px=W/2+dx,py=H/2+dy;
   const factor=.91*Math.min(W/Math.max(1,Math.abs(u[0])*size[0]+Math.abs(u[1])*size[1]),
    H/Math.max(1,Math.abs(v[0])*size[0]+Math.abs(v[1])*size[1]+Math.abs(v[2])*size[2]))*zoom;
   const project=([x,y,z])=>{
    const a=x-center[0],b=y-center[1],c=z-center[2];
    return [px+factor*dot(u,a,b,c),py-factor*dot(v,a,b,c),dot(n,a,b,c)];
   };
   const world=previewAxes(state.groups,state.axis,state.distance);
   const tint=id=>state.mode==='parts'&&state.selected.has(id)?[1,.85,.28]:
    state.mode==='parts'?color[state.groups.get(id)]:null;
   gl.viewport(0,0,w,h);
   gl.clearColor(.094,.13,.17,1);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.enable(gl.DEPTH_TEST);
   gl.depthFunc(gl.LEQUAL);
   painter.paint({world,frame:model,style:{visible,tint}},project,W,H,0,span*2);
   ink.setTransform(scale,0,0,scale,0,0);
   ink.clearRect(0,0,W,H);
   ink.lineWidth=2;
   ink.font='bold 13px sans-serif';
   for(const [i,col] of ['#fa7873','#94d575','#58baff'].entries()){
    ink.strokeStyle=ink.fillStyle=col;
    ink.beginPath();
    ink.moveTo(54,H-54);
    ink.lineTo(54+u[i]*31,H-54-v[i]*31);
    ink.stroke();
    ink.fillText('XYZ'[i],49+u[i]*43,H-49-v[i]*43);
   }
   for(const key of ['table','nose']){
    const ref=state[key];
    if(!ref||!visible(ref.id))continue;
    const m=world.get(ref.id);
    const [x,y]=project(ref.position.map((p,i)=>p+m[12+i]));
    ink.fillStyle=key==='table'?'#7feaff':'#ffda56';
    ink.strokeStyle='#10242f';
    ink.beginPath();
    ink.arc(x,y,6,0,2*Math.PI);
    ink.fill();
    ink.stroke();
   }
   select=(x,y)=>pickMachinePart(model,world,visible,u,v,n,(x-px)/factor+dot(u,...center),(py-y)/factor+dot(v,...center));
  }catch{fail('graphics');}
 }
 function schedule(){
  if(!disposed&&!request)request=requestAnimationFrame(draw);
 }
 const observer=new ResizeObserver(schedule);
 observer.observe(canvas);
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  pointer={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey,moved:false,yaw,pitch,dx,dy};
 };
 canvas.onpointermove=e=>{
  if(!pointer)return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
  if(!pointer.moved&&Math.hypot(x,y)<4)return;
  pointer.moved=true;
  if(pointer.pan){
   dx=pointer.dx+x;
   dy=pointer.dy+y;
  }else{
   yaw=pointer.yaw+x*.009;
   pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,pointer.pitch+y*.009));
  }
  schedule();
 };
 canvas.onpointercancel=()=>{pointer=null;};
 canvas.onpointerup=e=>{
  if(pointer&&!pointer.moved&&!pointer.pan&&select)pick(select(e.offsetX,e.offsetY));
  pointer=null;
 };
 canvas.onwheel=e=>{
  e.preventDefault();
  const k=Math.max(.3,Math.min(100,zoom*Math.exp(-e.deltaY*.001)));
  dx+=(e.offsetX-canvas.clientWidth/2-dx)*(1-k/zoom);
  dy+=(e.offsetY-canvas.clientHeight/2-dy)*(1-k/zoom);
  zoom=k;
  schedule();
 };
 const lost=()=>fail('graphics');
 canvas.addEventListener('webglcontextlost',lost);
 schedule();
 return {
  schedule,
  fit(view){
   const subset=model.ranges.filter(r=>visible(r.id));
   ({center,size}=machineLimits(subset.length?subset:model.ranges));
   span=Math.hypot(...size);
   yaw=view==='iso'? .62:0;
   pitch=view==='iso'? .55:view==='table'?Math.PI/2:-Math.PI/2;
   zoom=1;
   dx=dy=0;
   schedule();
  },
  dispose(){
   disposed=true;
   observer.disconnect();
   cancelAnimationFrame(request);
   canvas.removeEventListener('webglcontextlost',lost);
   if(!gl.isContextLost())painter.dispose();
  }
 };
}
