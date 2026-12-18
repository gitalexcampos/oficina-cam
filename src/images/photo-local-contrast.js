// At most one OpenCV job runs and one newer request waits. The dialog keeps
// ownership of its raster, so other image modes can still use it immediately.
export function photoContrastSession(doc, refresh) {
 let worker, running, wanted, cached;
 function close() {
  worker?.terminate();worker=null;running=wanted=cached=null;
 }
 function finish(data) {
  cached={...running,...data};running=null;
  if(wanted && !matches(cached,wanted)) start(wanted);
  else refresh();
 }
 function matches(a,b) {
  return a && a.raster===b.raster && a.kernel===b.kernel && a.smooth===b.smooth;
 }
 function start(request) {
  running=request;
  if(!worker){
   const embedded=doc.getElementById('opencv-worker-source');
   const url=embedded?URL.createObjectURL(new Blob([embedded.textContent],{type:'text/javascript'})):null;
   try { worker=new Worker(url??'photo-contrast-worker.js'); }
   finally { if(url)URL.revokeObjectURL(url); }
   const active=worker;
   worker.onmessage=e=>{if(worker===active)finish(e.data);};
   worker.onerror=e=>{
    e.preventDefault();if(worker!==active)return;
    active.terminate();worker=null;running=wanted;finish({error:true});
   };
  }
  const {width,height,tones,alpha}=request.raster;
  worker.postMessage({width,height,tones,alpha,smooth:request.smooth,kernel:request.kernel});
 }
 function get(raster,smooth,windowMM,widthMM) {
  if(!Number.isFinite(windowMM)||windowMM<=0) throw Error('Confira a vizinhança do contraste local.');
  const kernel=Math.max(3,2*Math.round((windowMM*raster.width/widthMM-1)/2)+1);
  if(kernel>255) throw Error('Reduza a vizinhança ou a grade para calcular o contraste local.');
  wanted={raster,smooth,kernel};
  if(matches(cached,wanted)){
   if(cached.error)throw Error('Falha ao preparar a foto com OpenCV.');
   return cached.diff;
  }
  if(!running) {
   try { start(wanted); }
   catch { close();throw Error('Falha ao preparar a foto com OpenCV.'); }
  }
  return null;
 }
 return {get,close};
}

export function localInkRaster(raster,response,offset,gain) {
 if(!Number.isFinite(offset)||offset<0||offset>64||!(gain>=.25&&gain<=4))
  throw Error('Confira o contraste e a diferença mínima.');
 const tones=Uint8Array.from(response,d=>Math.round(Math.max(0,Math.min(255,128-7*(gain*d-offset)))));
 return {...raster,tones,shades:tones};
}
