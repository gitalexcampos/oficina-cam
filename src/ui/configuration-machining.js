import {setupWorkOffsets} from '../projects/project.js';
import {configurationWorkMessage} from '../projects/configuration-work.js';

const labels={
 pt:{
  rest:'O estoque inicia a simulação. Para cortar apenas as sobras, marque “Usar estoque das operações anteriores” no Desbaste 3D.',
  offset:'Origem de trabalho',stock:'Estoque inicial',fresh:'Bloco novo',unavailable:'Origem indisponível',
  stockHint:'Use o mesmo bloco, sem virá-lo nem reposicioná-lo. Calcule as operações da configuração de origem e execute-as antes desta etapa.',
  title:'Exportação conjunta',hint:'Marque pelo menos duas configurações. As operações selecionadas serão exportadas na ordem da árvore.',
  warning:'Confira os zeros na máquina. A cada M0, verifique a ferramenta, o Z e o caminho livre. Se não puder reposicionar com segurança na pausa, exporte arquivos separados.',
  pending:'Pendente',empty:'Sem operações',ready:'Pronta',preview:'Prévia conjunta',export:'Exportar em conjunto'
 },
 en:{
  rest:'Simulation starts with this stock. To cut only what remains, enable stock from previous operations in 3D Roughing.',
  offset:'Work offset',stock:'Starting stock',fresh:'New stock',unavailable:'Source unavailable',
  stockHint:'Use the same stock without flipping or repositioning it. Calculate the source setup’s operations and run them before this setup.',
  title:'Combined export',hint:'Choose at least two setups. Selected operations will be exported in tree order.',
  warning:'Verify the machine work offsets. At each M0, check the tool, Z and clear path. Export separate files if you cannot safely reposition during the pause.',
  pending:'Pending',empty:'No operations',ready:'Ready',preview:'Preview combined',export:'Export together'
 },
 es:{
  rest:'La simulación comienza con este material. Para cortar solo el sobrante, active el material de operaciones anteriores en Desbaste 3D.',
  offset:'Origen de trabajo',stock:'Material inicial',fresh:'Bloque nuevo',unavailable:'Origen no disponible',
  stockHint:'Utiliza el mismo bloque sin voltearlo ni reposicionarlo. Calcula las operaciones de la configuración de origen y ejecútalas antes de esta etapa.',
  title:'Exportación conjunta',hint:'Marca al menos dos configuraciones. Las operaciones seleccionadas se exportarán en el orden del árbol.',
  warning:'Verifica los ceros de la máquina. En cada M0, comprueba la herramienta, la Z y el paso libre. Si no puedes reposicionarla con seguridad durante la pausa, exporta archivos separados.',
  pending:'Pendiente',empty:'Sin operaciones',ready:'Lista',preview:'Vista previa conjunta',export:'Exportar juntas'
 },
 de:{
  rest:'Die Simulation startet mit diesem Rohteil. Für Restbearbeitung beim 3D-Schruppen das Rohteil aus vorherigen Vorgängen aktivieren.',
  offset:'Nullpunktverschiebung',stock:'Ausgangsmaterial',fresh:'Neues Rohteil',unavailable:'Quelle nicht verfügbar',
  stockHint:'Dasselbe Rohteil verwenden, ohne es zu wenden oder umzuspannen. Die Operationen der vorherigen Aufspannung zuerst berechnen und ausführen.',
  title:'Gemeinsamer Export',hint:'Mindestens zwei Aufspannungen auswählen. Die markierten Operationen werden in der Reihenfolge im Projektbaum exportiert.',
  warning:'Werkstücknullpunkte an der Maschine prüfen. Bei jedem M0-Halt Werkzeug, Z und freien Verfahrweg prüfen. Falls sich das Werkzeug im Halt nicht sicher positionieren lässt, getrennte Dateien exportieren.',
  pending:'Ausstehend',empty:'Keine Operationen',ready:'Bereit',preview:'Vorschau',export:'Gemeinsam exportieren'
 },
 it:{
  rest:'La simulazione parte da questo grezzo. Per asportare solo il residuo, attiva il grezzo delle operazioni precedenti in Sgrossatura 3D.',
  offset:'Origine di lavoro',stock:'Grezzo iniziale',fresh:'Nuovo grezzo',unavailable:'Origine non disponibile',
  stockHint:'Usa lo stesso grezzo senza capovolgerlo né riposizionarlo. Calcola le operazioni della configurazione di origine ed eseguile prima di questa fase.',
  title:'Esportazione combinata',hint:'Seleziona almeno due configurazioni. Le operazioni selezionate verranno esportate nell’ordine dell’albero.',
  warning:'Verifica gli zeri sulla macchina. A ogni M0 controlla utensile, Z e percorso libero. Se non puoi riposizionare l’utensile in sicurezza durante la pausa, esporta file separati.',
  pending:'In attesa',empty:'Nessuna operazione',ready:'Pronta',preview:'Anteprima combinata',export:'Esporta insieme'
 },
 fr:{
  rest:'La simulation démarre avec ce brut. Pour usiner seulement le résidu, activez le brut des opérations précédentes dans Ébauche 3D.',
  offset:'Origine de travail',stock:'Brut initial',fresh:'Nouveau brut',unavailable:'Source indisponible',
  stockHint:'Utilisez le même brut sans le retourner ni le déplacer. Calculez les opérations du montage source et exécutez-les avant cette étape.',
  title:'Export groupé',hint:'Cochez au moins deux montages. Les opérations sélectionnées seront exportées dans l’ordre de l’arborescence.',
  warning:'Vérifiez les origines sur la machine. À chaque M0, contrôlez l’outil, le Z et le dégagement. Si le repositionnement en pause est risqué, exportez des fichiers séparés.',
  pending:'En attente',empty:'Aucune opération',ready:'Prêt',preview:'Aperçu groupé',export:'Exporter ensemble'
 },
 tr:{
  rest:'Simülasyon bu ham parçayla başlar. Yalnızca kalan malzemeyi işlemek için 3B Kaba İşleme operasyonunda önceki operasyonlardan kalan malzemeyi kullanmayı etkinleştirin.',
  offset:'İş parçası sıfırı',stock:'Başlangıçtaki ham parça',fresh:'Yeni ham parça',unavailable:'Kaynak kullanılamıyor',
  stockHint:'Aynı ham parçayı çevirmeden veya yeniden konumlandırmadan kullanın. Kaynak kurulumdaki operasyonları hesaplayın ve bu kurulumdan önce çalıştırın.',
  title:'Birleşik dışa aktarma',hint:'En az iki kurulum seçin. Seçilen operasyonlar ağaçtaki sırayla dışa aktarılır.',
  warning:'Tezgâhtaki iş parçası sıfırlarını doğrulayın. Her M0 duruşunda takımı, Z konumunu ve yolun açık olduğunu kontrol edin. Duraklama sırasında güvenli konumlandırma yapamıyorsanız ayrı dosyalar halinde dışa aktarın.',
  pending:'Beklemede',empty:'Operasyon yok',ready:'Hazır',preview:'Birleşik önizleme',export:'Birlikte dışa aktar'
 },pl:{
  rest:'Symulacja zaczyna się od tego półfabrykatu. Aby obrabiać tylko pozostały materiał, włącz w Obróbce zgrubnej 3D materiał z poprzednich operacji.',
  offset:'Baza przedmiotu',stock:'Półfabrykat początkowy',fresh:'Nowy półfabrykat',unavailable:'Źródło niedostępne',
  stockHint:'Użyj tego samego półfabrykatu bez obracania i zmiany położenia. Oblicz operacje konfiguracji źródłowej i wykonaj je przed tą konfiguracją.',
  title:'Eksport łączony',hint:'Wybierz co najmniej dwie konfiguracje. Wybrane operacje zostaną wyeksportowane w kolejności z drzewa.',
  warning:'Sprawdź bazy przedmiotu na maszynie. Przy każdym M0 sprawdź narzędzie, Z i wolną drogę. Jeśli nie możesz bezpiecznie zmienić położenia podczas postoju, wyeksportuj osobne pliki.',
  pending:'Oczekuje',empty:'Brak operacji',ready:'Gotowe',preview:'Podgląd łączony',export:'Eksportuj razem'
 },
 ru:{
  rest:'Моделирование начинается с этой заготовки. Чтобы снять только остаток, включите учёт предыдущих операций при черновой 3D-обработке.',
  offset:'Рабочая система координат',stock:'Исходная заготовка',fresh:'Новая заготовка',unavailable:'Источник недоступен',
  stockHint:'Используйте ту же заготовку, не переворачивая и не перемещая её. Сначала рассчитайте и выполните операции исходного установа.',
  title:'Совместный экспорт',hint:'Выберите не менее двух установов. Отмеченные операции будут экспортированы в порядке дерева проекта.',
  warning:'Проверьте рабочие нули на станке. При каждом останове M0 проверьте инструмент, Z и свободу перемещения. Если при останове нельзя безопасно переместить инструмент, экспортируйте отдельные файлы.',
  pending:'Ожидание',empty:'Нет операций',ready:'Готов',preview:'Общий просмотр',export:'Экспортировать вместе'
 }
};

