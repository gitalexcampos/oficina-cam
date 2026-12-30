// @ts-check
// The layout is a per-device preference, independent of pointer event handling.
const layoutKey='oficina-cam.workspace-layout.v1';
export function tabletLayout(coarse,width,height,preference='auto'){
 const compact=coarse||width<950||height<560;
 const active=preference==='tablet'||(preference!=='classic'&&compact);
 const editor=width<600?Math.min(width,316):Math.min(316,Math.round(width*.52));
 return {active,narrow:width<940,short:height<530,editor};
}

const picks=[
 'pick-zero','pick-curved-boundary','pick-cavity','pick-dxf-profile','pick-model-lines','pick-drill-holes',
 'z-pick-region','profile-pick-tabs','asm-pick-parts','rr-pick'
].map(id=>'#'+id).concat('.lead-buttons button[id$="-pick"]');

export function installTabletWorkspace({doc,ribbon,tree,inspector,fileCommands,ops,actions,libraryCommands,translate,subscribe}){
 const web=!!doc.querySelector('meta[name="oficina-web"]');
 const win=doc.defaultView;
 const coarse=win.matchMedia('(pointer: coarse)');
 const label=doc.createElement('label');
 const caption=doc.createElement('span');
 const choice=doc.createElement('select');
 choice.id='workspace-layout';
 label.setAttribute('data-i18n-skip','');
 label.append(caption,choice);
 doc.getElementById('settings-language').parentElement.after(label);
 const modes=['auto','classic','tablet'];
 for(const value of modes){
  const option=doc.createElement('option');
  option.value=value;
  choice.append(option);
 }
 function renderPreference(){
  caption.textContent=translate('Modo de interface');
  ['Automático','Modo clássico','Modo tablet'].forEach((name,i)=>{choice.options[i].textContent=translate(name);});
 }
 renderPreference();
 subscribe(renderPreference);
 try{
  const saved=win.localStorage.getItem(layoutKey);
  if(modes.includes(saved))choice.value=saved;
 }catch{/* Private browsing can disable storage. */}
 let dispose;
 function update(){
  const {active}=tabletLayout(coarse.matches,win.innerWidth,win.innerHeight,choice.value);
  if(active&&!dispose)dispose=activate();
  else if(!active&&dispose){
   dispose();
   dispose=null;
  }
 }
 choice.onchange=()=>{
  try{win.localStorage.setItem(layoutKey,choice.value);}catch{/* Keep this window usable. */}
  update();
 };
 coarse.addEventListener('change',update);
 win.addEventListener('resize',update);
 update();

 function activate(){
  const body=doc.body;
  const byId=id=>doc.getElementById(id);
  const heading=byId('inspector-title');
  const viewport=byId('view').parentElement;
  const cleanup=[];
  const controller=new AbortController();
  const on=(el,name,fn,capture=false)=>el.addEventListener(name,fn,{signal:controller.signal,capture});
  function observe(el,fn,options){
   const observer=new win.MutationObserver(fn);
   observer.observe(el,options);
   cleanup.push(()=>observer.disconnect());
  }
  function add(parent,tag,cls){
   const node=doc.createElement(tag);
   node.className=cls;
   parent.append(node);
   cleanup.push(()=>node.remove());
   return node;
  }
  const labels=new Map();
  function button(parent,name,label,click){
   const node=add(parent,'button',name);
   node.type='button';
   labels.set(node,label);
   node.setAttribute('data-i18n-skip','');
   on(node,'click',click);
   return node;
  }
  function move(node,parent){
   const slot=doc.createComment('desktop');
   node.before(slot);
   parent.append(node);
   cleanup.push(()=>slot.replaceWith(node));
  }
  body.classList.add('tablet');
  const tabs=byId('project-tabs');
  const version=byId('web-version');
  const updater=byId('desktop-update');
  if(tabs&&version){
   move(version,tabs);
   tabs.prepend(version);
  }else if(tabs&&updater){
   // The desktop adds the e-book and chat beside its updater after the workspace mounts.
   // Keep that anchor in its header so changing layouts never strands those controls.
   const badge=button(tabs,'touch-version','',()=>updater.click());
   labels.delete(badge);
   tabs.prepend(badge);
   const syncVersion=()=>{
    badge.textContent='v'+doc.querySelector('meta[name="application-version"]').content;
    badge.title=updater.title||updater.textContent;
    badge.disabled=updater.disabled;
   };
   observe(updater,syncVersion,{attributes:true,childList:true,characterData:true,subtree:true});
   syncVersion();
  }
  const project=button(viewport,'touch-project','Projeto',()=>panel('tree'));
  const files=add(tree,'div','touch-files');
  tree.prepend(files);
  const title=add(files,'div','touch-tree-title');
  const treeName=add(title,'strong','');
  treeName.setAttribute('data-i18n-skip','');
  const collapse=button(title,'touch-collapse','Recolher painel',()=>panel(''));
  move(fileCommands.parentElement,files);
  const fold=button(inspector.querySelector('.inspector-heading'),'touch-fold','Recolher painel',()=>panel(''));
  heading.after(fold);
  const restore=button(viewport,'touch-restore','',()=>panel('edit'));
  const preview=add(viewport,'div','touch-picking');
  const summary=add(preview,'span','touch-summary');
  summary.setAttribute('data-i18n-skip','');
  const finish=button(preview,'touch-finish','Concluir',()=>{
   // Use the active command's own toggle. In particular, Esc also closes the inspector.
   activePick()?.click();
  });
  const legend=button(viewport,'touch-legend','Legenda',()=>toggle(legend,'show-legend'));
  const dimensions=button(viewport,'touch-size','Bloco',()=>toggle(dimensions,'show-size'));
  const more=add(libraryCommands.parentElement,'div','touch-more-panel');
  move(libraryCommands,more);
  move(doc.querySelector('body > header'),more);
  const offline=add(more,'div','touch-offline');
  offline.setAttribute('role','status');
  offline.setAttribute('data-i18n-skip','');
  const worker=web?win.navigator.serviceWorker:null;
  offline.hidden=!web;
  let offlineText='Preparando uso offline…',missing='';
  function status(message,asset=''){
   offlineText=message;
   missing=asset;
   offline.textContent=translate(message)+(asset?' · '+asset:'');
   offline.classList.toggle('touch-missing',!!asset);
  }
  function offlineReady(){
   // First install leaves this page uncontrolled until the user chooses to reopen.
   status(worker.controller?'Disponível offline':'Salve o projeto e reabra o aplicativo para usar offline.');
  }
  function registering(registration){
   if(!registration)return status('Conecte-se para preparar o uso offline.');
   function watch(){
    const job=registration.installing;
    if(!job)return;
    on(job,'statechange',()=>{
     if(job.state==='redundant'&&!missing&&!registration.active)status('Conecte-se para preparar o uso offline.');
     if(job.state==='installed'&&registration.active)status('Salve os projetos e feche todas as abas para atualizar.');
     if(job.state==='activated')offlineReady();
    });
   }
   if(registration.waiting)status('Salve os projetos e feche todas as abas para atualizar.');
   else if(registration.active)offlineReady();
   watch();
   on(registration,'updatefound',watch);
  }
  function prepare(){
   if(!worker)return status('Conecte-se para preparar o uso offline.');
   worker.register('./oficina-sw.js',{updateViaCache:'none'}).then(registering,()=>{
    if(!missing)status('Conecte-se para preparar o uso offline.');
   });
  }
  if(worker){
   on(worker,'message',event=>{
    if(event.data?.type==='oficina-missing'){
     status('Falta para uso offline',event.data.name);
    }
   });
   on(win,'online',prepare);
  }
  if(web)prepare();
  const opsGroup=ops.parentElement,actionGroup=actions.parentElement,moreGroup=more.parentElement;
  const menus=[opsGroup,actionGroup,moreGroup];
  function toggle(node,name){
   node.setAttribute('aria-expanded',String(viewport.classList.toggle(name)));
  }
  /** @param {Element|null} [open] */
  function menu(open=null){
   for(const group of menus){
    group.classList.toggle('touch-expanded',open===group);
    group.querySelector('.touch-trigger').setAttribute('aria-expanded',String(open===group));
   }
  }
  function dropdown(group,id,label){
   group.classList.add(id);
   const trigger=button(group,'touch-trigger',label,()=>menu(group.classList.contains('touch-expanded')?null:group));
   cleanup.push(()=>group.classList.remove(id,'touch-expanded'));
   return trigger;
  }
  // Delegate to the existing commands, including their capability and busy checks.
  const quick=add(ribbon,'div','touch-quick');
  opsGroup.before(quick);
  for(const id of ['contours2d','parallel']){
   const source=ops.querySelector('[data-cam-help="'+id+'"]');
   const shortcut=button(quick,'touch-shortcut','',()=>{
    menu();
    source.click();
   });
   labels.delete(shortcut);
   shortcut.dataset.shortcut=id;
   shortcut.append(source.querySelector('svg').cloneNode(true));
   const text=add(shortcut,'span','');
   function sync(){
    const label=source.querySelector('span').textContent;
    text.textContent=label;
    shortcut.title=label;
    shortcut.setAttribute('aria-label',label);
    shortcut.hidden=source.hidden;
    shortcut.disabled=source.disabled;
   }
   observe(source,sync,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden']});
   sync();
  }
  const switcher=byId('ribbon-four-axis');
  const choices=byId('workbench-options');
  let lastIcon=null;
  function modeIcon(){
   const selected=choices.querySelector('[aria-pressed=true] svg');
   if(selected===lastIcon)return;
   lastIcon=selected;
   switcher.querySelector('.touch-mode-icon')?.remove();
   if(!selected)return;
   const icon=selected.cloneNode(true);
   icon.classList.add('touch-mode-icon');
   switcher.prepend(icon);
  }
  observe(choices,modeIcon,{attributes:true,subtree:true,attributeFilter:['aria-pressed'],childList:true});
  cleanup.push(()=>switcher.querySelector('.touch-mode-icon')?.remove());
  modeIcon();
  const operation=dropdown(opsGroup,'touch-ops','Operação');
  const simulate=dropdown(actionGroup,'touch-sim','Simular');
  const tools=dropdown(moreGroup,'touch-more','Mais opções');
  function panel(dock){
   menu();
   body.dataset.dock=dock;
   project.hidden=dock==='tree';
   project.setAttribute('aria-expanded',String(dock==='tree'));
   restore.hidden=inspector.hidden||dock==='edit';
   restore.textContent=heading.textContent;
  }
  function activePick(){
   return doc.querySelector(':is('+picks.join(',')+')[aria-pressed=true]');
  }
  let picking=null;
  function selection(){
   const target=activePick();
   if(target!==picking){
    if(target)panel('');
    else if(picking&&!inspector.hidden)panel('edit');
    picking=target;
   }
   preview.hidden=!picking;
   if(!picking)return;
   const zero=target.id==='pick-zero';
   const hint=byId(zero?'zero-pick-message':'area-message');
   const count=byId('area-summary');
   const parts=byId('asm-targets');
   let label=hint&&!hint.hidden?hint.textContent:target.textContent;
   if(target.id==='asm-pick-parts')label+=' · '+parts.querySelectorAll('input:checked').length;
   else if(!zero&&target.closest('#panel-area')&&!count.hidden)label+=' · '+count.textContent;
   if(summary.textContent!==label)summary.textContent=label;
   finish.textContent=zero||target.id==='rr-pick'?translate('Cancelar'):translate('Concluir');
  }
  function localize(){
   status(offlineText,missing);
   treeName.textContent=translate('Projeto');
   for(const el of tree.querySelectorAll('.touch-context'))el.setAttribute('aria-label',translate('Mais opções'));
   for(const [node,label] of labels){
    const name=translate(label);
    if(node===operation||node===simulate){
     const text=doc.createElement('span');
     text.textContent=node===operation?'+ '+name:'▷ '+name;
     node.replaceChildren(text);
    }else node.textContent=node===fold?'›':node===collapse?'‹':node===tools?'•••':name;
    if(label)node.setAttribute('aria-label',name);
   }
   restore.textContent=heading.textContent;
   selection();
  }
  cleanup.push(subscribe(localize));
  const contextTargets='.operation-node,#tree-model,#tree-models-heading,.asm-tree [data-instance]';
  function contextButtons(){
   for(const node of tree.querySelectorAll(contextTargets)){
    if(node.nextElementSibling?.classList.contains('touch-context'))continue;
    const more=doc.createElement('button');
    more.className='touch-context';
    more.type='button';
    more.textContent='•••';
    more.setAttribute('aria-label',translate('Mais opções'));
    more.onclick=event=>{
     event.stopPropagation();
     const {left,bottom}=more.getBoundingClientRect();
     node.dispatchEvent(new win.MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:left,clientY:bottom}));
    };
    node.after(more);
   }
  }
  // Rows are replaced by the project renderer. Dispose detached menu buttons with their rows.
  observe(tree,contextButtons,{childList:true,subtree:true});
  contextButtons();
  const panels=inspector.querySelector('.inspector-tabs');
  const presetConfirm=byId('preset-library-confirm');
  if(presetConfirm)observe(presetConfirm,()=>{
   if(!presetConfirm.hidden&&!inspector.hidden)panel('edit');
  },{attributes:true,attributeFilter:['hidden']});
  observe(panels,()=>{if(!inspector.hidden)panel('edit');},{childList:true});
  observe(inspector,()=>panel(inspector.hidden?'':'edit'),{attributes:true,attributeFilter:['hidden']});
  observe(byId('project-name'),()=>panel('tree'),{attributes:true,attributeFilter:['data-file-name']});
  observe(heading,()=>{restore.textContent=heading.textContent;},{childList:true,subtree:true,characterData:true});
  observe(inspector,selection,{attributes:true,attributeFilter:['aria-pressed'],subtree:true});
  for(const id of ['pick-zero','area-message','zero-pick-message','area-summary']){
   observe(byId(id),selection,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-pressed']});
  }
  on(doc,'pointerdown',e=>{
   if(!menus.some(group=>group.contains(e.target)))menu();
  },true);
  on(doc,'keydown',e=>{
   if(e.key==='Escape'&&menus.some(group=>group.classList.contains('touch-expanded'))){
    menu();
    e.preventDefault();
    e.stopImmediatePropagation();
   }
  },true);
  on(doc,'click',e=>{
   const command=e.target.closest('.ribbon-command,#app-settings-button');
   if(command){
    menu();
    if(!inspector.hidden&&body.dataset.dock!=='edit'&&command.getAttribute('aria-expanded')==='true'){
     e.preventDefault();
     e.stopImmediatePropagation();
     panel('edit');
    }
   }
   if(e.target.closest('#save-operation'))win.requestAnimationFrame(()=>{if(inspector.hidden)panel('');});
  },true);
  function resize(){
   const visual=win.visualViewport;
   const height=visual?.scale===1?Math.round(visual.height):win.innerHeight;
   const {short,narrow,editor}=tabletLayout(coarse.matches,win.innerWidth,height,choice.value);
   body.classList.toggle('touch-short',short);
   body.classList.toggle('touch-narrow',narrow);
   body.style.setProperty('--touch-height',height+'px');
   body.style.setProperty('--touch-edit',editor+'px');
   body.style.setProperty('--touch-top',(visual?.scale===1?visual.offsetTop:0)+'px');
   const field=doc.activeElement;
   if(field?.matches('input,textarea,select')&&inspector.contains(field)){
    win.requestAnimationFrame(()=>field.scrollIntoView({block:'nearest',inline:'nearest'}));
   }
  }
  on(win,'resize',resize);
  if(win.visualViewport){
   on(win.visualViewport,'resize',resize);
   on(win.visualViewport,'scroll',resize);
  }
  localize();
  panel(inspector.hidden?'':'edit');
  resize();
  return ()=>{
   controller.abort();
   for(const clean of cleanup.reverse())clean?.();
   for(const node of tree.querySelectorAll('.touch-context'))node.remove();
   viewport.classList.remove('show-legend','show-size');
   body.classList.remove('tablet','touch-short','touch-narrow');
   delete body.dataset.dock;
   for(const key of ['height','edit','top'])body.style.removeProperty('--touch-'+key);
  };
 }
}
