// @ts-check
// A shortcut is a reference to the existing command, never a second operation handler.
const storageKey='oficina-cam.tablet-shortcuts.v1';

export function tabletShortcutIds(saved,known){
 const values=Array.isArray(saved)?saved:['contours2d','parallel'];
 return [...new Set(values.filter(id=>known.has(id)))];
}

/** @param {string|null} [before] */
export function moveTabletShortcut(ids,id,pin,before=null){
 if(id===before&&pin)return ids;
 const next=ids.filter(item=>item!==id);
 if(pin){
  const index=next.indexOf(before);
  next.splice(index<0?next.length:index,0,id);
 }
 return next;
}

export function installTabletShortcuts({doc,ops,operation,settings,translate,menu,on,cleanup}){
 const win=doc.defaultView;
 const group=ops.parentElement;
 const sources=new Map();
 for(const command of ops.querySelectorAll('.ribbon-command[data-cam-help],.ribbon-command[data-rotary-action]')){
  const id=command.dataset.rotaryAction?'rotary-'+command.dataset.rotaryAction:command.dataset.camHelp;
  sources.set(id,command);
 }
 let saved;
 try{saved=JSON.parse(win.localStorage.getItem(storageKey)??'null');}catch{/* Use the initial pair. */}
 let ids=tabletShortcutIds(saved,sources);
 let editing=false;
 /**
  * @type {{item:HTMLButtonElement, id:string, pointer:number, x:number, y:number,
  *         target?:HTMLElement, ghost?:HTMLElement, before?:string} | null}
  */
 let drag=null;
 let signature='';
 /** @param {Element|null} [parent] */
 function create(tag,className,parent=null){
  const node=doc.createElement(tag);
  node.className=className;
  if(tag==='button')node.type='button';
  node.setAttribute('data-i18n-skip','');
  parent?.append(node);
  return node;
 }
 const quick=create('div','touch-quick');
 const pencil=create('button','touch-edit');
 const setting=create('button','touch-edit-setting');
 const editor=create('div','touch-customize',group);
 editor.id='tablet-shortcuts';
 editor.setAttribute('role','region');
 group.before(quick);
 group.after(pencil);
 settings.after(setting);
 pencil.setAttribute('aria-controls',editor.id);
 setting.setAttribute('aria-controls',editor.id);
 const icon=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 icon.setAttribute('viewBox','0 0 24 24');
 icon.setAttribute('aria-hidden','true');
 const path=doc.createElementNS(icon.namespaceURI,'path');
 icon.append(path);
 pencil.append(icon);
 const head=create('div','touch-edit-head',editor);
 const title=create('strong','',head);
 const help=create('span','',head);
 const done=create('button','touch-edit-done',head);
 const pins=create('div','touch-pins',editor);
 const catalog=create('div','touch-catalog',editor);
 const pinLabel=create('strong','',pins);
 const allLabel=create('strong','',catalog);
 const pinned=create('div','touch-tiles',pins);
 const available=create('div','touch-tiles',catalog);
 const nameOf=source=>source.querySelector('span')?.textContent.trim()||source.title;
 function tile(id,parent){
  const source=sources.get(id);
  const item=create('button',parent===quick?'touch-shortcut':'touch-tile',parent);
  item.dataset.shortcut=id;
  const name=nameOf(source);
  const action=ids.includes(id)?'Remover dos atalhos':'Adicionar aos atalhos';
  item.title=editing?translate(action)+' · '+name:name;
  item.setAttribute('aria-label',item.title);
  item.disabled=!editing&&source.disabled;
  item.append(source.querySelector('svg').cloneNode(true));
  create('span','',item).textContent=name;
  if(parent!==quick){
   const sign=create('b','',item);
   sign.textContent=parent===pinned?'−':'+';
   sign.setAttribute('aria-hidden','true');
  }
 }
 function render(force=false){
  const visible=[...sources].filter(([,source])=>!source.hidden&&nameOf(source));
  const key=JSON.stringify(visible.map(([id,source])=>[id,nameOf(source),source.disabled]));
  if(!force&&key===signature)return;
  signature=key;
  cancelDrag();
  const visibleIds=new Set(visible.map(([id])=>id));
  const selected=ids.filter(id=>visibleIds.has(id));
  quick.replaceChildren();
  for(const id of selected)tile(id,quick);
  quick.hidden=!editing&&!selected.length;
  pinned.replaceChildren();
  available.replaceChildren();
  if(!editing)return;
  for(const id of selected)tile(id,pinned);
  for(const [id] of visible)if(!ids.includes(id))tile(id,available);
  if(!selected.length)create('span','touch-empty',pinned).textContent=translate('Arraste para cá');
 }
 function localize(){
  const text=translate('Editar atalhos de operações');
  pencil.title=editing?translate('Concluir'):text;
  pencil.setAttribute('aria-label',pencil.title);
  editor.setAttribute('aria-label',text);
  setting.textContent=title.textContent=text;
  done.textContent=translate('Concluir');
  help.textContent=translate('Arraste pelo ícone ou toque para mover.');
  pinLabel.textContent=translate('Atalhos');
  quick.setAttribute('aria-label',pinLabel.textContent);
  allLabel.textContent='+ '+translate('Operações');
  render(true);
 }
 function setEditing(value){
  if(editing===value&&pencil.hasAttribute('aria-expanded'))return;
  cancelTap();
  editing=value;
  group.classList.toggle('touch-editing',value);
  editor.hidden=!value;
  pencil.setAttribute('aria-expanded',String(value));
  path.setAttribute('d',value?'M4 12l5 5L20 6':'M4 16L16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1z M14 6l4 4');
  localize();
 }
 function openEditor(){
  menu(group);
  setEditing(true);
  done.focus({preventScroll:true});
 }
 function closeEditor(){
  menu();
  pencil.focus({preventScroll:true});
 }
 /** @param {string|null} [before] */
 function change(id,pin,before=null){
  if(!sources.has(id))return;
  ids=moveTabletShortcut(ids,id,pin,before);
  try{win.localStorage.setItem(storageKey,JSON.stringify(ids));}catch{/* Keep the in-memory selection. */}
  render(true);
  if(pin)quick.querySelector('[data-shortcut="'+id+'"]')?.scrollIntoView({inline:'nearest',block:'nearest'});
 }
 function activate(event){
  const button=event.target.closest('[data-shortcut]');
  if(!button)return;
  const id=button.dataset.shortcut;
  if(editing){
   const pin=!ids.includes(id);
   change(id,pin);
   const item=(pin?pinned:available).querySelector('[data-shortcut="'+id+'"]');
   if(event.detail===0)item?.focus();
   return;
  }
  if(event.currentTarget!==quick||!quick.contains(button))return;
  const source=sources.get(id);
  if(!source||source.hidden||source.disabled)return;
  menu();
  source.click();
 }
 function cancelDrag(){
  if(!drag)return;
  drag.ghost?.remove();
  drag.target?.classList.remove('touch-drop');
  drag.item.classList.remove('touch-dragging');
  drag=null;
 }
 function begin(event){
  if(!editing||drag||!event.isPrimary||event.button!==0)return;
  const item=event.target.closest('[data-shortcut]');
  if(!item)return;
  item.setPointerCapture(event.pointerId);
  drag={item,id:item.dataset.shortcut,pointer:event.pointerId,x:event.clientX,y:event.clientY};
 }
 function move(event){
  if(!drag||drag.pointer!==event.pointerId)return;
  const {clientX:x,clientY:y}=event;
  if(!drag.ghost){
   if(Math.hypot(x-drag.x,y-drag.y)<7)return;
   drag.item.classList.add('touch-dragging');
   /** @type {HTMLElement} */
   const ghost=create('div','touch-drag-ghost',doc.body);
   drag.ghost=ghost;
   drag.ghost.textContent=nameOf(sources.get(drag.id));
   drag.ghost.setAttribute('aria-hidden','true');
  }
  drag.ghost.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-120%)';
  const hit=doc.elementFromPoint(x,y);
  const target=[quick,pins,operation,catalog].find(el=>el.contains(hit));
  if(target!==drag.target){
   drag.target?.classList.remove('touch-drop');
   target?.classList.add('touch-drop');
   drag.target=target;
  }
  drag.before=hit?.closest('[data-shortcut]')?.dataset.shortcut;
 }
 function end(event){
  if(!drag||drag.pointer!==event.pointerId)return;
  move(event);
  const {ghost,id,item,target,before}=drag;
  cancelDrag();
  if(!ghost)return;
  // A captured pointer can still synthesize a click after a cancelled drop.
  const swallow=e=>{
   e.preventDefault();
   e.stopImmediatePropagation();
  };
  item.addEventListener('click',swallow,{once:true,capture:true});
  win.setTimeout(()=>item.removeEventListener('click',swallow,true),350);
  if(target)change(id,target===quick||target===pins,before);
 }
 for(const area of [quick,editor]){
  on(area,'click',activate);
  on(area,'pointerdown',begin);
  on(area,'pointermove',move);
  on(area,'pointerup',end);
  on(area,'pointercancel',cancelDrag);
  on(area,'lostpointercapture',cancelDrag);
 }
 on(pencil,'click',()=>editing?closeEditor():openEditor());
 on(setting,'click',openEditor);
 // Chromium can omit the compatibility click on the first tap after an icon drag.
 // Finish the tap on its own button and suppress any duplicate click on the panel below.
 /** @type {Touch|null} */
 let tap=null;
 const cancelTap=()=>{tap=null;};
 on(doc,'touchstart',event=>{
  const control=done.contains(event.target)||pencil.contains(event.target);
  tap=control&&event.touches.length===1?event.touches[0]:null;
 },true);
 function sameTap(point){
  return tap&&point?.identifier===tap.identifier&&Math.hypot(point.clientX-tap.clientX,point.clientY-tap.clientY)<7;
 }
 for(const button of [done,pencil]){
  on(button,'touchmove',event=>{
   if(!sameTap(event.touches[0]))cancelTap();
  });
  on(button,'touchcancel',cancelTap);
  on(button,'touchend',event=>{
   const point=event.changedTouches[0];
   const activate=!event.touches.length&&sameTap(point)&&button.contains(doc.elementFromPoint(point.clientX,point.clientY));
   cancelTap();
   if(!event.cancelable||event.defaultPrevented)return;
   event.preventDefault();
   if(activate)button.click();
  });
 }
 on(win,'blur',cancelTap);
 on(done,'click',closeEditor);
 on(win,'blur',cancelDrag);
 const observer=new win.MutationObserver(()=>render());
 observer.observe(ops,{attributes:true,attributeFilter:['disabled','hidden'],childList:true,subtree:true,characterData:true});
 cleanup.push(()=>{
  cancelDrag();
  observer.disconnect();
  group.classList.remove('touch-editing');
  for(const node of [pencil,setting,editor,quick])node.remove();
 });
 setEditing(false);
 return {localize,close:()=>setEditing(false),contains:target=>pencil.contains(target)||quick.contains(target)};
}
