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
