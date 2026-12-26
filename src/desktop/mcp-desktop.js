import {getLanguage,subscribeLanguage} from '../i18n/i18n.js';
import {desktopNotice} from './desktop-ui.js';

const mcpMessages={
 pt:{title:'MCP · Assistentes de IA',enable:'Ativar servidor MCP',changes:'Permitir alterações nos projetos',port:'Porta',apply:'Aplicar',refresh:'Atualizar estado',address:'Endereço local',token:'Chave de acesso',show:'Mostrar chave',hide:'Ocultar chave',copyToken:'Copiar chave',rotate:'Gerar nova chave',copyConfig:'Copiar configuração HTTP',loading:'Carregando configurações MCP…',saving:'Aplicando configurações MCP…',off:'Desativado',read:'Ativo · somente leitura',write:'Ativo · alterações permitidas',stopped:'Servidor parado',local:'Conexão local, disponível enquanto o Oficina CAM desktop estiver aberto.',access:'Com alterações permitidas, o assistente pode modificar projetos e calcular percursos. Revise o resultado antes de usinar.',config:'Use um cliente MCP com transporte HTTP e cabeçalho Authorization. A estrutura de configuração pode variar entre clientes.',secret:'A chave fica neste computador e não entra nos arquivos de projeto nem no backup de configurações.',invalid:'A resposta do servidor MCP é inválida.',invalidPort:'Use uma porta inteira entre 1024 e 65535.',unavailable:'O controle MCP do projeto ainda não está disponível.',error:'Não foi possível atualizar o MCP.',copiedToken:'Chave copiada.',copiedConfig:'Configuração HTTP copiada.',copyError:'Não foi possível copiar. Use o endereço e a chave exibidos para configurar o cliente.',rotated:'Nova chave gerada. Atualize a configuração dos clientes conectados.',last:'Última chamada',pending:'em execução',done:'concluída',failed:'não concluída',none:'Nenhuma chamada nesta sessão.'},
 en:{title:'MCP · AI assistants',enable:'Enable MCP server',changes:'Allow project changes',port:'Port',apply:'Apply',refresh:'Refresh status',address:'Local address',token:'Access key',show:'Show key',hide:'Hide key',copyToken:'Copy key',rotate:'Generate new key',copyConfig:'Copy HTTP configuration',loading:'Loading MCP settings…',saving:'Applying MCP settings…',off:'Disabled',read:'Active · read only',write:'Active · changes allowed',stopped:'Server stopped',local:'Local connection, available while Oficina CAM desktop is open.',access:'When changes are allowed, the assistant can modify projects and calculate toolpaths. Review the result before machining.',config:'Use an MCP client with HTTP transport and an Authorization header. Configuration structure may differ between clients.',secret:'The key stays on this computer and is excluded from project files and settings backups.',invalid:'The MCP server response is invalid.',invalidPort:'Use an integer port between 1024 and 65535.',unavailable:'Project MCP control is not available yet.',error:'Could not update MCP.',copiedToken:'Key copied.',copiedConfig:'HTTP configuration copied.',copyError:'Could not copy. Use the displayed address and key to configure the client.',rotated:'New key generated. Update the configuration of connected clients.',last:'Last call',pending:'running',done:'completed',failed:'not completed',none:'No calls in this session.'},
 tr:{title:'MCP · Yapay zekâ asistanları',enable:'MCP sunucusunu etkinleştir',changes:'Projede değişiklik yapmaya izin ver',port:'Bağlantı noktası',apply:'Uygula',refresh:'Durumu yenile',address:'Yerel adres',token:'Erişim anahtarı',show:'Anahtarı göster',hide:'Anahtarı gizle',copyToken:'Anahtarı kopyala',rotate:'Yeni anahtar oluştur',copyConfig:'HTTP yapılandırmasını kopyala',loading:'MCP ayarları yükleniyor…',saving:'MCP ayarları uygulanıyor…',off:'Devre dışı',read:'Etkin · salt okunur',write:'Etkin · değişikliklere izin veriliyor',stopped:'Sunucu durduruldu',local:'Yerel bağlantı yalnızca Oficina CAM masaüstü uygulaması açıkken kullanılabilir.',access:'Değişikliklere izin verdiğinizde asistan projeleri değiştirebilir ve takım yollarını hesaplayabilir. İşlemeden önce sonucu kontrol edin.',config:'HTTP aktarımını ve Authorization başlığını destekleyen bir MCP istemcisi kullanın. Yapılandırma biçimi istemciye göre değişebilir.',secret:'Anahtar bu bilgisayarda kalır. Proje dosyalarına ve ayar yedeklerine eklenmez.',invalid:'MCP sunucusunun yanıtı geçersiz.',invalidPort:'1024 ile 65535 arasında bir tam sayı girin.',unavailable:'Projeyi MCP üzerinden yönetme özelliği henüz kullanılamıyor.',error:'MCP güncellenemedi.',copiedToken:'Anahtar kopyalandı.',copiedConfig:'HTTP yapılandırması kopyalandı.',copyError:'Kopyalanamadı. İstemciyi yapılandırmak için gösterilen adresi ve anahtarı kullanın.',rotated:'Yeni anahtar oluşturuldu. Bağlı istemcilerin yapılandırmasını güncelleyin.',last:'Son çağrı',pending:'çalışıyor',done:'tamamlandı',failed:'tamamlanmadı',none:'Bu oturumda çağrı yok.'},pl:{title:'MCP · Asystenci AI',enable:'Włącz serwer MCP',changes:'Zezwalaj na zmiany w projekcie',port:'Port',apply:'Zastosuj',refresh:'Odśwież stan',address:'Adres lokalny',token:'Klucz dostępu',show:'Pokaż klucz',hide:'Ukryj klucz',copyToken:'Kopiuj klucz',rotate:'Wygeneruj nowy klucz',copyConfig:'Kopiuj konfigurację HTTP',loading:'Wczytywanie ustawień MCP…',saving:'Stosowanie ustawień MCP…',off:'Wyłączony',read:'Aktywny · tylko odczyt',write:'Aktywny · zmiany dozwolone',stopped:'Serwer zatrzymany',local:'Połączenie lokalne, dostępne, gdy aplikacja Oficina CAM jest otwarta.',access:'Gdy zmiany są dozwolone, asystent może modyfikować projekty i obliczać ścieżki narzędzia. Sprawdź wynik przed obróbką.',config:'Użyj klienta MCP z transportem HTTP i nagłówkiem Authorization. Struktura konfiguracji może się różnić w zależności od klienta.',secret:'Klucz pozostaje na tym komputerze i nie trafia do plików projektu ani kopii zapasowych ustawień.',invalid:'Odpowiedź serwera MCP jest nieprawidłowa.',invalidPort:'Podaj port jako liczbę całkowitą od 1024 do 65535.',unavailable:'Sterowanie projektem przez MCP nie jest jeszcze dostępne.',error:'Nie udało się zaktualizować MCP.',copiedToken:'Skopiowano klucz.',copiedConfig:'Skopiowano konfigurację HTTP.',copyError:'Nie udało się skopiować. Skonfiguruj klienta, używając wyświetlonego adresu i klucza.',rotated:'Wygenerowano nowy klucz. Zaktualizuj konfigurację połączonych klientów.',last:'Ostatnie wywołanie',pending:'w toku',done:'zakończone',failed:'niezakończone',none:'Brak wywołań w tej sesji.'},
 ru:{title:'MCP · ИИ-ассистенты',enable:'Включить сервер MCP',changes:'Разрешить изменения проекта',port:'Порт',apply:'Применить',refresh:'Обновить статус',address:'Локальный адрес',token:'Ключ доступа',show:'Показать ключ',hide:'Скрыть ключ',copyToken:'Копировать ключ',rotate:'Создать новый ключ',copyConfig:'Копировать настройки HTTP',loading:'Загрузка настроек MCP…',saving:'Применение настроек MCP…',off:'Отключён',read:'Активен · только чтение',write:'Активен · изменения разрешены',stopped:'Сервер остановлен',local:'Локальное подключение доступно, пока открыто настольное приложение Oficina CAM.',access:'Если разрешить изменения, ассистент сможет менять проекты и рассчитывать траектории. Проверьте результат перед обработкой.',config:'Используйте клиент MCP с протоколом HTTP и заголовком Authorization. Структура настроек зависит от клиента.',secret:'Ключ хранится на этом компьютере и не включается в файлы проектов и резервные копии настроек.',invalid:'Неверный ответ сервера MCP.',invalidPort:'Укажите целое число от 1024 до 65535.',unavailable:'Управление проектом через MCP пока недоступно.',error:'Не удалось обновить MCP.',copiedToken:'Ключ скопирован.',copiedConfig:'Настройки HTTP скопированы.',copyError:'Не удалось скопировать. Настройте клиент, используя указанные адрес и ключ.',rotated:'Создан новый ключ. Обновите настройки подключённых клиентов.',last:'Последний вызов',pending:'выполняется',done:'завершён',failed:'не завершён',none:'В этом сеансе вызовов не было.'},
 de:{
  title:'MCP · KI-Assistenten',
  enable:'MCP-Server aktivieren',
  changes:'Projektänderungen zulassen',
  port:'Port',
  apply:'Übernehmen',
  refresh:'Status aktualisieren',
  address:'Lokale Adresse',
  token:'Zugriffsschlüssel',
  show:'Schlüssel anzeigen',
  hide:'Schlüssel ausblenden',
  copyToken:'Schlüssel kopieren',
  rotate:'Neuen Schlüssel erzeugen',
  copyConfig:'HTTP-Konfiguration kopieren',
  loading:'MCP-Einstellungen werden geladen…',
  saving:'MCP-Einstellungen werden übernommen…',
  off:'Deaktiviert',
  read:'Aktiv · Nur Lesezugriff',
  write:'Aktiv · Änderungen zulässig',
  stopped:'Server angehalten',
  local:'Die lokale Verbindung ist verfügbar, solange die Desktop-App von Oficina CAM geöffnet ist.',
  access:'Wenn Sie Änderungen zulassen, kann der Assistent Projekte ändern und Werkzeugwege berechnen. Prüfen Sie das Ergebnis vor der Bearbeitung.',
  config:'Verwenden Sie einen MCP-Client mit HTTP-Transport und dem Header „Authorization“. Die Konfigurationsstruktur kann je nach Client variieren.',
  secret:'Der Schlüssel bleibt auf diesem Computer. Er wird weder in Projektdateien noch in Sicherungen der Einstellungen gespeichert.',
  invalid:'Die Antwort des MCP-Servers ist ungültig.',
  invalidPort:'Geben Sie für den Port eine ganze Zahl zwischen 1024 und 65535 ein.',
  unavailable:'Die Projektsteuerung über MCP ist noch nicht verfügbar.',
  error:'MCP konnte nicht aktualisiert werden.',
  copiedToken:'Schlüssel kopiert.',
  copiedConfig:'HTTP-Konfiguration kopiert.',
  copyError:'Kopieren fehlgeschlagen. Konfigurieren Sie den Client mit der angezeigten Adresse und dem Schlüssel.',
  rotated:'Neuer Schlüssel erzeugt. Aktualisieren Sie die Konfiguration der verbundenen Clients.',
  last:'Letzter Aufruf',
  pending:'wird ausgeführt',
  done:'abgeschlossen',
  failed:'fehlgeschlagen',
  none:'Keine Aufrufe in dieser Sitzung.'
 },
 it:{
  title:'MCP · Assistenti IA',
  enable:'Attiva il server MCP',
  changes:'Consenti modifiche ai progetti',
  port:'Porta',
  apply:'Applica',
  refresh:'Aggiorna stato',
  address:'Indirizzo locale',
  token:'Chiave di accesso',
  show:'Mostra chiave',
  hide:'Nascondi chiave',
  copyToken:'Copia chiave',
  rotate:'Genera nuova chiave',
  copyConfig:'Copia configurazione HTTP',
  loading:'Caricamento delle impostazioni MCP…',
  saving:'Applicazione delle impostazioni MCP…',
  off:'Disattivato',
  read:'Attivo · Sola lettura',
  write:'Attivo · Modifiche consentite',
  stopped:'Server arrestato',
  local:'La connessione locale è disponibile finché l’app desktop di Oficina CAM è aperta.',
  access:'Se consenti le modifiche, l’assistente può modificare i progetti e calcolare i percorsi utensile. Verifica il risultato prima della lavorazione.',
  config:'Usa un client MCP con trasporto HTTP e intestazione Authorization. La struttura della configurazione può variare a seconda del client.',
  secret:'La chiave rimane su questo computer ed è esclusa dai file di progetto e dai backup delle impostazioni.',
  invalid:'La risposta del server MCP non è valida.',
  invalidPort:'Inserisci un numero intero tra 1024 e 65535 per la porta.',
  unavailable:'Il controllo del progetto tramite MCP non è ancora disponibile.',
  error:'Impossibile aggiornare MCP.',
  copiedToken:'Chiave copiata.',
  copiedConfig:'Configurazione HTTP copiata.',
  copyError:'Impossibile copiare. Usa l’indirizzo e la chiave visualizzati per configurare il client.',
  rotated:'Nuova chiave generata. Aggiorna la configurazione dei client connessi.',
  last:'Ultima chiamata',
  pending:'in esecuzione',
  done:'completata',
  failed:'non riuscita',
  none:'Nessuna chiamata in questa sessione.'
 },
 fr:{
  title:'MCP · Assistants IA',
  enable:'Activer le serveur MCP',
  changes:'Autoriser la modification des projets',
  port:'Port',
  apply:'Appliquer',
  refresh:'Actualiser l’état',
  address:'Adresse locale',
  token:'Clé d’accès',
  show:'Afficher la clé',
  hide:'Masquer la clé',
  copyToken:'Copier la clé',
  rotate:'Générer une nouvelle clé',
  copyConfig:'Copier la configuration HTTP',
  loading:'Chargement des paramètres MCP…',
  saving:'Application des paramètres MCP…',
  off:'Désactivé',
  read:'Actif · Lecture seule',
  write:'Actif · Modifications autorisées',
  stopped:'Serveur arrêté',
  local:'La connexion locale est disponible tant que l’application de bureau Oficina CAM est ouverte.',
  access:'Si vous autorisez les modifications, l’assistant peut modifier les projets et calculer les parcours d’outil. Vérifiez le résultat avant l’usinage.',
  config:'Utilisez un client MCP avec transport HTTP et en-tête Authorization. La structure de la configuration peut varier selon le client.',
  secret:'La clé reste sur cet ordinateur. Elle est exclue des fichiers de projet et des sauvegardes des paramètres.',
  invalid:'La réponse du serveur MCP est invalide.',
  invalidPort:'Saisissez un numéro de port entier entre 1024 et 65535.',
  unavailable:'Le contrôle du projet via MCP n’est pas encore disponible.',
  error:'Impossible de mettre à jour MCP.',
  copiedToken:'Clé copiée.',
  copiedConfig:'Configuration HTTP copiée.',
  copyError:'Échec de la copie. Utilisez l’adresse et la clé affichées pour configurer le client.',
  rotated:'Nouvelle clé générée. Mettez à jour la configuration des clients connectés.',
  last:'Dernier appel',
  pending:'en cours',
  done:'terminé',
  failed:'échec',
  none:'Aucun appel dans cette session.'
 },
 es:{title:'MCP · Asistentes de IA',enable:'Activar servidor MCP',changes:'Permitir cambios en los proyectos',port:'Puerto',apply:'Aplicar',refresh:'Actualizar estado',address:'Dirección local',token:'Clave de acceso',show:'Mostrar clave',hide:'Ocultar clave',copyToken:'Copiar clave',rotate:'Generar nueva clave',copyConfig:'Copiar configuración HTTP',loading:'Cargando ajustes MCP…',saving:'Aplicando ajustes MCP…',off:'Desactivado',read:'Activo · solo lectura',write:'Activo · cambios permitidos',stopped:'Servidor detenido',local:'Conexión local, disponible mientras Oficina CAM de escritorio esté abierto.',access:'Al permitir cambios, el asistente puede modificar proyectos y calcular trayectorias. Revise el resultado antes de mecanizar.',config:'Use un cliente MCP con transporte HTTP y cabecera Authorization. La estructura de configuración puede variar entre clientes.',secret:'La clave permanece en este equipo y no se incluye en archivos de proyecto ni copias de configuración.',invalid:'La respuesta del servidor MCP no es válida.',invalidPort:'Use un puerto entero entre 1024 y 65535.',unavailable:'El control MCP del proyecto aún no está disponible.',error:'No se pudo actualizar MCP.',copiedToken:'Clave copiada.',copiedConfig:'Configuración HTTP copiada.',copyError:'No se pudo copiar. Use la dirección y la clave mostradas para configurar el cliente.',rotated:'Nueva clave generada. Actualice la configuración de los clientes conectados.',last:'Última llamada',pending:'en ejecución',done:'completada',failed:'no completada',none:'Ninguna llamada en esta sesión.'}
};
const text=key=>(mcpMessages[getLanguage()]??mcpMessages.en)[key];
function mcpStatus(value){
 if(!value||typeof value.enabled!=='boolean'||typeof value.running!=='boolean'||typeof value.allowChanges!=='boolean'||!Number.isInteger(value.port)||value.port<1024||value.port>65535||value.url!==`http://127.0.0.1:${value.port}/mcp`||typeof value.token!=='string'||value.running&&!value.enabled)throw Error(text('invalid'));
 const unavailable=value.token===''&&typeof value.error==='string'&&value.error.length>0&&!value.running;
 if(!unavailable&&(value.token.length<16||value.token.length>512||!/[A-Za-z0-9]/.test(value.token)||/[\r\n\s]/.test(value.token)))throw Error(text('invalid'));
 return {...value};
}
export function mcpClientConfiguration(status){
 const value=mcpStatus(status);
 if(!value.token)throw Error(text('unavailable'));
 return JSON.stringify({mcpServers:{'oficina-cam':{type:'http',url:value.url,headers:{Authorization:'Bearer '+value.token}}}},null,2);
}
const errorResult=message=>({isError:true,content:[{type:'text',text:message}]});
const plainArguments=value=>value&&typeof value==='object'&&!Array.isArray(value);

