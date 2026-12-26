// The selected interface language is already restored before desktop links are
// installed. The manual's own picker is local to the current dialog.
const edition=language=>['pt','es','de','it','fr','tr','pl'].includes(language)?language:'en';
export function createManualSession(desktop,win){
 const pending=new Map();
 let preferred='en',target='en',show=null,revision=0,retry=null,delay=15000;
 function clearRetry(){
  if(retry!==null)win.clearTimeout(retry);
  retry=null;
 }
 function prepare(language,online){
  // A switch away and back can rejoin the first request. An offline probe
  // must not consume an online notification received while it was pending.
  const key=language+':'+online;
  if(!pending.has(key)){
   const task=desktop.prepareManual(language,online).finally(()=>pending.delete(key));
   pending.set(key,task);
  }
  return pending.get(key);
 }
 async function sync(){
  clearRetry();
  const request=++revision,language=target,online=win.navigator?.onLine!==false;
  if(language==='en'||!desktop.prepareManual)return;
  try{
   const ready=await prepare(language,online);
   if(request!==revision)return;
   if(ready){
    // Recheck the cache in native code on every open, even within a session.
    const html=show?await desktop.readManual(language):null;
    if(request!==revision)return;
    if(show)show(language,html);
    delay=15000;
    return;
   }
  }catch{/* Internet and cache failures must never interrupt a project. */}
  if(request!==revision||win.navigator?.onLine===false||!win.setTimeout)return;
  retry=win.setTimeout(sync,delay);
  delay=Math.min(delay*2,15*60*1000);
 }
 function select(language){
  target=edition(language);
  delay=15000;
  show?.('en',null);
  void sync();
 }
 win.addEventListener?.('online',sync);
 return {
  setLanguage(language){preferred=edition(language);select(preferred);},
  open(display){show=display;select(preferred);},
  select,
  close(){show=null;if(target!==preferred)select(preferred);}
 };
}

// Both English and the verified translations are passive documents. All
// behavior comes from the packaged module, executed by the parent. A srcdoc
// fragment would resolve against the CAM page, so route it inside the reader.
export function bindManualReader(inside,reader,route,select){
 const win=inside.defaultView,picker=inside.getElementById('manual-language');
 picker.addEventListener('change',()=>{
  const requested=picker.value;
  picker.value=inside.documentElement.lang.split('-')[0];
  // Finish the native select event before detaching its owning document.
  setTimeout(()=>{if(win.frameElement?.isConnected)select(requested);},0);
 });
 inside.addEventListener('click',event=>{
  const hash=event.target.closest?.('a[href^="#"]')?.getAttribute('href');
  if(!hash)return;
  event.preventDefault();
  if(hash===route.hash)return;
  route.hash=hash;
  win.dispatchEvent(new win.Event('hashchange'));
 });
 reader(inside,win,route);
}
