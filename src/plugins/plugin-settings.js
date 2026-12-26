import {installedPlugins,bindPluginContext} from './plugin-service.js';
import {PACKAGE_LIMIT,check} from './plugin-package.js';
import {accessChanges} from './plugin-catalog.js';
import {pluginText} from './plugin-labels.js';

// Only a separate, explicitly selected file may establish external trust.
// Never offer a prefilled value or use the key carried in the package.
export async function publisherProof(file){
 try{
  check(file?.size>0&&file.size<=1024);
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).trim();
  if(/\.(txt|sha256)$/i.test(file.name)){
   check(/^[a-f0-9]{64}$/i.test(text));return text.toLowerCase();
  }
  check(/\.pem$/i.test(file.name));
  const pem=/^-----BEGIN PUBLIC KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)\r?\n-----END PUBLIC KEY-----$/.exec(text);
  const body=pem[1].replace(/[\r\n]/g,''),binary=atob(body);
  check(binary.length===91&&btoa(binary)===body);
  const der=Uint8Array.from(binary,c=>c.charCodeAt(0));
  await crypto.subtle.importKey('spki',der,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',der)),n=>n.toString(16).padStart(2,'0')).join('');
 }catch{throw Error('fingerprint');}
}

function node(parent,tag,text,id){
 const item=document.createElement(tag);
 if(text)item.textContent=text;
 if(id)item.id=id;
 parent.append(item);return item;
}
function button(parent,text,action,handler,id){
 const item=node(parent,'button',text,id);
 item.type='button';item.dataset.action=action;item.onclick=handler;return item;
}
function checkbox(parent,text,checked,id){
 const label=node(parent,'label'),box=node(label,'input',null,id);
 box.type='checkbox';box.checked=checked;label.append(text);return box;
}
function describe(parent,m){
 node(parent,'h3',m.name+' · '+m.version);
 node(parent,'p',m.id);
 node(parent,'p',m.author+' · '+m.publisher);
}
function accesses(action){return [...action.scopes,...(action.origins??[]),...action.requires];}
function review(parent,m,previous,unavailable,t){
 describe(parent,m);
 for(const action of m.actions){
  const line=node(parent,'p',[action.name,action.id,...accesses(action)].join(' · '));
  if(unavailable.includes(action.id))node(line,'strong',' · '+t('unavailable'));
 }
 const changes=accessChanges(m,previous);
 if(!changes.length)return null;
 node(parent,'strong',t('added'));
 const list=node(parent,'ul');
 for(const change of changes)node(list,'li',change);
 return checkbox(parent,t('confirmAccess'),false,'plugin-access-confirm');
}
export function openPluginSettings(root,{getLanguage,subscribeLanguage,pluginContext}){
 bindPluginContext(pluginContext);
 const t=key=>pluginText(getLanguage(),key);
 root.setAttribute('data-i18n-skip','');
 let service,view,busy=false,pendingRefresh=false,preview=null,prompt=null;
 function showError(error){
  const code=typeof error==='string'?error:error?.message;
  const known=['storage','conflict','fingerprint','publisher','revoked','downgrade','compatibility'];
  const category=known.includes(code)?code:['format','file','signature','manifest','limit','timeout','verifier','missing'].includes(code)?'error':'storage';
  status.textContent=t(category)+(category==='error'?' · '+code:'');status.dataset.kind='error';
 }
 const header=node(root,'div'),status=node(root,'p',null,'plugin-status'),details=node(root,'div'),list=node(root,'div');
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 async function run(action){
  if(busy)return;
  busy=true;root.setAttribute('aria-busy','true');
  root.inert=true;
  try{await action();}
  catch(error){
   if(error==='conflict'||error?.message==='conflict'){
    preview=prompt=null;
    try{view=await service.snapshot();}catch{view=null;}
    render();
   }
   showError(error);
  }finally{
   root.inert=false;root.removeAttribute('aria-busy');busy=false;
   if(pendingRefresh){pendingRefresh=false;void refresh();}
  }
 }
 function refresh(){
  if(busy){pendingRefresh=true;return;}
  return run(async()=>{
   if(!service){
    service=installedPlugins();
    service.watch(()=>{if(root.getClientRects().length)void refresh();});
   }
   const next=await service.snapshot();
   if(view?.token===next.token)return;
   const changed=!!view;view=next;preview=prompt=null;render();
   if(changed)showError('conflict');
  });
 }
 function save(operation){
  return run(async()=>{
   view=await operation();preview=prompt=null;render();
   status.textContent=t('saved')+' · '+t('generation')+' '+view.generation;
  });
 }
 function change(command,id,value){
  return save(()=>service.change(view.token,command,id,value));
 }
 function ask(command,id,row){
  prompt={command,id,row};preview=null;renderDetails();
  details.scrollIntoView({block:'nearest'});
 }
 function renderDetails(){
  details.replaceChildren();
  if(!prompt&&!preview)return;
  const card=node(details,'div');card.className='plugin-review';
  if(preview){
   const {manifest,previous,trust,unavailable,raw,token}=preview;
   card.dataset.trust=trust;
   const trustLabel={official:'trustOfficial',store:'trustStore',example:'trustExample',known:'trustKnown',external:'trustExternal'};
   node(card,'p',t(trustLabel[trust]),'plugin-trust');
   node(card,'p',t('review'));
   const access=review(card,manifest,previous,unavailable,t);
   let file;
   if(trust==='external'){
    node(card,'p',t('keyHelp'));
    file=node(card,'input',null,'plugin-key-file');
    file.type='file';file.accept='.pem,.txt,.sha256';file.hidden=true;file.setAttribute('aria-label',t('keyChoose'));
    button(card,t('keyChoose'),'key',()=>file.click(),'plugin-key-choose');
    const selected=node(card,'p',null,'plugin-key-name');
    file.onchange=()=>{
     selected.textContent=file.files[0]?.name??'';
     status.textContent='';status.dataset.kind='';sync();
    };
   }
   const install=button(card,t(file?'trustInstall':previous?'update':'install'),'install',()=>{
    if(install.disabled||!card.isConnected)return;
    const proof=file?.files[0],approved=access?.checked===true;
    return save(async()=>service.install(raw,token,proof?await publisherProof(proof):undefined,approved));
   },'plugin-install');
   function sync(){install.disabled=!!(file&&!file.files.length||access&&!access.checked);}
   if(access)access.onchange=sync;
   sync();
  }else{
   const {command,id,row}=prompt;
   node(card,'h3',t(command)+' · '+id);
   let value,access;
   if(command==='configure'){
    node(card,'p',t('visible'));
    const boxes=row.manifest.actions.map(a=>[a.id,checkbox(card,a.name,!row.hidden.includes(a.id))]);
    value=()=>boxes.filter(([,box])=>!box.checked).map(([key])=>key);
   }else if(command==='rollback'){
    access=review(card,row.previous,row.manifest,[],t);
    value=()=>access?.checked===true;
   }
   else if(command==='revoke')node(card,'p',t('revokeInfo'));
   const confirm=button(card,t('confirm'),'confirm',()=>change(command,id,value?.()),'plugin-confirm');
   if(access){confirm.disabled=true;access.onchange=()=>{confirm.disabled=!access.checked;};}
  }
  button(card,t('cancel'),'cancel',()=>{prompt=preview=null;renderDetails();});
 }
 async function select(file){
  if(!file)return;
  await run(async()=>{
   preview=prompt=null;renderDetails();
   check(/\.ofplugin$/i.test(file.name),'format');check(file.size&&file.size<=PACKAGE_LIMIT,'limit');
   let raw;
   try{raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());}
   catch{throw Error('format');}
   preview={...await service.stage(raw,view.token),raw};
   status.textContent='';renderDetails();
  });
 }
 function render(){
  header.replaceChildren();list.replaceChildren();renderDetails();
  status.textContent='';status.dataset.kind='';
  if(!view)return;
  node(header,'h2','Plugins · '+t('generation')+' '+view.generation);
  node(header,'p',t(view.edition==='desktop'?'offline':'quota'));
  node(header,'p',t('inert'));
  const safe=checkbox(header,t('safe'),view.safe,'plugin-safe');safe.disabled=view.forcedSafe;
  safe.onchange=()=>{const value=safe.checked;safe.checked=view.safe;void change('safe',null,value);};
  const file=node(header,'input',null,'plugin-file');
  file.type='file';file.accept='.ofplugin';file.hidden=true;file.setAttribute('aria-label',t('choose'));
  file.onchange=()=>{const selected=file.files[0];file.value='';void select(selected);};
  button(header,t('choose'),'choose',()=>file.click(),'plugin-choose');
  if(!view.records.length)node(list,'p',t('empty'));
  for(const row of view.records){
   const item=node(list,'article');item.dataset.plugin=row.id;
   if(row.manifest)describe(item,row.manifest);else node(item,'h3',row.id);
   if(row.damaged)node(item,'strong',t('error'));
   node(item,'p',t(row.revoked?'revoked':row.active?'enabled':'disabled'));
   for(const id of row.unavailable){
    const needsVault=view.edition==='desktop'&&row.manifest?.actions.find(a=>a.id===id)?.connector?.client;
    node(item,'p',t(needsVault?'noVault':'unavailable')+' · '+id);
   }
   const buttons=node(item,'div');buttons.className='plugin-controls';
   if(!row.revoked){
    if(row.manifest){
     const toggle=row.enabled?'disable':'enable';
     if(!view.safe)button(buttons,t(toggle),toggle,()=>change(toggle,row.id));
     button(buttons,t('configure'),'configure',()=>ask('configure',row.id,row));
     if(row.active&&row.manifest.actions.some(a=>a.connector))
      button(buttons,t('revokeAccess'),'revokeAccess',()=>change('revokeAccess',row.id));
     button(buttons,t('update'),'update',()=>file.click());
    }
    if(row.previous)button(buttons,t('rollback')+' · '+row.previous.version,'rollback',()=>ask('rollback',row.id,row));
    button(buttons,t('revoke'),'revoke',()=>ask('revoke',row.publisher));
   }
   button(buttons,t('remove'),'remove',()=>ask('remove',row.id));
  }
  if(view.publishers.length){
   const publishers=node(list,'details');node(publishers,'summary',t('publishers'));
   for(const p of view.publishers){
    node(publishers,'h3',p.id);node(publishers,'code',p.fingerprint);
    if(p.revoked)node(publishers,'p',t('revoked'));
    else button(publishers,t('revoke'),'revoke',()=>ask('revoke',p.id));
   }
  }
 }
 subscribeLanguage(()=>render());
 void refresh();
 return {refresh};
}
