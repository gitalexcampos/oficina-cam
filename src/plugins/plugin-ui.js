import {pluginRegistry,selectedWorkbench} from './plugin-registry.js';
import {pluginText} from './plugin-labels.js';
import {vectorPanel,vectorAction} from './plugin-vector-ui.js';
import {showPluginAction} from './plugin-action.js';
import {cutsAction} from './plugin-cuts-ui.js';

function element(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
}
function button(cls,label){
 const b=element('button',cls);b.type='button';b.dataset.i18nSkip='';
 b.setAttribute('aria-label',label);b.title=label;return b;
}
function icon(data){
 const fallback=()=>{const glyph=element('span','plugin-glyph','◇');glyph.setAttribute('aria-hidden','true');return glyph;};
 if(!data)return fallback();
 const image=element('img','plugin-icon');
 image.alt='';image.loading='lazy';image.decoding='async';
 image.onerror=()=>image.replaceWith(fallback());
 image.src='data:image/png;base64,'+data;
 return image;
}
function section(parent,item){
 const title=element('h3',null,item.name);parent.append(title);
 function tree(root,items){
  const list=element('ul');root.append(list);
  for(const entry of items){
   const li=element('li');list.append(li);
   if(entry.children){
    const branch=element('details');li.append(branch);
    branch.append(element('summary',null,entry.name));tree(branch,entry.children);
   }else li.textContent=entry.name??entry;
  }
 }
 if(item.type!=='table')return tree(parent,item.items);
 const table=element('table');
 table.setAttribute('aria-label',item.name);
 for(const row of [item.columns,...item.rows]){
  const tr=table.insertRow();
  for(const value of row)tr.append(element(row===item.columns?'th':'td',null,value));
 }
 parent.append(table);
}