// Native claim is a lease: an expired request or an old server generation must
// never reach the project adapter. Long calculations return a job, not a held
// HTTP request. Reconfiguration also fences adapters that yield before commit.
export function createMCPController({status,configure,rotate,listen,claim,complete,call,confirmProjectCopy,onChange=()=>{},now=()=>Date.now()}){
 let state={native:null,busy:false,mode:'loading',error:null,notice:null,lastCall:null},started=false,destroyed=false,epoch=0,unlisten=null;
 const seen=new Set(),inflight=new Set();let session={},lifetime=new AbortController();
 function revoke(){
  epoch++;lifetime.abort();session={};lifetime=new AbortController();
 }
 const snapshot=()=>({...state,native:state.native?{...state.native}:null,lastCall:state.lastCall?{...state.lastCall}:null});
 const publish=patch=>{if(!destroyed){state={...state,...patch};onChange(snapshot());}};
 const message=error=>String(error?.message??error).split(state.native?.token||'\u0000').join('[access key]');
 async function receive(request){
  if(destroyed||state.mode==='saving'||!request||typeof request.requestId!=='string'||!request.requestId||request.requestId.length>160||seen.has(request.requestId)||!Number.isSafeInteger(request.expiresAt)||request.expiresAt<=now())return;
  const id=request.requestId,currentEpoch=epoch;seen.add(id);if(seen.size>512){for(const old of seen)if(!inflight.has(old)){seen.delete(old);if(seen.size<=256)break;}}inflight.add(id);
  const isCurrent=()=>!destroyed&&epoch===currentEpoch&&now()<request.expiresAt;
  let acknowledge,accepted=false;
  try{
   if(!await claim(id)||!isCurrent())return;
   const valid=typeof request.name==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(request.name)&&plainArguments(request.arguments??{})&&typeof request.allowChanges==='boolean';
   if(!valid){await complete(id,errorResult('Invalid MCP command envelope.'));return;}
   publish({lastCall:{name:request.name,state:'pending'}});
   let result;
   try{
    result=await call(request.name,request.arguments??{},{requestId:id,allowChanges:request.allowChanges,generation:request.generation,session,owner:request.owner??session,sessionExpiresAt:request.sessionExpiresAt,signal:lifetime.signal,expiresAt:request.expiresAt,isCurrent,
     onAcknowledgement:callback=>{acknowledge=callback;},
     confirmProjectCopy:request.name==='export_project'&&confirmProjectCopy?
      target=>confirmProjectCopy(target,{isCurrent,expiresAt:request.expiresAt}):undefined});
    if(!result||!Array.isArray(result.content))result=errorResult('The project returned an invalid MCP result.');
   }catch(error){result=errorResult(message(error));}
   if(!isCurrent())return;
   if(await complete(id,result)!==true)throw Error('The MCP request is no longer active.');
   accepted=!result.isError&&epoch===currentEpoch&&!destroyed;
   publish({lastCall:{name:request.name,state:result.isError?'failed':'done'}});
  }catch(error){if(isCurrent())publish({error:message(error),lastCall:state.lastCall?.name===request.name?{name:request.name,state:'failed'}:state.lastCall});}
  finally{inflight.delete(id);acknowledge?.(accepted);}
 }
 async function syncNative(){
  const value=mcpStatus(await status()),last=state.native;
  if(!destroyed){
   if(last&&['token','enabled','running','port','allowChanges'].some(key=>last[key]!==value[key]))revoke();
   publish({native:value});
  }
  return value;
 }
 async function start(){
  if(started||destroyed)return false;started=true;publish({busy:true,mode:'loading',error:null});
  try{
   unlisten=await listen(receive);if(destroyed){unlisten?.();return false;}
   const saved=await syncNative();if(destroyed)return false;
   // A saved enabled preference is resumed only after the adapter and event
   // listener exist. The native service is constructed stopped on launch.
   if(saved.enabled&&!saved.running)publish({native:mcpStatus(await configure({enabled:true,port:saved.port,allowChanges:saved.allowChanges}))});
   return !destroyed;
  }catch(error){publish({error:message(error)});return false;}
  finally{publish({busy:false,mode:'ready'});}
 }
 async function refresh(){if(state.busy||destroyed)return false;publish({busy:true,error:null,notice:null});try{await syncNative();return !destroyed;}catch(error){publish({error:message(error)});return false;}finally{publish({busy:false,mode:'ready'});}}
 async function change(action){
  if(state.busy||destroyed)return false;revoke();publish({busy:true,mode:'saving',error:null,notice:null});
  try{const value=mcpStatus(await action());if(destroyed)return false;publish({native:value});return true;}
  catch(error){const detail=message(error);try{await syncNative();}catch{}publish({error:detail});return false;}
  finally{publish({busy:false,mode:'ready'});}
 }
 async function apply(options){
  if(!options||typeof options.enabled!=='boolean'||typeof options.allowChanges!=='boolean'||!Number.isInteger(options.port)||options.port<1024||options.port>65535){publish({error:text('invalidPort'),notice:null});return false;}
  return change(()=>configure({enabled:options.enabled,port:options.port,allowChanges:options.allowChanges}));
 }
 async function regenerate(){const done=await change(rotate);if(done)publish({notice:'rotated'});return done;}
 return {start,refresh,apply,regenerate,getState:snapshot,receive,notify:notice=>publish({notice,error:null}),report:error=>publish({error:message(error),notice:null}),destroy(){destroyed=true;revoke();unlisten?.();}};
}

