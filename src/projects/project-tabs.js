import {getLanguage,subscribeLanguage,translateText} from '../i18n/i18n.js';

const projectTabWords={
 de:{tabs:'Projekte',new:'Neues Projekt',close:'Projekt schließen',changed:'Ungespeicherte Änderungen',busy:'In Bearbeitung',title:'Änderungen vor dem Schließen speichern?',message:'Das Projekt „{name}“ enthält ungespeicherte Änderungen.',save:'Speichern und schließen',discard:'Verwerfen und schließen',cancel:'Geöffnet lassen',unnamed:'CAM-Projekt'},
 it:{tabs:'Progetti',new:'Nuovo progetto',close:'Chiudi progetto',changed:'Modifiche non salvate',busy:'In corso',title:'Salvare le modifiche prima di chiudere?',message:'Il progetto «{name}» contiene modifiche non salvate.',save:'Salva e chiudi',discard:'Ignora modifiche e chiudi',cancel:'Mantieni aperto',unnamed:'Progetto CAM'},
 tr:{tabs:'Projeler',new:'Yeni proje',close:'Projeyi kapat',changed:'Kaydedilmemiş değişiklikler',busy:'İşlem sürüyor',title:'Kapatmadan önce değişiklikler kaydedilsin mi?',message:'“{name}” projesinde kaydedilmemiş değişiklikler var.',save:'Kaydet ve kapat',discard:'Kaydetmeden kapat',cancel:'Açık tut',unnamed:'CAM projesi'},pl:{tabs:'Projekty',new:'Nowy projekt',close:'Zamknij projekt',changed:'Niezapisane zmiany',busy:'Trwa praca',title:'Zapisać zmiany przed zamknięciem?',message:'Projekt „{name}” ma niezapisane zmiany.',save:'Zapisz i zamknij',discard:'Odrzuć i zamknij',cancel:'Pozostaw otwarty',unnamed:'Projekt CAM'},
 ru:{tabs:'Проекты',new:'Новый проект',close:'Закрыть проект',changed:'Несохранённые изменения',busy:'Выполняется',title:'Сохранить изменения перед закрытием?',message:'В проекте «{name}» есть несохранённые изменения.',save:'Сохранить и закрыть',discard:'Закрыть без сохранения',cancel:'Оставить открытым',unnamed:'Проект CAM'},
 fr:{tabs:'Projets',new:'Nouveau projet',close:'Fermer le projet',changed:'Modifications non enregistrées',busy:'En cours',title:'Enregistrer les modifications avant de fermer ?',message:'Le projet « {name} » contient des modifications non enregistrées.',save:'Enregistrer et fermer',discard:'Fermer sans enregistrer',cancel:'Garder ouvert',unnamed:'Projet FAO'},
 en:{tabs:'Projects',new:'New project',close:'Close project',changed:'Unsaved changes',busy:'Working',title:'Save changes before closing?',message:'The project “{name}” has unsaved changes.',save:'Save and close',discard:'Discard and close',cancel:'Keep open',unnamed:'CAM project'},
 pt:{tabs:'Projetos',new:'Novo projeto',close:'Fechar projeto',changed:'Alterações não salvas',busy:'Em andamento',title:'Salvar alterações antes de fechar?',message:'O projeto “{name}” tem alterações não salvas.',save:'Salvar e fechar',discard:'Descartar e fechar',cancel:'Manter aberto',unnamed:'Projeto CAM'},
 es:{tabs:'Proyectos',new:'Nuevo proyecto',close:'Cerrar proyecto',changed:'Cambios sin guardar',busy:'En curso',title:'¿Guardar cambios antes de cerrar?',message:'El proyecto “{name}” tiene cambios sin guardar.',save:'Guardar y cerrar',discard:'Descartar y cerrar',cancel:'Mantener abierto',unnamed:'Proyecto CAM'}
};

