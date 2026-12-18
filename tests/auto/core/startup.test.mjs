import assert from 'node:assert/strict';
import {initStartupUI} from '../../../src/app/startup.js';
import {setLanguage,getLanguage} from '../../../src/i18n/i18n.js';
import {STARTUP_HIDDEN_KEY} from '../../../src/ui/ui-preferences.js';
import {captureAppSettings,serializeAppSettings} from '../../../src/app/app-settings.js';
import {defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {defaultPresetForTool} from '../../../src/tools/preset-library.js';

// These UI fixtures assert Portuguese labels and locale formatting explicitly.
// Fresh-install English and stored language choices are covered by i18n.test.
setLanguage('pt',{persist:false});

// Importing the module needs neither a browser nor storage. Browser primitives
// below exercise the real handlers, including synchronous file-picker entry.
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(callbacks={},nativeDialog=true){
 const nodes=new Map(),listeners=new Map(),calls=[],doc={activeElement:null};
 function element(tag='div'){
  const node={tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},hidden:false,disabled:false,inert:false,value:'',textContent:'',parentElement:null,listeners:new Map(),
   setAttribute(key,value){this.attributes[key]=String(value);},getAttribute(key){return this.attributes[key]??null;},removeAttribute(key){delete this.attributes[key];},
   append(...items){for(const child of items){child.parentElement=this;this.children.push(child);if(child.id)nodes.set(child.id,child);}},
   remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(child=>child!==this);this.parentElement=null;},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},focus(){doc.activeElement=this;},
   addEventListener(type,fn){this.listeners.set(type,fn);},
   get isConnected(){let current=this;while(current){if(current===doc.body)return true;current=current.parentElement;}return false;},
   set innerHTML(html){for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const child=element(match[1]);child.id=match[3];for(const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g))child.setAttribute(attr[1],attr[2]);child.hidden=/\bhidden(?:\s|$)/.test(match[2]);child.disabled=/\bdisabled(?:\s|$)/.test(match[2]);this.append(child);}},
   click(){if(!this.disabled)return this.onclick?.();}
  };
  if(tag==='dialog'&&nativeDialog){node.showModal=function(){this.open=true;this.setAttribute('open','');};node.close=function(){this.open=false;this.removeAttribute('open');};}
  return node;
 }
 doc.body=element('body');doc.activeElement=doc.body;doc.createElement=element;doc.getElementById=id=>nodes.get(id)??null;
 doc.addEventListener=(type,fn,capture)=>{if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push({fn,capture});};
 doc.removeEventListener=(type,fn)=>{listeners.set(type,(listeners.get(type)??[]).filter(item=>item.fn!==fn));};
 const main=element('main'),alreadyInert=element('aside'),previous=element('button');alreadyInert.inert=true;main.append(previous);doc.body.append(main,alreadyInert);previous.focus();
 globalThis.document=doc;
 const options={onOpen(input){calls.push(['open',input]);return true;},onContinue(){calls.push(['continue']);},onCreate(name){calls.push(['create',name]);return true;},onRecover(record){calls.push(['recover',record]);return true;},...callbacks};
 const ui=initStartupUI(options),n=id=>nodes.get('startup-'+id);
 const event=(extra={})=>({defaultPrevented:false,stopped:false,preventDefault(){this.defaultPrevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra});
 function key(key,shiftKey=false){const e=event({key,shiftKey});for(const capture of [true,false])for(const listener of listeners.get('keydown')??[]){if(e.stopped)break;if(!!listener.capture===capture)listener.fn(e);}return e;}
 return {ui,n,doc,calls,main,alreadyInert,previous,listeners,key,submit(){return n('create-form').onsubmit(event());},cancel(){const e=event();ui.element.listeners.get('cancel')(e);return e;}};
}

{
 const h=harness();assert.equal(h.ui.isOpen(),true);assert.equal(h.ui.element.getAttribute('role'),'dialog');assert.equal(h.ui.element.getAttribute('aria-modal'),'true');assert.equal(h.ui.element.getAttribute('aria-labelledby'),'startup-title');
 assert.equal(h.doc.activeElement,h.n('continue'));assert.equal(h.n('recover').disabled,true);assert.equal(h.calls.length,0,'showing startup never creates, saves or restores anything');
 h.ui.setRecovery(null);assert.match(h.n('recovery-details').textContent,/Nenhuma cópia/);assert.equal(h.n('recover').disabled,true);
 await h.n('recover').onclick();assert.equal(h.calls.length,0,'an unavailable backup cannot be restored even through a direct handler call');
 await h.n('continue').click();assert.deepEqual(h.calls,[['continue']]);assert.equal(h.ui.isOpen(),false);assert.equal(h.doc.activeElement,h.previous);assert.equal(h.ui.element.hidden,true);
 assert.equal(h.listeners.get('keydown').length,0);h.ui.destroy();
}

