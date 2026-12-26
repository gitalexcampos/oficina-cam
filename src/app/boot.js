// Classic script at the start of <body>. Keep this independent of the CAM
// bundle, including its translation tables and optional processing workers.
(()=>{
 const root=document.documentElement;
 const screen=document.createElement('div');
 screen.id='cam-boot';
 screen.setAttribute('data-i18n-skip','');
 screen.innerHTML=`<div class="boot-content">
  <div class="boot-logo" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Oficina CAM"><title>Oficina CAM</title><rect width="64" height="64" rx="14" fill="#142638"/><rect x="13" y="15" width="38" height="36" rx="15" fill="none" stroke="#B7E7F5" stroke-width="6"/><path d="M39 8H49V29L44 36L39 29Z" fill="#4DD9EA" stroke="#142638" stroke-width="3" stroke-linejoin="round"/></svg></div>
  <div class="boot-name">OFICINA <span>CAM</span></div>
  <div class="boot-track" role="progressbar" aria-labelledby="boot-message"></div>
  <div id="boot-message" role="status"></div>
  <button type="button" hidden></button>
 </div><div class="boot-version"></div>`;
 const messages={
  de:['Arbeitsbereich wird geladen…','Das Öffnen dauert länger als üblich.','Oficina CAM konnte nicht gestartet werden.','Neu laden'],
  it:['Caricamento dell’area di lavoro…','L’apertura richiede più tempo del solito.','Impossibile avviare Oficina CAM.','Ricarica'],
  tr:['Çalışma alanı yükleniyor…','Uygulamanın açılması normalden uzun sürüyor.','Oficina CAM başlatılamadı.','Yeniden yükle'],pl:['Wczytywanie obszaru roboczego…','Otwieranie trwa dłużej niż zwykle.','Nie udało się uruchomić Oficina CAM.','Wczytaj ponownie'],
  ru:['Загрузка рабочей области…','Загрузка занимает больше времени, чем обычно.','Не удалось запустить Oficina CAM.','Перезагрузить'],
  fr:['Chargement de l’espace de travail…','L’ouverture prend plus de temps que d’habitude.','Impossible de démarrer Oficina CAM.','Recharger'],
  en:['Loading workspace…','Opening is taking longer than usual.','Oficina CAM could not start.','Reload'],
  pt:['Carregando área de trabalho…','A abertura está demorando mais que o esperado.','Não foi possível iniciar o Oficina CAM.','Recarregar'],
  es:['Cargando espacio de trabajo…','La apertura está tardando más de lo habitual.','No se pudo iniciar Oficina CAM.','Volver a cargar']
 };
 const message=screen.querySelector('#boot-message'),retry=screen.querySelector('button');
 const version=document.querySelector('meta[name="application-version"]')?.content;
 if(version)screen.querySelector('.boot-version').textContent='v'+version;
 let state=0;
 function language(value){
  const lang=Object.hasOwn(messages,value)?value:'en';
  root.lang=lang;
  screen.lang=lang;
  message.textContent=messages[lang][state];
  retry.textContent=messages[lang][3];
 }
 let preference;
 try{preference=localStorage.getItem('oficina-cam.language.v1');}catch{}
 language(preference);
 retry.onclick=()=>location.reload();
 root.setAttribute('data-cam-boot','');
 document.body.prepend(screen);

 function showRetry(failed){
  state=failed?2:1;
  language(screen.lang);
  retry.hidden=false;
  if(failed){
   clearTimeout(timer);
   // A modal opened just before a startup exception would otherwise
   // make the reload control behind it unreachable.
   const dialog=document.querySelector('#cam-startup[open]');
   dialog?.close?.();
   screen.inert=false;
   screen.querySelector('.boot-track').hidden=true;
   message.setAttribute('role','alert');
  }
 }
 // A slow connection must never expose a half-built workspace. Let a late
 // successful startup finish even when the reload button has been offered.
 const timer=setTimeout(()=>showRetry(false),20000);
 function onError(event){
  if(event.target!==window && event.target?.tagName!=='SCRIPT')return;
  if(document.querySelector('.settings-recovery-error')){dismiss();return;}
  showRetry(true);
 }
 window.addEventListener('error',onError,true);
 function release(){
  clearTimeout(timer);
  window.removeEventListener('error',onError,true);
  root.removeAttribute('data-cam-boot');
  delete globalThis.oficinaBoot;
 }
 function dismiss(){release();screen.remove();}
 function ready(){
  // Allow the first canvas resize/draw before handing off. The startup
  // dialog already owns keyboard focus when the user opted to show it.
  clearTimeout(timer);
  requestAnimationFrame(()=>{
   if(!screen.isConnected)return;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){dismiss();return;}
   release();
   screen.inert=true;
   screen.classList.add('boot-done');
   screen.addEventListener('transitionend',()=>screen.remove(),{once:true});
   setTimeout(()=>screen.remove(),220);
  });
 }
 globalThis.oficinaBoot={language,ready,dismiss};
})();
