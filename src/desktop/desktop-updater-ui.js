import {getLanguage,subscribeLanguage,translateText} from '../i18n/i18n.js';
import {desktopNotice} from './desktop-ui.js';

const updateText={
 pt:{title:'Atualização do Oficina CAM',check:'Verificar atualizações',update:'Atualizar',checking:'Verificando atualizações…',current:'Você já usa a versão mais recente disponível.',available:'Nova versão disponível: {version}.',preparing:'Salvando o projeto e as configurações…',downloading:'Baixando a atualização…',verifying:'Verificando a assinatura da atualização…',installing:'Instalando a atualização…',restarting:'Atualização instalada. Reiniciando o aplicativo…',blocked:'Salve ou descarte as alterações pendentes antes de atualizar.',error:'Não foi possível verificar as atualizações. Confira a conexão e tente novamente.',installError:'Não foi possível concluir a atualização.',restartError:'A atualização foi instalada. Não foi possível reiniciar automaticamente.',restart:'Reiniciar aplicativo',close:'Fechar',retry:'Tentar novamente',version:'Versão instalada: {version}',unknown:'Atualizações',progress:'Progresso da atualização',newButton:'v{version} · Atualizar',ready:'A atualização será instalada e o aplicativo será reiniciado.',invalid:'A resposta de atualização é inválida.'},
 en:{title:'Oficina CAM update',check:'Check for updates',update:'Update',checking:'Checking for updates…',current:'You are already using the latest available version.',available:'New version available: {version}.',preparing:'Saving the project and settings…',downloading:'Downloading the update…',verifying:'Verifying the update signature…',installing:'Installing the update…',restarting:'Update installed. Restarting the application…',blocked:'Save or discard pending changes before updating.',error:'Could not check for updates. Check your connection and try again.',installError:'Could not complete the update.',restartError:'The update was installed. The application could not restart automatically.',restart:'Restart application',close:'Close',retry:'Try again',version:'Installed version: {version}',unknown:'Updates',progress:'Update progress',newButton:'v{version} · Update',ready:'The update will be installed and the application will restart.',invalid:'The update response is invalid.'},
 tr:{title:'Oficina CAM güncellemesi',check:'Güncellemeleri denetle',update:'Güncelle',checking:'Güncellemeler denetleniyor…',current:'En güncel sürümü kullanıyorsunuz.',available:'Yeni sürüm var: {version}.',preparing:'Proje ve ayarlar kaydediliyor…',downloading:'Güncelleme indiriliyor…',verifying:'Güncellemenin imzası doğrulanıyor…',installing:'Güncelleme yükleniyor…',restarting:'Güncelleme yüklendi. Uygulama yeniden başlatılıyor…',blocked:'Güncellemeden önce bekleyen değişiklikleri kaydedin veya iptal edin.',error:'Güncellemeler denetlenemedi. Bağlantınızı kontrol edip yeniden deneyin.',installError:'Güncelleme tamamlanamadı.',restartError:'Güncelleme yüklendi. Uygulama otomatik olarak yeniden başlatılamadı.',restart:'Uygulamayı yeniden başlat',close:'Kapat',retry:'Yeniden dene',version:'Yüklü sürüm: {version}',unknown:'Güncellemeler',progress:'Güncelleme ilerlemesi',newButton:'v{version} · Güncelle',ready:'Güncelleme yüklenecek ve uygulama yeniden başlatılacak.',invalid:'Güncelleme yanıtı geçersiz.'},pl:{title:'Aktualizacja Oficina CAM',check:'Sprawdź aktualizacje',update:'Aktualizuj',checking:'Sprawdzanie aktualizacji…',current:'Używasz już najnowszej dostępnej wersji.',available:'Dostępna jest nowa wersja: {version}.',preparing:'Zapisywanie projektu i ustawień…',downloading:'Pobieranie aktualizacji…',verifying:'Weryfikowanie podpisu aktualizacji…',installing:'Instalowanie aktualizacji…',restarting:'Aktualizacja zainstalowana. Ponowne uruchamianie aplikacji…',blocked:'Przed aktualizacją zapisz lub odrzuć oczekujące zmiany.',error:'Nie udało się sprawdzić aktualizacji. Sprawdź połączenie i spróbuj ponownie.',installError:'Nie udało się dokończyć aktualizacji.',restartError:'Aktualizacja została zainstalowana. Nie udało się automatycznie uruchomić aplikacji ponownie.',restart:'Uruchom aplikację ponownie',close:'Zamknij',retry:'Spróbuj ponownie',version:'Zainstalowana wersja: {version}',unknown:'Aktualizacje',progress:'Postęp aktualizacji',newButton:'v{version} · Aktualizuj',ready:'Aktualizacja zostanie zainstalowana, a aplikacja uruchomi się ponownie.',invalid:'Odpowiedź serwera aktualizacji jest nieprawidłowa.'},
 ru:{title:'Обновление Oficina CAM',check:'Проверить обновления',update:'Обновить',checking:'Проверка обновлений…',current:'У вас уже установлена последняя доступная версия.',available:'Доступна новая версия: {version}.',preparing:'Сохранение проекта и настроек…',downloading:'Загрузка обновления…',verifying:'Проверка подписи обновления…',installing:'Установка обновления…',restarting:'Обновление установлено. Перезапуск приложения…',blocked:'Перед обновлением сохраните или отмените изменения.',error:'Не удалось проверить обновления. Проверьте подключение и повторите попытку.',installError:'Не удалось завершить обновление.',restartError:'Обновление установлено. Не удалось автоматически перезапустить приложение.',restart:'Перезапустить приложение',close:'Закрыть',retry:'Повторить',version:'Установленная версия: {version}',unknown:'Обновления',progress:'Ход обновления',newButton:'v{version} · Обновить',ready:'После установки обновления приложение перезапустится.',invalid:'Неверный ответ сервера обновлений.'},
 de:{
  title:'Oficina CAM aktualisieren',
  check:'Nach Updates suchen',
  update:'Aktualisieren',
  checking:'Suche nach Updates…',
  current:'Sie verwenden bereits die neueste verfügbare Version.',
  available:'Neue Version verfügbar: {version}.',
  preparing:'Projekt und Einstellungen werden gespeichert…',
  downloading:'Update wird heruntergeladen…',
  verifying:'Signatur des Updates wird geprüft…',
  installing:'Update wird installiert…',
  restarting:'Update installiert. Die Anwendung wird neu gestartet…',
  blocked:'Speichern oder verwerfen Sie ausstehende Änderungen vor dem Update.',
  error:'Die Suche nach Updates ist fehlgeschlagen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
  installError:'Das Update konnte nicht abgeschlossen werden.',
  restartError:'Das Update wurde installiert. Die Anwendung konnte nicht automatisch neu gestartet werden.',
  restart:'Anwendung neu starten',
  close:'Schließen',
  retry:'Erneut versuchen',
  version:'Installierte Version: {version}',
  unknown:'Updates',
  progress:'Fortschritt des Updates',
  newButton:'v{version} · Aktualisieren',
  ready:'Das Update wird installiert und die Anwendung anschließend neu gestartet.',
  invalid:'Die Antwort des Update-Servers ist ungültig.'
 },
 it:{
  title:'Aggiornamento di Oficina CAM',
  check:'Verifica aggiornamenti',
  update:'Aggiorna',
  checking:'Ricerca aggiornamenti…',
  current:'Stai già usando la versione più recente disponibile.',
  available:'Nuova versione disponibile: {version}.',
  preparing:'Salvataggio del progetto e delle impostazioni…',
  downloading:'Download dell’aggiornamento…',
  verifying:'Verifica della firma dell’aggiornamento…',
  installing:'Installazione dell’aggiornamento…',
  restarting:'Aggiornamento installato. Riavvio dell’applicazione…',
  blocked:'Salva o scarta le modifiche in sospeso prima di aggiornare.',
  error:'Impossibile verificare gli aggiornamenti. Controlla la connessione e riprova.',
  installError:'Impossibile completare l’aggiornamento.',
  restartError:'L’aggiornamento è stato installato. Non è stato possibile riavviare automaticamente l’applicazione.',
  restart:'Riavvia l’applicazione',
  close:'Chiudi',
  retry:'Riprova',
  version:'Versione installata: {version}',
  unknown:'Aggiornamenti',
  progress:'Avanzamento dell’aggiornamento',
  newButton:'v{version} · Aggiorna',
  ready:'L’aggiornamento verrà installato e l’applicazione si riavvierà.',
  invalid:'La risposta del server degli aggiornamenti non è valida.'
 },
 fr:{
  title:'Mise à jour d’Oficina CAM',
  check:'Rechercher des mises à jour',
  update:'Mettre à jour',
  checking:'Recherche de mises à jour…',
  current:'Vous utilisez déjà la dernière version disponible.',
  available:'Nouvelle version disponible : {version}.',
  preparing:'Enregistrement du projet et des paramètres…',
  downloading:'Téléchargement de la mise à jour…',
  verifying:'Vérification de la signature de la mise à jour…',
  installing:'Installation de la mise à jour…',
  restarting:'Mise à jour installée. Redémarrage de l’application…',
  blocked:'Enregistrez ou abandonnez les modifications en attente avant la mise à jour.',
  error:'Impossible de rechercher les mises à jour. Vérifiez votre connexion et réessayez.',
  installError:'Impossible de terminer la mise à jour.',
  restartError:'La mise à jour a été installée. Le redémarrage automatique de l’application a échoué.',
  restart:'Redémarrer l’application',
  close:'Fermer',
  retry:'Réessayer',
  version:'Version installée : {version}',
  unknown:'Mises à jour',
  progress:'Progression de la mise à jour',
  newButton:'v{version} · Mettre à jour',
  ready:'La mise à jour sera installée et l’application redémarrera.',
  invalid:'La réponse du serveur de mise à jour est invalide.'
 },
 es:{title:'Actualización de Oficina CAM',check:'Buscar actualizaciones',update:'Actualizar',checking:'Buscando actualizaciones…',current:'Ya utiliza la última versión disponible.',available:'Nueva versión disponible: {version}.',preparing:'Guardando el proyecto y la configuración…',downloading:'Descargando la actualización…',verifying:'Verificando la firma de la actualización…',installing:'Instalando la actualización…',restarting:'Actualización instalada. Reiniciando la aplicación…',blocked:'Guarde o descarte los cambios pendientes antes de actualizar.',error:'No se pudieron buscar actualizaciones. Revise la conexión e inténtelo de nuevo.',installError:'No se pudo completar la actualización.',restartError:'La actualización se instaló. No se pudo reiniciar la aplicación automáticamente.',restart:'Reiniciar aplicación',close:'Cerrar',retry:'Intentar de nuevo',version:'Versión instalada: {version}',unknown:'Actualizaciones',progress:'Progreso de la actualización',newButton:'v{version} · Actualizar',ready:'Se instalará la actualización y se reiniciará la aplicación.',invalid:'La respuesta de actualización no es válida.'}
};
const text=(key,values={})=>(updateText[getLanguage()]??updateText.en)[key].replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??''));
const stableVersion=value=>typeof value==='string'&&/^\d+\.\d+\.\d+$/.test(value)?value:null;
function newerVersion(candidate,current){const a=stableVersion(candidate)?.split('.').map(Number),b=stableVersion(current)?.split('.').map(Number);if(!a||!b)return false;for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i];return false;}
const busyModes=new Set(['checking','preparing','downloading','verifying','installing','restarting']);

