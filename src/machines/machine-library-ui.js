import {appStorage,getDesktop,saveDownload} from '../desktop/desktop.js';
import {defaultMachineProfile,validateMachineProfile,machineHolderKey,tappingMachineKey,isBuiltInMachineName} from './machine-profile.js';
import {MACHINE_LIBRARY_KEY,readMachineLibrary,seedDefaultMachines,saveLibraryMachine,deleteLibraryMachine,serializeMachineLibrary,importMachineLibrary} from './machine-library.js';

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
 root.innerHTML='<h2>Máquina</h2><p id="machine-current" class="hint" data-i18n-prefix="No projeto:"></p><label>Escolher da biblioteca<select id="machine-list"></select></label><div class="machine-actions"><button id="machine-new" type="button">+ Nova máquina</button><button id="machine-project" type="button">Dados do projeto</button></div><form id="machine-form"><label>Nome<input id="machine-name" maxlength="80" required></label><div class="field-grid">'+numberField('maxFeed','Velocidade máxima · mm/min',.001,1000000)+numberField('acceleration','Aceleração · mm/s²',.001,100000)+'</div><h3>Porta-ferramenta</h3><div class="field-grid">'+numberField('holderDiameter','Ø porta-ferramenta · mm',.001,2000,false)+numberField('holderLength','Comprimento do porta-ferramenta · mm',.001,2000,false)+'</div><p class="hint">Em branco: geometria desconhecida.</p><label data-i18n-skip style="display:flex;align-items:center;gap:7px"><input id="machine-rotary" type="checkbox" style="width:auto;margin:0"><span id="machine-rotary-label"></span></label><fieldset id="machine-rotary-fields" hidden disabled data-i18n-skip></fieldset>'+tappingFields+'<details class="machine-advanced"><summary>Parâmetros avançados</summary><div class="field-grid">'+numberField('rapidFeed','Avanço rápido · mm/min',.001,1000000)+numberField('junctionDeviation','Desvio nos cantos · mm',0,100)+numberField('toolChangeSeconds','Troca manual estimada · s',0,86400)+'</div><p class="hint">O desvio serve à estimativa. Não configura o G64/CV do Mach3. Troca em 0 s não acrescenta tempo manual.</p><h3>Limites por eixo</h3><p class="hint">Em branco: herda o valor geral.</p><div class="machine-axes">'+['x','y','z'].map(axis=>'<fieldset><legend>'+axis.toUpperCase()+'</legend><label>Velocidade · mm/min<input id="machine-'+axis+'-maxFeed" type="number" min="0.001" max="1000000" step="any" placeholder="Geral"></label><label>Aceleração · mm/s²<input id="machine-'+axis+'-acceleration" type="number" min="0.001" max="100000" step="any" placeholder="Geral"></label></fieldset>').join('')+'</div></details><div class="machine-actions"><button id="machine-apply" type="submit">Aplicar ao projeto</button><button id="machine-save" type="button">Salvar na biblioteca</button><button id="machine-delete" type="button">Excluir</button></div></form><div id="machine-delete-confirm" class="machine-delete-confirm" hidden><p id="machine-delete-text"></p><button id="machine-delete-yes" type="button">Excluir da biblioteca</button><button id="machine-delete-no" type="button">Cancelar</button></div><p id="machine-message" role="status" aria-live="polite"></p><div class="machine-actions"><button id="machine-export" type="button">Exportar biblioteca</button><label class="machine-import">Importar biblioteca<input id="machine-import" type="file" accept=".json,application/json"></label></div><p class="hint">O projeto guarda uma cópia da máquina. Alterar a biblioteca não modifica outros projetos nem o G-code.</p>';
 const find=id=>root.querySelector('#machine-'+id),fields=['name','maxFeed','acceleration','rapidFeed','junctionDeviation','toolChangeSeconds','holderDiameter','holderLength'];let records=[],original=null;
 const store=()=>typeof storage==='function'?storage():storage;
 const message=(text,error=false)=>{find('message').textContent=text;find('message').dataset.kind=error?'error':'info';};
 const same=(a,b)=>{const {id:ai,...aa}=validateMachineProfile(a),{id:bi,...bb}=validateMachineProfile(b);for(const value of [aa,bb]){const diameter=value.holderDiameter??null,length=value.holderLength??null;delete value.holderDiameter;delete value.holderLength;value.holderDiameter=diameter;value.holderLength=length;}return JSON.stringify(aa)===JSON.stringify(bb);};
 const action=async fn=>{try{await fn();}catch(error){if(error.name!=='AbortError')message(error.message,true);}};
 function currentLabel(){const machine=getCurrent(),label=find('current');if(isBuiltInMachineName(machine))delete label.dataset.i18nPrefix;else label.dataset.i18nPrefix='No projeto:';label.textContent='No projeto: '+machine.name;}
 function render(){find('list').replaceChildren();const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Configuração do projeto / nova máquina';find('list').append(placeholder);for(const record of records){const option=document.createElement('option');option.value=record.id;option.textContent=record.name;if(isBuiltInMachineName(record))option.setAttribute('data-i18n-authored','');find('list').append(option);}find('list').value=records.some(value=>value.id===original?.id)?original.id:'';find('delete').disabled=!original;currentLabel();}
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
 const text=list=>list[['pt','en','es','de','it','fr','ru'].indexOf(getLanguage?.())]??list[1];
 const unavailable=()=>text(['Desmarque e marque o eixo A para tentar carregar o cadastro novamente.','Turn the A axis off and on to retry loading the editor.','Desactive y active el eje A para volver a cargar el editor.','A-Achse aus- und einschalten, um den Editor erneut zu laden.','Disattivare e riattivare l’asse A per ricaricare l’editor.','Désactivez puis réactivez l’axe A pour recharger l’éditeur.',"Выключите и снова включите ось A, чтобы повторить загрузку редактора."]);
 function language(){
  find('rotary-label').textContent=text(['Quarto eixo A paralelo a X','Fourth axis A parallel to X','Cuarto eje A paralelo a X','Vierte Achse A parallel zu X','Quarto asse A parallelo a X','Quatrième axe A parallèle à X',"Четвёртая ось A параллельна X"]);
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
 function fill(value,record=null){
  cancelObservation();
  fillTapping(value.tapping);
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
  original=record?structuredClone(record):null;for(const key of fields)find(key).value=value[key]??'';for(const axis of ['x','y','z'])for(const key of ['maxFeed','acceleration'])find(axis+'-'+key).value=value.axes?.[axis]?.[key]??'';find('delete-confirm').hidden=true;render();}
 function resetToProject(){const value=validateMachineProfile(getCurrent()),match=records.find(record=>record.id===value.id&&same(record,value))??records.find(record=>same(record,value));fill(value,match??null);message('');}
 function readForm(){const input={...(original?.id?{id:original.id}:{}),name:find('name').value.trim()};for(const key of fields.slice(1))input[key]=find(key).value.trim()===''?null:Number(find(key).value);for(const axis of ['x','y','z'])for(const key of ['maxFeed','acceleration'])if(find(axis+'-'+key).value.trim()!==''){input.axes??={};input.axes[axis]??={};input.axes[axis][key]=Number(find(axis+'-'+key).value);}if(axis.checked){
   if(!editor&&!observer)throw Error(loading?'…':unavailable());
   input.rotaryA=editor?editor.read():draftA;
  }
  if(tapping.checked)input.tapping=readTapping();
  return validateMachineProfile(input);
 }
 find('list').onchange=()=>{const record=records.find(value=>value.id===find('list').value);if(record){fill(record,record);message('Confira os dados e aplique ao projeto.');}else resetToProject();};
 find('new').onclick=()=>{fill({...defaultMachineProfile(),name:''});message('Preencha o nome e os limites da máquina.');};
 find('project').onclick=()=>action(()=>{refresh();resetToProject();});
 find('form').oninput=()=>{find('delete-confirm').hidden=true;message('Dados em edição. Aplique ao projeto ou salve na biblioteca.');};
 find('form').onsubmit=event=>{event.preventDefault();void action(async()=>{if(isBusy())throw Error('Aguarde a operação de arquivo em andamento.');const value=readForm(),holderChanged=machineHolderKey(value)!==machineHolderKey(getCurrent());const changedA=JSON.stringify(value.rotaryA)!==JSON.stringify(getCurrent().rotaryA);
  const changedTapping=tappingMachineKey(value)!==tappingMachineKey(getCurrent());
  await onApply(structuredClone(value));currentLabel();
  message(changedA?text(['Máquina aplicada. Confira o eixo A e recalcule os percursos.','Machine applied. Check the A axis and recalculate toolpaths.','Máquina aplicada. Revise el eje A y recalcule las trayectorias.','Maschine übernommen. A-Achse prüfen und Werkzeugwege neu berechnen.','Macchina applicata. Verificare l’asse A e ricalcolare i percorsi.','Machine appliquée. Vérifiez l’axe A et recalculez les parcours.',"Станок выбран. Проверьте ось A и пересчитайте траектории."]):holderChanged?'Máquina aplicada. Porta-ferramenta alterado; recalcule os percursos.':changedTapping?'Máquina aplicada. Revise e recalcule as operações de rosqueamento com macho.':'Máquina aplicada. Tempos atualizados; percursos e G-code preservados.');});};
 find('save').onclick=()=>action(()=>{const saved=saveLibraryMachine(store(),readForm(),original);refresh();fill(saved,saved);message('Máquina salva na biblioteca. Use Aplicar ao projeto para atualizar este trabalho.');onChanged();});
 find('delete').onclick=()=>{if(!original)return;find('delete-text').textContent='Excluir “'+original.name+'” da biblioteca? A máquina deste projeto será preservada.';find('delete-confirm').hidden=false;};
 find('delete-no').onclick=()=>find('delete-confirm').hidden=true;
 find('delete-yes').onclick=()=>action(()=>{const snapshot=structuredClone(original);deleteLibraryMachine(store(),original);refresh();fill(snapshot);message('Cadastro excluído. O projeto mantém sua máquina.');onChanged();});
 find('export').onclick=()=>action(async()=>{const raw=serializeMachineLibrary(readMachineLibrary(store()));if(await saveDownload(raw,'oficina-cam-maquinas.json',{kind:'tools',type:'application/json'}))message('Biblioteca exportada.');});
 async function importFile(file){if(!file)return;await action(async()=>{if(file.size>1024*1024)throw Error('O backup deve ter até 1 MB.');const report=importMachineLibrary(store(),await file.text());refresh();message(report.added+' máquina(s) importada(s); '+report.skipped+' idêntica(s) ignorada(s).');onChanged();});}
 find('import').onchange=async event=>{await importFile(event.target.files[0]);event.target.value='';};
 if(getDesktop())find('import').onclick=event=>{event.preventDefault();void action(async()=>{const handle=await getDesktop().pick('tools');if(handle)await importFile(await handle.getFile());});};
 globalThis.window?.addEventListener('storage',event=>{if(event.key===MACHINE_LIBRARY_KEY||event.key===null)void action(()=>{refresh();message('Biblioteca atualizada em outra aba. O formulário e o projeto foram preservados.');onChanged();});});
 try{seedDefaultMachines(store());refresh();resetToProject();}catch(error){fill(validateMachineProfile(getCurrent()));message(error.message,true);}
 return {element:root,refresh,resetToProject,language};
}
