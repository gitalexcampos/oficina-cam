import {translateText} from '../i18n/i18n.js';

// Keep the live model, setup and operation controls mounted exactly once.
// Only the row headers and their order are managed here. The project owns
// activation, model bindings, dirty state, persistence and all CAM results.
const words={
 pt:{
  importLinks:'O vínculo CAD é mantido apenas entre as configurações importadas juntas.',importPaused:'A atualização automática do SolidCraft fica pausada nas cópias importadas.',
  duplicateLinked:'Duplicar com CAD compartilhado',linked:'CAD compartilhado',unlink:'Tornar independente',
  shareHint:'A cópia inclui as operações. As alterações do modelo CAD serão aplicadas às configurações vinculadas. O bloco, a posição e as operações continuam independentes.',
  unlinkHint:'Tornar “{name}” independente? Os modelos atuais serão mantidos. As atualizações do CAD deixarão de ser compartilhadas com as outras configurações.',
  import:'Importar configurações de outro projeto',importAction:'Importar',all:'Selecionar todas',importHint:'Selecione as configurações para copiar. Nomes repetidos serão ajustados automaticamente.',
  title:'Configurações',setup:'Configuração',new:'Nova configuração',name:'Nome da configuração',active:'Ativa',activate:'Ativar configuração',menu:'Ações da configuração',
  duplicate:'Duplicar com operações',emptyCopy:'Duplicar sem operações',copy:'cópia',rename:'Renomear',delete:'Excluir configuração',up:'Mover para cima',down:'Mover para baixo',
  operations:'Operações',stale:'Há operações para recalcular',create:'Criar',save:'Salvar',cancel:'Cancelar',remove:'Excluir',
  warning:'Excluir “{name}” deste projeto? Os modelos, o bloco e todas as operações desta configuração serão removidos. Não é possível desfazer.',
  invalid:'Informe um nome com 1 a 120 caracteres.',exists:'Já existe uma configuração com esse nome.',limit:'Limite de 32 configurações por projeto.',last:'O projeto precisa de pelo menos uma configuração.'
 },
 en:{
  importLinks:'CAD links are kept only between setups imported together.',importPaused:'Automatic SolidCraft updates are paused for imported copies.',
  duplicateLinked:'Duplicate with shared CAD',linked:'Shared CAD',unlink:'Make independent',
  shareHint:'The copy includes operations. CAD model changes will apply to linked setups. Stock, placement and operations remain independent.',
  unlinkHint:'Make “{name}” independent? Its current models will be kept. CAD updates will no longer be shared with the other setups.',
  import:'Import setups from another project',importAction:'Import',all:'Select all',importHint:'Select the setups to copy. Duplicate names will be adjusted automatically.',
  title:'Setups',setup:'Setup',new:'New setup',name:'Setup name',active:'Active',activate:'Activate setup',menu:'Setup actions',
  duplicate:'Duplicate with operations',emptyCopy:'Duplicate without operations',copy:'copy',rename:'Rename',delete:'Delete setup',up:'Move up',down:'Move down',
  operations:'Operations',stale:'Some operations need recalculation',create:'Create',save:'Save',cancel:'Cancel',remove:'Delete',
  warning:'Delete “{name}” from this project? Its models, stock and all operations will be removed. This cannot be undone.',
  invalid:'Enter a name between 1 and 120 characters.',exists:'A setup with this name already exists.',limit:'A project can contain up to 32 setups.',last:'Keep at least one setup in the project.'
 },
 es:{
  importLinks:'Los vínculos CAD se conservan solo entre las configuraciones importadas juntas.',importPaused:'Las actualizaciones automáticas de SolidCraft quedan en pausa en las copias importadas.',
  duplicateLinked:'Duplicar con CAD compartido',linked:'CAD compartido',unlink:'Hacer independiente',
  shareHint:'La copia incluye las operaciones. Los cambios del modelo CAD se aplicarán a las configuraciones vinculadas. El bloque, la posición y las operaciones siguen siendo independientes.',
  unlinkHint:'¿Hacer que «{name}» sea independiente? Se conservarán sus modelos actuales. Las actualizaciones de CAD dejarán de compartirse con las demás configuraciones.',
  import:'Importar configuraciones de otro proyecto',importAction:'Importar',all:'Seleccionar todas',importHint:'Seleccione las configuraciones que desea copiar. Los nombres repetidos se ajustarán automáticamente.',
  title:'Configuraciones',setup:'Configuración',new:'Nueva configuración',name:'Nombre de la configuración',active:'Activa',activate:'Activar configuración',menu:'Acciones de la configuración',
  duplicate:'Duplicar con operaciones',emptyCopy:'Duplicar sin operaciones',copy:'copia',rename:'Cambiar nombre',delete:'Eliminar configuración',up:'Subir',down:'Bajar',
  operations:'Operaciones',stale:'Hay operaciones por recalcular',create:'Crear',save:'Guardar',cancel:'Cancelar',remove:'Eliminar',
  warning:'¿Eliminar «{name}» de este proyecto? Se eliminarán sus modelos, el bloque y todas sus operaciones. Esta acción no se puede deshacer.',
  invalid:'Introduzca un nombre de 1 a 120 caracteres.',exists:'Ya existe una configuración con ese nombre.',limit:'El proyecto admite hasta 32 configuraciones.',last:'El proyecto necesita al menos una configuración.'
 },
 de:{
  importLinks:'CAD-Verknüpfungen bleiben nur zwischen gemeinsam importierten Einrichtungen erhalten.',importPaused:'Automatische SolidCraft-Aktualisierungen sind für importierte Kopien pausiert.',
  duplicateLinked:'Mit gemeinsamem CAD duplizieren',linked:'Gemeinsames CAD',unlink:'Unabhängig machen',
  shareHint:'Die Kopie enthält die Bearbeitungen. Änderungen am CAD-Modell gelten für die verknüpften Aufspannungen. Rohteil, Position und Bearbeitungen bleiben unabhängig.',
  unlinkHint:'„{name}“ unabhängig machen? Die aktuellen Modelle bleiben erhalten. CAD-Änderungen werden nicht mehr mit den anderen Aufspannungen geteilt.',
  import:'Aufspannungen aus einem anderen Projekt importieren',importAction:'Importieren',all:'Alle auswählen',importHint:'Wählen Sie die zu kopierenden Aufspannungen aus. Doppelte Namen werden automatisch angepasst.',
  title:'Aufspannungen',setup:'Aufspannung',new:'Neue Aufspannung',name:'Name der Aufspannung',active:'Aktiv',activate:'Aufspannung aktivieren',menu:'Aktionen für die Aufspannung',
  duplicate:'Mit Bearbeitungen duplizieren',emptyCopy:'Ohne Bearbeitungen duplizieren',copy:'Kopie',rename:'Umbenennen',delete:'Aufspannung löschen',up:'Nach oben',down:'Nach unten',
  operations:'Bearbeitungen',stale:'Bearbeitungen neu berechnen',create:'Erstellen',save:'Speichern',cancel:'Abbrechen',remove:'Löschen',
  warning:'„{name}“ aus diesem Projekt löschen? Modelle, Rohteil und alle Bearbeitungen dieser Aufspannung werden entfernt. Dies kann nicht rückgängig gemacht werden.',
  invalid:'Geben Sie einen Namen mit 1 bis 120 Zeichen ein.',exists:'Eine Aufspannung mit diesem Namen ist bereits vorhanden.',limit:'Maximal 32 Aufspannungen pro Projekt.',last:'Mindestens eine Aufspannung muss im Projekt verbleiben.'
 },
 it:{
  importLinks:'I collegamenti CAD vengono mantenuti solo tra le configurazioni importate insieme.',importPaused:'Gli aggiornamenti automatici di SolidCraft sono sospesi per le copie importate.',
  duplicateLinked:'Duplica con CAD condiviso',linked:'CAD condiviso',unlink:'Rendi indipendente',
  shareHint:'La copia include le operazioni. Le modifiche al modello CAD si applicheranno ai piazzamenti collegati. Grezzo, posizione e operazioni restano indipendenti.',
  unlinkHint:'Rendere «{name}» indipendente? I modelli attuali verranno mantenuti. Gli aggiornamenti del CAD non saranno più condivisi con gli altri piazzamenti.',
  import:'Importa piazzamenti da un altro progetto',importAction:'Importa',all:'Seleziona tutti',importHint:'Seleziona i piazzamenti da copiare. I nomi duplicati saranno adattati automaticamente.',
  title:'Piazzamenti',setup:'Piazzamento',new:'Nuovo piazzamento',name:'Nome del piazzamento',active:'Attivo',activate:'Attiva piazzamento',menu:'Azioni del piazzamento',
  duplicate:'Duplica con operazioni',emptyCopy:'Duplica senza operazioni',copy:'copia',rename:'Rinomina',delete:'Elimina piazzamento',up:'Sposta su',down:'Sposta giù',
  operations:'Operazioni',stale:'Alcune operazioni sono da ricalcolare',create:'Crea',save:'Salva',cancel:'Annulla',remove:'Elimina',
  warning:'Eliminare «{name}» dal progetto? Verranno rimossi i modelli, il grezzo e tutte le operazioni di questo piazzamento. L’azione è irreversibile.',
  invalid:'Inserisci un nome da 1 a 120 caratteri.',exists:'Esiste già un piazzamento con questo nome.',limit:'Massimo 32 piazzamenti per progetto.',last:'Il progetto richiede almeno un piazzamento.'
 },
 fr:{
  importLinks:'Les liens CAO sont conservés uniquement entre les montages importés ensemble.',importPaused:'Les mises à jour automatiques de SolidCraft sont suspendues pour les copies importées.',
  duplicateLinked:'Dupliquer avec CAO partagée',linked:'CAO partagée',unlink:'Rendre indépendant',
  shareHint:'La copie inclut les opérations. Les modifications du modèle CAO seront appliquées aux montages liés. Le brut, la position et les opérations restent indépendants.',
  unlinkHint:'Rendre « {name} » indépendant ? Les modèles actuels seront conservés. Les mises à jour de la CAO ne seront plus partagées avec les autres montages.',
  import:'Importer des montages d’un autre projet',importAction:'Importer',all:'Tout sélectionner',importHint:'Sélectionnez les montages à copier. Les noms en double seront ajustés automatiquement.',
  title:'Montages',setup:'Montage',new:'Nouveau montage',name:'Nom du montage',active:'Actif',activate:'Activer le montage',menu:'Actions du montage',
  duplicate:'Dupliquer avec les opérations',emptyCopy:'Dupliquer sans les opérations',copy:'copie',rename:'Renommer',delete:'Supprimer le montage',up:'Monter',down:'Descendre',
  operations:'Opérations',stale:'Des opérations sont à recalculer',create:'Créer',save:'Enregistrer',cancel:'Annuler',remove:'Supprimer',
  warning:'Supprimer « {name} » de ce projet ? Ses modèles, son brut et toutes ses opérations seront supprimés. Cette action est irréversible.',
  invalid:'Saisissez un nom de 1 à 120 caractères.',exists:'Un montage porte déjà ce nom.',limit:'Maximum de 32 montages par projet.',last:'Le projet doit contenir au moins un montage.'
 },
 tr:{
  importLinks:'CAD bağlantıları yalnızca birlikte içe aktarılan kurulumlar arasında korunur.',importPaused:'İçe aktarılan kopyalarda otomatik SolidCraft güncellemeleri duraklatılır.',
  duplicateLinked:'Paylaşılan CAD ile çoğalt',linked:'Paylaşılan CAD',unlink:'Bağımsız yap',
  shareHint:'Kopya operasyonları da içerir. CAD modelindeki değişiklikler bağlı kurulumlara uygulanır. Ham parça, yerleşim ve operasyonlar bağımsız kalır.',
  unlinkHint:'“{name}” bağımsız yapılsın mı? Mevcut modeller korunacak. CAD güncellemeleri artık diğer kurulumlarla paylaşılmayacak.',
  import:'Başka projeden kurulumları içe aktar',importAction:'İçe aktar',all:'Tümünü seç',importHint:'Kopyalanacak kurulumları seçin. Yinelenen adlar otomatik olarak değiştirilecektir.',
  title:'Kurulumlar',setup:'Kurulum',new:'Yeni kurulum',name:'Kurulum adı',active:'Etkin',activate:'Kurulumu etkinleştir',menu:'Kurulum işlemleri',
  duplicate:'Operasyonlarla çoğalt',emptyCopy:'Operasyonlar olmadan çoğalt',copy:'kopya',rename:'Yeniden adlandır',delete:'Kurulumu sil',up:'Yukarı taşı',down:'Aşağı taşı',
  operations:'Operasyonlar',stale:'Bazı operasyonlar yeniden hesaplanmalı',create:'Oluştur',save:'Kaydet',cancel:'İptal',remove:'Sil',
  warning:'“{name}” bu projeden silinsin mi? Bu kurulumdaki modeller, ham parça ve tüm operasyonlar kaldırılacak. Bu işlem geri alınamaz.',
  invalid:'1 ile 120 karakter arasında bir ad girin.',exists:'Bu adda bir kurulum zaten var.',limit:'Bir proje en fazla 32 kurulum içerebilir.',last:'Projede en az bir kurulum bırakın.'
 },pl:{
  importLinks:'Powiązania CAD są zachowywane tylko między konfiguracjami importowanymi razem.',importPaused:'Automatyczne aktualizacje SolidCraft są wstrzymane dla importowanych kopii.',
  duplicateLinked:'Duplikuj ze wspólnym CAD',linked:'Wspólny CAD',unlink:'Uniezależnij',
  shareHint:'Kopia zawiera operacje. Zmiany modelu CAD będą stosowane do powiązanych konfiguracji. Półfabrykat, położenie i operacje pozostają niezależne.',
  unlinkHint:'Uniezależnić „{name}”? Bieżące modele zostaną zachowane. Aktualizacje CAD nie będą już współdzielone z pozostałymi konfiguracjami.',
  import:'Importuj konfiguracje z innego projektu',importAction:'Importuj',all:'Zaznacz wszystko',importHint:'Wybierz konfiguracje do skopiowania. Powtarzające się nazwy zostaną zmienione automatycznie.',
  title:'Konfiguracje',setup:'Konfiguracja',new:'Nowa konfiguracja',name:'Nazwa konfiguracji',active:'Aktywna',activate:'Aktywuj konfigurację',menu:'Działania konfiguracji',
  duplicate:'Duplikuj z operacjami',emptyCopy:'Duplikuj bez operacji',copy:'kopia',rename:'Zmień nazwę',delete:'Usuń konfigurację',up:'Przenieś w górę',down:'Przenieś w dół',
  operations:'Operacje',stale:'Niektóre operacje wymagają ponownego obliczenia',create:'Utwórz',save:'Zapisz',cancel:'Anuluj',remove:'Usuń',
  warning:'Usunąć „{name}” z tego projektu? Jej modele, półfabrykat i wszystkie operacje zostaną usunięte. Tej operacji nie można cofnąć.',
  invalid:'Podaj nazwę o długości od 1 do 120 znaków.',exists:'Konfiguracja o tej nazwie już istnieje.',limit:'Projekt może zawierać do 32 konfiguracji.',last:'Pozostaw w projekcie co najmniej jedną konfigurację.'
 },
 ru:{
  importLinks:'Связи САПР сохраняются только между установами, импортированными вместе.',importPaused:'Автоматические обновления SolidCraft для импортированных копий приостановлены.',
  duplicateLinked:'Создать копию с общей CAD-моделью',linked:'Общая CAD-модель',unlink:'Сделать независимым',
  shareHint:'Копия включает операции. Изменения CAD-модели применяются к связанным установам. Заготовка, положение и операции остаются независимыми.',
  unlinkHint:'Сделать «{name}» независимым? Текущие модели сохранятся. Обновления CAD-модели больше не будут общими с другими установами.',
  import:'Импорт установов из другого проекта',importAction:'Импортировать',all:'Выбрать все',importHint:'Выберите установы для копирования. Повторяющиеся названия будут изменены автоматически.',
  title:'Установы',setup:'Установ',new:'Новый установ',name:'Название установа',active:'Активный',activate:'Активировать установ',menu:'Действия с установом',
  duplicate:'Создать копию с операциями',emptyCopy:'Создать копию без операций',copy:'копия',rename:'Переименовать',delete:'Удалить установ',up:'Переместить вверх',down:'Переместить вниз',
  operations:'Операции',stale:'Есть операции для пересчёта',create:'Создать',save:'Сохранить',cancel:'Отмена',remove:'Удалить',
  warning:'Удалить «{name}» из проекта? Все модели, заготовка и операции этого установа будут удалены. Действие нельзя отменить.',
  invalid:'Введите название от 1 до 120 символов.',exists:'Установ с таким названием уже существует.',limit:'В проекте может быть до 32 установов.',last:'В проекте должен остаться хотя бы один установ.'
 }
};
const maxSetups=32,maxLength=120;
const nameKey=name=>name.trim().normalize('NFC').toLowerCase();
function occupied(items,name,except){
 return items.some(item=>item.id!==except&&nameKey(item.name)===nameKey(name));
}
function suggest(items,source,text){
 for(let i=1;i<=items.length+1;i++){
  const suffix=' · '+text.copy+(i===1?'':' '+i);
  const name=source?source.name.slice(0,maxLength-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd()+suffix:text.setup+' '+i;
  if(!occupied(items,name))return name;
 }
}
export function initConfigurationTree({getLanguage,onAction,onReadImport,onExternalReview,doc=document}){
 const make=(tag,cls,id)=>{const node=doc.createElement(tag);if(cls)node.className=cls;if(id)node.id=id;if(tag==='button')node.type='button';return node;};
 const label=(node,value)=>{node.title=value;node.setAttribute('aria-label',value);};
 const local=node=>{node.setAttribute('data-i18n-skip','');return node;};
 const root=doc.getElementById('configuration-tree'),list=doc.getElementById('configuration-list'),content=doc.getElementById('configuration-content');
 const header=local(make('div','configuration-heading')),heading=make('strong'),add=make('button','','configuration-new'),feedback=local(make('p','configuration-feedback'));
 const browse=make('button','','configuration-import'),file=make('input','','configuration-import-file');
 file.type='file';file.accept='.ofcam';file.hidden=true;browse.hidden=!onReadImport;
 add.textContent='+';header.append(heading,browse,file,add);feedback.hidden=true;feedback.setAttribute('role','alert');root.prepend(header,feedback);
 const menu=local(make('div','tree-context-menu','configuration-menu'));
 menu.hidden=true;menu.setAttribute('role','menu');
 const dialog=local(make('dialog','configuration-dialog','configuration-dialog')),form=make('form'),title=make('h2','','configuration-dialog-title');
 const warning=make('p','','configuration-warning'),field=make('label'),caption=make('span'),input=make('input','','configuration-name');
 const error=make('p','configuration-feedback','configuration-error'),actions=make('div','configuration-dialog-actions');
 const confirm=make('button','primary','configuration-confirm'),cancel=make('button','','configuration-cancel');
 input.maxLength=maxLength;input.autocomplete='off';input.setAttribute('aria-describedby',error.id);
 field.append(caption,input);error.setAttribute('role','alert');confirm.type='submit';actions.append(cancel,confirm);
 const choices=make('div','','configuration-import-list'),selectAll=make('label','configuration-import-all'),all=make('input','','configuration-import-all'),allLabel=make('span');
 all.type='checkbox';selectAll.append(all,allLabel);
 form.append(title,warning,field,selectAll,choices,error,actions);dialog.setAttribute('aria-labelledby',title.id);dialog.append(form);doc.body.append(menu,dialog);

 const rows=new Map();
 let state={items:[],activeId:null,busy:false},working=false,text=words.en,opened=null,prompt=null;
 const get=id=>state.items.find(item=>item.id===id);
 const busy=()=>working||state.busy;
 function blocked(action,id){
  if(busy()||!['new','import'].includes(action)&&!get(id))return true;
  if(action==='duplicateLinked'&&!get(id).canLink||action==='unlink'&&!get(id).linked)return true;
  const index=state.items.findIndex(item=>item.id===id);
  if(action==='delete')return state.items.length<=1;
  if(action==='up')return index<=0;
  if(action==='down')return index===state.items.length-1;
  return ['new','duplicate','emptyCopy','duplicateLinked','import'].includes(action)&&state.items.length>=maxSetups;
 }
 function focusRow(id){(rows.get(id)?.select??rows.get(state.activeId)?.select??add).focus({preventScroll:true});}
 function showError(err){
  feedback.textContent=translateText(err.message||String(err),getLanguage());feedback.hidden=false;
 }
 async function invoke(action,id,name,...args){
  if(blocked(action,id))return;
  working=true;feedback.hidden=true;render();
  try{await onAction(action,id,name,...args);}
  catch(err){showError(err);}
  finally{
   working=false;render();
   if(!doc.querySelector('dialog[open]')&&(!doc.activeElement||doc.activeElement===doc.body||root.contains(doc.activeElement)))
    focusRow(['up','down','rename'].includes(action)?id:state.activeId);
  }
 }
 function closeMenu(restore=false){
  if(!opened)return;
  const {anchor}=opened;opened=null;menu.hidden=true;anchor.setAttribute('aria-expanded','false');
  if(restore&&anchor.isConnected)anchor.focus({preventScroll:true});
 }
 function selectedIds(){
  return prompt.options.filter(({box})=>box.checked).map(({id})=>id);
 }
 function describeDialog(){
  const {action,id}=prompt,deleting=action==='delete',unlinking=action==='unlink',importing=action==='import';
  title.textContent=text[action];caption.textContent=text.name;field.hidden=input.disabled=deleting||unlinking||importing;
  const note=deleting?text.warning:unlinking?text.unlinkHint:importing?text.importHint:action==='duplicateLinked'?text.shareHint:'';
  warning.hidden=!note;
  if(note){
   warning.textContent=note.replace('{name}',()=>get(id).name);dialog.setAttribute('aria-describedby',warning.id);
  }else dialog.removeAttribute('aria-describedby');
  cancel.textContent=text.cancel;confirm.textContent=deleting?text.remove:unlinking?text.unlink:action==='rename'?text.save:text.create;
  confirm.classList.toggle('danger',deleting);confirm.disabled=blocked(action,id);
  choices.hidden=selectAll.hidden=!importing;
  if(importing){
   const n=selectedIds().length,tooMany=n+state.items.length>maxSetups;
   selectAll.hidden=prompt.options.length<2;allLabel.textContent=text.all;
   all.checked=n===prompt.options.length;all.indeterminate=n>0&&!all.checked;
   if(prompt.options.some(row=>row.peers.length))warning.textContent+=' '+text.importLinks;
   if(prompt.options.some(row=>row.solidcraft&&row.box.checked))warning.textContent+=' '+text.importPaused;
   for(const {count,label,peers,row} of prompt.options){
    const tag=peers.length?(text===words.fr?'CAO':'CAD')+' · ':'';
    label.textContent=tag+text.operations+' '+count;
    row.title=peers.length?text.linked+' · '+peers.join(', '):'';
   }
   error.hidden=!tooMany;error.textContent=tooMany?text.limit:'';
   confirm.textContent=text.importAction+' ('+n+')';confirm.disabled||=!n||tooMany;
  }
 }
 function ask(action,id,source){
  if(prompt||blocked(action,id))return;
  prompt={action,id};error.hidden=true;input.removeAttribute('aria-invalid');feedback.hidden=true;
  if(action==='import'){
   prompt.source=source;
   prompt.options=source.items.map(({id,name,count,cadLinks,state},index)=>{
    const groups=new Set(cadLinks?.map(link=>link.group));
    const peers=source.items.filter(i=>i.id!==id&&i.cadLinks?.some(l=>groups.has(l.group))).map(i=>i.name);
    const solidcraft=!!(state?.source?.solidcraft||state?.assembly?.sources.some(part=>part.source?.solidcraft));
    const row=make('label'),box=make('input'),title=make('span'),label=make('small');
    box.type='checkbox';box.checked=index===0;box.onchange=describeDialog;
    title.textContent=name;row.append(box,title,label);choices.append(row);
    return {id,box,count,label,peers,solidcraft,row};
   });
  }else if(!['delete','unlink'].includes(action))input.value=action==='rename'?get(id).name:suggest(state.items,get(id),text);
  describeDialog();dialog.showModal();
  if(action==='import')prompt.options[0].box.focus();
  else if(input.disabled)cancel.focus();else{input.focus();input.select();}
 }
 function closeDialog(restore=true){
  const target=prompt;prompt=null;dialog.close();choices.replaceChildren();
  if(restore&&target){
   if(target.action==='new')add.focus();
   else if(target.action==='import')browse.focus();
   else focusRow(target.id);
  }
 }
 cancel.onclick=()=>closeDialog();
 dialog.oncancel=event=>{event.preventDefault();closeDialog();};
 dialog.onkeydown=event=>event.stopPropagation();
 input.oninput=()=>{error.hidden=true;input.removeAttribute('aria-invalid');};
 form.onsubmit=event=>{
  event.preventDefault();
  if(!prompt)return;
  const {action,id}=prompt;
  if(blocked(action,id))return;
  if(action==='import'){
   const ids=selectedIds(),source=prompt.source;
   if(!ids.length||ids.length+state.items.length>maxSetups)return;
   closeDialog(false);void invoke(action,null,null,{source,ids});return;
  }
  const name=input.disabled?undefined:input.value.trim();
  if(name!==undefined){
   const invalid=!name||name.length>maxLength||/[\u0000-\u001f\u007f]/.test(name);
   if(invalid||occupied(state.items,name,action==='rename'?id:undefined)){
    error.textContent=invalid?text.invalid:text.exists;error.hidden=false;input.setAttribute('aria-invalid','true');input.focus();return;
   }
  }
  closeDialog(false);void invoke(action,id,name);
 };
 add.onclick=()=>ask('new',null);
 all.onchange=()=>{
  for(const {box} of prompt.options)box.checked=all.checked;
  describeDialog();
 };
 browse.onclick=()=>{if(!blocked('import'))file.click();};
 file.onchange=async()=>{
  const chosen=file.files?.[0],target=state.activeId;
  file.value='';
  if(!chosen||!onReadImport||blocked('import'))return;
  working=true;feedback.hidden=true;render();
  let source;
  try{source=await onReadImport(chosen);}
  catch(err){if(target===state.activeId)showError(err);}
  finally{working=false;render();}
  if(target===state.activeId&&source?.items?.length)ask('import',null,source);
 };

 function openMenu(id,event){
  event.preventDefault();
  if(busy()||!get(id))return;
  const {more}=rows.get(id),toggle=opened?.id===id;
  closeMenu();if(toggle)return;
  opened={id,anchor:more};more.setAttribute('aria-expanded','true');menu.replaceChildren();
  menu.setAttribute('aria-label',text.menu+' · '+get(id).name);
  for(const action of ['activate','rename','duplicate','emptyCopy','duplicateLinked','unlink','up','down','delete']){
   if(action==='activate'&&id===state.activeId)continue;
   if(action==='duplicateLinked'&&!get(id).canLink||action==='unlink'&&!get(id).linked)continue;
   const button=make('button');button.dataset.action=action;button.setAttribute('role','menuitem');
   button.textContent=text[action];button.disabled=blocked(action,id);
   if(button.disabled&&action==='delete')button.title=text.last;
   if(button.disabled&&['duplicate','emptyCopy','duplicateLinked'].includes(action))button.title=text.limit;
   button.onclick=()=>{
    closeMenu(true);
    if(['activate','up','down'].includes(action))void invoke(action,id);
    else ask(action,id);
   };
   menu.append(button);
  }
  menu.hidden=false;
  const view=doc.defaultView,box=more.getBoundingClientRect(),pointer=event.type==='contextmenu'&&(event.clientX||event.clientY);
  const x=pointer?event.clientX:box.left,y=pointer?event.clientY:box.bottom;
  menu.style.left=Math.max(4,Math.min(x,view.innerWidth-menu.offsetWidth-4))+'px';
  menu.style.top=Math.max(4,Math.min(y,view.innerHeight-menu.offsetHeight-4))+'px';
  menu.querySelector('button:not(:disabled)').focus({preventScroll:true});
 }
 menu.onkeydown=event=>{
  if(event.key==='Tab'){closeMenu(true);return;}
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeMenu(true);return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  const buttons=[...menu.querySelectorAll('button:not(:disabled)')],n=buttons.length;
  const index=event.key==='Home'?0:event.key==='End'?n-1:(buttons.indexOf(doc.activeElement)+(event.key==='ArrowDown'?1:-1)+n)%n;
  buttons[index].focus();
 };
 doc.addEventListener('pointerdown',event=>{if(opened&&!menu.contains(event.target)&&!opened.anchor.contains(event.target))closeMenu();});
 doc.addEventListener('scroll',event=>{if(!menu.contains(event.target))closeMenu();},true);
 doc.defaultView.addEventListener('resize',()=>closeMenu());doc.defaultView.addEventListener('blur',()=>closeMenu());
 function createRow(id){
  const row=local(make('div','configuration-row')),select=make('button','configuration-select'),mark=make('span','configuration-mark');
  const name=make('span','configuration-label'),count=make('span','configuration-count'),more=make('button','configuration-more');
  const link=make('span','configuration-link');
  row.dataset.configurationId=id;mark.setAttribute('aria-hidden','true');select.append(mark,name,link,count);
  more.textContent='⋯';more.setAttribute('aria-haspopup','menu');more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls',menu.id);
  row.append(select,more);
  select.onclick=()=>{
   if(state.activeId!==id){void invoke('activate',id);return;}
   content.hidden=!content.hidden;render();
  };
  more.onclick=event=>openMenu(id,event);row.oncontextmenu=event=>openMenu(id,event);
  row.onkeydown=event=>{
   const key=event.key;
   if(key==='ContextMenu'||key==='F10'&&event.shiftKey){event.stopPropagation();openMenu(id,event);return;}
   if(key==='F2'){event.preventDefault();event.stopPropagation();ask('rename',id);return;}
   if(!['ArrowUp','ArrowDown','Home','End'].includes(key))return;
   event.preventDefault();event.stopPropagation();
   const index=state.items.findIndex(item=>item.id===id),n=state.items.length;
   const next=key==='Home'?0:key==='End'?n-1:(index+(key==='ArrowDown'?1:-1)+n)%n;
   rows.get(state.items[next].id).select.focus();
  };
  const external=local(make('button','configuration-external'));
  external.onclick=event=>{
   if(!event.isTrusted||busy()||state.activeId!==id)return;
   const op=get(id)?.externalOperation;
   if(!op)return;
   feedback.hidden=true;
   if(!onExternalReview?.(op)){
    const note=getLanguage()==='pt'?'Instale e habilite o pacote verificado em Configurações → Plugins.':'Install and enable the verified package in Settings → Plugins.';
    feedback.textContent=op.calculation.packageId+' · '+op.calculation.version+' · '+note;feedback.hidden=false;
   }
  };
  return {row,select,name,count,more,mark,link,external};
 }
 function render(next=state){
  const activeChanged=state.activeId!==next.activeId,language=words[getLanguage()]??words.en;
  state=next;
  if(opened&&(busy()||!get(opened.id)||text!==language||activeChanged))closeMenu();
  text=language;heading.textContent=text.title;label(add,state.items.length>=maxSetups?text.limit:text.new);
  browse.textContent=text.importAction+'…';label(browse,state.items.length>=maxSetups?text.limit:text.import);
  browse.disabled=blocked('import');
  add.disabled=blocked('new');if(activeChanged){content.hidden=false;feedback.hidden=true;}
  if(prompt){
   if(activeChanged||!['new','import'].includes(prompt.action)&&!get(prompt.id))closeDialog(false);
   else describeDialog();
  }
  for(const [id,record] of rows)if(!get(id)){record.row.remove();record.external.remove();rows.delete(id);}
  let cursor=list.firstElementChild;
  function place(node){
   if(node!==cursor)list.insertBefore(node,cursor);
   cursor=node.nextElementSibling;
  }
  for(const item of state.items){
   const id=item.id,active=id===state.activeId;
   if(!rows.has(id))rows.set(id,createRow(id));
   const {row,select,name,mark,count,more,link,external}=rows.get(id);
   const n=Number(item.count)||0,stale=!!item.stale;
   row.dataset.active=String(active);row.dataset.stale=String(stale);
   select.disabled=more.disabled=!!busy();mark.textContent=active&&!content.hidden?'▾':'▸';
   name.textContent=item.name;count.textContent=(stale?'! ':'')+n;
   const shared=item.sharedWith?.length?text.linked+' · '+item.sharedWith.join(', '):text.linked;
   link.hidden=!item.linked;link.title=shared;link.textContent=text===words.fr?'CAO':'CAD';
   label(select,item.name+' · '+(active?text.active:text.activate)+(item.linked?' · '+shared:'')+' · '+text.operations+' '+n+(stale?' · '+text.stale:''));
   label(more,text.menu+' · '+item.name);
   place(row);
   if(item.externalOperation){
    const {packageId,version,operation,algorithm}=item.externalOperation.calculation;
    external.id=active?'external-review':'';
    external.textContent='🔒 '+packageId+' '+version+' · '+operation+' '+algorithm+
     (active?' · '+(getLanguage()==='pt'?'Revisar':'Review'):'');
    external.disabled=!active||busy();
    place(external);
   }else if(external===cursor){cursor=cursor.nextElementSibling;external.remove();}
   else external.remove();
   if(active){
    select.setAttribute('aria-current','true');select.setAttribute('aria-expanded',String(!content.hidden));select.setAttribute('aria-controls',content.id);
    place(content);
   }else for(const key of ['aria-current','aria-expanded','aria-controls'])select.removeAttribute(key);
  }
  if(activeChanged)rows.get(state.activeId)?.row.scrollIntoView?.({block:'nearest',inline:'nearest'});
 }
 return {render};
}