// Network/version, project persistence and native installation stay separate.
// A failed check never means "latest", and a startup check never installs.
export function createDesktopUpdaterController({getInfo,check,install,restart,listen,beforeInstall,afterAttempt=()=>{},onChange=()=>{}}){
 let state={mode:'idle',currentVersion:null,update:null,downloaded:0,total:null,error:null,detail:null,installed:false},busy=false,destroyed=false,started=false,unlisten=null;
 const publish=patch=>{if(destroyed)return;state={...state,...patch};onChange({...state});};
 const fail=(error,mode='error')=>publish({mode,error:error?.message??String(error),detail:null});
 function progress(value){
  if(!busy||!['downloading','verifying','installing'].includes(state.mode)||!value||typeof value!=='object')return;
  const stage=['downloading','verifying','installing','installed'].includes(value.stage)?value.stage:null;if(!stage)return;
  const downloaded=Number.isFinite(value.downloaded)&&value.downloaded>=0?value.downloaded:state.downloaded,total=Number.isFinite(value.total)&&value.total>0?value.total:null;
  publish({mode:stage==='installed'?'installing':stage,downloaded,total});
 }
 async function performCheck(){
  publish({mode:'checking',error:null,detail:null,update:null});
  try{
   if(!state.currentVersion){const info=await getInfo();if(!stableVersion(info?.currentVersion))throw Error(text('invalid'));publish({currentVersion:info.currentVersion});}
   const response=await check();if(destroyed)return false;
   if(!stableVersion(response?.currentVersion)||typeof response.available!=='boolean')throw Error(text('invalid'));
   publish({currentVersion:response.currentVersion});
   if(response.available){
    if(!newerVersion(response.version,response.currentVersion)||typeof response.token!=='string'||!response.token)throw Error(text('invalid'));
    publish({mode:'available',update:{token:response.token,version:response.version,notes:typeof response.notes==='string'?response.notes:''}});
   }else publish({mode:'current'});
   return true;
  }catch(error){fail(error);return false;}
 }
 async function checkNow(){if(busy||destroyed)return false;busy=true;try{return await performCheck();}finally{busy=false;}}
 async function start(){
  if(started||destroyed)return false;started=true;busy=true;publish({mode:'checking'});
  try{const info=await getInfo();if(!stableVersion(info?.currentVersion))throw Error(text('invalid'));publish({currentVersion:info.currentVersion});unlisten=await listen(progress);if(destroyed){unlisten?.();return false;}return await performCheck();}catch(error){fail(error);return false;}finally{busy=false;}
 }
 async function activate(){
  if(busy||destroyed)return false;
  if(!state.update&&!state.installed)return checkNow();
  busy=true;let prepared=false;
  try{
   if(!state.installed&&(!await performCheck()||!state.update))return false;
   publish({mode:'preparing',error:null,detail:null});
   const result=await beforeInstall();prepared=result===true||result?.ok===true;if(destroyed)return false;
   if(!prepared){publish({mode:'blocked',detail:result?.message??null});return false;}
   if(!state.installed){
    publish({mode:'downloading',downloaded:0,total:null});const result=await install(state.update);if(destroyed)return false;
    if(result?.installed!==true)throw Error(text('installError'));
    publish({installed:true});
   }
   publish({mode:'restarting'});await restart();return true;
  }catch(error){fail(error,state.installed?'restart-error':'install-error');return false;}
  finally{try{if(prepared)await afterAttempt();}finally{busy=false;}}
 }
 return {start,check:checkNow,activate,getState:()=>({...state}),isBusy:()=>busy,destroy(){destroyed=true;unlisten?.();}};
}

