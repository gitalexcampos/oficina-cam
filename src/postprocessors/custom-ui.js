import {listProfiles,seedDefaultPosts} from './custom-profiles.js';
import {customEditorText,customErrorText} from './custom-editor-i18n.js';
import {openCustomEditor} from './custom-editor.js';
import {cpsMachineNotice} from './cps-editor.js';
import {getPostProcessor} from './post-processors.js';

const notices=[
 'Pós experimental. Confira os comandos, as origens, os corretores e as trocas na máquina antes de usinar.',
 'Experimental post. Verify commands, work offsets, tool offsets and changes on the machine before cutting.',
 'Posprocesador experimental. Revise comandos, orígenes, correctores y cambios de herramienta antes de mecanizar.',
 'Experimenteller Postprozessor. Befehle, Nullpunkte, Korrekturen und Werkzeugwechsel vor der Bearbeitung prüfen.',
 'Post sperimentale. Verifica comandi, origini, correttori e cambi utensile prima della lavorazione.',
 'Post expérimental. Vérifiez les commandes, origines, correcteurs et changements d’outil avant usinage.',
 'Экспериментальный постпроцессор. Проверьте команды, смещения, корректоры и смену инструмента до обработки.',
 'Deneysel post işlemci. İşlemeden önce komutları, iş parçası sıfırlarını, takım ofsetlerini ve değişimlerini tezgâhta kontrol edin.','Postprocesor eksperymentalny. Przed obróbką sprawdź na maszynie polecenia, bazy, korekcje narzędzi i wymiany.'
];
export function refreshCustomPosts(doc,post,language=doc.documentElement?.lang?.slice(0,2)??'en'){
 const selector=doc.getElementById('post-processor'),button=doc.getElementById('custom-post-library');
 if(!selector?.querySelectorAll||!button)return;
 const t=customEditorText(language);
 button.textContent=t('title');
 for(const node of selector.querySelectorAll('[data-custom-profile]'))node.remove();
 let profiles=[];
 try{profiles=listProfiles();}catch(error){button.title=customErrorText(error,language);}
 const saved=profiles.some(p=>p.id===post.id);
 if(post.custom&&!saved)profiles.push(post.profile);
 for(const item of profiles){
  const option=doc.createElement('option');
  option.value=item.id;option.dataset.customProfile='';
  option.textContent=(item.id===post.id&&!saved?t('project'):t('library'))+(item.cps?' · CPS':'')+' · '+item.name+' · '+item.version;
  selector.append(option);
 }
 selector.value=post.id;
 const note=doc.getElementById('custom-post-notice');
 if(note){
  note.hidden=!post.custom;
  note.textContent=cpsMachineNotice(post.profile,language,doc.getElementById('output-unit')?.value==='project'?doc.getElementById('project-unit')?.value:doc.getElementById('output-unit')?.value)||notices[['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(language)]||notices[1];
 }
}
export function bindCustomPosts(doc,current,language,subscribe,report){
 const button=doc.getElementById('custom-post-library');
 if(!button)return;
 try{seedDefaultPosts();}catch(error){report(customErrorText(error,language()),'error');}
 const refresh=()=>refreshCustomPosts(doc,getPostProcessor(current()),language());
 button.onclick=()=>{
  try{
   const post=getPostProcessor(current());
   openCustomEditor({language:language(),profile:post.profile,onChange:refresh});
  }catch(error){report(customErrorText(error,language()),'error');}
 };
 refresh();subscribe(refresh);
}