// These controls belong to the setup, never to the operation draft. The
// selection of setups to export is temporary and scoped to the project tab.
export function initConfigurationMachining({doc=document,getLanguage,onChange,onOutput}){
 const make=(tag,id)=>{
  const node=doc.createElement(tag);
  if(id)node.id='configuration-'+id;
  if(tag==='button')node.type='button';
  return node;
 };
 const note=id=>{
  const node=make('p',id);
  node.setAttribute('role','alert');node.className='configuration-feedback';node.hidden=true;
  return node;
 };
 const option=(value,text)=>{
  const node=make('option');node.value=value;node.textContent=text;
  return node;
 };
 const field=id=>{
  const label=make('label'),title=make('span'),input=make('select',id);
  label.append(title,input);panel.append(label);return {title,input};
 };
 const panel=make('div','machining'),origin=doc.querySelector('.origin-section');
 panel.setAttribute('data-i18n-skip','');
 const offset=field('work-offset'),stock=field('stock-from');
 const stockHint=make('p','stock-hint'),error=note('machining-error'),offsetWarning=note('offset-warning');
 offset.input.setAttribute('aria-describedby',offsetWarning.id);
 stock.input.setAttribute('aria-describedby',stockHint.id);
 panel.append(offsetWarning,stockHint,error);
 const headingOrigin=origin.querySelector('h2');
 if(headingOrigin)headingOrigin.after(panel);else origin.prepend(panel);

 const group=make('details','combined'),heading=make('summary'),title=make('span'),count=make('small');
 const list=make('div','output-list'),hint=make('p','output-hint'),warning=make('p','output-warning');
 const actions=make('div','output-actions'),feedback=note('output-error');
 const preview=make('button','preview-all'),save=make('button','export-all');
 group.setAttribute('data-i18n-skip','');heading.append(title,count);
 list.setAttribute('role','group');list.setAttribute('aria-describedby',hint.id);
 save.setAttribute('aria-describedby',warning.id);preview.setAttribute('aria-describedby',warning.id);
 actions.append(preview,save);group.append(heading,hint,list,warning,actions,feedback);
 const stockNotice=make('p','output-stock');
 stockNotice.setAttribute('data-i18n-skip','');stockNotice.className='hint';
 doc.querySelector('.export-panel').prepend(stockNotice);
 doc.querySelector('.export-panel').append(group);

 const rows=new Map();
 let state={items:[]},sending=false,sourceList='',offsetList='',text=labels.en;
 const chosen=()=>state.items.filter(item=>rows.get(item.id)?.box.checked);
 const offsetOf=item=>item.workOffset??'G54';
 const compatible=item=>setupWorkOffsets(state.postProcessor).includes(offsetOf(item));
 const offsetMessage=()=>configurationWorkMessage({code:'incompatibleOffset'},getLanguage());
 const selectable=item=>!item.rotary&&item.ready&&item.count>0&&compatible(item);
 function updateButtons(){
  const selected=chosen();
  count.textContent=String(selected.length);
  preview.disabled=save.disabled=!!(sending||group.hidden||state.busy||selected.length<2||!selected.every(selectable));
 }
 function addRow(item){
  const row=make('label'),box=make('input'),name=make('span'),code=make('b'),status=make('small');
  box.type='checkbox';box.value=item.id;box.autocomplete='off';
  box.onchange=()=>{feedback.hidden=true;updateButtons();};
  row.append(box,name,code,status);
  const entry={row,box,name,code,status};
  rows.set(item.id,entry);return entry;
 }
 function renderRows(){
  const active=new Set(state.items.map(item=>item.id));
  for(const [id,{row}] of rows)if(!active.has(id)){row.remove();rows.delete(id);}
  // Keep the selected and focused elements in place during status refreshes.
  let cursor=list.firstElementChild;
  for(const item of state.items){
   const {row,box,name,code,status}=rows.get(item.id)??addRow(item);
   if(row!==cursor)list.insertBefore(row,cursor);
   cursor=row.nextElementSibling;
   row.hidden=!!item.rotary;
   if(row.hidden)box.checked=false;
   name.textContent=item.name;name.title=item.name;code.textContent=offsetOf(item);
   row.dataset.ready=String(!!selectable(item));
   status.textContent=!compatible(item)?offsetMessage():!item.count?text.empty:item.ready?text.ready:text.pending;
   // Do not silently drop an already checked setup if its paths go stale.
   box.disabled=!!(sending||state.busy||!box.checked&&!selectable(item));
  }
  updateButtons();
 }
 function showOffsets(){
  const setups=new Map(state.items.map(item=>[item.id,item]));
  for(const row of doc.querySelectorAll('#configuration-list .configuration-row')){
   const item=setups.get(row.dataset.configurationId),button=row.querySelector('.configuration-select');
   if(!item||!button)continue;
   let badge=button.querySelector('.configuration-wcs');
   if(!badge){
    badge=make('span');badge.className='configuration-wcs';badge.id='configuration-wcs-'+item.id;
    button.insertBefore(badge,button.querySelector('.configuration-count'));
    button.setAttribute('aria-describedby',badge.id);
   }
   badge.hidden=!!item.rotary;
   badge.textContent=badge.hidden?'':offsetOf(item);
  }
 }
 function showOrigin(){
  const index=state.items.findIndex(i=>i.id===state.activeId),setup=state.items[index];
  panel.hidden=!setup||!!setup.rotary;
  stockNotice.hidden=panel.hidden||!setup?.stockFrom;
  if(panel.hidden)return;
  offset.title.textContent=text.offset;stock.title.textContent=text.stock;
  const codes=setupWorkOffsets(state.postProcessor),current=offsetOf(setup);
  const unsupported=!codes.includes(current);
  // Preserve an incompatible WCS across a post change. Never let the select
  // implicitly fall back to its first item (G54) on the next stock edit.
  const offsets=codes.join(',')+(unsupported?','+current:'');
  if(offsetList!==offsets){
   const choices=codes.map(code=>option(code,code));
   if(unsupported){
    const previous=option(current,current);
    previous.disabled=true;choices.push(previous);
   }
   offset.input.replaceChildren(...choices);offsetList=offsets;
  }
  offset.input.value=current;
  offsetWarning.hidden=!unsupported;
  offsetWarning.textContent=unsupported?current+' · '+offsetMessage():'';
  const choices=state.items.slice(0,index).filter(i=>!i.rotary).map(i=>[i.id,i.name+' · '+offsetOf(i)]);
  const missing=!!setup.stockFrom&&!choices.some(([id])=>id===setup.stockFrom);
  if(missing)choices.push([setup.stockFrom,text.unavailable]);
  const signature=JSON.stringify([text.fresh,choices]);
  if(signature!==sourceList){
   stock.input.replaceChildren(option('',text.fresh),...choices.map(([id,name])=>option(id,name)));
   sourceList=signature;
  }
  stock.input.value=setup.stockFrom??'';
  offset.input.disabled=!!(state.busy||sending);
  stock.input.disabled=!!(state.busy||sending||!choices.length);
  stockHint.hidden=!setup.stockFrom;
  stockHint.textContent=missing?text.unavailable:text.stockHint+' '+text.rest;
  stockNotice.textContent=stockNotice.hidden?'':text.stock+' · '+choices.find(([id])=>id===setup.stockFrom)?.[1]+'. '+text.stockHint;
 }
 function render(next=state){
  const language=labels[getLanguage()]??labels.en;
  if(next.projectId!==state.projectId||!next.items.some(i=>rows.has(i.id))){
   group.open=false;rows.clear();list.replaceChildren();
  }
  if(next.activeId!==state.activeId||next.projectId!==state.projectId||text!==language)error.hidden=feedback.hidden=true;
  state=next;text=language;
  showOrigin();showOffsets();
  group.hidden=panel.hidden||state.singleSetup===true||state.items.filter(i=>!i.rotary).length<2;
  title.textContent=text.title;hint.textContent=text.hint;warning.textContent=text.warning;
  list.setAttribute('aria-label',text.title);
  preview.textContent=text.preview;save.textContent=text.export;
  renderRows();
 }
 function change(){
  if(sending||panel.hidden||state.busy)return;
  error.hidden=true;
  try{
   if(onChange({workOffset:offset.input.value,stockFrom:stock.input.value||null})===false)showOrigin();
  }catch(e){showOrigin();error.textContent=e.message??String(e);error.hidden=false;}
 }
 async function output(isPreview){
  if(preview.disabled||save.disabled||sending)return;
  const ids=chosen().map(i=>i.id),project=state.projectId,active=state.activeId;
  sending=true;feedback.hidden=true;render();
  try{await onOutput(ids,isPreview);}
  catch(e){if(project===state.projectId&&active===state.activeId){feedback.textContent=e.message??String(e);feedback.hidden=false;}}
  finally{sending=false;render();}
 }
 offset.input.onchange=stock.input.onchange=change;
 preview.onclick=()=>output(true);save.onclick=()=>output(false);
 return {render};
}