export function installDesktopUpdaterUI(desktop,{doc=globalThis.document,button=doc?.getElementById('desktop-update')}={}){
 if(!button)return null;
 if(!desktop){button.hidden=true;return null;}
 button.hidden=false;button.type='button';button.setAttribute('data-i18n-skip','');
 const dialog=doc.createElement('dialog'),heading=doc.createElement('h2'),version=doc.createElement('p'),status=doc.createElement('p'),detail=doc.createElement('p'),progress=doc.createElement('progress'),actions=doc.createElement('div'),primary=doc.createElement('button'),close=doc.createElement('button');
 dialog.id='desktop-update-dialog';dialog.className='desktop-update-dialog';dialog.setAttribute('data-i18n-skip','');dialog.setAttribute('aria-labelledby','desktop-update-title');heading.id='desktop-update-title';status.id='desktop-update-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');detail.className='desktop-update-detail';progress.max=100;actions.className='desktop-update-actions';primary.type='button';close.type='button';actions.append(primary,close);dialog.append(heading,version,status,detail,progress,actions);doc.body.append(dialog);
 let previous=null,controller=null;
 function show(){if(dialog.open)return;previous=doc.activeElement;dialog.showModal();close.focus();}
 function render(state){
  const busy=busyModes.has(state.mode),available=!!state.update,installed=state.installed;
  button.dataset.updateState=state.mode;button.dataset.available=String(available&&!installed);button.disabled=busy;
  button.textContent=state.currentVersion?(available&&!installed?text('newButton',{version:state.currentVersion}):'v'+state.currentVersion):text('unknown');
  button.title=text('version',{version:state.currentVersion??'—'})+' · '+(available?text('available',{version:state.update.version}):text('check'));button.setAttribute('aria-label',button.title);
  heading.textContent=text('title');version.textContent=text('version',{version:state.currentVersion??'—'});
  const key={idle:'check',checking:'checking',available:'available',current:'current',preparing:'preparing',downloading:'downloading',verifying:'verifying',installing:'installing',restarting:'restarting',blocked:'blocked',error:'error','install-error':'installError','restart-error':'restartError'}[state.mode]??'error';
  status.textContent=text(key,{version:state.update?.version});status.dataset.kind=/error/.test(state.mode)?'error':'info';
  detail.textContent=translateText(state.detail)||desktopNotice(state.error,updateText)||(state.mode==='available'?text('ready'):'');detail.hidden=!detail.textContent;
  progress.hidden=!['downloading','verifying','installing'].includes(state.mode);progress.setAttribute('aria-label',text('progress'));
  if(state.mode==='downloading'&&state.total)progress.value=Math.min(100,state.downloaded/state.total*100);else progress.removeAttribute('value');
  close.textContent=text('close');close.disabled=busy;primary.disabled=busy;primary.hidden=['current','idle'].includes(state.mode)||busy;
  primary.textContent=installed?text('restart'):available?text('update'):text('retry');dialog.setAttribute('aria-busy',String(busy));
 }
 controller=createDesktopUpdaterController({getInfo:()=>desktop.getUpdateInfo(),check:()=>desktop.checkUpdate(),install:update=>desktop.installUpdate(update),restart:()=>desktop.restartAfterUpdate(),listen:fn=>desktop.onUpdateProgress(fn),beforeInstall:()=>desktop.prepareForUpdate(),afterAttempt:()=>desktop.finishUpdateAttempt(),onChange:render});
 const unsubscribe=subscribeLanguage(()=>render(controller.getState()));
 button.onclick=()=>{show();return controller.activate();};primary.onclick=()=>controller.activate();close.onclick=()=>{if(!controller.isBusy())dialog.close();};dialog.addEventListener('cancel',event=>{if(controller.isBusy())event.preventDefault();});dialog.addEventListener('close',()=>previous?.focus?.());
 render(controller.getState());void controller.start();
 return {controller,element:dialog,destroy(){controller.destroy();unsubscribe();button.onclick=null;dialog.remove();}};
}
