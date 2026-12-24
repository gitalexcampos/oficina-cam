import {getLanguage,setLanguage,subscribeLanguage} from './i18n.js';
import {appStorage} from '../desktop/desktop.js';
import {shouldShowStartup,setStartupHidden} from '../ui/ui-preferences.js';
const languageUIBound=new WeakSet();
export function bindLanguageSelect(select){
 if(!select)return ()=>{};
 select.value=getLanguage();
 select.onchange=()=>setLanguage(select.value);
 return subscribeLanguage(language=>{select.value=language;});
}
export function initLanguageControls(doc=document,storage=appStorage()){
 if(languageUIBound.has(doc))return;languageUIBound.add(doc);
 bindLanguageSelect(doc.getElementById?.('app-language'));
 bindLanguageSelect(doc.getElementById?.('settings-language'));
 const link=doc.getElementById?.('documentation');
 const updateManual=language=>{if(link){const file=language==='pt'?'manual.html':'manual-'+(language==='ru'||language==='pl'?'en':language)+'.html';link.href='https://app.oficinacam.com/'+file;}};
 updateManual(getLanguage());subscribeLanguage(updateManual);
 const project=doc.getElementById?.('settings-startup')??doc.getElementById?.('project-name')?.closest?.('section');
 if(project){
  const box=doc.createElement('div'),label=doc.createElement('label'),input=doc.createElement('input'),text=doc.createElement('span'),status=doc.createElement('p');
  box.className='startup-preference';input.id='show-startup-project';input.type='checkbox';input.checked=shouldShowStartup(storage);text.textContent='Mostrar janela inicial ao abrir';status.setAttribute('role','status');status.className='hint';
  input.onchange=()=>{try{setStartupHidden(!input.checked,storage);status.textContent='Preferência salva para a próxima abertura.';}catch(error){input.checked=shouldShowStartup(storage);status.textContent=error.message;}};
  label.append(input,text);box.append(label,status);project.append(box);
 }
}

export function refreshLanguagePreferences(doc=document,storage=appStorage()){
 for(const id of ['app-language','settings-language','startup-language']){const field=doc.getElementById?.(id);if(field)field.value=getLanguage();}
 const startup=doc.getElementById?.('show-startup-project');if(startup)startup.checked=shouldShowStartup(storage);
}
