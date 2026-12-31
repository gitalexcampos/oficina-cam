import {pluginText} from './plugin-labels.js';

// A single non-modal host surface. It owns only its own supervisor and
// continuation. Any change of tab, generation or workbench disposes both.
export function showPluginAction(command,{getLanguage,pluginContext,pluginProject},onClosed){
 const t=key=>pluginText(getLanguage(),key);
 const dialog=document.createElement('dialog');
 dialog.id='plugin-action';dialog.dataset.i18nSkip='';
 dialog.setAttribute('aria-labelledby','plugin-action-name');
 const origin=JSON.stringify(pluginContext());
 let disposed=false,supervisor,expiry,transfer;
 function node(parent,tag,text,id){
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(id)el.id='plugin-action-'+id;
  parent.append(el);return el;
 }
 function close(){
  if(disposed)return;
  disposed=true;clearTimeout(expiry);supervisor?.cancel();transfer?.();
  dialog.close();dialog.remove();onClosed?.();
 }
 function button(parent,key,handler){
  const b=node(parent,'button',t(key),key);
  b.type='button';b.onclick=handler;return b;
 }
 node(dialog,'small','Plugin · '+command.id);
 node(dialog,'h2',command.name,'name');
 const body=node(dialog,'div');
 dialog.onkeydown=event=>{
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();close();}
 };
 dialog.onclose=close;
 document.body.append(dialog);
 function finish(text,error=false){
  if(disposed)return;
  clearTimeout(expiry);supervisor?.cancel();
  body.replaceChildren();
  const msg=node(body,'p',text,'message');
  msg.setAttribute('role',error?'alert':'status');
  button(body,'close',close).focus();
 }
 function form(token){
  body.replaceChildren();
  const form=node(body,'form');
  form.autocomplete='off';
  if(token)node(form,'p',t('proceed'));
  const fields=!token&&command.fields||[{id:'text',type:'text',name:t('message')}];
  const inputs=fields.map((field,i)=>{
   const label=node(form,'label',field.name);
   const select=field.type==='select';
   const input=node(label,select?'select':'input',undefined,i?'field-'+i:'input');
   if(select)for(const option of field.options)node(input,'option',option);
   else{
    input.type=field.type;
    if(field.type==='number'){input.step='any';input.required=true;}
    if(field.type==='text')input.maxLength=command.fields&&!token?96:1024;
   }
   return input;
  });
  const confirm=button(form,'confirm',null);confirm.type='submit';
  button(form,'cancel',close);
  form.onsubmit=event=>{
   event.preventDefault();
   const values=Object.fromEntries(fields.map(({type,id},i)=>{
    const el=inputs[i];
    return [id,type==='checkbox'?el.checked:type==='number'?el.valueAsNumber:el.value];
   }));
   void execute({text:token||!command.fields?values.text:JSON.stringify(values)},token);
  };
  inputs[0].focus();
 }
 async function execute(input,token){
  if(disposed)return;
  clearTimeout(expiry);
  body.replaceChildren();
  const progress=node(body,'progress',undefined,'progress');
  progress.setAttribute('aria-label',t('working'));
  button(body,'cancel',close).focus();
  try{
   const {pluginSupervisor}=await import('./plugin-runtime.js');
   if(disposed)return;
   if(!origin||origin==='null'||JSON.stringify(pluginContext())!==origin)throw Error('stale');
   supervisor??=pluginSupervisor(pluginContext);
   const result=token?await supervisor.resume(token,input):await supervisor.run({
    token:command.token,id:command.id,action:command.action,input
   });
   if(disposed)return;
   if(result.kind==='pause'){
    form(result.token);
    expiry=setTimeout(()=>finish(t('failed'),true),30000);
   }else if(result.kind==='message')finish(result.text);
   else throw Error('invalid');
  }catch{finish(t('failed'),true);}
 }
 dialog.show();
 if(command.input==='setup-summary'){
  void import('./plugin-setup-report.js').then(({showSetupReport})=>{
   if(!disposed)transfer=showSetupReport({command,dialog,body,node,close,getLanguage,pluginContext,pluginProject});
  }).catch(()=>finish(t('failed'),true));
 }else if(command.connector){
  void import('./plugin-transfer-ui.js').then(({transferUI})=>{
   if(!disposed)transfer=transferUI({command,body,node,finish,close,getLanguage,pluginProject});
  }).catch(()=>finish(t('failed'),true));
 }else if(command.input==='none')void execute(null);else form();
 return close;
}
