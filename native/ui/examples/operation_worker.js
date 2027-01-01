// @ts-check
// Single-use transport for ordinary operations. The existing WASM calculator
// has no editor choices. A cancelled invocation is terminated by its owner.
const ready=import('./machining_web.js').then(async mod=>{
 await mod.default();
 return mod.calculate_interruptible;
});
self.onmessage=async event=>{
 self.onmessage=null;
 try{
  const run=await ready;
  let polls=0;
  const result=run(event.data,{cancelled(){
   polls++;
   if(polls===2||polls===80)self.postMessage(polls);
   return false;
  }});
  self.postMessage('='+result);
 }catch(error){
  self.postMessage('!'+String(error));
 }
};