const copyMessages={
 pl:['Czy udostępnić klientowi MCP na jego żądanie jedną pełną kopię pliku .ofcam? Kopia zawiera dane CAD i wszystkie konfiguracje. Klient może zapisać dane lub przekazać je dalej.','Rewizja','Odmów','Udostępnij kopię'],
 en:['Share one full .ofcam copy with the requesting MCP client? This includes CAD and all setups. The client can save or forward the data.','Revision','Deny','Share copy'],
 pt:['Compartilhar uma cópia completa do .ofcam com o cliente MCP solicitante? Inclui o CAD e todas as configurações. O cliente pode salvar ou encaminhar os dados.','Revisão','Negar','Compartilhar cópia'],
 es:['¿Compartir una copia completa del .ofcam con el cliente MCP solicitante? Incluye el CAD y todas las configuraciones. El cliente puede guardar o reenviar los datos.','Revisión','Denegar','Compartir copia'],
 de:['Eine vollständige .ofcam-Kopie mit dem anfragenden MCP-Client teilen? Sie enthält CAD und alle Aufspannungen. Der Client kann die Daten speichern oder weiterleiten.','Revision','Ablehnen','Kopie teilen'],
 fr:['Partager une copie complète du .ofcam avec le client MCP demandeur ? Elle inclut la CAO et toutes les configurations. Le client peut enregistrer ou transmettre ces données.','Révision','Refuser','Partager la copie'],
 it:['Condividere una copia completa del file .ofcam con il client MCP richiedente? Include il CAD e tutte le configurazioni. Il client può salvare o inoltrare i dati.','Revisione','Nega','Condividi copia'],
 tr:['İstekte bulunan MCP istemcisiyle tam bir .ofcam kopyası paylaşılsın mı? CAD ve tüm kurulumlar dahildir. İstemci verileri kaydedebilir veya iletebilir.','Revizyon','Reddet','Kopyayı paylaş'],
 ru:['Передать полную копию .ofcam запросившему её клиенту MCP? Она включает CAD и все установки. Клиент может сохранить или переслать данные.','Редакция','Отклонить','Передать копию']
};