// The native save callback starts in the click, before any microtask. While it
// is pending, repeated submissions and Escape cannot start competing actions.
{
 const saving=deferred(),calls=[],h=harness({onCreate(name){calls.push(name);return saving.promise;}});
 h.n('name').value='  Projeto da cruz  ';const task=h.submit();assert.deepEqual(calls,['Projeto da cruz'],'file-picker callback keeps user activation');
 assert.equal(h.ui.isBusy(),true);assert.equal(h.ui.element.getAttribute('aria-busy'),'true');for(const id of ['continue','open','create','recover','name'])assert.equal(h.n(id).disabled,true);
 await h.submit();await h.n('continue').onclick();h.key('Escape');assert.equal(calls.length,1);assert.equal(h.calls.length,0);assert.equal(h.ui.isOpen(),true);
 const tab=h.key('Tab');assert.equal(tab.defaultPrevented,true);assert.equal(h.doc.activeElement,h.ui.element);
 saving.resolve({ok:true});assert.equal(await task,true);assert.equal(h.ui.isOpen(),false);assert.equal(h.ui.isBusy(),false);h.ui.destroy();
}

// A false/unconfirmed result, native cancellation or thrown error must retain
// the dialog and input. None is treated as a successfully saved project.
for(const result of [false,undefined,{ok:false,cancelled:true},{status:'cancelled'},{ok:false,message:'Sem espaço para salvar.'}]){
 const h=harness({onCreate:()=>result});h.n('name').value='Nome mantido';assert.equal(await h.submit(),false);
 assert.equal(h.ui.isOpen(),true);assert.equal(h.ui.isBusy(),false);assert.equal(h.n('name').value,'Nome mantido');assert.equal(h.n('create').disabled,false);assert.equal(h.n('message').hidden,false);
 assert.equal(h.calls.length,0);h.ui.destroy();
}
for(const error of [Object.assign(Error('Cancelado'),{name:'AbortError'}),Error('Falha ao escrever o arquivo')]){
 let fails=true;const h=harness({onCreate(){if(fails)throw error;return {ok:true};}});h.n('name').value='Tentar outra vez';await h.submit();
 assert.equal(h.ui.isOpen(),true);assert.equal(h.n('name').value,'Tentar outra vez');assert.equal(h.n('message').dataset.kind,error.name==='AbortError'?'info':'error');
 assert.match(h.n('message').textContent,error.name==='AbortError'?/cancelado/i:/Falha ao escrever/);fails=false;assert.equal(await h.submit(),true);assert.equal(h.ui.isOpen(),false);h.ui.destroy();
}

{
 const h=harness();for(const value of ['','   ','x'.repeat(121),'Projeto\nnovo','a\u0000b']){
  h.n('name').value=value;await h.submit();assert.equal(h.calls.length,0);assert.equal(h.ui.isOpen(),true);assert.equal(h.n('name').getAttribute('aria-invalid'),'true');assert.equal(h.doc.activeElement,h.n('name'));assert.equal(h.n('message').getAttribute('role'),'alert');
 }
 h.n('name').value='x'.repeat(120);h.n('name').oninput();assert.equal(h.n('name').getAttribute('aria-invalid'),null);assert.equal(h.n('message').hidden,true);await h.submit();assert.equal(h.calls[0][1].length,120);h.ui.destroy();
}

