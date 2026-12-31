// @ts-check
import {draftCount,parkedEdits} from '../projects/operation-drafts.js';
import {reviewParkedRegion} from '../projects/project-regions.js';
import {INTERFACE_LANGUAGES} from '../i18n/browser-language.js';

const titles=['Rascunho','Draft','Borrador','Entwurf','Bozza','Brouillon','Черновик','Taslak','Szkic','草稿'];
const excluded=[
 ['rascunho fica de fora','rascunhos ficam de fora'],['draft excluded','drafts excluded'],
 ['borrador excluido','borradores excluidos'],['Entwurf ausgelassen','Entwürfe ausgelassen'],
 ['bozza esclusa','bozze escluse'],['brouillon exclu','brouillons exclus'],['черновик исключён','черновиков исключено'],
 ['taslak hariç','taslak hariç'],['szkic pominięty','pominięte szkice'],['份草稿不匯出','份草稿不匯出']
];

export function createDraftTree({get,language,translate,changed,render,open,discard,busy}){
 let drafts=[];
 const action=(label,callback)=>{
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.disabled=busy();
  b.onclick=()=>{if(!busy())callback();};
  return b;
 };
 function remove(item){
  if(!drafts.includes(item))return;
  drafts=drafts.filter(d=>d!==item);
  changed();
 }
 function draw(live,hasProgram,names){
  const list=get('draft-list'),hint=get('draft-excluded');
  const lang=Math.max(0,INTERFACE_LANGUAGES.indexOf(language()));
  const items=drafts.filter(d=>d.editingId==null);
  const count=items.length+Number(!!live&&hasProgram);
  hint.hidden=!count;
  hint.textContent=count?count+' '+excluded[lang][Number(count!==1)]:'';
  list.hidden=!items.length&&!live;
  const fragment=document.createDocumentFragment();
  for(const d of live?[...items,live]:items){
   const row=document.createElement('li');
   row.className='draft-row';
   const title=d.name.trim()||translate(d.label??names[d.parameters.operation]);
   const button=action(title,()=>open(d===live?null:d));
   button.className='draft-open';
   button.setAttribute('data-i18n-skip','');
   const note=document.createElement('small');
   note.textContent=titles[lang]+' · T'+(d.toolNumber??'—');
   button.append(note);
   const more=action('•••',()=>{drop.hidden=!drop.hidden;more.setAttribute('aria-expanded',String(!drop.hidden));});
   more.setAttribute('aria-label',translate('Mais opções')+' · '+title);
   more.setAttribute('aria-expanded','false');
   const drop=action(translate('Descartar alterações'),()=>{
    if(d===live)discard();
    else{remove(d);render();}
   });
   drop.hidden=true;
   row.append(button,more,drop);
   fragment.append(row);
  }
  list.replaceChildren(fragment);
 }
 return {
  remember(list,doc){
   const focused=doc.activeElement,row=focused?.closest?.('.program-row');
   const index=row?[...row.querySelectorAll('input,button')].indexOf(focused):-1;
   return ()=>{
    if(index<0||focused.isConnected)return;
    const replacement=[...list.children].find(item=>item.dataset.operationId===row.dataset.operationId);
    const control=replacement?.querySelectorAll('input,button')[index];
    if(control&&!control.disabled)control.focus({preventScroll:true});
   };
  },
  get length(){return drafts.length;},
  get count(){return draftCount(drafts);},
  snapshot:()=>drafts.length?{drafts:structuredClone(drafts)}:{},
  restore(items=[]){drafts=structuredClone(items);},
  edited:chosen=>parkedEdits({drafts},chosen),
  edit:id=>drafts.find(d=>d.editingId===id),
  park(d){drafts.push(d);changed();},
  remove,
  transformed(remap,geometry=true){
   return drafts.map(d=>{
    const p=remap(structuredClone(d.parameters));
    return geometry?reviewParkedRegion(d,p):{...d,parameters:p};
   });
  },
  draw
 };
}
