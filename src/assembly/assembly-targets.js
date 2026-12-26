import {assemblyDisplayName,assemblyText} from './assembly-i18n.js';
import {subscribeLanguage} from '../i18n/i18n.js';

// Machining targets are an explicit snapshot of instance IDs, independent of
// the placement selection. A later duplicate never joins an existing cut.
export function createAssemblyTargets({getAssembly,getOperation,onChange,onPicking=()=>{},doc=globalThis.document}){
 const t=assemblyText;
 function el(tag,id='',cls=''){
  const node=doc.createElement(tag);
  if(id)node.id=id;
  if(cls)node.className=cls;
  return node;
 }
 const panel=el('div','asm-targets','asm-box'),heading=el('div','','asm-heading');
 panel.setAttribute('data-i18n-skip','');
 panel.setAttribute('role','group');
 panel.setAttribute('aria-labelledby','asm-target-title');
 const title=el('span','asm-target-title'),count=el('span','asm-target-count');
 count.setAttribute('aria-live','polite');
 heading.append(title,count);
 const actions=el('div','','asm-target-bar'),allLabel=el('label'),all=el('input','asm-target-all'),allText=el('span');
 all.type='checkbox';allLabel.append(all,allText);
 const pickButton=el('button','asm-pick-parts');
 pickButton.type='button';
 actions.append(allLabel,pickButton);
 const list=el('div','asm-target-list'),hint=el('div','asm-target-hint','asm-note');
 hint.setAttribute('role','status');
 panel.append(heading,actions,list,hint);
 doc.getElementById('panel-area').prepend(panel);

 let selected=null,choosing=false,signature='';
 const rows=new Map();
 const facing=()=>getOperation()==='face';
 function read(){
  const layout=getAssembly();
  if(!layout)return [];
  if(facing())return layout.instances.map(part=>part.id);
  if(selected===null)selected=new Set([layout.selectedId]);
  const ids=layout.instances.filter(part=>selected.has(part.id)).map(part=>part.id);
  // Drop deleted IDs even when the last selected part disappears. Reusing an
  // ID later must not silently select another model.
  if(ids.length!==selected.size)selected=new Set(ids);
  return ids;
 }
 function setPicking(active){
  if(choosing===active)return;
  choosing=active;
  onPicking(active);
 }
 function stop(){if(choosing){setPicking(false);sync();}}
 function replace(ids){
  if(!getAssembly()||facing())return;
  selected=new Set(ids);
  sync();
  onChange(read());
 }
 function toggle(id){
  const layout=getAssembly();
  if(!layout||facing()||!layout.instances.some(i=>i.id===id))return false;
  const ids=new Set(read());
  if(!ids.delete(id))ids.add(id);
  replace(ids);
  return true;
 }
 function showRows(parts){
  const layout=getAssembly(),stepIds=new Set(layout?.sources?.filter(s=>s.source?.step).map(s=>s.id));
  const next=JSON.stringify(parts.map(p=>[p.id,p.sourceId,assemblyDisplayName(layout,p),stepIds.has(p.sourceId)]));
  if(next===signature)return;
  signature=next;list.replaceChildren();rows.clear();
  const groups=new Map();
  for(const part of parts){
   if(!groups.has(part.sourceId))groups.set(part.sourceId,[]);
   groups.get(part.sourceId).push(part.id);
  }
  for(const part of parts){
   const {id,sourceId}=part,name=assemblyDisplayName(layout,part);
   const row=el('div','','asm-target-row'),label=el('label'),box=el('input'),text=el('span');
   box.type='checkbox';box.dataset.targetId=id;box.onchange=()=>toggle(id);
   text.textContent=stepIds.has(sourceId)?'STEP · '+name:name;label.title=name;label.append(box,text);
   row.append(label);
   const group=groups.get(sourceId);
   let copies=null;
   if(group.length>1&&group[0]===id){
    copies=el('button');copies.type='button';copies.dataset.targetSource=sourceId;
    copies.onclick=()=>replace([...read(),...group]);
    row.append(copies);
   }
   rows.set(id,{box,copies,group,name});
   list.append(row);
  }
 }
 function sync(){
  const layout=getAssembly(),whole=facing();
  const stock=doc.getElementById('areaMode')?.querySelector?.('option[value="stock"]');
  if(stock){
   if(layout&&!whole&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation())){
    stock.setAttribute('data-i18n-skip','');
    stock.textContent=t('stockParts').replace(/\.$/,'');
   }else if(stock.hasAttribute('data-i18n-skip')){
    stock.removeAttribute('data-i18n-skip');stock.textContent='Bloco inteiro';
   }
  }
  panel.hidden=!layout;
  if(!layout||whole)setPicking(false);
  if(!layout){selected=null;showRows([]);return;}
  const parts=layout.instances,ids=read();
  title.textContent=t('targets');
  count.textContent=ids.length+' / '+parts.length;
  actions.hidden=list.hidden=whole;
  if(!whole){
   all.checked=ids.length===parts.length;
   all.indeterminate=ids.length>0&&!all.checked;
   allText.textContent=t('allParts');
   pickButton.textContent=t(choosing?'doneParts':'pickPartView');
   pickButton.setAttribute('aria-pressed',String(choosing));
   showRows(parts);
   for(const [id,{box,copies,group,name}] of rows){
    box.checked=selected.has(id);
    if(copies){
     copies.textContent=t('allCopies');
     copies.title=t('copyHint')+' · '+name;
     copies.setAttribute('aria-label',copies.title);
     copies.disabled=group.every(member=>selected.has(member));
    }
   }
  }
  const useBounds=doc.getElementById('areaMode')?.value==='stock'&&!['drill','bore','thread','screwSeat','tap'].includes(getOperation());
  const key=whole?'wholeStock':choosing?'pickPartHint':!ids.length?'pickParts':useBounds?'stockParts':null;
  const hasCAD=!whole&&layout.sources?.some(s=>s.source?.step&&parts.some(p=>p.sourceId===s.id&&ids.includes(p.id)));
  hint.hidden=!key&&!hasCAD;
  hint.textContent=[key?t(key):'',hasCAD?t('meshParts'):''].filter(Boolean).join(' ');
  hint.classList.toggle('asm-target-warning',key==='pickParts');
 }
 all.onchange=()=>replace(all.checked?getAssembly().instances.map(part=>part.id):[]);
 pickButton.onclick=()=>{
  if(!getAssembly()||facing())return;
  setPicking(!choosing);
  sync();
 };
 function restore(ids){
  selected=new Set(Array.isArray(ids)?ids:[]);
  setPicking(false);sync();
 }
 function reset(){
  const part=getAssembly()?.selectedId;
  restore(part?[part]:[]);
 }
 const unsubscribe=subscribeLanguage(sync);
 sync();
 return {sync,read,restore,reset,picking:()=>choosing,pick:id=>choosing&&toggle(id),stop,
  destroy(){setPicking(false);unsubscribe();panel.remove();}};
}
