import {getDesktop} from '../desktop/desktop.js';
import {translateText,subscribeLanguage} from '../i18n/i18n.js';

// The app chrome follows the interface language. Both hosted forms stay in English.
const helpFormLinks=Object.freeze({
 problem:'https://tally.so/embed/e5Azzk?alignLeft=1&hideTitle=1&dynamicHeight=1&_lang=en',
 project:'https://tally.so/embed/Qor44G?alignLeft=1&hideTitle=1&dynamicHeight=1&_lang=en'
});
export function helpFormURL(kind,version,desktop=false){
 if(!Object.hasOwn(helpFormLinks,kind))throw new TypeError('Unknown help form');
 if(typeof version!=='string'||!/^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(version))throw new TypeError('Missing build version');
 const url=new URL(helpFormLinks[kind]);
 url.searchParams.set('app_version',version);
 url.searchParams.set('app_platform',desktop?'desktop':'web');
 return url.href;
}

export function initHelpMenu({doc=document,win=window,desktop=getDesktop(),version=doc.querySelector('meta[name="application-version"]')?.content}={}){
 const documentation=doc.getElementById('documentation');
 const root=doc.createElement('div'),toggle=doc.createElement('button'),menu=doc.createElement('nav');
 root.className='app-help';toggle.id='app-help-button';toggle.type='button';toggle.textContent='Ajuda';
 toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','app-help-menu');
 menu.id='app-help-menu';menu.hidden=true;menu.setAttribute('aria-label','Ajuda');
 documentation.before(root);root.append(toggle,menu);menu.append(documentation);
 const titles={problem:'Relatar um problema',project:'Enviar um projeto feito'};
 const items=[documentation];let dialog=null,opening=false;
 function collapse(focus=false){menu.hidden=true;toggle.setAttribute('aria-expanded','false');if(focus)toggle.focus();}
 function expand(){menu.hidden=false;toggle.setAttribute('aria-expanded','true');}
 toggle.onclick=()=>menu.hidden?expand():collapse();
 toggle.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();expand();items[event.key==='ArrowUp'?items.length-1:0].focus();}});
 menu.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();collapse(true);return;}
  const index=items.indexOf(doc.activeElement);
  if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();items[event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
 });
 root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget))collapse();});
 doc.addEventListener('click',event=>{if(!root.contains(event.target))collapse();});
 documentation.addEventListener('click',()=>collapse(true)); // Keep the existing desktop/manual handler and localized destination.
 async function open(kind){
  if(dialog||opening)return;
  opening=true;let url,canEmbed=!desktop;
  try{const info=desktop?await desktop.getUpdateInfo():null;const actualVersion=desktop?info.currentVersion:version;canEmbed=!desktop||info.canEmbedRemoteForms===true;url=helpFormURL(kind,actualVersion,!!desktop);}
  catch{let message=root.querySelector('[role="alert"]');if(!message){message=doc.createElement('p');message.setAttribute('role','alert');root.append(message);}message.textContent='Não foi possível identificar a versão do aplicativo. Tente abrir o formulário novamente.';return;}
  finally{opening=false;}
  root.querySelector('[role="alert"]')?.remove();collapse();
  const box=doc.createElement('dialog'),heading=doc.createElement('div'),title=doc.createElement('h2'),close=doc.createElement('button'),notice=doc.createElement('p'),network=doc.createElement('p'),fallback=doc.createElement('a'),host=doc.createElement('div'),retry=doc.createElement('button'),footer=doc.createElement('div'),actions=doc.createElement('div');
  dialog=box;box.className='help-form-dialog';box.setAttribute('aria-labelledby','help-form-title');title.id='help-form-title';title.textContent=titles[kind];
  heading.className='help-form-heading';close.type='button';close.textContent='Fechar';close.onclick=()=>box.close();heading.append(title,close);
  notice.textContent='Formulário hospedado no Tally. O cálculo CAM continua local. Apenas versão e plataforma são preenchidas automaticamente; anexos são escolhidos por você.';
  network.setAttribute('role','status');network.setAttribute('aria-live','polite');
  fallback.textContent='Abrir no navegador';fallback.href=url;fallback.target='_blank';fallback.rel='noopener noreferrer';
  host.className='help-form-frame';retry.type='button';retry.textContent='Tentar carregar novamente';
  footer.className='help-form-footer';actions.className='help-form-actions';actions.append(retry,fallback);footer.append(notice,actions);
  let frame=null,timeout=null;
  const clear=()=>{if(timeout!==null)win.clearTimeout(timeout);timeout=null;};
  function load(){
   clear();frame?.remove();frame=null;host.hidden=true;retry.hidden=false;
   if(win.navigator.onLine===false){network.textContent='Os formulários precisam de conexão com a internet. O CAM e a versão portátil continuam funcionando offline.';return;}
   if(!canEmbed){network.textContent='Nesta plataforma, use Abrir no navegador para manter o formulário separado das APIs do desktop.';retry.hidden=true;return;}
   network.textContent='Carregando formulário… Se ele não aparecer, use Abrir no navegador.';
   frame=doc.createElement('iframe');frame.title=translateText(titles[kind]);frame.src=url;frame.referrerPolicy='no-referrer';
   // A remote, sandboxed document. No top navigation or desktop capabilities.
   frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');
   frame.onload=()=>{clear();network.textContent='';};
   frame.onerror=()=>{clear();network.textContent='Não foi possível carregar o formulário. Confira sua conexão ou use Abrir no navegador.';};
   host.append(frame);host.hidden=false;
   timeout=win.setTimeout(()=>{network.textContent='Não foi possível confirmar o carregamento. Confira sua conexão ou use Abrir no navegador.';},15000);
  }
  retry.onclick=load;
  const offline=()=>{network.textContent='Os formulários precisam de conexão com a internet. O CAM e a versão portátil continuam funcionando offline.';};
  win.addEventListener('offline',offline);
  const unsubscribe=subscribeLanguage(()=>{if(frame)frame.title=translateText(titles[kind]);});
  box.addEventListener('close',()=>{clear();unsubscribe();win.removeEventListener('offline',offline);frame?.remove();box.remove();dialog=null;toggle.focus();});
  box.addEventListener('keydown',event=>event.stopPropagation());
  box.append(heading,network,host,footer);doc.body.append(box);box.showModal();close.focus();load();
 }
 for(const kind of Object.keys(titles)){const button=doc.createElement('button');button.type='button';button.textContent=titles[kind];button.onclick=()=>open(kind);menu.append(button);items.push(button);}
 return {open,close:()=>dialog?.close()};
}
