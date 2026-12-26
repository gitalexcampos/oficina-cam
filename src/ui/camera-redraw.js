// Apply every camera delta immediately. Paint the first event synchronously
// and collapse any further events before the next frame into its latest view.
// A simulation tick, resize or project change can paint that view first.
export function createCameraRedraw(draw,frames=globalThis){
 let pending=null,dirty=false;
 function flush(){
  if(!dirty)return;
  dirty=false;draw();
 }
 function request(){
  if(pending){dirty=true;return;}
  const ticket={};pending=ticket;
  ticket.id=frames.requestAnimationFrame(()=>{
   if(ticket!==pending)return;
   pending=null;flush();
  });
  draw();
 }
 function cancel(){
  if(pending)frames.cancelAnimationFrame(pending.id);
  pending=null;dirty=false;
 }
 return {request,flush,cancel,presented(){dirty=false;}};
}

// One visual consumer for the editor's worker slot. Retain the newest
// label and the highest fraction, including when a phase has no count.
export function createProgressRedraw(frames=globalThis){
 let latest,peak,suspended=false;
 function paint(){
  const show=latest;latest=null;
  show?.(peak);
 }
 const redraw=createCameraRedraw(paint,frames);
 function request(show,fraction){
  if(Number.isFinite(fraction))peak=Math.max(peak??0,fraction);
  latest=show;
  if(!suspended)redraw.request();
 }
 function cancel(){
  redraw.cancel();latest=peak=undefined;
 }
 function suspend(){
  suspended=true;redraw.cancel();
 }
 function resume(){
  suspended=false;
  if(latest)redraw.request();
 }
 return {request,cancel,suspend,resume};
}
