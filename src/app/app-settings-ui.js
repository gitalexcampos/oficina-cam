import {readMachineLibrary} from '../machines/machine-library.js';
import {pruneLocalModels} from '../machines/machine-model-store.js';
import {modelCaption} from '../machines/machine-model-labels.js';
import {subscribeLanguage,getLanguage} from '../i18n/i18n.js';
import {appStorage,getDesktop,saveDownload} from '../desktop/desktop.js';
import {APP_SETTINGS_MAX_BYTES,captureAppSettings,serializeAppSettings,parseAppSettings,appSettingsCounts,appSettingsSnapshot,importAppSettings} from './app-settings.js';

export function initAppSettingsUI({storage=appStorage,onImported=()=>{},isBusy=()=>false,canImport=()=>true,download=saveDownload,doc=document,idPrefix='app-settings',importOnly=false,onStateChange=()=>{}}={}){
 if(!/^[a-z][a-z0-9-]*$/.test(idPrefix))throw new TypeError('Prefixo de interface inválido.');
 const root=doc.createElement('section');root.className='app-settings-backup';
 const markup='<h3>Transferir configurações</h3><div class="library-actions"><button id="app-settings-export" type="button">Exportar configurações</button><button id="app-settings-import" type="button">Importar configurações</button></div><input id="app-settings-file" type="file" accept=".json,application/json" aria-label="Escolher backup das configurações" hidden><p class="hint">Fresas, máquinas, presets, idioma e janela inicial em um único arquivo.</p><div id="app-settings-preview" class="settings-import-preview" hidden><h3>Substituir configurações?</h3><p id="app-settings-counts"></p><p id="app-settings-unlinked" class="hint" hidden></p><p class="hint">As bibliotecas atuais serão substituídas. O projeto aberto mantém suas ferramentas, máquina e operações.</p><div class="library-actions"><button id="app-settings-apply" type="button">Aplicar importação</button><button id="app-settings-cancel" type="button">Cancelar</button></div></div><p id="app-settings-message" role="status" aria-live="polite"></p>';
 root.innerHTML=(importOnly?markup.replace('<h3>Transferir configurações</h3>',''):markup).replaceAll('id="app-settings-','id="'+idPrefix+'-');
 if(doc.body&&!importOnly){
  const hint=doc.createElement('p');hint.className='hint';hint.dataset.i18nSkip='';
  const update=()=>{hint.textContent=modelCaption('backup',getLanguage());};
  update();subscribeLanguage(update);root.append(hint);
 }
 const find=id=>root.querySelector('#'+idPrefix+'-'+id),store=()=>typeof storage==='function'?storage():storage;
 if(importOnly)find('export').hidden=true;
 let pending=null,busy=false,version=0,lastState='';
 const message=(text,error=false)=>{find('message').textContent=text;find('message').dataset.kind=error?'error':'success';};
 function refresh(){const blocked=busy||isBusy();for(const id of ['export','import','apply'])find(id).disabled=blocked||(id==='apply'&&!pending);find('cancel').disabled=busy;const state=JSON.stringify([busy,!!pending]);if(state!==lastState){lastState=state;onStateChange({busy,pending:!!pending});}}
 function guardImport(){if(isBusy())throw Error('Conclua o cálculo ou a operação de arquivo antes de importar.');const allowed=canImport();if(allowed!==true)throw Error(typeof allowed==='string'?allowed:'Salve ou descarte as alterações da biblioteca antes de importar configurações.');}
 function cancel(){if(busy)return;version++;pending=null;find('preview').hidden=true;find('file').value='';message('Importação cancelada.');refresh();}
 async function importFile(file){
  if(!file||busy)return;const token=++version;
  try{
   guardImport();busy=true;refresh();
   if(file.size>APP_SETTINGS_MAX_BYTES)throw Error('O backup das configurações deve ter até 24 MB.');
   const raw=await file.text();if(token!==version)return;guardImport();
   const data=parseAppSettings(raw),counts=appSettingsCounts(data);pending={raw:serializeAppSettings(data),snapshot:appSettingsSnapshot(store())};
   find('counts').textContent=counts.tools+' fresa(s) · '+counts.machines+' máquina(s) · '+counts.presets+' preset(s).';
   find('unlinked').hidden=!counts.unlinkedPresets;find('unlinked').textContent=counts.unlinkedPresets?'Presets sem ferramenta correspondente: '+counts.unlinkedPresets+'. Serão preservados, mas só poderão ser aplicados quando a ferramenta estiver disponível.':'';
   find('preview').hidden=false;message('Arquivo validado. Confira os dados antes de aplicar.');
  }catch(error){if(error.name!=='AbortError'){pending=null;find('preview').hidden=true;message(error.message,true);}}
  finally{if(token===version){busy=false;refresh();}}
 }
 find('export').onclick=async()=>{
  if(busy||isBusy())return;busy=true;refresh();
  try{const raw=serializeAppSettings(captureAppSettings(store()));if(await download(raw,'oficina-cam-configuracoes.json',{type:'application/json',kind:'tools'}))message('Configurações exportadas.');}
  catch(error){if(error.name!=='AbortError')message(error.message,true);}finally{busy=false;refresh();}
 };
 find('import').onclick=async()=>{
  if(busy||isBusy())return;
  try{guardImport();const desktop=getDesktop();if(desktop){busy=true;refresh();const handle=await desktop.pick('tools'),file=await handle.getFile();busy=false;await importFile(file);}else find('file').click();}
  catch(error){if(error.name!=='AbortError')message(error.message,true);}
  finally{busy=false;refresh();}
 };
 find('file').onchange=async event=>{const file=event.target.files?.[0];event.target.value='';await importFile(file);};
 find('apply').onclick=async()=>{
  if(!pending||busy)return;let committed=false;
  try{
   guardImport();busy=true;refresh();
   // Restoring a valid backup must still work with damaged settings or blocked IndexedDB.
   let previous;
   try{previous=globalThis.indexedDB?readMachineLibrary(store()).map(m=>m.id):[];}catch{previous=null;}
   const result=importAppSettings(store(),pending.raw,{expectedSnapshot:pending.snapshot});committed=true;pending=null;find('preview').hidden=true;
   await onImported(result.data);await getDesktop()?.flush();
   if(!previous)throw Error(modelCaption('storage',getLanguage()));
   try{await pruneLocalModels(previous,result.data.machines);}catch{throw Error(modelCaption('storage',getLanguage()));}
   message('Configurações importadas. O projeto aberto foi preservado.');
  }catch(error){message(committed?'Configurações importadas, mas não foi possível concluir a atualização da interface ou do armazenamento: '+error.message:error.message,true);}
  finally{busy=false;refresh();}
 };
 find('cancel').onclick=cancel;refresh();
 return {element:root,refresh,hasPendingImport:()=>!!pending||busy,isBusy:()=>busy,focusableElements:()=>[...(!importOnly?[find('export')]:[]),find('import'),...(pending?[find('apply'),find('cancel')]:[])],importFile,cancel};
}