export function pluginUI(ports){
 const {ribbon,targets,options,switcher,tree,showOptions,syncWorkbench,getLanguage,subscribeLanguage}=ports;
 const t=key=>pluginText(getLanguage(),key);
 let view,registry,selection,bench,inspection,disposers=[],dismiss,closeAction,menuIndex=0,unsubscribe;
 const resize=()=>dismiss?.();
 function remove(){
  dismiss?.();closeAction?.();closeAction=null;
  for(const dispose of disposers.reverse())dispose();
  inspection?.dispose();inspection=null;disposers=[];bench=null;menuIndex=0;
 }
 function own(node){
  node.dataset.i18nSkip='';
  disposers.push(()=>node.remove());
  return node;
 }
 function command(action,display=action){
  const b=button('ribbon-command plugin-command',display.name+' · '+action.id);
  b.dataset.pluginCommand=action.key;
  b.append(icon(display.icon??action.icon),element('span','plugin-name',display.name));
  b.onclick=()=>{
   if(!b.isConnected||registry.commands.get(action.key)!==action)return;
   dismiss?.(true);closeAction?.();
   const done=()=>{closeAction=null;};
   if(action.operation)closeAction=cutsAction(action,ports,done);
   else if(action.vector){
    if(!bench?.actions.includes(action))return;
    closeAction=vectorAction(action,ports,inspection,done);
   }else closeAction=showPluginAction(action,ports,done);
  };
  return b;
 }
 function split(primary,entries,key,label,localKey){
  if(!entries.length)return;
  const group=own(element('div','ribbon-split plugin-split'));
  const toggle=button('ribbon-split-toggle',t('options')+' · '+label);
  const menu=element('div','ribbon-split-menu plugin-menu');
  // The existing primary keeps its authored language source through every
  // wrap / unwrap. Only contributed items opt out of native translation.
  menu.dataset.i18nSkip='';
  if(localKey)group.dataset.pluginSplit=localKey;
  else delete group.dataset.i18nSkip;
  primary.before(group);group.append(primary,toggle,menu);
  if(!localKey)disposers.push(()=>group.before(primary));
  toggle.id=key+'-toggle';menu.id=key+'-menu';
  toggle.append(element('span',null,'▾'));
  toggle.setAttribute('aria-controls',menu.id);
  menu.setAttribute('role','group');menu.setAttribute('aria-label',label);
  let items;
  function page(start){
   const size=24;
   items=entries.slice(start,start+size).map(({action,display})=>command(action,display));
   function step(direction){
    const b=button('ribbon-command',t(direction>0?'next':'previous'));
    b.textContent=b.title;
    b.onclick=()=>{page(start+size*direction);items[0].focus();};
    return b;
   }
   if(start+size<entries.length)items.push(step(1));
   if(start)items.unshift(step(-1));
   menu.replaceChildren(...items);
   menu.scrollTop=0;
  }
  page(0);
  function hide(restore=false){
   if(dismiss===hide)dismiss=null;
   menu.hidden=true;toggle.setAttribute('aria-expanded','false');
   if(restore)toggle.focus({preventScroll:true});
  }
  function show(index){
   dismiss?.();ports.closeNative();showOptions(false);
   dismiss=hide;menu.hidden=false;toggle.setAttribute('aria-expanded','true');
   menu.style.translate='';
   const {left,right,top}=menu.getBoundingClientRect();
   const shift=Math.max(8-left,Math.min(0,document.documentElement.clientWidth-right-8));
   menu.style.translate=shift+'px';
   menu.style.maxHeight=Math.max(70,window.innerHeight-top-10)+'px';
   if(index!==undefined)items.at(index).focus();
  }
  hide();
  toggle.onclick=()=>menu.hidden?show():hide();
  group.onfocusout=e=>{if(e.relatedTarget&&!group.contains(e.relatedTarget))hide();};
  group.onkeydown=e=>{
   const {key}=e;
   if(key==='Escape'&&!menu.hidden){e.preventDefault();e.stopPropagation();hide(true);return;}
   if(key!=='ArrowDown'&&key!=='ArrowUp'&&(menu.hidden||key!=='Home'&&key!=='End'))return;
   e.preventDefault();e.stopPropagation();
   const i=items.indexOf(e.target),n=items.length;
   if(menu.hidden||i===-1)show(key==='ArrowUp'||key==='End'?-1:0);
   else items[key==='Home'?0:key==='End'?n-1:(i+n+(key==='ArrowDown'?1:-1))%n].focus();
  };
  const outside=e=>{if(!menu.hidden&&!group.contains(e.target))hide();};
  document.addEventListener('pointerdown',outside);
  disposers.push(()=>document.removeEventListener('pointerdown',outside));
 }
 function groupAfter(anchor,label,key){
  const g=own(element('div','ribbon-group plugin-group')),row=element('div','ribbon-row');
  const caption=element('small','ribbon-caption',label);
  caption.title=label;g.dataset.pluginGroup=key;g.append(row,caption);anchor.after(g);
  return row;
 }
 function renderRibbon(){
  for(const target of ['project.open','project.save']){
   const items=registry.ribbon.filter(r=>r.target===target).map(r=>({action:r.actions[0],display:r}));
   if(items.length){
    const b=document.getElementById('ribbon-'+target.replace('.','-'));
    split(b,items,b.id,b.getAttribute('aria-label'));
   }
  }
  const anchors=new Map(),extra=[];
  let available=6;
  for(const r of registry.ribbon){
   if(r.placement==='menu')continue;
   const row=Object.hasOwn(targets,r.target)?targets[r.target]:bench?.key===r.target?targets.inspect:null;
   if(!row)continue;
   const cost=r.placement==='split'&&r.primary?1:r.actions.length;
   if(cost>available){extra.push(r);continue;}
   available-=cost;
   if(r.placement==='group'){
    const ownRow=groupAfter(anchors.get(row)??row.parentElement,r.name,r.key);
    anchors.set(row,ownRow.parentElement);
    for(const a of r.actions)ownRow.append(command(a));
   }else if(!r.primary){
    for(const a of r.actions)row.append(own(command(a)));
   }else{
    const primary=own(command(r.actions[0],r));row.append(primary);
    if(r.placement==='split')split(primary,r.actions.slice(1).map(action=>({action})),'plugin-'+(++menuIndex),r.name,r.key);
   }
  }
  // Bound the ribbon height even when dozens of packages contribute groups.
  if(extra.length){
   const more=button('ribbon-command plugin-command','Plugins');
   more.append(icon(),element('span','plugin-name','Plugins'));
   const row=groupAfter(ribbon.lastElementChild,'Plugins','overflow');row.append(more);
   const items=new Map();
   for(const r of extra)for(const action of r.actions){
    if(!items.has(action.key))items.set(action.key,{action,display:{...action,name:r.name+' · '+action.name}});
   }
   split(more,[...items.values()],'plugin-overflow','Plugins','overflow');
   more.onclick=()=>more.nextElementSibling.click();
  }
 }
 function renderWorkbench(){
  for(const w of registry.workbenches){
   const b=own(button('workbench-option',w.name+' · '+w.id));
   const text=element('span');
   text.append(element('strong',null,w.name),element('span',null,w.id));
   b.dataset.pluginWorkbench=w.key;b.setAttribute('aria-pressed',String(w===bench));
   b.append(icon(w.icon),text);
   b.onclick=()=>{
    if(!b.isConnected)return;
    showOptions(false);switcher.focus();
    restore({key:w.key,identity:w.identity});
    tree.scrollTop=0;
   };
   options.append(b);
  }
  if(!bench)return;
  const panel=own(element('div','plugin-panel'));panel.id='plugin-workbench';
  panel.setAttribute('role','region');panel.setAttribute('aria-label',bench.name);
  const close=button('',t('close'));close.id='plugin-workbench-close';close.textContent='×';
  close.onclick=()=>{if(close.isConnected){restore();switcher.focus();}};
  panel.append(close,element('strong',null,bench.name),element('small',null,bench.id));
  for(const a of bench.actions)panel.append(command(a));
  for(const item of bench.sections)section(panel,item);
  if(bench.actions.some(a=>a.vector))inspection=vectorPanel(panel,ports);
  tree.prepend(panel);
 }
 function restore(value,force=false){
  if(!force&&!value&&!selection){
   dismiss?.();closeAction?.();closeAction=null;showOptions(false);return;
  }
  remove();selection=value;
  if(registry){
   bench=selectedWorkbench(registry,selection);
   if(!bench)selection=null;
   renderRibbon();renderWorkbench();
  }
  syncWorkbench();
 }
 function render(next){
  if(document.hidden){suspend();return;}
  if(!view&&next.records.length){
   unsubscribe=subscribeLanguage(()=>{if(view)render(view);});
   window.addEventListener('resize',resize);
  }
  if(!next.records.length){selection=null;suspend();return;}
  view=next;registry=pluginRegistry(view,getLanguage());restore(selection,true);
 }
 function suspend(){
  unsubscribe?.();unsubscribe=null;
  window.removeEventListener('resize',resize);
  remove();view=registry=null;
  showOptions(false);syncWorkbench();
 }
 function review({calculation:c}){
  const action=registry?.commands.get(c.packageId+':'+c.action);
  if(!action?.operation||action.operation.id!==c.operation||action.operation.family!==c.family)return false;
  dismiss?.(true);closeAction?.();
  closeAction=cutsAction(action,ports,()=>{closeAction=null;});
  return true;
 }
 return {render,suspend,restore,review,current:()=>selection,active:()=>bench};
}
