// Orthographic camera bridge. Driver matrices are camera-to-world, column-major.
export function spaceMouseBasis(yaw,pitch,roll=0){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 const right=[cy,-sy,0],up=[sy*sp,cy*sp,cp];
 return {right:right.map((x,i)=>x*cr+up[i]*sr),up:up.map((x,i)=>x*cr-right[i]*sr),back:[-sy*cp,-cy*cp,sp]};
}
export function createSpaceMouseCamera({getFrame,getView,setView,getModelExtents,redraw,onChange=()=>{}}){
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),valid=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e9);
 let depth=null,pivot=null;
 function frame(){const f=getFrame();if(!f||!valid([f.scale,f.width,f.height,f.midX,f.midY],5)||!valid(f.center,3)||!(f.scale>0)||!(f.width>0)||!(f.height>0))throw Error('Vista 3D indisponível.');return f;}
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
  const pitch=Math.asin(Math.max(-1,Math.min(1,b[2]))),yaw=Math.hypot(b[0],b[1])>1e-8?Math.atan2(-b[0],-b[1]):getView().yaw;
  const base=spaceMouseBasis(yaw,pitch),roll=Math.atan2(dot(r,base.up),dot(r,base.right));
  // Keep the current mm/pixel scale while auto-fit bounds change with rotation.
  const old=frame(),scale=old.scale;setView({yaw,pitch,roll});redraw();
  const current=getView();setView({zoom:Math.max(.25,Math.min(20,current.zoom*scale/frame().scale))});redraw();
  positionAt(m.slice(12,15));redraw();onChange();return true;
 }
 function getViewExtents(){const f=frame(),r=radius()*10;return [-f.width/(2*f.scale),-f.height/(2*f.scale),-r,f.width/(2*f.scale),f.height/(2*f.scale),r];}
 function setViewExtents(e){
  if(!valid(e,6)||e[3]<=e[0]||e[4]<=e[1]||e[5]<=e[2])return false;
  const f=frame(),v=getView(),c=camera(),cx=(e[0]+e[3])/2,cy=(e[1]+e[4])/2;
  const nextScale=Math.min(f.width/(e[3]-e[0]),f.height/(e[4]-e[1]));
  setView({zoom:Math.max(.25,Math.min(20,v.zoom*nextScale/f.scale))});redraw();
  positionAt(c.position.map((x,i)=>x+c.right[i]*cx+c.up[i]*cy));redraw();onChange();return true;
 }
 function getPivotPosition(){if(pivot)return pivot.slice();const e=getModelExtents();return e.slice(0,3).map((x,i)=>(x+e[i+3])/2);}
 return {getViewMatrix,setViewMatrix,getViewExtents,setViewExtents,getModelExtents,getPivotPosition,getViewTarget:getPivotPosition,
  setPivotPosition(value){if(valid(value,3))pivot=value.slice();},reset(){depth=null;pivot=null;},
  fit(){depth=null;pivot=null;setView({zoom:1,panX:0,panY:0});redraw();onChange();}};
}