// The native request has a short lease. Keep the UI responsive, default to
// denial, and close the prompt when the session changes or the lease expires.
function confirmCopy(doc,{name,projectId,expectedRevision},{isCurrent,expiresAt}){
 const [question,revision,denyLabel,shareLabel]=copyMessages[getLanguage()]??copyMessages.en;
 const dialog=doc.createElement('dialog');
 if(!dialog.showModal||!isCurrent())return false;
 const make=(tag,label)=>{const node=doc.createElement(tag);node.textContent=label;return node;};
 const deny=make('button',denyLabel),share=make('button',shareLabel),remaining=make('span','');
 dialog.id='mcp-project-copy';
 dialog.setAttribute('data-i18n-skip','');
 dialog.setAttribute('aria-label',question);
 dialog.style.cssText='max-width:min(420px,85vw);color:#f4f7fb;background:#202b37;border:1px solid #86c8ed;padding:20px;overflow-wrap:anywhere';
 deny.type=share.type='button';deny.autofocus=true;
 const details=make('div',''),actions=make('div','');
 details.style.cssText='display:grid;gap:4px;padding:12px;background:#18222c;border-radius:6px';
 details.append(make('strong',name),make('small','ID · '+projectId),make('small',revision+' '+expectedRevision));
 actions.style.cssText='display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:16px 4px 4px';
 remaining.style.cssText='margin-right:auto;min-width:4ch;font-variant-numeric:tabular-nums';
 deny.style.margin=share.style.margin='0';
 actions.append(remaining,deny,share);
 dialog.append(make('p',question),details,actions);
 doc.body.append(dialog);
 return new Promise(resolve=>{
  let timer;
  const finish=ok=>{clearInterval(timer);dialog.remove();resolve(ok&&isCurrent());};
  const tick=()=>{
   if(!isCurrent())return finish(false);
   remaining.textContent=Math.ceil(Math.max(0,expiresAt-Date.now())/1000)+' s';
  };
  dialog.oncancel=dialog.onclose=deny.onclick=()=>finish(false);
  share.onclick=event=>finish(event.isTrusted===true);
  try{dialog.showModal();deny.focus();timer=setInterval(tick,200);tick();}
  catch{finish(false);}
 });
}

