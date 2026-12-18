export const SPACEMOUSE_AUTO_KEY='oficina-cam.spacemouse-auto.v1';
export function spaceMouseAutoEnabled(storage){try{return storage?.getItem(SPACEMOUSE_AUTO_KEY)!=='false';}catch{return true;}}

// Policy outside the driver: one startup attempt, no device picker, no retry
// storm. The bundled SDK already retries an interrupted socket three times.
export function initSpaceMouseAutoConnect({controller,storage,desktop=false,isReady=()=>true,win=globalThis.window,onPreference=()=>{},onManualRequired=()=>{},setTimeout:setTimer=globalThis.setTimeout,clearTimeout:clearTimer=globalThis.clearTimeout}={}){
 let enabled=spaceMouseAutoEnabled(storage),disposed=false,started=false,permission=null,manualGranted=false,attempt=null,timer=null,epoch=0;
 const notify=()=>onPreference(enabled);
 async function allowed(){
  if(desktop||manualGranted)return true;
  try{
   if(!permission){permission=await win.navigator.permissions.query({name:'local-network-access'});if(disposed)return false;permission.addEventListener?.('change',permissionChanged);}
   return permission.state==='granted';
  }catch{return false;} // Unknown permission API: keep the explicit Connect action.
 }
 function permissionChanged(){if(permission?.state==='granted')void automatic();}
 function automatic(){
  if(disposed||!started||!enabled||!isReady()||controller.getState().connected||controller.getState().connecting)return Promise.resolve(false);
  if(attempt)return attempt;
  const token=epoch;
  attempt=(async()=>{if(!await allowed()){if(!disposed&&enabled)onManualRequired();return false;}if(disposed||!enabled||token!==epoch)return false;const result=await controller.connect();if(result)manualGranted=true;return result;})().finally(()=>{attempt=null;});
  return attempt;
 }
 function schedule(){if(timer!==null||disposed||!enabled)return;timer=setTimer(()=>{timer=null;void automatic();},1000);}
 function start(){if(started||disposed)return;started=true;void automatic();}
 function setEnabled(value){enabled=!!value;epoch++;try{storage?.setItem(SPACEMOUSE_AUTO_KEY,String(enabled));}catch{}if(!enabled){if(timer!==null)clearTimer(timer);timer=null;if(controller.getState().connecting)controller.disconnect();}notify();if(enabled)void automatic();}
 function disconnect(){setEnabled(false);manualGranted=false;controller.disconnect();}
 async function connect(){if(disposed)return false;const result=await controller.connect();if(result)manualGranted=true;return result;}
 function statusChanged(state){if(state.connected)return;if(state.state==='error'&&manualGranted){manualGranted=false;schedule();}}
 // Focus/online are bounded opportunities to retry after starting the driver.
 const retry=()=>{void automatic();};
 win?.addEventListener?.('focus',retry);win?.addEventListener?.('online',retry);notify();
 return {start,connect,disconnect,setEnabled,statusChanged,getEnabled:()=>enabled,destroy(){disposed=true;epoch++;if(timer!==null)clearTimer(timer);permission?.removeEventListener?.('change',permissionChanged);win?.removeEventListener?.('focus',retry);win?.removeEventListener?.('online',retry);}};
}
