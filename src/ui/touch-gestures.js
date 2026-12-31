// @ts-check
import {limitZoom} from './spacemouse-camera.js';

const limit=(n,low,high)=>Math.max(low,Math.min(high,n));

// The two pointermove events for a translation can arrive in either order. Compare
// the pair once per frame, otherwise one half of a pan looks like a pinch.
export function bindTouchGestures(surface,{cancel,move,accept=(_target)=>true,clock=surface.ownerDocument?.defaultView}){
 if(!surface.addEventListener)return ()=>{};
 const fingers=new Map();
 const ignored=new Set();
 let blockClick=false,multi=false,frame=0,last,anchor=0,zooming=false;
 const pair=()=>{
  const [a,b]=fingers.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(b.x-a.x,b.y-a.y)};
 };
 function start(){
  last=pair();
  anchor=last.distance;
  zooming=false;
 }
 function flush(){
  frame=0;
  if(fingers.size!==2)return;
  const current=pair();
  let ratio=1;
  if(current.distance<24||last.distance<24){
   zooming=false;
   anchor=current.distance;
  }else if(zooming){
   ratio=current.distance/last.distance;
  }else if(Math.abs(current.distance-anchor)>=12){
   // Start measuring at this position. Do not apply the entire dead band as a jump.
   zooming=true;
  }
  const dx=current.x-last.x,dy=current.y-last.y;
  last=current;
  if(dx||dy||ratio!==1)move({x:current.x,y:current.y,dx,dy,ratio});
 }
 function pending(apply){
  if(!frame)return;
  clock.cancelAnimationFrame(frame);
  frame=0;
  if(apply)flush();
 }
 function reset(){
  pending(false);
  if(fingers.size&&!multi)cancel(fingers.keys().next().value);
  fingers.clear();
  ignored.clear();
  multi=false;
 }
 function consume(e){
  if(e.cancelable)e.preventDefault();
  e.stopImmediatePropagation();
 }
 function receive(e){
  if(e.pointerType!=='touch')return;
  const id=e.pointerId;
  const down=e.type==='pointerdown';
  const moving=e.type==='pointermove';
  if(down){
   if(!fingers.size&&!ignored.size)blockClick=false;
   if(!multi&&!fingers.size&&!accept(e.target))return;
   if(fingers.size===2||ignored.size&&!fingers.size)ignored.add(id);
   else fingers.set(id,{x:e.clientX,y:e.clientY});
   if(fingers.size===2&&!ignored.has(id)){
    if(!multi)cancel(fingers.keys().next().value);
    blockClick=multi=true;
    start();
   }
   if(multi){
    consume(e);
    surface.setPointerCapture?.(id);
   }
   return;
  }
  if(ignored.has(id)){
   consume(e);
   if(!moving)ignored.delete(id);
  }else if(fingers.has(id)){
   if(multi)consume(e);
   else if(e.type==='pointercancel'||e.type==='lostpointercapture')cancel(id);
   if(moving){
    fingers.set(id,{x:e.clientX,y:e.clientY});
    if(fingers.size===2&&!frame)frame=clock.requestAnimationFrame(flush);
   }else{
    pending(e.type==='pointerup');
    fingers.delete(id);
   }
  }
  if(!fingers.size&&!ignored.size)multi=false;
 }
 const types=['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'];
 for(const type of types)surface.addEventListener(type,receive,{capture:true,passive:false});
 // A completed touch on an HTML handle can still synthesize a click after pointerup.
 const click=e=>{if(blockClick&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))consume(e);};
 surface.addEventListener('click',click,true);
 clock?.addEventListener?.('blur',reset);
 return ()=>{
  reset();
  clock?.removeEventListener?.('blur',reset);
  surface.removeEventListener('click',click,true);
  for(const type of types)surface.removeEventListener(type,receive,true);
 };
}

// Both panes show the same image. A finger in each pane must also cancel a focus drag.
export function bindImageNavigation(canvases,cancel,magnify){
 let stage=canvases[0],active;
 while(stage&&!canvases.every(c=>stage.contains?.(c)))stage=stage.parentElement;
 if(!stage)return ()=>{};
 return bindTouchGestures(stage,{
  accept(target){
   if(!canvases.includes(target))return false;
   active=target;
   return true;
  },
  cancel,
  move(g){
   if(!active?.clientWidth)return;
   magnify(g.ratio,{gesture:true,currentTarget:active,clientX:g.x-g.dx,clientY:g.y-g.dy},g);
  }
 });
}

// Pan is expressed in the coordinate system of the projection (CSS or backing pixels).
export function anchoredView(view,gesture,rect,min,max,scaleX=1,scaleY=1,offsetY=0){
 const {x,y,dx,dy,ratio}=gesture;
 const zoom=limit(view.zoom*ratio,min,max);
 const k=zoom/view.zoom;
 const u=(x-rect.left-rect.width/2)*scaleX;
 const v=(y-rect.top-rect.height/2)*scaleY-offsetY;
 return {zoom,panX:u-(u-dx*scaleX-view.panX)*k,panY:v-(v-dy*scaleY-view.panY)*k};
}

export function bindCameraNavigation(canvas,get,set,cancel){
 canvas.onpointercancel=canvas.onlostpointercapture=e=>cancel(e.pointerId);
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const view=get();
  set({...view,zoom:limitZoom(view.zoom*Math.exp(-e.deltaY*.001),view.zoom)});
 },{passive:false});
 bindTouchGestures(canvas.closest('.viewport')??canvas,{
  accept:target=>target===canvas||target.closest?.('.zero-handle'),
  cancel,
  move:gesture=>{
   const view=get();
   const min=Math.min(.25,view.zoom);
   const max=Math.max(20,view.zoom);
   const next=anchoredView(view,gesture,canvas.getBoundingClientRect(),min,max,1,1,view.offsetY);
   set({...view,...next},true);
  }
 });
}

// Once a gesture has crossed the threshold it stays a drag, even if it returns to its origin.
export function withinTap(start,event){
 const threshold=event.pointerType==='touch'?9:5;
 return Math.hypot(event.clientX-start[0],event.clientY-start[1])<threshold;
}

export function moveViewDrag(drag,start,event,view,pickingZero){
 const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
 if(!withinTap(start,event))drag.moved=true;
 if((pickingZero||event.pointerType==='touch')&&!drag.moved)return view;
 drag.x=event.clientX;
 drag.y=event.clientY;
 if(drag.mode==='pan')return {...view,panX:view.panX+dx,panY:view.panY+dy};
 return {...view,yaw:view.yaw+dx*.006,pitch:limit(view.pitch+dy*.006,-Math.PI/2,Math.PI/2)};
}
