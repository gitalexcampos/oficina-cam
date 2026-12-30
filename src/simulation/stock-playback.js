export function playbackTarget(play,target,playing,dt,speed){
 if(!playing||Math.abs(target-play.time)>=1e-7)return target;
 const delta=dt*speed;
 return play.indexed?play.playTarget(delta):Math.min(play.plan.duration,target+delta);
}

// The main viewport owns the last acknowledged frame. Only a worker that
// still owns this specific playhead can publish the next frame.
export function attachPlayback(play,machine,fixtures,createWorker){
 if(play.indexed||play.cylindrical||String(play.result.motionPost).startsWith('custom-'))return;
 let worker=null,pending=null,generation=0,unavailable=false;
 function cancel(){
  if(pending)clearTimeout(pending.timer);
  pending=null;generation++;
  worker?.terminate();worker=null;
 }
 function updateGrid(stock,patches,reset){
  if(reset){
   stock.heights.set(stock.initialHeights);stock.formVoids?.clear();
   stock.voidChanges?.fill(stock.revision+1);
  }
  for(const {x,y,width,height,values,voids} of patches){
   for(let j=0;j<height;j++){
    stock.heights.set(values.subarray(j*width,(j+1)*width),(j+y)*stock.nx+x);
   }
   for(const [index,revision,bands] of voids){
    (stock.voidChanges??=new Float64Array(stock.heights.length))[index]=revision;
    if(bands)(stock.formVoids??=new Map()).set(index,bands);
    else stock.formVoids?.delete(index);
   }
  }
 }
 function publish({state,patches,reset,visual}){
  updateGrid(play.stock,patches,reset);
  if(visual){
   updateGrid(play.displayStock,visual.patches,reset);
   play.displayStock.revision=visual.revision;
   play.displayStock.removed=visual.removed;
  }
  play.restoreFrame(state);
 }
 function copyGrid(stock,frame,transfer){
  frame.heights=stock.heights.slice();
  frame.formVoids=stock.formVoids;
  frame.voidChanges=stock.voidChanges?.slice();
  transfer.push(frame.heights.buffer);
  if(frame.voidChanges)transfer.push(frame.voidChanges.buffer);
 }
 function request(target,playing,current,ready,retry){
  if(unavailable)return false;
  if(pending){
   if(pending.current())return true;
   cancel();
  }
  const id=++generation;
  function fail(){
   if(pending?.id!==id)return;
   cancel();unavailable=true;retry();
  }
  pending={id,current,timer:setTimeout(fail,30000)};
  try{
   let initial;
   const transfer=[];
   if(!worker){
    worker=createWorker();
    initial={result:play.result,options:play.options,machine,fixtures,revision:play.stock.revision,
     duration:play.plan.duration,count:play.plan.segmentCount,nx:play.stock.nx,ny:play.stock.ny};
    const view=play.displayStock;
    if(view)initial.visual={nx:view.nx,ny:view.ny,removed:view.removed,revision:view.revision};
    if(play.time||play.index||play.safety.event||play.safety.checkpoint().acknowledged){
     initial.snapshot=play.frameState();
     copyGrid(play.stock,initial,transfer);
     if(view)copyGrid(view,initial.visual,transfer);
    }
   }
   worker.onerror=worker.onmessageerror=fail;
   worker.onmessage=({data})=>{
    if(pending?.id!==id)return;
    if(!current()){cancel();retry();return;}
    if(data?.id!==id||!data.state||!Array.isArray(data.patches)||!!data.visual!==!!play.displayStock){fail();return;}
    clearTimeout(pending.timer);pending=null;
    publish(data);
    if(data.reached&&play.time>=play.plan.duration-1e-7)cancel();
    ready(data.reached);
   };
   worker.postMessage({task:'stock-frame',initial,id,target,playing,resume:!play.safety.paused},transfer);
   return true;
  }catch{cancel();unavailable=true;return false;}
 }
 play.background={request,cancel,pause(){if(pending)cancel();}};
}
