import {createPackingDialog} from './assembly-pack-ui.js';
import {setMeasureReadout} from '../ui/unit-display.js';
import {assemblyDisplayName,assemblyText} from './assembly-i18n.js';
import {subscribeLanguage,translateText} from '../i18n/i18n.js';
import {createAssemblyView} from './assembly-view.js';
import {instanceGeometry,assemblyWarnings,duplicateInstance,patternInstances,rotateInstance,removeInstance,validateAssembly} from './assembly.js';
import {MODEL_ACCEPT} from '../importers/model-import.js';

// All positions are absolute stock coordinates. A gesture previews a new
// placement without changing the document until the pointer is released.
export function createAssemblyUI({get,enabled,canRemove,placeholder,desktop,open,transition,commit,files,links,busy,notify,getFixtures=()=>[]}){
 const $=id=>document.getElementById(id),t=assemblyText;
 const elem=(tag,cls,html='')=>{const n=document.createElement(tag);n.className=cls;n.setAttribute('data-i18n-skip','');n.innerHTML=html;return n;};
 const label=k=>'<span data-label="'+k+'"></span>';
 const button=(id,k)=>'<button type="button" id="asm-'+id+'">'+label(k)+'</button>';
 const num=(id,k,val='',attrs='step="any"')=>'<label>'+(k.length===1?k:label(k))+'<input id="asm-'+id+'" type="number" value="'+val+'" '+attrs+'></label>';
 const axes=['X','Y','Z'],near=['left','front','bottom'],far=['right','back','top'];
 const stock=$('panel-stock').querySelector('section');
 const mode=elem('label','assembly-mode',label('mode')+'<select id="assembly-mode"><option value="margins" data-label="margins"></option><option value="fixed" data-label="fixed"></option></select>');
 stock.querySelector('.field-grid').before(mode);
 const ui=elem('div','asm-panel',`
 <div class="asm-heading">${label('size')}</div>
 <div class="asm-three">${axes.map((k,i)=>num('size-'+i,k)).join('')}</div>
 <div class="asm-actions">${button('local','local')}${desktop?button('cad','cad'):''}</div>
 <div class="asm-actions asm-arrange-actions">${button('fill','packFill')}${button('nest','packNest')}</div>
 <input id="asm-files" type="file" multiple hidden>
 <div id="asm-browser" class="asm-box" hidden>
  <div class="asm-heading">SolidCraft ${button('refresh','refresh')}</div>
  <div class="asm-note">${label('choose')}</div><div id="asm-docs"></div>
  <label class="asm-check"><input type="checkbox" id="asm-new-auto" checked>${label('auto')}</label>
  <div class="asm-actions">${button('connect','link')}${button('close-cad','cancel')}</div>
 </div>
 <div id="asm-feedback" role="status" hidden></div>
 <div class="asm-box">
  <div class="asm-heading">${label('position')}<span id="asm-total"></span></div>
  <label>${label('name')}<input id="asm-name" type="text" maxlength="255"></label>
  <div class="asm-note" id="asm-source"></div>
  <div id="asm-linked" hidden><div id="asm-link-status" role="status"></div>
   <div id="asm-shared" class="asm-note" hidden>${label('shared')}</div>
   <label class="asm-check"><input type="checkbox" id="asm-auto">${label('auto')}</label>
   <div class="asm-actions">${button('update','update')}${button('unlink','disconnect')}</div>
  </div>
  <div class="asm-actions">${button('duplicate','duplicate')}${button('pattern','pattern')}${button('remove','remove')}</div>
  <div id="asm-array" hidden>
   <div class="asm-two">${num('columns','columns',2,'min="1" max="256" step="1"')}${num('rows','rows',2,'min="1" max="256" step="1"')}${num('gap-x','gapX',5,'min="0" step="any"')}${num('gap-y','gapY',5,'min="0" step="any"')}</div>
   <label class="asm-check"><input type="checkbox" id="asm-center-pattern" checked>${label('centerPattern')}</label>
   <div id="asm-pattern-count" role="status"></div>
   <div class="asm-actions">${button('apply','apply')}${button('cancel','cancel')}</div>
  </div>
 </div>
 <div class="asm-heading">${label('distances')}</div>
 ${axes.map((k,i)=>'<div class="asm-offsets">'+num('min-'+i,near[i])+'<button type="button" id="asm-center-'+i+'">↔ '+k+'</button>'+num('max-'+i,far[i])+'</div>').join('')}
 <div class="asm-actions">${button('base','alignBase')}${button('top','alignTop')}</div>
 <div class="asm-heading">${label('rotation')}${button('reset','reset')}</div>
 <div class="asm-three">${axes.map((k,i)=>'<div>'+num('rot-'+i,k)+'<div class="asm-actions"><button type="button" data-turn="'+i+'" data-step="-90">−90°</button><button type="button" data-turn="'+i+'" data-step="90">+90°</button></div></div>').join('')}</div>
 <div class="asm-note" id="asm-return"></div>
 <div class="asm-stage">${label('stage')}</div>`);
 stock.append(ui);
 const tree=elem('div','asm-tree'),add=elem('button','tree-link asm-add','＋ '+label('add'));
 add.type='button';add.id='asm-add';$('tree-model').after(tree,add);
 const menu=elem('div','tree-context-menu asm-menu');menu.hidden=true;menu.setAttribute('role','menu');document.body.append(menu);
 const canvas=elem('canvas','asm-surface'),overlay=elem('canvas','asm-surface'),badge=elem('div','asm-badge'),view=$('view');
 canvas.id='asm-view';overlay.id='asm-overlay';badge.id='asm-badge';badge.setAttribute('role','status');
 view.after(canvas,overlay,badge);
 const field=k=>$('asm-'+k),on=(id,fn)=>{field(id).onclick=fn;};
 const current=a=>a.instances.find(i=>i.id===a.selectedId);
 const value=(id,n)=>{const f=field(id),v=Number(n.toFixed(6));if(f.valueAsNumber!==v)f.value=String(v);};
 const packing=createPackingDialog({get,commit,getFixtures});
 let preview=null,last=null,lastTree='',docs=[],browserVersion=0,locked=false,dragging=false;
 function message(text='',error=false){
  const n=field('feedback');n.textContent=text;n.hidden=!text;n.classList.toggle('asm-error',error);
  if(text&&error)notify(text);
 }
 const reason=e=>e?.message?.startsWith('assembly.')?t(e.message):translateText(e?.message||t('invalid'));
 const check=()=>{if(busy()||locked)throw Error(t('wait'));};
 function action(fn){
  try{check();message();fn();}catch(e){sync();message(reason(e),true);}
 }
 function mutate(fn){action(()=>{const a=get();commit(validateAssembly(fn(a,current(a))));});}
 function setPart(a,part,patch){return {...a,instances:a.instances.map(i=>i===part?{...i,...patch}:i)};}
 function position(a,part,i,v){const p=part.position.slice();p[i]=v;return setPart(a,part,{position:p});}
 function select(id,show=true){
  if(!get()||!get().instances.some(i=>i.id===id)||busy()||locked)return;
  if(id!==get().selectedId){field('array').hidden=true;commit({...get(),selectedId:id},{selection:true});}
  if(show)open();
 }
 const view3D=createAssemblyView({canvas,overlay,onSelect:select,onMove:(id,position,final)=>{
  const a=get(),part=a&&current(a);
  if(!part||part.id!==id)return;
  try{
   const next=validateAssembly(setPart(a,part,{position}));
   if(final){preview=null;dragging=false;
    if(position.some((v,i)=>v!==part.position[i]))commit(next);else sync();
   }else{preview=next;syncPositions(next);renderView();}
  }catch(e){preview=null;if(final)dragging=false;sync();message(reason(e),true);}
 }});
 function renderView(){if(get()&&last&&document.body.classList.contains('asm-arranging'))view3D.draw(preview??get(),last);}
 function draw(camera){last=camera;renderView();}
 function syncPositions(a){
  const part=current(a),{size}=instanceGeometry(a,part),w=assemblyWarnings(a);
  for(let i=0;i<3;i++){value('min-'+i,part.position[i]);value('max-'+i,a.size[i]-part.position[i]-size[i]);}
  const warnings=[];
  if(w.outside.length)warnings.push(t('outside')+' · '+w.outside.length);
  if(w.overlaps.length)warnings.push(t('overlap')+' · '+w.overlaps.length);
  const text=warnings.join('   /   ')||t('drag');
  if(badge.textContent!==text)badge.textContent=text;
  badge.classList.toggle('asm-alert',warnings.length>0);
  const ids=new Set([...w.outside,...w.overlaps.flat()]);
  for(const n of tree.children)n.classList.toggle('asm-alert',ids.has(n.dataset.instance));
 }
 function syncTree(a){
  const signature=JSON.stringify(a.instances.map(i=>[i.id,assemblyDisplayName(a,i)]));
  if(signature!==lastTree){
   lastTree=signature;tree.replaceChildren();
   for(const item of a.instances){
    const n=elem('button','tree-link');n.type='button';n.dataset.instance=item.id;n.title=assemblyDisplayName(a,item);n.textContent='◈  '+n.title;
    n.onclick=()=>select(item.id);
    n.oncontextmenu=e=>context(e,n,item.id);
    n.onkeydown=e=>{if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10')context(e,n,item.id);};
    tree.append(n);
   }
  }
  for(const n of tree.children)n.setAttribute('aria-pressed',String(n.dataset.instance===a.selectedId));
 }
 function syncLinks(){
  const a=get();if(!a)return;
  const src=a.sources.find(s=>s.id===current(a).sourceId),link=src.source?.solidcraft;
  field('linked').hidden=!link||!desktop;
  if(!link||!desktop)return;
  field('shared').hidden=a.instances.filter(part=>part.sourceId===src.id).length<2;
  const s=links.state(src.id);
  const pass=['checking','syncing'].includes(s.mode);
  const manual=!s.link&&!link.documentKey;
  field('update').textContent=t(manual?'reconnect':'update');
  const key=s.mode==='pending'?'wait':pass?'sync':['offline','missing','inactive','reconnect','reconnecting'].includes(s.mode)?'missing':s.mode==='error'?'error':s.link?'linked':'saved';
  const status=field('link-status');status.textContent=link.documentName+' · '+link.bodyName+' · '+t(key);status.classList.toggle('asm-error',key==='error'||key==='missing');
  field('auto').checked=link.automatic;
  field('update').disabled=field('unlink').disabled=field('auto').disabled=pass||locked;
  if(manual)field('auto').disabled=true;
 }
 function sync(){
  const a=get(),fixed=!!a;
  document.body.classList.toggle('has-assembly',fixed);
  mode.hidden=add.hidden=!enabled();$('assembly-mode').value=fixed?'fixed':'margins';
  $('tree-model').hidden=fixed;tree.hidden=ui.hidden=canvas.hidden=overlay.hidden=badge.hidden=!fixed;
  if(!fixed){document.body.classList.remove('asm-arranging');return;}
  const part=current(a),src=a.sources.find(s=>s.id===part.sourceId),dims=instanceGeometry(a,part).size;
  axes.forEach((k,i)=>{value('size-'+i,a.size[i]);value('rot-'+i,part.rotation[i]);});
  field('name').value=assemblyDisplayName(a,part);
  field('fill').disabled=placeholder();field('nest').disabled=placeholder();
  field('total').textContent='× '+a.instances.length;
  field('source').textContent=placeholder()?t('sample'):t('source')+' · '+assemblyDisplayName(a,src)+'  /  '+t('copies')+' · '+a.instances.filter(i=>i.sourceId===src.id).length;
  field('remove').disabled=a.instances.length===1||!canRemove(part);
  field('remove').title=field('remove').disabled?t(a.instances.length===1?'assembly.last':'cannotDelete'):'';
  field('return').textContent=t(a.instances.length>1?'oneOnly':'return');
  $('viewport-model-kind').textContent=src.source?.format?.toUpperCase()??(src.source?.reliefEditor?'3D':'STL');
  setMeasureReadout($('viewport-stl-dimensions'),dims.map(n=>n.toFixed(2)).join(' × '),dims);
  setMeasureReadout($('viewport-stock-dimensions'),a.size.map(n=>n.toFixed(2)).join(' × '),a.size);
  $('viewtitle').textContent=assemblyDisplayName(a,part);
  syncTree(a);syncPositions(a);syncLinks();renderView();
 }
 function reset(){
  document.body.classList.remove('asm-arranging','has-assembly');
  packing.close();preview=null;dragging=false;lastTree='';last=null;locked=false;docs=[];browserVersion++;
  tree.replaceChildren();field('docs').replaceChildren();field('browser').hidden=field('array').hidden=menu.hidden=true;
  view3D.dispose();message();
 }
 function translate(){
  for(const node of [mode,ui,add])for(const n of node.querySelectorAll('[data-label]'))n.textContent=t(n.dataset.label);
  axes.forEach((axis,i)=>{const b=field('center-'+i);b.title=t('center'+axis);b.setAttribute('aria-label',b.title);});
  field('local').title=t('add');field('files').setAttribute('aria-label',t('files'));
  sync();updateCount();
 }
 function begin(command){
  if(!open())return;
  action(()=>{if(!get())transition(true);if(!get())return;
   if(command==='duplicate')commit(duplicateInstance(get(),get().selectedId));
   if(command==='pattern')showPattern();
   if(command==='nest'||command==='fill')packing.open(command);
   if(command==='add'){if(!desktop)field('files').click();else field('local').focus();}
  });
 }
 add.onclick=()=>begin('add');
 const heading=$('tree-models-heading');
 function groupContext(e){
  if(!get()||e.type==='keydown'&&e.key!=='ContextMenu'&&!(e.shiftKey&&e.key==='F10'))return;
  context(e,heading);
 }
 heading.addEventListener('contextmenu',groupContext,true);
 heading.addEventListener('keydown',groupContext,true);
 $('assembly-mode').onchange=e=>action(()=>transition(e.target.value==='fixed'));
 function context(e,anchor,id){
  e.preventDefault();e.stopImmediatePropagation();
  menu.replaceChildren();
  const option=(key,fn,disable=false)=>{
   const b=elem('button','');b.type='button';b.setAttribute('role','menuitem');b.textContent=t(key);b.disabled=disable;
   b.onclick=()=>{menu.hidden=true;fn();};menu.append(b);
  };
  if(!id){option('add',()=>begin('add'));option('packNest',()=>begin('nest'),placeholder());}
  else{
   option('position',()=>select(id));
   option('duplicate',()=>{select(id);begin('duplicate');});
   option('pattern',()=>{select(id);begin('pattern');});
   option('packFill',()=>{select(id);begin('fill');},placeholder());
   option('remove',()=>mutate(a=>removeInstance(a,id)),get().instances.length===1||!canRemove(get().instances.find(p=>p.id===id)));
  }
  const r=anchor.getBoundingClientRect(),keyboard=e.type==='keydown';menu.hidden=false;
  menu.style.left=Math.max(4,Math.min((keyboard?r.left:e.clientX),innerWidth-menu.offsetWidth-4))+'px';
  menu.style.top=Math.max(4,Math.min((keyboard?r.bottom:e.clientY),innerHeight-menu.offsetHeight-4))+'px';
  menu.querySelector('button')?.focus({preventScroll:true});
  menu.onkeydown=ev=>{
   if(ev.key==='Escape'){ev.preventDefault();menu.hidden=true;anchor.focus();}
   if(ev.key==='Tab')menu.hidden=true;
   if(['ArrowUp','ArrowDown'].includes(ev.key)){ev.preventDefault();const b=[...menu.querySelectorAll('button:enabled')];b[(b.indexOf(document.activeElement)+(ev.key==='ArrowDown'?1:-1)+b.length)%b.length].focus();}
  };
 }
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true;});
 document.addEventListener('scroll',()=>menu.hidden=true,true);
 window.addEventListener('blur',()=>menu.hidden=true);
 function modelActions(){
  return enabled()&&!get()?['duplicate','pattern'].map(key=>({label:t(key),run:()=>begin(key)})):[];
 }
 const numeric=(id,fn)=>{field(id).onchange=e=>{const n=e.target.valueAsNumber;mutate((a,part)=>fn(a,part,n));};};
 for(let i=0;i<3;i++){
  numeric('size-'+i,(a,p,n)=>({...a,size:a.size.map((v,j)=>j===i?n:v)}));
  numeric('min-'+i,(a,p,n)=>position(a,p,i,n));
  numeric('max-'+i,(a,p,n)=>position(a,p,i,a.size[i]-instanceGeometry(a,p).size[i]-n));
  numeric('rot-'+i,(a,p,n)=>rotateInstance(a,p.id,p.rotation.map((v,j)=>j===i?n:v)));
  on('center-'+i,()=>mutate((a,p)=>position(a,p,i,(a.size[i]-instanceGeometry(a,p).size[i])/2)));
 }
 for(const b of ui.querySelectorAll('[data-turn]'))b.onclick=()=>mutate((a,p)=>rotateInstance(a,p.id,p.rotation.map((v,j)=>j===Number(b.dataset.turn)?v+Number(b.dataset.step):v)));
 on('top',()=>mutate((a,p)=>position(a,p,2,a.size[2]-instanceGeometry(a,p).size[2])));
 on('base',()=>mutate((a,p)=>position(a,p,2,0)));
 on('reset',()=>mutate((a,p)=>rotateInstance(a,p.id,[0,0,0])));
 field('name').onchange=e=>mutate((a,p)=>setPart(a,p,{name:e.target.value.trim()}));
 on('fill',()=>begin('fill'));on('nest',()=>begin('nest'));
 on('duplicate',()=>mutate((a,p)=>duplicateInstance(a,p.id)));
 on('remove',()=>mutate((a,p)=>removeInstance(a,p.id)));
 const patternOptions=()=>({rows:field('rows').valueAsNumber,columns:field('columns').valueAsNumber,gapX:field('gap-x').valueAsNumber,gapY:field('gap-y').valueAsNumber,center:field('center-pattern').checked});
 function updateCount(){
  const p=patternOptions(),n=p.columns*p.rows;
  field('pattern-count').textContent=t('count')+' · '+(Number.isInteger(n)&&n>0?n:'—');
  field('apply').disabled=!Number.isInteger(n)||n<2;
 }
 function showPattern(){field('array').hidden=false;updateCount();field('columns').focus();}
 on('pattern',showPattern);on('cancel',()=>field('array').hidden=true);
 field('array').oninput=updateCount;
 on('apply',()=>mutate((a,p)=>{const next=patternInstances(a,p.id,patternOptions());field('array').hidden=true;return next;}));
 field('files').accept=MODEL_ACCEPT;
 field('files').onchange=async e=>{
  const list=Array.from(e.target.files);e.target.value='';
  if(!list.length||locked||!get())return;
  message();locked=true;
  try{const errors=await files(list);if(errors.length)message(errors.join(' · '),true);}
  catch(err){message(reason(err),true);}finally{locked=false;sync();}
 };
 on('local',()=>action(()=>field('files').click()));
 function checkedBodies(){return [...field('docs').querySelectorAll('input:checked')].map(n=>docs[Number(n.value)]);}
 async function refresh(){
  if(!desktop||locked)return;
  const token=++browserVersion;field('browser').hidden=false;
  field('docs').textContent=t('sync');field('connect').disabled=true;docs=[];
  try{
   const found=await links.list();if(token!==browserVersion)return;
   field('docs').replaceChildren();
   for(const doc of found.filter(d=>d.active)){
    const h=elem('strong','');h.textContent=doc.name;field('docs').append(h);
    for(const body of doc.bodies){
     const row=elem('label','asm-check'),box=elem('input','');box.type='checkbox';box.value=String(docs.length);box.checked=false;
     docs.push({documentId:doc.id,bodyId:body.id,name:body.name});
     row.append(box,document.createTextNode(body.name));field('docs').append(row);
    }
   }
   if(!docs.length)field('docs').textContent=t('missing');
  }catch{if(token===browserVersion)field('docs').textContent=t('missing');}
 }
 if(desktop){
  on('cad',()=>{if(field('browser').hidden)refresh();else field('browser').hidden=true;});
  on('refresh',refresh);on('close-cad',()=>{browserVersion++;field('browser').hidden=true;});
  field('docs').onchange=()=>field('connect').disabled=!checkedBodies().length;
  on('connect',async()=>{
   if(locked||busy())return;
   const pending=checkedBodies(),automatic=field('new-auto').checked,token=browserVersion;
   const errors=[];locked=true;field('connect').disabled=true;message(t('sync'));
   try{
    for(const body of pending){
     if(token!==browserVersion||!get())return;
     if(!await links.connect(body.documentId,body.bodyId,automatic))errors.push(body.name);
     else if(token===browserVersion)field('docs').querySelectorAll('input')[docs.indexOf(body)].checked=false;
    }
    if(!errors.length)field('browser').hidden=true;
    message(errors.length?t('error')+' '+errors.join(', '):t('added')+' · '+pending.length,!!errors.length);
   }catch(e){message(reason(e),true);}finally{locked=false;field('connect').disabled=!checkedBodies().length;sync();}
  });
 }
 const sourceId=()=>current(get()).sourceId;
 on('update',async()=>{
  if(busy()||locked)return;
  const id=sourceId(),src=get().sources.find(s=>s.id===id),link=src.source?.solidcraft;
  if(!link)return;
  message();
  const ok=(!links.state(id).link&&!link.documentKey)
   ?await links.reconnect(id,link.documentId,link.bodyId):await links.updateNow(id);
  if(!ok)message(t(links.state(id).mode==='pending'?'wait':'missing'),true);
  syncLinks();
 });
 on('unlink',()=>action(()=>links.disconnect(sourceId())));
 field('auto').onchange=e=>action(()=>{if(!links.setAutomatic(sourceId(),e.target.checked))message(t('missing'),true);syncLinks();});
 subscribeLanguage(translate);translate();
 return {sync,reset,draw,begin,modelActions,syncLinks,isPacking:packing.isOpen,isBusy:()=>locked||dragging||packing.isOpen(),
  pointerDown(x,y,id){if(locked||busy())return false;dragging=view3D.pointerDown(x,y,id);return dragging;},
  pointerMove:view3D.pointerMove,pointerUp:view3D.pointerUp};
}