export async function installMCPUI(desktop,{doc=globalThis.document,clipboard=globalThis.navigator?.clipboard}={}){
 if(!desktop||!doc)return null;const host=doc.getElementById('mcp-settings-host');if(!host)return null;
 const make=(tag,id)=>{const node=doc.createElement(tag);if(id)node.id=id;return node;};
 const panel=make('section','mcp-settings'),heading=make('h3','mcp-title'),intro=make('p'),stateLabel=make('p','mcp-status'),detail=make('p','mcp-detail'),enabled=make('input','mcp-enabled'),enabledText=make('span'),changes=make('input','mcp-allow-changes'),changesText=make('span'),port=make('input','mcp-port'),portText=make('span'),apply=make('button','mcp-apply'),refresh=make('button','mcp-refresh'),address=make('input','mcp-url'),addressText=make('span'),token=make('input','mcp-token'),tokenText=make('span'),show=make('button','mcp-show-token'),copyToken=make('button','mcp-copy-token'),rotate=make('button','mcp-rotate-token'),copyConfig=make('button','mcp-copy-config'),accessHint=make('p'),configHint=make('p'),secretHint=make('p'),last=make('p','mcp-last-call'),style=make('style');
 style.textContent='#mcp-settings{border-top:1px solid #536273;margin-top:18px;padding-top:14px;min-width:0}#mcp-settings .mcp-check{display:flex;gap:8px;align-items:center;margin:10px 0}#mcp-settings .mcp-check input{width:auto;margin:0}#mcp-settings .mcp-field{display:grid;gap:5px;margin:10px 0}#mcp-settings .mcp-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#mcp-settings .mcp-actions button{flex:1 1 auto;margin:0}#mcp-settings .mcp-detail{font-size:12px;line-height:1.45;color:#aabcca;overflow-wrap:anywhere}#mcp-settings input{min-width:0;width:100%;box-sizing:border-box}#mcp-status{padding:10px;background:#202b37;border-left:3px solid #86c8ed}#mcp-detail[data-error="true"]{color:#f3b0ac}#mcp-settings input[readonly]{font-size:12px}';
 panel.setAttribute('data-i18n-skip','');panel.setAttribute('aria-labelledby','mcp-title');panel.className='mcp-settings';
 stateLabel.setAttribute('role','status');stateLabel.setAttribute('aria-live','polite');detail.setAttribute('role','status');detail.setAttribute('aria-live','polite');
 const field=(caption,input,check=false)=>{const label=make('label');label.className=check?'mcp-check':'mcp-field';label.append(...(check?[input,caption]:[caption,input]));return label;};
 const actions=(...buttons)=>{const box=make('div');box.className='mcp-actions';box.append(...buttons);return box;};
 enabled.type=changes.type='checkbox';port.type='number';port.min='1024';port.max='65535';port.step='1';port.value='49731';
 address.readOnly=token.readOnly=true;address.type='text';token.type='password';token.autocomplete='off';token.spellcheck=false;address.spellcheck=false;
 for(const button of [apply,refresh,show,copyToken,rotate,copyConfig])button.type='button';
 for(const node of [intro,detail,accessHint,configHint,secretHint,last])node.className='mcp-detail';
 panel.append(heading,intro,stateLabel,detail,field(enabledText,enabled,true),field(changesText,changes,true),accessHint,field(portText,port),actions(apply,refresh),field(addressText,address),field(tokenText,token),actions(show,copyToken,rotate),secretHint,copyConfig,configHint,last);host.append(style,panel);host.hidden=false;
 let controller=null,nativeSignature='',tokenSignature='',draft=false,revealed=false,copying=false,available=false;
 function render(state){
  const value=state.native,signature=JSON.stringify(value?[value.enabled,value.port,value.allowChanges]:null);
  if(signature!==nativeSignature){nativeSignature=signature;draft=false;if(value){enabled.checked=value.enabled;changes.checked=value.allowChanges;port.value=String(value.port);}}
  if((value?.token??'')!==tokenSignature){tokenSignature=value?.token??'';revealed=false;}
  heading.textContent=text('title');intro.textContent=text('local');enabledText.textContent=text('enable');changesText.textContent=text('changes');portText.textContent=text('port');addressText.textContent=text('address');tokenText.textContent=text('token');accessHint.textContent=text('access');configHint.textContent=text('config');secretHint.textContent=text('secret');
  for(const [node,key] of [[apply,'apply'],[refresh,'refresh'],[copyToken,'copyToken'],[rotate,'rotate'],[copyConfig,'copyConfig']])node.textContent=text(key);
  show.textContent=text(revealed?'hide':'show');show.setAttribute('aria-pressed',String(revealed));token.type=revealed?'text':'password';
  address.value=value?.url??'';token.value=value?.token??'';
  stateLabel.textContent=state.busy?text(state.mode==='saving'?'saving':'loading'):!value?text('unavailable'):value.running?text(value.allowChanges?'write':'read'):text(value.enabled?'stopped':'off');
  detail.textContent=desktopNotice(state.error||value?.error,mcpMessages)||(state.notice?text(state.notice):'');detail.hidden=!detail.textContent;detail.dataset.error=String(!!(state.error||value?.error));
  for(const node of [enabled,changes,port,apply,refresh,rotate])node.disabled=state.busy||copying||!available;
  apply.disabled=state.busy||copying||!available||!value;changes.disabled=state.busy||copying||!available||!enabled.checked;rotate.disabled=state.busy||copying||!available||!value;
  for(const node of [show,copyToken,copyConfig])node.disabled=state.busy||!value?.token||copying;
  last.textContent=state.lastCall?text('last')+': '+state.lastCall.name+' · '+text(state.lastCall.state):text('none');
  panel.setAttribute('aria-busy',String(state.busy));panel.dataset.dirty=String(draft);
 }
 const handlers=()=>desktop.getMCPHandlers?.();
 available=typeof handlers()?.call==='function';
 controller=createMCPController({confirmProjectCopy:(target,lease)=>confirmCopy(doc,target,lease),status:()=>desktop.mcpStatus(),configure:options=>desktop.mcpConfigure(options),rotate:()=>desktop.mcpRotateToken(),listen:callback=>desktop.onMCPToolCall(callback),claim:id=>desktop.mcpClaim(id),complete:(id,result)=>desktop.mcpComplete(id,result),call:(...args)=>{const handler=handlers()?.call;if(typeof handler!=='function')throw Error(text('unavailable'));return handler(...args);},onChange:render});
 const changed=()=>{draft=true;controller.notify(null);};enabled.onchange=changes.onchange=port.oninput=changed;
 apply.onclick=async()=>{const value=port.value.trim()===''?NaN:Number(port.value);const done=await controller.apply({enabled:enabled.checked,port:value,allowChanges:changes.checked});if(done){draft=false;render(controller.getState());}return done;};
 refresh.onclick=()=>controller.refresh();show.onclick=()=>{revealed=!revealed;render(controller.getState());};rotate.onclick=async()=>{revealed=false;return controller.regenerate();};
 async function copy(kind){
  const value=controller.getState().native;if(copying||!value)return false;copying=true;render(controller.getState());
  try{if(typeof clipboard?.writeText!=='function')throw Error(text('copyError'));await clipboard.writeText(kind==='token'?value.token:mcpClientConfiguration(value));controller.notify(kind==='token'?'copiedToken':'copiedConfig');return true;}
  catch{controller.report(Error(text('copyError')));return false;}
  finally{copying=false;render(controller.getState());}
 }
 copyToken.onclick=()=>copy('token');copyConfig.onclick=()=>copy('config');
 const unsubscribe=subscribeLanguage(()=>render(controller.getState()));render(controller.getState());
 if(typeof handlers()?.call==='function')await controller.start();else controller.report(Error(text('unavailable')));
 return {element:panel,controller,destroy(){controller.destroy();unsubscribe();host.hidden=true;panel.remove();style.remove();}};
}
