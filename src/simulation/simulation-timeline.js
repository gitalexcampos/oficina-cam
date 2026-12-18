// This panel only presents the existing simulation controls. Moving it never
// changes the simulation cursor, camera, material removal or machining data.
export function initSimulationTimeline({panel,handle,container,resetButton,storage}={}){
 if(!panel||!handle||!container)throw new TypeError('Informe painel, alça e vista da simulação.');
 const key='oficina-cam-simulation-timeline-v1',margin=12;
 const doc=panel.ownerDocument,win=doc?.defaultView,listen=(node,type,callback,options)=>{node?.addEventListener(type,callback,options);return ()=>node?.removeEventListener(type,callback,options);};
 let disposed=false,visible=!panel.hidden,drag=null,position=null;
 const cleanup=[],originalTouchAction=handle.style.touchAction;
 if(storage===undefined){try{storage=win?.localStorage;}catch{storage=null;}}
 try{const saved=JSON.parse(storage?.getItem(key)??'null');if(saved?.version===1&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)&&saved.x>=0&&saved.x<=1&&saved.y>=0&&saved.y<=1)position={x:saved.x,y:saved.y};}catch{}
 const save=()=>{try{if(position)storage?.setItem(key,JSON.stringify({version:1,...position}));else storage?.removeItem(key);}catch{}};
 const dimensions=()=>{
  const bounds=container.getBoundingClientRect(),rect=panel.getBoundingClientRect(),width=container.clientWidth??bounds.width,height=container.clientHeight??bounds.height;
  if(!(width>0&&height>0&&rect.width>0&&rect.height>0))return null;
  const freeX=Math.max(0,width-rect.width),freeY=Math.max(0,height-rect.height),minX=Math.min(margin,freeX/2),minY=Math.min(margin,freeY/2);
  return {minX,minY,maxX:Math.max(minX,freeX-minX),maxY:Math.max(minY,freeY-minY)};
 };
 const apply=(left,top,bounds)=>{
  const x=Math.max(bounds.minX,Math.min(bounds.maxX,left)),y=Math.max(bounds.minY,Math.min(bounds.maxY,top));
  Object.assign(panel.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto',transform:'none'});return {x,y};
 };
 const place=()=>{
  if(disposed||!visible)return;const bounds=dimensions();if(!bounds)return;
  apply(bounds.minX+(bounds.maxX-bounds.minX)*(position?.x??.5),bounds.minY+(bounds.maxY-bounds.minY)*(position?.y??1),bounds);
 };
 const move=(left,top)=>{
  const bounds=dimensions();if(!bounds)return;const {x,y}=apply(left,top,bounds);
  position={x:bounds.maxX>bounds.minX?(x-bounds.minX)/(bounds.maxX-bounds.minX):position?.x??.5,y:bounds.maxY>bounds.minY?(y-bounds.minY)/(bounds.maxY-bounds.minY):position?.y??1};
 };
 const stopEvent=event=>event.stopPropagation();
 const stopDrag=(persist=true)=>{
  if(!drag)return;const current=drag;drag=null;for(const remove of current.cleanup)remove();
  handle.classList?.remove('is-dragging');try{handle.releasePointerCapture?.(current.id);}catch{}
  if(persist)save();
 };
 const pointerMove=event=>{
  if(!drag||event.pointerId!==drag.id||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return;
  event.preventDefault();event.stopPropagation();move(drag.left+event.clientX-drag.x,drag.top+event.clientY-drag.y);
 };
 const pointerEnd=event=>{if(drag&&event.pointerId===drag.id){event.stopPropagation();stopDrag();}};
 const pointerDown=event=>{
  if(disposed||!visible||drag||event.button!==0||event.isPrimary===false||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY))return;
  const bounds=dimensions();if(!bounds)return;place();event.preventDefault();event.stopPropagation();handle.focus?.({preventScroll:true});
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:parseFloat(panel.style.left),top:parseFloat(panel.style.top),cleanup:[]};
  // The document capture listeners also cover browsers that cannot capture a
  // pointer, and are removed at release, cancellation, hide or disposal.
  const target=doc??handle;
  drag.cleanup.push(listen(target,'pointermove',pointerMove,true),listen(target,'pointerup',pointerEnd,true),listen(target,'pointercancel',pointerEnd,true));
  handle.classList?.add('is-dragging');try{handle.setPointerCapture?.(event.pointerId);}catch{}
 };
 const reset=()=>{if(disposed)return;stopDrag(false);position=null;save();place();};
 const keyDown=event=>{
  if(disposed||!visible||event.altKey||event.ctrlKey||event.metaKey)return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key))return;
  event.preventDefault();event.stopPropagation();stopDrag();if(event.key==='Home'){reset();return;}
  if(!dimensions())return;place();const step=event.shiftKey?40:10,dx=event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0,dy=event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0;
  move(parseFloat(panel.style.left)+dx,parseFloat(panel.style.top)+dy);save();
 };
 handle.style.touchAction='none';
 cleanup.push(listen(handle,'pointerdown',pointerDown),listen(handle,'keydown',keyDown),listen(handle,'lostpointercapture',pointerEnd));
 if(resetButton)cleanup.push(listen(resetButton,'click',event=>{event.stopPropagation();reset();}));
 // Do not prevent defaults here: the range control must remain draggable and
 // keyboard accessible. Only the dedicated handle initiates panel movement.
 for(const type of ['pointerdown','pointermove','pointerup','mousedown','mouseup','click','dblclick','wheel','touchstart','touchmove','contextmenu'])cleanup.push(listen(panel,type,stopEvent));
 const resize=()=>{stopDrag();place();},Observer=win?.ResizeObserver??(typeof ResizeObserver==='undefined'?null:ResizeObserver);
 const observer=Observer?new Observer(resize):null;observer?.observe(container);observer?.observe(panel);cleanup.push(()=>observer?.disconnect());
 cleanup.push(listen(win,'resize',resize));place();
 return {setVisible(value){if(disposed)return;visible=!!value;panel.hidden=!visible;if(!visible)stopDrag();else place();},dispose(){if(disposed)return;stopDrag();disposed=true;for(const remove of cleanup)remove();handle.style.touchAction=originalTouchAction;}};
}
