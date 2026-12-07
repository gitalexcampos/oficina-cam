// Desktop-only UI: documentation stays over the current project, and Internet
// links open in the system browser without replacing the CAM WebView.
import {getLanguage,translateText} from './i18n.js';
export function installDesktopLinks(desktop,doc=document){
 let manual=null;
 const report=error=>doc.defaultView.dispatchEvent(new CustomEvent('desktop-storage-error',{detail:error}));
 function openManual(){
  if(manual){manual.focus();return;}
  const previous=doc.activeElement,dialog=doc.createElement('dialog'),bar=doc.createElement('div'),title=doc.createElement('strong'),close=doc.createElement('button'),frame=doc.createElement('iframe');
  manual=dialog;dialog.setAttribute('aria-label','Documentação do Oficina CAM');dialog.style.cssText='width:96vw;max-width:1600px;height:92vh;max-height:1000px;padding:0;border:1px solid #657888;border-radius:8px;background:#f6f7f9;color:#182d3b;overflow:hidden;';
  bar.style.cssText='height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:#263746;color:#fff;';title.textContent='Documentação';close.type='button';close.textContent='Voltar ao projeto';close.style.cssText='padding:7px 13px;cursor:pointer;';
  frame.title=translateText('Manual ilustrado do Oficina CAM');const language=getLanguage();frame.src=language==='pt'?'./manual.html':'./manual-'+language+'.html';frame.style.cssText='display:block;width:100%;height:calc(100% - 48px);border:0;';
  close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{manual=null;dialog.remove();previous?.focus?.();});
  frame.addEventListener('load',()=>{
   const inside=frame.contentDocument;if(!inside)return;
   inside.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dialog.close();}});
   inside.addEventListener('click',event=>{const link=event.target.closest?.('a[href]');if(!link)return;if(link.classList.contains('open-app')){event.preventDefault();dialog.close();}else if(/^https:\/\//i.test(link.href)){event.preventDefault();void desktop.openExternal(link.href).catch(report);}});
  });
  bar.append(title,close);dialog.append(bar,frame);doc.body.append(dialog);dialog.showModal();close.focus();
 }
 doc.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');if(!link)return;
  if(link.id==='documentation'){event.preventDefault();openManual();}
  else if(link.classList.contains('brand'))event.preventDefault();
  else if(/^https:\/\//i.test(link.href)){event.preventDefault();void desktop.openExternal(link.href).catch(report);}
 });
}
