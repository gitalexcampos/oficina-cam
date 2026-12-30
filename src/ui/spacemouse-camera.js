// Orthographic camera bridge. Driver matrices are camera-to-world, column-major.
export function spaceMouseBasis(yaw,pitch,roll=0){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 const right=[cy,-sy,0],up=[sy*sp,cy*sp,cp];
 return {right:right.map((x,i)=>x*cr+up[i]*sr),up:up.map((x,i)=>x*cr-right[i]*sr),back:[-sy*cp,-cy*cp,sp]};
}
// A fixed mm/pixel scale can need a zoom outside the usual range, because the
// auto-fit bounds change with rotation. From there, only move back toward it.
export function limitZoom(next,current=1){
 return Math.max(Math.min(.25,current),Math.min(Math.max(20,current),next));
}
// getFrame() describes the last rendered view. Frame every camera pose from its
// bounds here, so reading and writing a pose never needs to paint the canvas.
export function createSpaceMouseCamera({getFrame,getView,setView,onChange=()=>{}}){
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 let depth=null,pivot=null,transaction=false,changed=false,moving=false;
 function frame(){
  const f=getFrame(),v=getView();
  if(!f||!valid([f.width,f.height,...f.padding,f.anchorY??0],5)||!valid(f.center,3)||!f.points.length)throw Error('Vista 3D indisponível.');
  const {right,up}=spaceMouseBasis(v.yaw,v.pitch,v.roll);
  const xs=f.points.map(p=>dot(right,p)),ys=f.points.map(p=>-dot(up,p));
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.min((f.width-f.padding[0])/(maxX-minX||1),(f.height-f.padding[1])/(maxY-minY||1))*v.zoom;
  if(!Number.isFinite(scale)||scale<=0)throw Error('Vista 3D indisponível.');
  // The machine view and origin picking draw above the middle of the canvas.
  const midY=(minY+maxY)/2-(f.anchorY??0)/scale;
  return {width:f.width,height:f.height,center:f.center,midX:(minX+maxX)/2,midY,scale};
 }
 // The 4th axis view and a B-axis table place the part in their own frame.
 function getModelExtents(){
  const {center,model:[a,b]}=getFrame();
  return [Math.min,Math.max].flatMap(pick=>center.map((x,i)=>x+pick(a[i],b[i])));
 }
 // The driver sends orientation and extents separately. Show both together.
 function present(){
  changed=transaction;
  if(!transaction)onChange();
 }
 function radius(){const e=getModelExtents();if(!valid(e,6)||e.slice(0,3).some((x,i)=>e[i+3]<x))throw Error('Vista 3D indisponível.');return Math.max(1,Math.hypot(e[3]-e[0],e[4]-e[1],e[5]-e[2]));}
 function camera(){
  const f=frame(),v=getView(),b=spaceMouseBasis(v.yaw,v.pitch,v.roll),z=depth??radius()*2;
  const x=f.midX-v.panX/f.scale,y=-f.midY+v.panY/f.scale;
  const position=f.center.map((a,i)=>a+b.right[i]*x+b.up[i]*y+b.back[i]*z);
  return {...b,position};
 }
 function positionAt(position){
  const f=frame(),v=getView(),b=spaceMouseBasis(v.yaw,v.pitch,v.roll),delta=position.map((x,i)=>x-f.center[i]);
  depth=dot(b.back,delta);
  setView({panX:(f.midX-dot(b.right,delta))*f.scale,panY:(dot(b.up,delta)+f.midY)*f.scale});
 }
 function getViewMatrix(){const c=camera();return [...c.right,0,...c.up,0,...c.back,0,...c.position,1];}
 function setViewMatrix(m){
  if(!valid(m,16))return false;
  const r=m.slice(0,3),u=m.slice(4,7),b=m.slice(8,11);
  // Reject skew/scaling rather than corrupting a saved camera.
  if([r,u,b].some(a=>Math.abs(dot(a,a)-1)>1e-3)||Math.abs(dot(r,u))+Math.abs(dot(r,b))+Math.abs(dot(u,b))>1e-3||Math.abs(m[3])+Math.abs(m[7])+Math.abs(m[11])+Math.abs(m[15]-1)>1e-5)return false;
  const cross=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]];if(dot(cross,b)<.999)return false;
  const pitch=Math.atan2(b[2],Math.hypot(b[0],b[1])),yaw=Math.hypot(b[0],b[1])>1e-8?Math.atan2(-b[0],-b[1]):getView().yaw;
  const base=spaceMouseBasis(yaw,pitch),roll=Math.atan2(dot(r,base.up),dot(r,base.right));
  // Keep the current mm/pixel scale while auto-fit bounds change with rotation.
  const {scale}=frame();setView({yaw,pitch,roll});
  setView({zoom:getView().zoom*scale/frame().scale});
  positionAt(m.slice(12,15));present();return true;
 }
 function getViewExtents(){const f=frame(),r=radius()*10;return [-f.width/(2*f.scale),-f.height/(2*f.scale),-r,f.width/(2*f.scale),f.height/(2*f.scale),r];}
 function setViewExtents(e){
  if(!valid(e,6)||e[3]<=e[0]||e[4]<=e[1]||e[5]<=e[2])return false;
  const f=frame(),v=getView(),c=camera(),cx=(e[0]+e[3])/2,cy=(e[1]+e[4])/2;
  const nextScale=Math.min(f.width/(e[3]-e[0]),f.height/(e[4]-e[1]));
  setView({zoom:limitZoom(v.zoom*nextScale/f.scale,v.zoom)});
  positionAt(c.position.map((x,i)=>x+c.right[i]*cx+c.up[i]*cy));present();return true;
 }
 // A pivot belongs to the model box it was chosen for. Another part, or the
 // axis-centered rotary view, starts again from the middle of its own box.
 function getPivotPosition(){
  const e=getModelExtents();
  if(pivot?.box===String(e))return pivot.position.slice();
  return e.slice(0,3).map((x,i)=>(x+e[i+3])/2);
 }
 return {getViewMatrix,setViewMatrix,getViewExtents,setViewExtents,getModelExtents,getPivotPosition,getViewTarget:getPivotPosition,
  setPivotPosition(value){if(valid(value,3))pivot={position:value.slice(),box:String(getModelExtents())};},reset(){depth=null;pivot=null;},
  setTransaction(value){transaction=value>0;if(changed)present();},
  isMoving:()=>moving,
  setMoving(value){
   moving=value;
   // Focus can leave between a write and the end of its transaction.
   if(!moving)transaction=false;
   if(!moving&&changed)present();
  },
  fit(){depth=null;pivot=null;setView({zoom:1,panX:0,panY:0});present();}};
}