// Opening starts in the initiating click and remains modal through the complete
// file-read callback; cancellation and errors never become successful opens.
{
 const loading=deferred(),received=[],h=harness({onOpen(input){received.push(input);return loading.promise;}});
 const task=h.n('open').click();assert.equal(received[0],h.n('file'));assert.equal(h.n('file').getAttribute('accept'),'.ofcam,.json');assert.equal(h.n('file').hidden,true);
 assert.equal(h.ui.isBusy(),true);for(const id of ['continue','open','create','recover','name'])assert.equal(h.n(id).disabled,true);
 await h.n('open').onclick();h.key('Escape');assert.equal(received.length,1);assert.equal(h.ui.isOpen(),true);
 loading.resolve({ok:true});assert.equal(await task,true);assert.equal(h.ui.isOpen(),false);h.ui.destroy();
}
for(const failure of [undefined,false,{ok:false,cancelled:true},{ok:false,message:'Projeto inválido.'},Object.assign(Error('Cancelado'),{name:'AbortError'}),Error('Falha de leitura')]){
 const h=harness({onOpen(){if(failure instanceof Error)throw failure;return failure;}});h.n('name').value='Nome preservado';
 assert.equal(await h.n('open').click(),false);assert.equal(h.ui.isOpen(),true);assert.equal(h.ui.isBusy(),false);assert.equal(h.n('open').disabled,false);assert.equal(h.n('name').value,'Nome preservado');
 assert.doesNotMatch(h.n('message').textContent,/Salvamento cancelado/);if(failure?.cancelled||failure?.name==='AbortError')assert.match(h.n('message').textContent,/Abertura cancelada/);h.ui.destroy();
}
{
 const h=harness();h.n('open').focus();assert.equal(h.key('Tab').defaultPrevented,false,'the new open button is inside the focus trap');h.ui.destroy();
}

// Recovery is an explicit action. Its read-only metadata is rendered as text,
// and async lookup updates availability without activating or overwriting it.
{
 const pending=deferred(),record=Object.freeze({name:'Peça <img src=x onerror=1>.ofcam',savedAt:1731000000000,raw:'saved snapshot'}),received=[];
 let reads=0;const h=harness({getRecovery(){reads++;return pending.promise;},onRecover(item){received.push(item);return {ok:true};}});
 assert.equal(reads,1);assert.equal(h.n('recover').disabled,true);assert.equal(h.calls.length,0);pending.resolve(record);await settle();
 assert.equal(h.n('recover').disabled,false);assert.match(h.n('recovery-details').textContent,/Peça <img/);assert.match(h.n('recovery-details').textContent,/2024/);assert.equal(h.n('recovery-details').children.length,0);
 assert.equal(received.length,0);await h.n('recover').click();assert.equal(received[0],record);assert.equal(h.ui.isOpen(),false);assert.equal(record.raw,'saved snapshot');h.ui.destroy();
}
{
 let result=false;const h=harness({onRecover:()=>result});h.ui.setRecovery({name:'Anterior.ofcam',savedAt:NaN});assert.match(h.n('recovery-details').textContent,/data não informada/);
 await h.n('recover').click();assert.equal(h.ui.isOpen(),true);assert.equal(h.n('recover').disabled,false);result=true;await h.n('recover').click();assert.equal(h.ui.isOpen(),false);h.ui.destroy();
}
{
 const pending=deferred(),h=harness({getRecovery:()=>pending.promise});h.ui.setRecovery({name:'Mais recente.ofcam',savedAt:10});pending.resolve({name:'Antigo.ofcam',savedAt:1});await settle();assert.match(h.n('recovery-details').textContent,/Mais recente/);
 h.ui.setRecoveryPending();assert.equal(h.n('recover').disabled,true);h.ui.setRecovery(null,{error:Error('Armazenamento indisponível')});assert.equal(h.n('recover').disabled,true);assert.match(h.n('recovery-details').textContent,/Não foi possível consultar/);
 assert.equal(h.n('continue').disabled,false);assert.equal(h.n('create').disabled,false);h.ui.destroy();
}
{
 const h=harness({getRecovery:()=>Promise.reject(Error('Acesso negado'))});await settle();assert.equal(h.n('recover').disabled,true);assert.match(h.n('recovery-details').textContent,/Não foi possível consultar/);assert.equal(h.ui.isOpen(),true);h.ui.destroy();
}