// The strip only renders project identities. Runtime state and file ownership
// remain in the application's session controller, never in DOM attributes.
export function initProjectTabsUI({onNew,onActivate,onClose,doc=globalThis.document}={}){
 const make=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node;};
 const root=make('div','project-tabs-bar'),list=make('div','project-tabs-list'),add=make('button','project-tabs-new'),feedback=make('p','project-tabs-feedback');
 root.id='project-tabs';root.setAttribute('data-i18n-skip','');list.setAttribute('role','tablist');list.setAttribute('aria-orientation','horizontal');add.type='button';add.textContent='+';add.id='project-tab-new';feedback.hidden=true;feedback.setAttribute('role','alert');
 root.append(list,add,feedback);const header=doc.querySelector('header');if(header)header.after(root);else doc.body.prepend(root);
 const dialog=make('dialog','project-tab-close-dialog'),title=make('h2'),message=make('p'),actions=make('div','project-tab-close-actions');
 dialog.id='project-tab-close-dialog';dialog.setAttribute('data-i18n-skip','');title.id='project-tab-close-title';message.id='project-tab-close-message';dialog.setAttribute('aria-labelledby',title.id);dialog.setAttribute('aria-describedby',message.id);
 const buttons={};for(const key of ['cancel','discard','save']){const button=make('button');button.type='button';button.dataset.action=key;buttons[key]=button;actions.append(button);}dialog.append(title,message,actions);doc.body.append(dialog);
 const nodes=new Map();let state={tabs:[],activeId:null},previousActive=null,pending=null,closeName='',returnFocus=null,destroyed=false;
 const words=()=>projectTabWords[getLanguage()]??projectTabWords.en;
 let feedbackSource='';
 const showError=error=>{feedbackSource=error.message??String(error);feedback.textContent=translateText(feedbackSource);feedback.hidden=false;};
 const invoke=(fn,...args)=>{feedback.hidden=true;try{Promise.resolve(fn?.(...args)).catch(showError);}catch(error){showError(error);}};
 function finish(choice){const task=pending;if(!task)return;pending=null;if(dialog.open)dialog.close();task.resolve(choice);returnFocus?.focus?.({preventScroll:true});returnFocus=null;}
 for(const [key,button]of Object.entries(buttons))button.onclick=()=>finish(key);
 dialog.addEventListener('cancel',event=>{event.preventDefault();finish('cancel');});dialog.addEventListener('close',()=>finish('cancel'));
 add.onclick=()=>invoke(onNew);
 function render(next=state){
  if(destroyed)return;state=next;const text=words();list.setAttribute('aria-label',text.tabs);add.title=text.new;add.setAttribute('aria-label',text.new);
  const keep=new Set(state.tabs.map(tab=>tab.id));for(const [id,row]of nodes)if(!keep.has(id)){row.root.remove();nodes.delete(id);}
  for(const tab of state.tabs){
   let row=nodes.get(tab.id);if(!row){
    const box=make('div','project-tab'),button=make('button','project-tab-select'),label=make('span','project-tab-name'),indicator=make('span','project-tab-indicator'),close=make('button','project-tab-close');
    button.type=close.type='button';button.setAttribute('role','tab');button.id='project-tab-'+tab.id;indicator.setAttribute('aria-hidden','true');button.append(label,indicator);close.textContent='×';box.append(button,close);list.append(box);row={root:box,button,label,indicator,close};nodes.set(tab.id,row);
    button.onclick=()=>invoke(onActivate,tab.id);close.onclick=()=>invoke(onClose,tab.id);
    button.onkeydown=event=>{const keys=['ArrowLeft','ArrowRight','Home','End'];if(!keys.includes(event.key))return;event.preventDefault();const index=state.tabs.findIndex(item=>item.id===tab.id),n=state.tabs.length,next=event.key==='Home'?0:event.key==='End'?n-1:(index+(event.key==='ArrowRight'?1:-1)+n)%n;const target=state.tabs[next];if(target){nodes.get(target.id)?.button.focus();invoke(onActivate,target.id);}};
   }
   const active=tab.id===state.activeId,name=tab.name||text.unnamed;row.root.dataset.active=String(active);row.button.setAttribute('aria-selected',String(active));row.button.tabIndex=active?0:-1;row.label.textContent=name;row.indicator.textContent=tab.busy?'◌':tab.dirty?'●':'';
   row.button.title=name+(tab.dirty?' · '+text.changed:'')+(tab.busy?' · '+text.busy:'');row.button.setAttribute('aria-label',row.button.title);row.close.setAttribute('aria-label',text.close+': '+name);row.close.title=text.close;
  }
  if(previousActive!==state.activeId){nodes.get(state.activeId)?.root.scrollIntoView?.({block:'nearest',inline:'nearest'});previousActive=state.activeId;}
  title.textContent=text.title;message.textContent=text.message.replace('{name}',()=>closeName);for(const [key,button]of Object.entries(buttons))button.textContent=text[key];
 }
 const unsubscribe=subscribeLanguage(()=>{if(!feedback.hidden)feedback.textContent=translateText(feedbackSource);render();});render();
 return {element:root,render,askClose({name}){
  if(destroyed)return Promise.resolve('cancel');if(pending)return pending.promise;closeName=name||words().unnamed;returnFocus=doc.activeElement;render();let resolve;const promise=new Promise(done=>resolve=done);pending={promise,resolve};dialog.showModal();buttons.cancel.focus();return promise;
 },destroy(){finish('cancel');destroyed=true;unsubscribe();root.remove();dialog.remove();nodes.clear();}};
}
