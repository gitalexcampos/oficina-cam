// @ts-check
// Only the tablet web build mounts this controller. CAM and project data stay in the app.
const busy='Conclua a tarefa atual antes de atualizar o aplicativo.';
const edits='Salve ou descarte as edições pendentes antes de atualizar o aplicativo.';
const projects='Salve e feche os projetos antes de atualizar.';
const failed='Não foi possível aplicar a atualização. Reconecte e tente novamente.';
const ready='Atualização pronta';
const apply='Atualizar agora';
const pending='Preparando uso offline…';
const incomplete='Atualização incompleta. A versão instalada continua disponível.';

export function tabletUpdateBlock(state){
 if(!state)return busy;
 const {projectTabsBusy,projectRestoring,projectTabNavigationBusy,fixtureManager,startupUI,simPlaying,projectAutosave,
  toolLibrary,presetLibraryUI,machineLibraryUI,settingsBackupUI,anyProjectTabUnsaved,projectTabHasWork,projectTabs,
  pickingArea,pickingZero,pickingProfileTabs,leadUI}=state;
 const save=projectAutosave?.getState();
 if(projectTabsBusy||projectRestoring||projectTabNavigationBusy()||fixtureManager?.isBusy?.()||startupUI?.isBusy()||
  simPlaying||save?.busy||pickingArea||pickingZero||pickingProfileTabs||leadUI?.picking())return busy;
 if(toolLibrary.hasUnsavedChanges()||presetLibraryUI?.hasUnsavedChanges()||machineLibraryUI?.hasUnsavedChanges()||
  settingsBackupUI?.hasPendingImport())return edits;
 if(anyProjectTabUnsaved()||projectTabHasWork()||projectTabs.length>1||save?.pending)return projects;
 return '';
}

function request(win,job,data,timeout,confirm=()=>false){
 return new Promise((resolve,reject)=>{
  const channel=new win.MessageChannel();
  const deadline=Date.now()+timeout;
  const timeoutId=win.setTimeout(()=>finish(null),timeout);
  function finish(response){
   win.clearTimeout(timeoutId);
   channel.port1.close();
   if(response)resolve(response);
   else reject(Error('worker unavailable'));
  }
  channel.port1.onmessage=event=>{
   if(event.data?.state==='verified'){
    const confirmUntil=confirm()?Math.min(deadline-1000,Date.now()+5000):0;
    channel.port1.postMessage({confirmUntil});
   }else finish(event.data);
  };
  try{job.postMessage(data,[channel.port2]);}catch{finish(null);}
 });
}

function activated(win,job){
 return new Promise((resolve,reject)=>{
  const timer=win.setTimeout(()=>finish(false),15000);
  function finish(ok){
   win.clearTimeout(timer);
   job.removeEventListener('statechange',check);
   if(ok)resolve(true);
   else reject(Error('activation'));
  }
  function check(){
   if(job.state==='activated')finish(true);
   if(job.state==='redundant')finish(false);
  }
  job.addEventListener('statechange',check);
  check();
 });
}

