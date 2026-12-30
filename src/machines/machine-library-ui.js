import {machineModelSection} from './machine-model-ui.js';
import {writeLocalModel} from './machine-model-store.js';
import {modelCaption} from './machine-model-labels.js';
import {translateText} from '../i18n/i18n.js';
import {appStorage,getDesktop,saveDownload} from '../desktop/desktop.js';
import {defaultMachineProfile,validateMachineProfile,machineHolderKey,tappingMachineKey,isBuiltInMachineName} from './machine-profile.js';
import {MACHINE_LIBRARY_KEY,readMachineLibrary,seedDefaultMachines,saveLibraryMachine,deleteLibraryMachine,serializeMachineLibrary,importMachineLibrary} from './machine-library.js';

function machineRetractFields(){
 const toggle=key=>'<label style="display:flex;align-items:center;gap:7px"><input id="machine-'+key+'" type="checkbox" style="width:auto;margin:0"><span id="machine-'+key+'-label"></span></label>';
 const field=(key,label,required=true)=>'<label>'+label+'<input id="machine-retract-'+key+'" type="number" step="0.001" min="-1000000" max="1000000"'+(required?' required':'')+'></label>';
 const limits=axis=>field('min'+axis,axis+' min · mm')+field('max'+axis,axis+' max · mm');
 return '<div data-i18n-skip>'+toggle('retract')+
  '<fieldset class="machine-advanced" id="machine-retract-fields" hidden disabled>'+
  '<p class="hint" id="machine-retract-help"></p><div class="field-grid">'+limits('Z')+
  field('parkZ','G53 Z · mm',false)+field('storedZ','G28 Z · mm',false)+'</div>'+
  '<p class="hint" id="machine-retract-stored"></p>'+toggle('retract-xy')+
  '<fieldset class="machine-advanced" id="machine-retract-xy-fields" hidden disabled>'+
  '<div class="field-grid">'+limits('X')+limits('Y')+field('x','G53 X · mm')+field('y','G53 Y · mm')+'</div>'+
  '</fieldset></fieldset></div>';
}
function machineRetractUI(find,text){
 const enabled=find('retract'),xy=find('retract-xy'),panel=find('retract-fields'),xyPanel=find('retract-xy-fields');
 const zFields=['minZ','maxZ','parkZ','storedZ'],xyFields=['minX','maxX','minY','maxY','x','y'];
 function display(){
  panel.hidden=panel.disabled=!enabled.checked;
  xyPanel.hidden=xyPanel.disabled=!enabled.checked||!xy.checked;
 }
 enabled.onchange=xy.onchange=display;
 function fill(reference){
  enabled.checked=!!reference;xy.checked=!!reference?.parkXY;
  for(const key of zFields)find('retract-'+key).value=reference?.[key]??'';
  for(const key of xyFields)find('retract-'+key).value=reference?.parkXY?.[key]??'';
  display();
 }
 function read(){
  if(!enabled.checked)return;
  function values(keys){
   const result={};
   for(const key of keys){
    const input=find('retract-'+key);
    if(input.validity?.badInput)result[key]=NaN;
    else if(input.value.trim()!=='')result[key]=Number(input.value);
   }
   return result;
  }
  const reference=values(zFields);
  if(xy.checked)reference.parkXY=values(xyFields);
  return reference;
 }
 function language(){
  find('retract-label').textContent=text([
   'Referências de retração e estacionamento','Retract and parking references','Referencias de retirada y estacionamiento',
   'Referenzen für Rückzug und Parken','Riferimenti di retrazione e parcheggio','Références de retrait et de stationnement','Координаты отвода и парковки',
 "Geri çekme ve park referansları","Odniesienia wycofania i parkowania",'提刀與停靠參考位置']);
  find('retract-help').textContent=text([
   'Use coordenadas de máquina em mm, com até 3 casas decimais. Informe os limites de curso e pelo menos um destino Z. Deixe em branco o destino desconhecido.',
   'Use machine coordinates in mm, up to 3 decimal places. Enter travel limits and at least one Z target. Leave an unknown target blank.',
   'Use coordenadas de máquina en mm, hasta 3 decimales. Indique los límites de recorrido y al menos un destino Z. Deje en blanco el destino desconocido.',
   'Maschinenkoordinaten in mm mit bis zu 3 Nachkommastellen. Verfahrgrenzen und mindestens ein Z-Ziel angeben. Unbekannte Ziele frei lassen.',
   'Usare coordinate macchina in mm, fino a 3 decimali. Inserire i limiti di corsa e almeno una destinazione Z. Lasciare vuota la destinazione sconosciuta.',
   'Utilisez les coordonnées machine en mm, avec 3 décimales maximum. Saisissez les limites de course et au moins une cible Z. Laissez vide toute cible inconnue.',
   'Укажите машинные координаты в мм с точностью до 3 знаков после запятой. Введите пределы хода и хотя бы одну цель Z. Неизвестную цель оставьте пустой.',
 "Tezgâh koordinatlarını mm cinsinden, en fazla 3 ondalık basamakla girin. Hareket sınırlarını ve en az bir Z hedefini belirtin. Bilinmeyen hedefleri boş bırakın.","Używaj współrzędnych maszyny w mm, z dokładnością do 3 miejsc po przecinku. Podaj granice przejazdu i co najmniej jeden cel Z. Nieznany cel pozostaw pusty.",'請使用機械座標（mm），最多 3 位小數。請輸入行程限制及至少一個 Z 目標位置。未知的目標位置請留空。']);
  find('retract-stored').textContent=text([
   'G53 comanda o movimento até o destino cadastrado. Para G28, a cópia do Z salvo na CNC é opcional e serve apenas para verificações. O cadastro não altera o controlador.',
   'G53 commands a move to the saved target. For G28, copying the Z value stored on the CNC is optional and only used for checks. These settings never change the controller.',
   'G53 ordena el movimiento al destino guardado. Para G28, la copia del valor Z guardado en el CNC es opcional y solo sirve para comprobaciones. Estos ajustes no modifican el controlador.',
   'G53 fährt das eingetragene Ziel an. Für G28 dient die optionale Kopie des in der CNC gespeicherten Z-Werts nur zur Prüfung. Diese Angaben ändern die Steuerung nicht.',
   'G53 comanda lo spostamento alla destinazione salvata. Per G28, la copia della Z memorizzata nel CNC è facoltativa e serve solo per le verifiche. Queste impostazioni non modificano il controllo.',
   'G53 commande le déplacement vers la cible enregistrée. Pour G28, la copie du Z mémorisé dans la commande numérique est facultative et sert uniquement aux vérifications. Ces réglages ne modifient pas la commande.',
   'G53 задаёт перемещение в указанную точку. Для G28 копировать значение Z из ЧПУ необязательно. Копия нужна только для проверок. Эти настройки не меняют параметры контроллера.',
 "G53, kayıtlı hedefe hareket komutu verir. G28 için CNC’de kayıtlı Z değerini buraya kopyalamak isteğe bağlıdır ve yalnızca kontrollerde kullanılır. Bu ayarlar kontrol ünitesini değiştirmez.","G53 nakazuje ruch do zapisanego celu. Dla G28 kopia Z zapisanego w CNC jest opcjonalna i służy tylko do kontroli. Wpis nie zmienia sterownika.",'G53 會移動到儲存的目標位置。使用 G28 時，複製 CNC 中儲存的 Z 值為選用，僅用於檢查。這些設定絕不會變更控制器。']);
  find('retract-xy-label').textContent=text([
   'Estacionamento XY após G53 Z','XY parking after G53 Z','Estacionamiento XY tras G53 Z',
   'XY-Parkposition nach G53 Z','Parcheggio XY dopo G53 Z','Stationnement XY après G53 Z','Парковка XY после G53 Z',
 "G53 Z sonrasında XY park konumu","Parkowanie XY po G53 Z",'G53 Z 之後的 XY 停靠位置']);
 }
 return {fill,read,language};
}
export function initMachineLibraryUI({getCurrent,onApply,onChanged=()=>{},isBusy=()=>false,storage=appStorage,loadRotary,getLanguage}){
 const root=document.createElement('section');root.className='machine-library';
 const numberField=(key,label,min,max,required=true)=>'<label>'+label+'<input id="machine-'+key+'" type="number" min="'+min+'" max="'+max+'" step="any"'+(required?' required':'')+'></label>';
 const tappingCheck=(key,label)=>'<label style="display:flex;align-items:start;gap:7px"><input id="machine-tapping-'+key+'" type="checkbox" style="width:auto;margin:2px 0 0"><span>'+label+'</span></label>';
 const tappingFields=`
 <label style="display:flex;align-items:center;gap:7px"><input id="machine-tapping" type="checkbox" style="width:auto;margin:0"><span>Rosqueamento sincronizado com macho</span></label>
 <fieldset id="machine-tapping-fields" class="machine-advanced" hidden disabled>
  <label>Controladora de rosqueamento<select id="machine-tapping-controller"><option value="linuxcnc">LinuxCNC · G33.1</option></select></label>
  ${tappingCheck('synchronized','G33.1 sincronizado e sinal de rotação atingida verificados')}
  ${tappingCheck('positionFeedback','Realimentação de posição e pulso de índice do spindle verificados')}
  ${tappingCheck('reversible','Inversão do spindle verificada nos dois sentidos')}
  <div class="field-grid">${numberField('tapping-minRPM','RPM mínima do macho',1,1000000)}${numberField('tapping-maxRPM','RPM máxima do macho',1,1000000)}</div>
  ${numberField('tapping-overrun','Sobrecurso de inversão · mm',.001,10000)}
  <p class="hint">Informe o maior deslocamento extra em Z nas duas inversões. Confirme esse limite para o passo e a rotação utilizados.</p>
 </fieldset>`;
 root.innerHTML='<h2>Máquina</h2><p id="machine-current" class="hint" data-i18n-prefix="No projeto:"></p><label>Escolher da biblioteca<select id="machine-list"></select></label><div class="machine-actions"><button id="machine-new" type="button">+ Nova máquina</button><button id="machine-project" type="button">Dados do projeto</button></div><form id="machine-form"><label>Nome<input id="machine-name" maxlength="80" required></label><div class="field-grid">'+numberField('maxFeed','Velocidade máxima · mm/min',.001,1000000)+numberField('acceleration','Aceleração · mm/s²',.001,100000)+'</div><h3>Porta-ferramenta</h3><div class="field-grid">'+numberField('holderDiameter','Ø porta-ferramenta · mm',.001,2000,false)+numberField('holderLength','Comprimento do porta-ferramenta · mm',.001,2000,false)+'</div><p class="hint">Em branco: geometria desconhecida.</p><label data-i18n-skip style="display:flex;align-items:center;gap:7px"><input id="machine-rotary" type="checkbox" style="width:auto;margin:0"><span id="machine-rotary-label"></span></label><fieldset id="machine-rotary-fields" hidden disabled data-i18n-skip></fieldset>'+tappingFields+machineRetractFields()+'<details class="machine-advanced"><summary>Parâmetros avançados</summary><div class="field-grid">'+numberField('rapidFeed','Avanço rápido · mm/min',.001,1000000)+numberField('junctionDeviation','Desvio nos cantos · mm',0,100)+numberField('toolChangeSeconds','Troca manual estimada · s',0,86400)+'</div><p class="hint">O desvio serve à estimativa. Não configura o G64/CV do Mach3. Troca em 0 s não acrescenta tempo manual.</p><h3>Limites por eixo</h3><p class="hint">Em branco: herda o valor geral.</p><div class="machine-axes">'+['x','y','z'].map(axis=>'<fieldset><legend>'+axis.toUpperCase()+'</legend><label>Velocidade · mm/min<input id="machine-'+axis+'-maxFeed" type="number" min="0.001" max="1000000" step="any" placeholder="Geral"></label><label>Aceleração · mm/s²<input id="machine-'+axis+'-acceleration" type="number" min="0.001" max="100000" step="any" placeholder="Geral"></label></fieldset>').join('')+'</div></details><div class="machine-actions"><button id="machine-apply" type="submit">Aplicar ao projeto</button><button id="machine-save" type="button">Salvar na biblioteca</button><button id="machine-delete" type="button">Excluir</button></div></form><div id="machine-delete-confirm" class="machine-delete-confirm" hidden><p id="machine-delete-text"></p><button id="machine-delete-yes" type="button">Excluir da biblioteca</button><button id="machine-delete-no" type="button">Cancelar</button></div><p id="machine-message" role="status" aria-live="polite"></p><div class="machine-actions"><button id="machine-export" type="button">Exportar biblioteca</button><label class="machine-import">Importar biblioteca<input id="machine-import" type="file" accept=".json,application/json"></label></div><p class="hint">O projeto guarda uma cópia da máquina. Alterar a biblioteca não modifica outros projetos nem o G-code.</p>';
 const find=id=>root.querySelector('#machine-'+id),fields=['name','maxFeed','acceleration','rapidFeed','junctionDeviation','toolChangeSeconds','holderDiameter','holderLength'];let records=[],original=null;
 const store=()=>typeof storage==='function'?storage():storage;
 const registered=id=>records.some(record=>record.id===id)?id:'';
 const modelUI=machineModelSection({root,current:()=>registered(original?.id),language:()=>getLanguage?.()??'en',
  profile:()=>original,
  async install(profile,record){
   const current=readMachineLibrary(store());
   const prior=current.find(p=>p.id===profile.id);
   if(prior&&!same(prior,profile))throw Error('conflict');
   if(!prior)serializeMachineLibrary([...current,profile]);
   await writeLocalModel(profile.id,record,null,record.revision);
   try{
    const live=readMachineLibrary(store());
    if(JSON.stringify(live)!==JSON.stringify(current))throw Error('conflict');
    if(!prior)importMachineLibrary(store(),serializeMachineLibrary([profile]));
    await getDesktop()?.flush();
   }catch(error){
    await writeLocalModel(profile.id,null,record.revision);
    throw error;
   }
   refresh();
   fill(profile,profile);
   message('Confira os dados e aplique ao projeto.');
   onChanged();
  },
  flush:()=>getDesktop()?.flush(),exists:id=>readMachineLibrary(store()).some(record=>record.id===id)});
 const message=(text,error=false)=>{find('message').textContent=text;find('message').dataset.kind=error?'error':'info';};
 const same=(a,b)=>{const {id:ai,...aa}=validateMachineProfile(a),{id:bi,...bb}=validateMachineProfile(b);for(const value of [aa,bb]){const diameter=value.holderDiameter??null,length=value.holderLength??null;delete value.holderDiameter;delete value.holderLength;value.holderDiameter=diameter;value.holderLength=length;}return JSON.stringify(aa)===JSON.stringify(bb);};
 const action=async fn=>{try{await fn();}catch(error){if(error.name!=='AbortError')message(error.message,true);}};
 function currentLabel(){const machine=getCurrent(),label=find('current');if(isBuiltInMachineName(machine))delete label.dataset.i18nPrefix;else label.dataset.i18nPrefix='No projeto:';label.textContent='No projeto: '+machine.name;}
 function render(){find('list').replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Configuração do projeto / nova máquina';find('list').append(placeholder);for(const record of records){const option=document.createElement('option');option.value=record.id;option.textContent=record.name;if(isBuiltInMachineName(record))option.setAttribute('data-i18n-authored','');find('list').append(option);}find('list').value=records.some(value=>value.id===original?.id)?original.id:'';find('delete').disabled=!original;currentLabel();void modelUI?.refresh();}
 function refresh(){records=readMachineLibrary(store());render();}
 const tapping=find('tapping'),tapPanel=find('tapping-fields');
 const tapChecks=['synchronized','positionFeedback','reversible'],tapLimits=['minRPM','maxRPM','overrun'];
 function showTapping(){
  tapPanel.hidden=tapPanel.disabled=!tapping.checked;
  if(!tapping.checked)for(const key of tapChecks)find('tapping-'+key).checked=false;
 }
 tapping.onchange=showTapping;
 function fillTapping(t){
  tapping.checked=!!t;
  find('tapping-controller').value=t?.controller??'linuxcnc';
  for(const key of tapChecks)find('tapping-'+key).checked=t?.[key]===true;
  for(const key of tapLimits)find('tapping-'+key).value=t?.[key]??'';
  showTapping();
 }
 function readTapping(){
  const value={controller:find('tapping-controller').value};
  for(const key of tapChecks)value[key]=find('tapping-'+key).checked;
  for(const key of tapLimits)value[key]=Number(find('tapping-'+key).value);
  return value;
 }
 // Load the hardware editor only on explicit selection or with a saved A profile.
 const axis=find('rotary'),panel=find('rotary-fields');
 let editor,draftA,observer,loading=false;
 const text=list=>list[['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'].indexOf(getLanguage?.())]??list[1];
 const retract=machineRetractUI(find,text);
 const unavailable=()=>text(['Desmarque e marque o quarto eixo para carregar o cadastro novamente.','Turn the fourth axis off and on to reload the editor.','Desactive y active el cuarto eje para volver a cargar el editor.','Die vierte Achse aus- und einschalten, um den Editor erneut zu laden.','Disattivare e riattivare il quarto asse per ricaricare l’editor.','Désactivez puis réactivez le quatrième axe pour recharger l’éditeur.','Отключите и снова включите четвёртую ось, чтобы загрузить редактор.','Düzenleyiciyi yeniden yüklemek için dördüncü ekseni kapatıp açın.','Odznacz i zaznacz czwartą oś, aby ponownie wczytać wpis.','請關閉再開啟第四軸，以重新載入編輯器。']);
 let factoryName=null;
 function displayName(machine){return isBuiltInMachineName(machine)?translateText(machine.name,getLanguage?.()??'pt'):machine.name;}
 function language(){
  if(factoryName&&find('name').value===factoryName.shown){
   factoryName.shown=displayName(factoryName);
   find('name').value=factoryName.shown;
  }
  retract.language();modelUI?.language();
  find('rotary-label').textContent=text(['Quarto eixo rotativo','Rotary fourth axis','Cuarto eje rotativo','Vierte Drehachse','Quarto asse rotativo','Quatrième axe rotatif','Четвёртая поворотная ось','Dördüncü döner eksen','Czwarta oś obrotowa','旋轉第四軸'])+' · A / B';
  editor?.language();
 }
 function cancelObservation(){
  observer?.disconnect();observer=null;
 }
 async function toggleAxis(){
  cancelObservation();
  panel.hidden=panel.disabled=!axis.checked;
  if(!axis.checked||editor||loading)return;
  loading=true;panel.textContent='…';
  try{
   const kit=await loadRotary();
   editor=kit.installRotaryMachine(panel,getLanguage);
   editor.fill(draftA);
  }catch{
   editor=null;panel.textContent=unavailable();
  }finally{loading=false;}
 }
 axis.onchange=toggleAxis;
 language();
 let editingMachine=false;
 function fill(value,record=null){
  editingMachine=false;
  cancelObservation();
  fillTapping(value.tapping);
  retract.fill(value.retractReference);
  draftA=value.rotaryA;axis.checked=!!draftA;
  // Restoring XYZ with an A-capable machine does not open the hardware
  // editor. Keep its validated snapshot until the user visits the form.
  if(draftA&&!editor&&!loading&&globalThis.IntersectionObserver){
   panel.hidden=panel.disabled=true;
   observer=new IntersectionObserver((entries,source)=>{
    if(source===observer&&entries.some(entry=>entry.isIntersecting))void toggleAxis();
   });
   observer.observe(axis);
  }else{editor?.fill(draftA);void toggleAxis();}
  original=record?structuredClone(record):null;
  // Localize only untouched factory labels. Editing a limit must not rename the machine.
  factoryName=isBuiltInMachineName(value)?{name:value.name,shown:displayName(value)}:null;
  find('name').value=factoryName?.shown??value.name;
  for(const key of fields.slice(1))find(key).value=value[key]??'';
  for(const axis of ['x','y','z'])for(const key of ['maxFeed','acceleration'])find(axis+'-'+key).value=value.axes?.[axis]?.[key]??'';find('delete-confirm').hidden=true;render();}
 function resetToProject(){const value=validateMachineProfile(getCurrent()),match=records.find(record=>record.id===value.id&&same(record,value))??records.find(record=>same(record,value));fill(value,match??null);message('');}
 function readForm(){const input={...(original?.id?{id:original.id}:{}),name:factoryName&&find('name').value===factoryName.shown?factoryName.name:find('name').value.trim()};for(const key of fields.slice(1))input[key]=find(key).value.trim()===''?null:Number(find(key).value);for(const axis of ['x','y','z'])for(const key of ['maxFeed','acceleration'])if(find(axis+'-'+key).value.trim()!==''){input.axes??={};input.axes[axis]??={};input.axes[axis][key]=Number(find(axis+'-'+key).value);}if(axis.checked){
   if(!editor&&!observer)throw Error(loading?'…':unavailable());
   input.rotaryA=editor?editor.read():draftA;
  }
  if(tapping.checked)input.tapping=readTapping();
  const reference=retract.read();
  if(reference)input.retractReference=reference;
  return validateMachineProfile(input);
 }
 find('list').onchange=()=>{const record=records.find(value=>value.id===find('list').value);if(record){fill(record,record);message('Confira os dados e aplique ao projeto.');}else resetToProject();};
 find('new').onclick=()=>{fill({...defaultMachineProfile(),name:''});message('Preencha o nome e os limites da máquina.');};
 find('project').onclick=()=>action(()=>{refresh();resetToProject();});
 find('form').oninput=event=>{if(event?.target?.id==='mm-import')return;
  editingMachine=true;
  if(event?.target===find('name'))factoryName=null;find('delete-confirm').hidden=true;message('Dados em edição. Aplique ao projeto ou salve na biblioteca.');};
 find('form').onsubmit=event=>{event.preventDefault();void action(async()=>{if(isBusy())throw Error('Aguarde a operação de arquivo em andamento.');const value=readForm(),holderChanged=machineHolderKey(value)!==machineHolderKey(getCurrent());const changedA=JSON.stringify(value.rotaryA)!==JSON.stringify(getCurrent().rotaryA);
  const changedTapping=tappingMachineKey(value)!==tappingMachineKey(getCurrent());
  const changedReference=JSON.stringify(value.retractReference)!==JSON.stringify(getCurrent().retractReference);
  await onApply(structuredClone(value));
  editingMachine=false;
  currentLabel();
  if(changedReference&&!changedA&&!holderChanged&&!changedTapping){
   message(text(['Máquina aplicada. Confira a retração antes de exportar.','Machine applied. Check the retract method before exporting.',
    'Máquina aplicada. Revise la retirada antes de exportar.','Maschine übernommen. Rückzug vor dem Export prüfen.',
    'Macchina applicata. Controllare la retrazione prima di esportare.','Machine appliquée. Vérifiez le retrait avant d’exporter.',
    'Станок выбран. Проверьте способ отвода перед экспортом.',
 "Tezgâh uygulandı. Dışa aktarmadan önce geri çekme yöntemini kontrol edin.","Zastosowano maszynę. Sprawdź wycofanie przed eksportem.",'已套用機台。匯出前請檢查提刀方式。']));
   return;
  }
  message(changedA?text(['Máquina aplicada. Confira o quarto eixo e recalcule os percursos.','Machine applied. Check the fourth axis and recalculate toolpaths.','Máquina aplicada. Revise el cuarto eje y recalcule las trayectorias.','Maschine übernommen. Vierte Achse prüfen und Werkzeugwege neu berechnen.','Macchina applicata. Verificare il quarto asse e ricalcolare i percorsi.','Machine appliquée. Vérifiez le quatrième axe et recalculez les parcours.','Станок выбран. Проверьте четвёртую ось и пересчитайте траектории.','Tezgâh uygulandı. Dördüncü ekseni kontrol edin ve takım yollarını yeniden hesaplayın.','Zastosowano maszynę. Sprawdź czwartą oś i przelicz ścieżki narzędzia ponownie.','已套用機台。請檢查第四軸並重新計算刀具路徑。']):holderChanged?'Máquina aplicada. Porta-ferramenta alterado; recalcule os percursos.':changedTapping?'Máquina aplicada. Revise e recalcule as operações de rosqueamento com macho.':'Máquina aplicada. Tempos atualizados; percursos e G-code preservados.');});};
 find('save').onclick=()=>action(()=>{const saved=saveLibraryMachine(store(),readForm(),original);refresh();fill(saved,saved);message('Máquina salva na biblioteca. Use Aplicar ao projeto para atualizar este trabalho.');onChanged();});
 find('delete').onclick=()=>{if(!original)return;find('delete-text').textContent='Excluir “'+displayName(original)+'” da biblioteca? A máquina deste projeto será preservada.';find('delete-confirm').hidden=false;};
 find('delete-no').onclick=()=>find('delete-confirm').hidden=true;
 find('delete-yes').onclick=()=>action(async()=>{
  const snapshot=structuredClone(original);
  deleteLibraryMachine(store(),original);refresh();fill(snapshot);
  message('Cadastro excluído. O projeto mantém sua máquina.');onChanged();
  try{
   if(globalThis.indexedDB){await getDesktop()?.flush();await writeLocalModel(snapshot.id,null,undefined);}
  }catch{message(modelCaption('storage',getLanguage?.()),true);}
 });
 find('export').onclick=()=>action(async()=>{const raw=serializeMachineLibrary(readMachineLibrary(store()));if(await saveDownload(raw,'oficina-cam-maquinas.json',{kind:'tools',type:'application/json'}))message('Biblioteca exportada.');});
 async function importFile(file){if(!file)return;await action(async()=>{if(file.size>1024*1024)throw Error('O backup deve ter até 1 MB.');const report=importMachineLibrary(store(),await file.text());refresh();message(report.added+' máquina(s) importada(s); '+report.skipped+' idêntica(s) ignorada(s).');onChanged();});}
 find('import').onchange=async event=>{await importFile(event.target.files[0]);event.target.value='';};
 if(getDesktop())find('import').onclick=event=>{event.preventDefault();void action(async()=>{const handle=await getDesktop().pick('tools');if(handle)await importFile(await handle.getFile());});};
 globalThis.window?.addEventListener('storage',event=>{if(event.key===MACHINE_LIBRARY_KEY||event.key===null)void action(()=>{refresh();message('Biblioteca atualizada em outra aba. O formulário e o projeto foram preservados.');onChanged();});});
 try{seedDefaultMachines(store());refresh();resetToProject();}catch(error){fill(validateMachineProfile(getCurrent()));message(error.message,true);}
 return {element:root,refresh,resetToProject,language,modelId:()=>registered(getCurrent().id),
  hasUnsavedChanges:()=>editingMachine};
}
