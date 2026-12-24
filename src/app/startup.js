import {appStorage} from '../desktop/desktop.js';
import {getLanguage,subscribeLanguage,t} from '../i18n/i18n.js';
import {bindLanguageSelect,initLanguageControls} from '../i18n/language-ui.js';
import {shouldShowStartup,setStartupHidden} from '../ui/ui-preferences.js';
import {initAppSettingsUI} from './app-settings-ui.js';
// This module does not touch the DOM or recovery storage until initialized.
// Open/create/recover callbacks return true or {ok:true} only after succeeding.
// They run in the original click before the first await, preserving file-picker
// user activation. Cancellation leaves the dialog and typed name untouched.
export function initStartupUI({onContinue=()=>{},onOpen,onImportModel,onCreate,onRecover,getRecovery,onSettingsImported=()=>{},storage=appStorage(),forceShow=false}={}){
 if(typeof onOpen!=='function'||typeof onCreate!=='function'||typeof onRecover!=='function'||typeof onContinue!=='function'||getRecovery!==undefined&&typeof getRecovery!=='function')throw new TypeError('Informe as ações de início, abertura, criação e recuperação do projeto.');
 initLanguageControls(document,storage);
 if(!forceShow&&!shouldShowStartup(storage)){onContinue();return {element:null,setRecovery(){},setRecoveryPending(){},refreshRecovery:async()=>null,isOpen:()=>false,isBusy:()=>false,destroy(){}};}
 const doc=document,previousFocus=doc.activeElement,overlay=doc.createElement('div'),root=doc.createElement('dialog');
 overlay.className='cam-startup-overlay';overlay.hidden=true;
 root.id='cam-startup';root.className='cam-startup';root.setAttribute('aria-labelledby','startup-title');root.setAttribute('aria-modal','true');root.setAttribute('role','dialog');root.tabIndex=-1;
 root.innerHTML=`<header class="cam-startup-header"><div class="startup-top-row"><span class="cam-startup-brand">OFICINA CAM</span><label class="language-picker">Idioma<select id="startup-language" aria-label="Idioma"><option value="pt" lang="pt-BR">Português</option><option value="en" lang="en">English</option><option value="es" lang="es">Español</option><option value="de" lang="de">Deutsch</option><option value="it" lang="it">Italiano</option><option value="fr" lang="fr">Français</option><option value="ru" lang="ru">Русский</option><option value="tr" lang="tr">Türkçe</option><option value="pl" lang="pl">Polski</option></select></label></div><h1 id="startup-title">Como deseja começar?</h1></header><div class="cam-startup-options"><section class="cam-startup-option" aria-labelledby="startup-continue-title"><div class="cam-startup-option-body"><h2 id="startup-continue-title">Começar sem salvar</h2><p>Entre com o modelo de exemplo. Você pode importar um STL e salvar o projeto depois.</p><button id="startup-continue" type="button">Começar sem salvar</button></div></section><section id="startup-model-option" class="cam-startup-option" aria-labelledby="startup-model-title"><div class="cam-startup-option-body"><h2 id="startup-model-title">Importar modelo</h2><p>Escolha um modelo, desenho DXF/SVG ou imagem PNG/JPEG.</p><button id="startup-model" type="button">Importar modelo</button><input id="startup-model-file" type="file" accept=".stl,.step,.stp,.ste,.igs,.iges,.obj,.dxf,.svg,.png,.jpg,.jpeg" hidden></div></section><section class="cam-startup-option" aria-labelledby="startup-open-title"><div class="cam-startup-option-body"><h2 id="startup-open-title">Abrir projeto existente</h2><p>Continue um trabalho salvo em arquivo .ofcam, com o STL e suas operações.</p><button id="startup-open" type="button">Abrir projeto existente</button><input id="startup-file" type="file" accept=".ofcam,.json" hidden></div></section><section class="cam-startup-option" aria-labelledby="startup-create-title"><div class="cam-startup-option-body"><h2 id="startup-create-title">Criar e salvar um projeto</h2><p>Dê um nome ao trabalho e salve o arquivo .ofcam para começar.</p><form id="startup-create-form" novalidate><label for="startup-name">Nome do projeto</label><div class="cam-startup-create-row"><input id="startup-name" type="text" maxlength="120" autocomplete="off" required aria-describedby="startup-message" placeholder="Ex.: Acabamento da peça"><button id="startup-create" type="submit">Criar e salvar</button></div></form></div></section><section class="cam-startup-option" aria-labelledby="startup-recover-title"><div class="cam-startup-option-body"><h2 id="startup-recover-title">Recuperar cópia local</h2><p id="startup-recovery-details" aria-live="polite">Procurando uma cópia neste navegador…</p><button id="startup-recover" type="button" disabled aria-describedby="startup-recovery-details">Recuperar cópia local</button></div></section><section class="cam-startup-option cam-startup-settings" aria-labelledby="startup-settings-title"><div class="cam-startup-option-body"><h2 id="startup-settings-title">Importar configurações</h2><p>Use o backup das configurações exportado de outro computador.</p><div id="startup-settings-mount"></div></div></section></div><p id="startup-message" class="cam-startup-message" role="status" aria-live="polite" hidden></p><footer class="cam-startup-footer"><label class="startup-hide-label"><input id="startup-hide" type="checkbox"> Não mostrar esta janela nas próximas vezes</label><span>Esc: começar sem salvar.</span></footer>`;
 doc.body.append(overlay,root);
 const find=id=>root.querySelector('#startup-'+id),continueButton=find('continue'),openButton=find('open'),fileInput=find('file'),createButton=find('create'),recoverButton=find('recover'),nameInput=find('name'),message=find('message');
 const modelButton=find('model'),modelInput=find('model-file'),canImportModel=typeof onImportModel==='function';
 find('model-option').hidden=!canImportModel;
 let opened=true,busy=false,destroyed=false,recovery=null,recoveryPending=true,recoveryError=null,lookupVersion=0,fallback=false,settingsUI=null;
 const inertSiblings=[],languageSelect=find('language'),hideToggle=find('hide');
 const unbindLanguage=bindLanguageSelect(languageSelect),unsubscribeDate=subscribeLanguage(()=>{if(opened)update();});
 hideToggle.checked=false;hideToggle.onchange=()=>{try{setStartupHidden(hideToggle.checked,storage);const control=doc.getElementById?.('show-startup-project');if(control)control.checked=!hideToggle.checked;notice();}catch(error){hideToggle.checked=false;notice(error.message,'error');}};
 function notice(text='',kind='info'){message.textContent=text;message.dataset.kind=kind;message.hidden=!text;message.setAttribute('role',kind==='error'?'alert':'status');message.setAttribute('aria-live',kind==='error'?'assertive':'polite');}
 function update(){
  const blocked=busy||!!settingsUI?.hasPendingImport();
  continueButton.disabled=openButton.disabled=createButton.disabled=nameInput.disabled=languageSelect.disabled=hideToggle.disabled=blocked;modelButton.disabled=blocked||!canImportModel;recoverButton.disabled=blocked||recoveryPending||!recovery||!!recoveryError;root.setAttribute('aria-busy',String(busy||!!settingsUI?.isBusy()));settingsUI?.refresh();
  const details=find('recovery-details');details.removeAttribute('data-i18n-skip');
  if(recoveryPending)details.textContent='Procurando uma cópia neste navegador…';
  else if(recoveryError)details.textContent='Não foi possível consultar a cópia local. Você pode começar um novo trabalho.';
  else if(!recovery)details.textContent='Nenhuma cópia local disponível neste navegador.';
  else{
   details.setAttribute('data-i18n-skip','');const name=typeof recovery.name==='string'&&recovery.name.trim()?recovery.name.trim().slice(0,180):t('Projeto anterior');
   const date=Number.isFinite(recovery.savedAt)?new Date(recovery.savedAt):null;
   const when=date&&Number.isFinite(date.getTime())?date.toLocaleString(getLanguage(),{dateStyle:'short',timeStyle:'short'}):t('data não informada');
   details.textContent=name+' · '+when;
  }
 }
 function restoreBackground(){for(const [node,inert] of inertSiblings)node.inert=inert;inertSiblings.length=0;overlay.hidden=true;}
 function close(){
  if(!opened)return;unbindLanguage();unsubscribeDate();opened=false;busy=false;lookupVersion++;doc.removeEventListener('keydown',keydown,true);
  if(typeof root.close==='function'&&!fallback)root.close();else root.removeAttribute('open');root.hidden=true;restoreBackground();
  if(previousFocus&&previousFocus!==doc.body&&previousFocus.isConnected!==false)previousFocus.focus?.();
 }
 function validName(){
  const name=nameInput.value.trim(),invalid=!name||name.length>120||/[\u0000-\u001f\u007f]/.test(name);
  nameInput.setAttribute('aria-invalid',String(invalid));
  if(invalid){notice('Informe um nome de projeto com 1 a 120 caracteres, sem quebras de linha.','error');nameInput.focus();return null;}return name;
 }
 async function act(action){
  if(!opened||busy||destroyed||settingsUI?.hasPendingImport())return false;
  const cancelText=action==='model'?'Importação cancelada. Escolha como deseja continuar.':action==='open'?'Abertura cancelada. Escolha como deseja continuar.':'Salvamento cancelado. O nome foi mantido; escolha como deseja continuar.';
  let name;if(action==='create'){name=validName();if(name===null)return false;}
  if(action==='recover'&&(recoveryPending||!recovery||recoveryError))return false;
  busy=true;update();notice(action==='model'?'Aguardando a escolha do modelo…':action==='open'?'Abrindo o projeto…':action==='create'?'Salvando o projeto…':action==='recover'?'Recuperando o projeto…':'Abrindo o espaço de trabalho…');
  try{
   // Do not defer this invocation: native file pickers need the user's click.
   const result=await (action==='model'?onImportModel(modelInput,close):action==='open'?onOpen(fileInput):action==='create'?onCreate(name):action==='recover'?onRecover(recovery):onContinue());
   if(destroyed)return false;
   if(!opened)return action==='model'&&(result===true||result?.ok===true);
   const succeeded=result===true||result?.ok===true||action==='continue'&&result===undefined;
   if(succeeded){close();return true;}
   const cancelled=result?.cancelled===true||result?.status==='cancelled';
   const detail=typeof result?.message==='string'?result.message:typeof result?.error==='string'?result.error:result?.error?.message;
   notice(detail||(cancelled?cancelText:'A ação não foi concluída. Tente novamente ou escolha outra opção.'),cancelled?'info':'error');return false;
  }catch(error){
   if(!destroyed&&opened)notice(error?.name==='AbortError'?cancelText:'Não foi possível concluir: '+(error?.message||'tente novamente.'),error?.name==='AbortError'?'info':'error');return false;
  }finally{if(!destroyed&&opened){busy=false;update();}}
 }
 function keydown(event){
  if(!opened||destroyed)return;
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(settingsUI?.hasPendingImport())settingsUI.cancel();else void act('continue');return;}
  if(event.key!=='Tab')return;
  const focusable=[languageSelect,continueButton,modelButton,openButton,nameInput,createButton,recoverButton,...(settingsUI?.focusableElements()??[]),hideToggle].filter(node=>!node.disabled&&!node.hidden),first=focusable[0],last=focusable.at(-1),current=doc.activeElement;
  if(!first){event.preventDefault();event.stopImmediatePropagation();root.focus();return;}
  if(!focusable.includes(current)||event.shiftKey&&current===first||!event.shiftKey&&current===last){event.preventDefault();event.stopImmediatePropagation();(event.shiftKey?last:first).focus();}
 }
 continueButton.onclick=()=>act('continue');openButton.onclick=()=>act('open');find('create-form').onsubmit=event=>{event.preventDefault();return act('create');};recoverButton.onclick=()=>act('recover');
 if(canImportModel)modelButton.onclick=()=>act('model');
 nameInput.oninput=()=>{nameInput.removeAttribute('aria-invalid');if(!busy)notice();};
 root.addEventListener('cancel',event=>{event.preventDefault();if(settingsUI?.hasPendingImport())settingsUI.cancel();else void act('continue');});doc.addEventListener('keydown',keydown,true);
 settingsUI=initAppSettingsUI({doc,storage,idPrefix:'startup-settings',importOnly:true,isBusy:()=>busy||!opened||destroyed,onStateChange:update,onImported:async data=>{hideToggle.checked=!data.preferences.showStartup;await onSettingsImported(data);}});
 find('settings-mount').append(settingsUI.element);
 try{if(typeof root.showModal!=='function')throw Error('Modal indisponível');root.showModal();}
 catch{fallback=true;root.dataset.fallback='true';root.setAttribute('open','');overlay.hidden=false;for(const node of Array.from(doc.body.children))if(node!==root&&node!==overlay){inertSiblings.push([node,node.inert]);node.inert=true;}}
 update();continueButton.focus();
 function setRecovery(record,{pending=false,error=null}={}){
  if(destroyed)return;lookupVersion++;recovery=record&&typeof record==='object'&&!Array.isArray(record)?record:null;recoveryPending=!!pending;recoveryError=error;update();
 }
 function setRecoveryPending(){if(destroyed)return;lookupVersion++;recoveryPending=true;recoveryError=null;update();}
 async function refreshRecovery(){
  if(destroyed||typeof getRecovery!=='function')return null;const ticket=++lookupVersion;recoveryPending=true;recoveryError=null;update();
  try{const record=await getRecovery();if(!destroyed&&ticket===lookupVersion)setRecovery(record);return record;}
  catch(error){if(!destroyed&&ticket===lookupVersion)setRecovery(null,{error});return null;}
 }
 if(getRecovery)void refreshRecovery();
 return {element:root,setRecovery,setRecoveryPending,refreshRecovery,isOpen:()=>opened,isBusy:()=>busy||!!settingsUI?.isBusy(),showError(message){if(opened&&!destroyed)notice(message,'error');},destroy(){if(destroyed)return;close();destroyed=true;lookupVersion++;root.remove();overlay.remove();}};
}