export function installTabletOffline({win,doc,version,offline,on,cleanup,translate,webActivity}){
 const worker=win.navigator.serviceWorker;
 const dialog=doc.getElementById('web-version-dialog');
 const actions=dialog.querySelector('.desktop-update-actions');
 const close=actions.querySelector('button');
 const message=doc.createElement('p');
 const action=doc.createElement('button');
 message.className='touch-update-status';
 message.setAttribute('role','status');
 action.type='button';
 action.className='touch-update-now';
 actions.before(message);
 actions.prepend(action);
 const original=version.title;
 let disposed=false;
 let applying=false;
 let checking=false;
 let lastCheck=0;
 let status=pending;
 let detail='';
 let reason='';
 /** @type {ServiceWorkerRegistration | undefined} */
 let registration;
 /** @type {{job:ServiceWorker,version:string,revision:string}|null} */
 let update=null;
 const watched=new WeakSet();

 function localize(){
  const target=update&&'v'+update.version!==version.textContent?' · v'+update.version:'';
  const available=translate(ready)+target;
  const text=translate(status)+(detail?' · '+detail:'');
  offline.textContent=update?available:text;
  offline.classList.toggle('touch-missing',!!detail);
  message.textContent=reason?translate(reason):offline.textContent;
  action.textContent=translate(apply)+target;
  action.hidden=!update||applying||!!reason;
  close.disabled=applying;
  if(update){
   version.dataset.update=translate(apply);
   version.title=available;
   version.setAttribute('aria-description',available);
  }else{
   delete version.dataset.update;
   version.removeAttribute('aria-description');
   version.title=original;
  }
 }
 function report(text,name=''){
  status=text;
  detail=name;
  localize();
 }
 function installed(){
  report(worker.controller?'Disponível offline':'Salve o projeto e reabra o aplicativo para usar offline.');
 }
 async function announce(job){
  try{
   const info=await request(win,job,{type:'oficina-version'},8000);
   if(disposed||job!==registration?.waiting||job.state!=='installed')return;
   if(!info.revision||!info.version)throw Error('metadata');
   update={job,revision:info.revision,version:info.version};
   reason='';
   localize();
  }catch{
   if(!disposed&&job===registration?.waiting)report('Salve os projetos e feche todas as abas para atualizar.');
  }
 }
 function watch(job){
  if(!job||watched.has(job))return;
  watched.add(job);
  const changed=()=>{
   if(job.state==='installed'&&registration?.active)void announce(job);
   if(job.state==='activated'){
    if(job===update?.job)update=null;
    installed();
   }
   if(job.state==='redundant'){
    if(job===update?.job)update=null;
    if(!registration?.active&&!detail)report('Conecte-se para preparar o uso offline.');
    else localize();
   }
  };
  on(job,'statechange',changed);
  changed();
 }
 function attach(reg){
  if(disposed||!reg||registration===reg||reg.scope!==new URL('./',win.location.href).href)return;
  registration=reg;
  if(reg.active?.state==='activated')installed();
  else watch(reg.active);
  watch(reg.waiting);
  watch(reg.installing);
  on(reg,'updatefound',()=>watch(reg.installing));
 }
 async function prepare(){
  if(!worker)return report('Conecte-se para preparar o uso offline.');
  try{
   // A failed network check must not hide an already downloaded update.
   const local=await worker.getRegistration('./');
   if(local?.active?.scriptURL===new URL('./oficina-sw.js',win.location.href).href)attach(local);
   if(disposed)return;
   attach(await worker.register('./oficina-sw.js',{updateViaCache:'none'}));
   if(registration&&!registration.active&&!registration.installing&&!registration.waiting)await registration.update();
  }catch{
   if(!disposed&&!registration?.active&&!detail)report('Conecte-se para preparar o uso offline.');
  }
 }
 async function check(force=false){
  if(disposed||applying||checking||!worker)return;
  if(!force&&(doc.hidden||Date.now()-lastCheck<60_000))return;
  if(!update&&registration?.waiting)void announce(registration.waiting);
  if(win.navigator.onLine===false||registration?.installing)return;
  lastCheck=Date.now();
  checking=true;
  try{
   if(!registration?.active&&!registration?.waiting)await prepare();
   else await registration.update();
  }catch{
   if(!disposed&&!registration?.active)report('Conecte-se para preparar o uso offline.');
  }finally{
   checking=false;
  }
 }
 async function applyUpdate(){
  const next=update;
  if(!next||applying||disposed)return;
  reason=tabletUpdateBlock(webActivity?.());
  if(reason)return localize();
  applying=true;
  reason='Aplicando atualização…';
  localize();
  try{
   const canApply=()=>!disposed&&dialog.open&&registration?.waiting===next.job&&!tabletUpdateBlock(webActivity?.());
   const result=await request(win,next.job,{type:'oficina-apply',revision:next.revision},30000,canApply);
   if(result.state==='cancelled'){
    if(!disposed)reason=tabletUpdateBlock(webActivity?.())||failed;
    return;
   }
   if(result.state==='windows'){
    reason='Feche as outras janelas do Oficina CAM e tente novamente.';
    return;
   }
   if(result.state!=='accepted')throw Error('staged files');
   await activated(win,next.job);
   if(disposed||!dialog.open)return;
   // Nothing else, including a background controllerchange, is allowed to reload this page.
   reason=tabletUpdateBlock(webActivity?.());
   if(!reason)win.location.reload();
  }catch{
   reason=failed;
  }finally{
   applying=false;
   if(!disposed)localize();
   if(reason===failed)void check(true);
  }
 }
 on(version,'click',()=>{
  reason='';
  localize();
  if(update)void applyUpdate();
  else void check(true);
 });
 on(action,'click',applyUpdate);
 on(dialog,'cancel',event=>{if(applying)event.preventDefault();});
 on(dialog,'close',()=>{
  reason='';
  localize();
 });
 if(worker){
  on(worker,'message',event=>{
   if(event.data?.type!=='oficina-missing')return;
   const failedUpdate=event.data.installing&&registration?.active;
   report(failedUpdate?incomplete:'Falta para uso offline',event.data.name);
  });
  on(win,'online',()=>check(true));
  on(doc,'visibilitychange',()=>check());
  on(win,'pageshow',()=>check());
  const timer=win.setInterval(()=>check(),60*60*1000);
  cleanup.push(()=>win.clearInterval(timer));
 }
 cleanup.push(()=>{
  disposed=true;
  close.disabled=false;
  message.remove();
  action.remove();
  delete version.dataset.update;
  version.removeAttribute('aria-description');
  version.title=original;
 });
 localize();
 void prepare();
 return {localize};
}
