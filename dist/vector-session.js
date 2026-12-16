// Each import dialog owns its workers. Cancel the previous session when
// leaving the tab, and coalesce rapid edits into one pending request.
export function vectorSession(doc){
 let worker,active,next,sequence=0,timer;
 function close(){
  clearTimeout(timer);worker?.terminate();worker=null;
  active?.resolve(null);next?.resolve(null);active=next=null;
 }
 function finish(reply){
  if(!active||reply.id!==active.id)return;
  const task=active;active=null;
  if(next){task.resolve(null);start();}
  else task.resolve(reply);
 }
 function start(){
  if(!next||active)return;
  active=next;next=null;
  try{
   if(!worker){
    const embedded=doc.getElementById('vector-worker-source');
    const url=embedded?URL.createObjectURL(new Blob([embedded.textContent],{type:'text/javascript'})):null;
    try{worker=url?new Worker(url):new Worker('./vector-worker.js',{type:'module'});}
    finally{if(url)URL.revokeObjectURL(url);}
    const current=worker;
    worker.onmessage=e=>{if(worker===current)finish(e.data);};
    worker.onerror=e=>{
     e.preventDefault();if(worker!==current)return;
     current.terminate();worker=null;
     finish({id:active?.id,error:'Falha na vetorização local. Tente novamente.'});
    };
   }
   // Deliberately clone. Photo V-Carve and the relief editor still own their data.
   worker.postMessage({id:active.id,request:active.request});
  }catch{finish({id:active.id,error:'Falha na vetorização local. Tente novamente.'});}
 }
 function run(request){
  return new Promise(resolve=>{
   next?.resolve(null);next={id:++sequence,request,resolve};
   clearTimeout(timer);timer=setTimeout(start,45);
  });
 }
 return {run,close};
}
