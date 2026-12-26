import {reviewConnector,objectWorker,exclusiveReceipt} from './plugin-connectors.js';
import {installedPlugins,pluginSupervisor} from './plugin-runtime.js';
import {pluginText} from './plugin-labels.js';

const words={
 account:['Conta de teste','Test account'],folder:['Pasta','Folder'],name:['Nome da cópia','Copy name'],
 review:['Revisar acessos','Review access'],confirm:['Autorizar uma vez','Allow once'],
 save:['Enviar uma cópia do projeto. O arquivo local não será salvo.','Send a project copy. The local file will remain unchanged.'],
 receive:['Receber e validar o projeto. A abertura exige nova confirmação.','Receive and validate the project. Opening requires another confirmation.'],
 open:['Abrir em nova aba','Open in new tab'],overwrite:['Substituir esta versão','Replace this version'],
 retry:['Repetir a mesma gravação','Retry the same write'],
 saved:['O serviço confirmou a cópia.','Service confirmed the copy.'],
 reconciled:['O serviço confirmou o envio anterior. Nenhum novo envio.','Service confirmed the earlier copy. No new upload.'],
 uncertain:['O serviço pode ter recebido a cópia. Confira o mesmo destino antes de repetir.','The service may have received the copy. Check the same destination before retrying.'],
 unresolved:['Envio anterior sem confirmação. Confira no serviço ou use outro nome.','Previous upload unresolved. Check the service or choose a different name.'],
 conflict:['A versão mudou. Confira no serviço ou use outro nome.','Version changed. Check the service or choose a different name.'],
 stale:['Projeto ou permissão alterada. Revise novamente.','Project or access changed. Review again.'],
 invalid:['Cópia inválida ou limite excedido.','Invalid copy or limit exceeded.'],
 pending:['Conclua a edição pendente.','Finish pending edits first.'],
 accountError:['A conta não confere.','Account mismatch.'],
 popup:['A janela de autorização foi bloqueada.','Authorization popup blocked.'],
 destination:['Destino inválido. Use letras, números, - ou _.','Invalid destination. Use letters, numbers, - or _.'],
 unavailable:['Recurso indisponível neste ambiente.','Feature unavailable in this environment.'],
 alternate:['Outra cópia','Another copy'],revision:['Revisão','Revision'],
 metadata:['Metadados locais por conta.','Local metadata per account.'],
 public:['Serviço de teste sem autenticação. Use apenas projetos de teste.','Unauthenticated test service. Use test projects only.'],
 private:['Autorização temporária em outra janela.','Temporary authorization in another window.']
};
export function transferUI({command,body,node,finish,close,getLanguage,pluginProject}){
 const t=key=>words[key]?.[getLanguage()==='pt'?0:1]??pluginText(getLanguage(),key);
 const gesture=e=>e?.isTrusted===true&&navigator.userActivation?.isActive===true;
 let session,disposed=false;
 const line=text=>node(body,'p',text);
 function button(key,click){
  const b=node(body,'button',t(key),key);b.type='button';b.onclick=click;return b;
 }
 function waiting(){
  body.replaceChildren();node(body,'progress',undefined,'progress').setAttribute('aria-label',t('working'));
  button('cancel',close).focus();
 }
 function decide(kind,info,signal){
  return new Promise((resolve,reject)=>{
   signal.throwIfAborted();body.replaceChildren();
   if(info.title)line(info.title);
   line(info.account+' · '+info.destination);
   if(info.etag)line('ETag '+info.etag);
   if(kind==='retry')line(t('uncertain'));
   const abort=()=>reject(Error('stale'));
   signal.addEventListener('abort',abort,{once:true});
   button(kind,event=>{
    signal.removeEventListener('abort',abort);waiting();resolve(event);
   });
   if(kind!=='open')button('alternate',()=>{session.cancel();session=null;form();});
   button('cancel',close).focus();
  });
 }
 function form(){
  body.replaceChildren();
  const controls=['account','folder','name'].map((key,i)=>{
   const label=node(body,'label',t(key));
   const input=node(label,'input',undefined,key==='name'?'name-input':key);
   input.type='text';input.maxLength=48;input.autocomplete='off';input.spellcheck=false;
   input.value=['demo','copies','project'][i];
   return input;
  });
  const selection=()=>controls.map(input=>input.value);
  const ports={...pluginProject,catalog:installedPlugins(),selection,gesture,decide,
   exclusive:exclusiveReceipt,
   supervisor:()=>pluginSupervisor(pluginProject.context),hidden:()=>document.hidden||disposed,
   storage:()=>window.localStorage,process:objectWorker,
   popup:()=>window.open('about:blank','_blank','popup,width=550,height=650'),
   callback:new URL('./plugin-return.html',location.href).href,
   fetch:window.fetch.bind(window),invoke:window.__TAURI__?.core?.invoke};
  button('review',async event=>{
   if(!gesture(event))return;
   const {id,action,token}=command,[account,folder,name]=selection();
   waiting();
   try{
    const task=await reviewConnector({id,action,token,account,folder,name},ports);
    if(disposed){task.cancel();return;}
    session=task;
    const info=task.summary;
    body.replaceChildren();
    line(t(info.purpose==='save'?'save':'receive'));
    line(info.title+' · '+t('revision')+' '+info.revision);
    line(info.id+' · '+info.version+' · '+info.action);
    line(t('account')+' · '+info.account);
    line(info.destination);line(t(info.client?'private':'public'));
    line(t('metadata'));line(info.scopes.join(' · '));
    button('confirm',async click=>{
     waiting();
     try{
      const result=await task.run(click,info.scopes);
      if(result.status==='opened')close();
      else finish(t(result.status)+' '+t('revision')+' '+result.revision);
     }catch(error){if(task===session)failure(error);}
    });
    button('cancel',close).focus();
   }catch(error){failure(error);}
  });
  button('cancel',close);controls[0].focus();
 }
 function failure(error){
  const key=error?.message==='account'?'accountError':error?.message;
  finish(t(Object.hasOwn(words,key)?key:'failed'),true);
 }
 form();
 return ()=>{disposed=true;session?.cancel();};
}