// Keyboard focus remains in the startup choices. Escape means continue without
// saving, even for the native dialog's cancel event, never recovery or create.
{
 const h=harness();h.ui.setRecovery({name:'Anterior',savedAt:1});h.n('hide').focus();assert.equal(h.key('Tab').defaultPrevented,true);assert.equal(h.doc.activeElement,h.n('language'));
 h.key('Tab',true);assert.equal(h.doc.activeElement,h.n('hide'));const escape=h.key('Escape');await settle();assert.equal(escape.stopped,true);assert.deepEqual(h.calls,[['continue']]);assert.equal(h.ui.isOpen(),false);h.ui.destroy();
}
{
 const h=harness();const cancel=h.cancel();await settle();assert.equal(cancel.defaultPrevented,true);assert.deepEqual(h.calls,[['continue']]);assert.equal(h.ui.isOpen(),false);h.ui.destroy();
}
{
 const h=harness({},false);assert.equal(h.ui.element.dataset.fallback,'true');assert.equal(h.main.inert,true);assert.equal(h.alreadyInert.inert,true);assert.equal(h.doc.body.children.find(node=>node.className==='cam-startup-overlay').hidden,false);
 await h.n('continue').click();assert.equal(h.main.inert,false);assert.equal(h.alreadyInert.inert,true,'existing background state is preserved');h.ui.destroy();assert.equal(h.doc.body.children.length,2);
}
{
 const pending=deferred(),h=harness({getRecovery:()=>pending.promise});h.ui.destroy();pending.resolve({name:'Too late',savedAt:1});await settle();assert.equal(h.ui.isOpen(),false);assert.equal(h.doc.body.children.length,2);assert.equal(h.calls.length,0);
}
{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
 const h=harness({storage});assert.equal(h.n('language').value,'pt');h.n('language').value='en';h.n('language').onchange();assert.equal(getLanguage(),'en');h.n('name').value='Projeto literal';setLanguage('es',{persist:false});assert.equal(h.n('language').value,'es');assert.equal(h.n('name').value,'Projeto literal');
 h.ui.setRecovery({name:'Projeto anterior',savedAt:NaN});assert.equal(h.n('recovery-details').getAttribute('data-i18n-skip'),'');assert.match(h.n('recovery-details').textContent,/^Projeto anterior/,'user backup name is preserved verbatim');
 h.n('hide').checked=true;h.n('hide').onchange();assert.equal(storage.getItem(STARTUP_HIDDEN_KEY),'true');assert.equal(h.ui.isOpen(),true,'preference does not close current modal');h.ui.destroy();
 const skipped=harness({storage,getRecovery:()=>{throw Error('must not auto-recover');}});assert.equal(skipped.ui.isOpen(),false);assert.deepEqual(skipped.calls,[['continue']]);assert.equal(skipped.ui.element,null);skipped.ui.setRecovery({name:'backup'});skipped.ui.destroy();
 const forced=harness({storage,forceShow:true});assert.equal(forced.ui.isOpen(),true);forced.n('hide').checked=false;forced.n('hide').onchange();forced.ui.destroy();assert.equal(storage.getItem(STARTUP_HIDDEN_KEY),'false');
 const reopened=harness({storage});assert.equal(reopened.ui.isOpen(),true);reopened.ui.destroy();setLanguage('pt',{persist:false});
}
{
 const h=harness({storage:{getItem(){throw Error('blocked');},setItem(){throw Error('storage unavailable');}}});assert.equal(h.ui.isOpen(),true);h.n('hide').checked=true;h.n('hide').onchange();assert.equal(h.n('hide').checked,false);assert.match(h.n('message').textContent,/storage unavailable/);h.ui.destroy();
}
// Startup imports share the settings validator/transaction, but do not open,
// create or recover a project. Preview is explicit and Escape cancels only it.
function settingsStorage(){const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
const incoming=captureAppSettings(settingsStorage());incoming.preferences={language:'en',showStartup:false};incoming.tools=defaultLibraryTools();incoming.tools[0].feed=2150;incoming.machines=[{...defaultMachineProfile(),id:'imported-machine'}];incoming.presets=[defaultPresetForTool(incoming.tools[0],'hardwood')];
const settingsRaw=serializeAppSettings(incoming),settingsFile=raw=>({size:new TextEncoder().encode(raw).byteLength,text:async()=>raw});
{
 const storage=settingsStorage(),applied=[],h=harness({storage,onSettingsImported(data){applied.push(data);setLanguage(data.preferences.language,{persist:false});}}),before=Array.from(storage.values);
 let picks=0;h.n('settings-file').onclick=()=>{picks++;};await h.n('settings-import').click();assert.equal(picks,1);assert.equal(h.n('settings-file').getAttribute('accept'),'.json,application/json');assert.equal(h.n('settings-export').hidden,true);
 h.n('name').value='Nome preservado';await h.n('settings-file').onchange({target:{files:[settingsFile(settingsRaw)],value:'backup.json'}});
 assert.equal(h.n('settings-preview').hidden,false);assert.equal(h.n('settings-apply').disabled,false);assert.equal(h.n('continue').disabled,true);assert.equal(h.n('language').disabled,true);assert.equal(h.ui.isOpen(),true);assert.equal(h.ui.isBusy(),false);
 assert.deepEqual(Array.from(storage.values),before);assert.deepEqual(h.calls,[]);assert.equal(applied.length,0);await h.n('open').onclick();assert.deepEqual(h.calls,[],'unconfirmed import cannot be lost by opening a project');
 h.n('settings-apply').focus();assert.equal(h.key('Tab').defaultPrevented,false,'import controls belong to the modal focus trap');
 h.key('Escape');assert.equal(h.n('settings-preview').hidden,true);assert.equal(h.ui.isOpen(),true);assert.equal(h.n('continue').disabled,false);assert.deepEqual(Array.from(storage.values),before);assert.deepEqual(h.calls,[]);
 await h.n('settings-file').onchange({target:{files:[settingsFile(settingsRaw)],value:'backup.json'}});await h.n('settings-apply').click();
 assert.deepEqual(captureAppSettings(storage),incoming);assert.equal(applied.length,1);assert.equal(h.ui.isOpen(),true);assert.equal(h.n('name').value,'Nome preservado');assert.deepEqual(h.calls,[]);assert.equal(h.n('hide').checked,true);assert.equal(h.n('language').value,'en');assert.equal(h.n('continue').disabled,false);
 await h.n('settings-apply').onclick();assert.equal(applied.length,1);await h.n('continue').click();assert.deepEqual(h.calls,[['continue']]);h.ui.destroy();setLanguage('pt',{persist:false});
}
for(const raw of ['{',JSON.stringify({...incoming,version:999})]){
 const storage=settingsStorage(),h=harness({storage}),before=Array.from(storage.values);await h.n('settings-file').onchange({target:{files:[settingsFile(raw)],value:'bad.json'}});
 assert.equal(h.n('settings-message').dataset.kind,'error');assert.equal(h.n('settings-preview').hidden,true);assert.equal(h.ui.isOpen(),true);assert.equal(h.n('continue').disabled,false);assert.deepEqual(Array.from(storage.values),before);assert.deepEqual(h.calls,[]);h.ui.destroy();
}
{
 const storage=settingsStorage(),read=deferred(),h=harness({storage}),file={size:settingsRaw.length,text:()=>read.promise};
 const task=h.n('settings-file').onchange({target:{files:[file],value:'backup.json'}});assert.equal(h.ui.isBusy(),true);assert.equal(h.n('settings-import').disabled,true);assert.equal(h.n('continue').disabled,true);
 h.key('Escape');h.cancel();await h.n('continue').onclick();assert.deepEqual(h.calls,[]);assert.equal(h.ui.isOpen(),true);read.resolve(settingsRaw);await task;assert.equal(h.n('settings-preview').hidden,false);assert.equal(h.ui.isBusy(),false);h.n('settings-cancel').click();assert.equal(h.n('continue').disabled,false);h.ui.destroy();
}
// Native file picking is busy too; dismissing it never dismisses startup.
{
 const pick=deferred(),storage=settingsStorage(),nativeCalls=[];globalThis.window={__TAURI__:{core:{invoke(command,args){nativeCalls.push([command,args]);if(command==='pick_open')return pick.promise;throw Error(command);}}}};
 const h=harness({storage}),task=h.n('settings-import').click();assert.deepEqual(nativeCalls,[['pick_open',{kind:'tools',language:'en'}]]);assert.equal(h.ui.isBusy(),true);h.key('Escape');assert.equal(h.ui.isOpen(),true);assert.deepEqual(h.calls,[]);
 pick.resolve(null);await task;assert.equal(h.ui.isBusy(),false);assert.equal(h.n('continue').disabled,false);assert.equal(h.ui.isOpen(),true);h.ui.destroy();delete globalThis.window;
}

delete globalThis.document;
console.log('PASS: startup choices, cancellation/errors, explicit recovery, keyboard focus/Escape, settings import preview/apply/cancel, native picker locking, language preferences and no implicit project action.');
