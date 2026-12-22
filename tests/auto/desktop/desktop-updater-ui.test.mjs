import assert from 'node:assert/strict';
import {createDesktopUpdaterController,installDesktopUpdaterUI} from '../../../src/desktop/desktop-updater-ui.js';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

setLanguage('pt',{persist:false}); // This fixture checks authored Portuguese UI labels.

const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function controllerHarness(options={}){
 const calls=[],states=[];let listener=null,reply={currentVersion:'0.85.0',available:true,version:'0.86.0',token:'opaque-token',notes:'Release details'};
 const deps={getInfo:async()=>({currentVersion:'0.85.0'}),check:async()=>{calls.push('check');return reply;},install:async update=>{calls.push(['install',update]);return {installed:true,restartRequired:true};},restart:async()=>{calls.push('restart');},listen:async callback=>{listener=callback;return ()=>{listener=null;};},beforeInstall:async()=>{calls.push('save');return true;},afterAttempt:async()=>{calls.push('unlock');},onChange:state=>states.push(state),...options};
 const controller=createDesktopUpdaterController(deps);
 return {controller,calls,states,set reply(value){reply=value;},emit:value=>listener?.(value)};
}

// Startup discovers the release without downloading it. Installation follows
// an explicit click, a fresh release check, and successful persistence.
{
 const h=controllerHarness();assert.equal(await h.controller.start(),true);assert.equal(h.controller.getState().mode,'available');assert.deepEqual(h.calls,['check']);
 await h.controller.activate();assert.deepEqual(h.calls.map(call=>Array.isArray(call)?call[0]:call),['check','check','save','install','restart','unlock']);assert.equal(h.calls[3][1].token,'opaque-token');assert.equal(h.controller.getState().installed,true);h.controller.destroy();
}
{
 const h=controllerHarness();h.reply={currentVersion:'0.85.0',available:false,version:null,token:null};await h.controller.start();assert.equal(h.controller.getState().mode,'current');await h.controller.activate();assert.deepEqual(h.calls,['check','check'],'clicking a current installation only checks');assert.equal(h.controller.getState().mode,'current');h.controller.destroy();
}
{
 const h=controllerHarness({check:async()=>{throw Error('Network unavailable');}});await h.controller.start();assert.equal(h.controller.getState().currentVersion,'0.85.0','installed version is available offline');assert.equal(h.controller.getState().mode,'error');assert.equal(h.controller.getState().update,null);assert.equal(h.controller.getState().error,'Network unavailable');assert.equal(h.states.some(state=>state.mode==='current'),false);h.controller.destroy();
}
for(const reply of [null,{currentVersion:'0.85.0',available:true,version:'0.84.0',token:'x'},{currentVersion:'0.85.0',available:true,version:'0.85.0',token:'x'},{currentVersion:'0.85.0',available:true,version:'0.86.0-beta',token:'x'},{currentVersion:'0.85.0',available:true,version:'0.86.0',token:null}]){
 const h=controllerHarness();h.reply=reply;await h.controller.start();assert.equal(h.controller.getState().mode,'error');assert.equal(h.controller.getState().update,null);assert.deepEqual(h.calls,['check']);h.controller.destroy();
}

// A release withdrawn after startup, an unsaved draft, a canceled save, or a
// failed write cannot reach the installer. No discard confirmation is assumed.
{
 const h=controllerHarness();await h.controller.start();h.reply={currentVersion:'0.85.0',available:false};await h.controller.activate();assert.deepEqual(h.calls,['check','check']);assert.equal(h.controller.getState().mode,'current');h.controller.destroy();
}
for(const result of [false,undefined,{ok:false,message:'A operação tem parâmetros não salvos.'}]){
 const h=controllerHarness({beforeInstall:async()=>result});await h.controller.start();assert.equal(await h.controller.activate(),false);assert.equal(h.controller.getState().mode,'blocked');assert.equal(h.calls.some(call=>Array.isArray(call)),false);h.controller.destroy();
}
{
 const h=controllerHarness({beforeInstall:async()=>{throw Error('Disco cheio');}});await h.controller.start();await h.controller.activate();assert.equal(h.controller.getState().mode,'install-error');assert.equal(h.calls.some(call=>Array.isArray(call)),false);h.controller.destroy();
}

// Download/install progress is tied to the active attempt; double clicks and
// old events cannot start competing installations or forge completion.
{
 const download=deferred(),h=controllerHarness({install:async()=>{h.calls.push('install');return download.promise;}});await h.controller.start();h.emit({stage:'installing'});assert.equal(h.controller.getState().mode,'available');
 const attempt=h.controller.activate();await settle();assert.equal(h.controller.getState().mode,'downloading');assert.equal(await h.controller.activate(),false);assert.equal(await h.controller.check(),false);
 h.emit({stage:'downloading',downloaded:20,total:80});assert.equal(h.controller.getState().downloaded,20);assert.equal(h.controller.getState().total,80);
 h.emit({stage:'made-up',downloaded:900,total:10});assert.equal(h.controller.getState().downloaded,20);
 h.emit({stage:'verifying',downloaded:80,total:80});assert.equal(h.controller.getState().mode,'verifying');h.emit({stage:'installed'});assert.equal(h.controller.getState().installed,false,'only a successful native response marks the update installed');
 download.reject(Error('Invalid signature'));assert.equal(await attempt,false);assert.equal(h.controller.getState().mode,'install-error');assert.equal(h.calls.includes('restart'),false);assert.equal(h.calls.at(-1),'unlock');h.controller.destroy();
}
{
 let restarts=0;const h=controllerHarness({restart:async()=>{if(++restarts===1)throw Error('Restart failed');}});await h.controller.start();await h.controller.activate();assert.equal(h.controller.getState().mode,'restart-error');assert.equal(h.controller.getState().installed,true);await h.controller.activate();assert.equal(restarts,2);assert.equal(h.calls.filter(call=>Array.isArray(call)&&call[0]==='install').length,1,'retry after installation only restarts');h.controller.destroy();
}

// A native update cannot begin until settings and project-link persistence
// finish. The window-close path is suspended only during an approved attempt.
{
 const events=new Map(),calls=[],disk=deferred();let writeWait=false;
 const host={dispatchEvent(){},__TAURI__:{event:{async listen(name,fn){events.set(name,fn);return ()=>events.delete(name);}},core:{async invoke(command,args){calls.push([command,args]);if(command==='read_app_data')return {};if(command==='write_app_data'&&writeWait)await disk.promise;if(command==='confirm_close')return true;if(command==='desktop_update_info')return {currentVersion:'0.85.0'};}}}};
 const bridge=createDesktopBridge(host);await bridge.initialize();assert.equal(await bridge.prepareForUpdate(),false,'no project guard defaults to not installing');bridge.setUpdateHandler(async()=>({ok:false,message:'Save canceled'}));assert.deepEqual(await bridge.prepareForUpdate(),{ok:false,message:'Save canceled'});
 bridge.setUpdateHandler(async()=>true);writeWait=true;bridge.storage.setItem('tools','new library');const preparing=bridge.prepareForUpdate();await settle();await events.get('desktop-close-requested')();assert.equal(calls.some(([name])=>name==='close_window'),false);disk.resolve();assert.equal(await preparing,true);assert.equal(await bridge.prepareForUpdate(),false,'only one update can hold the close guard');
 await bridge.getUpdateInfo();await bridge.checkUpdate();await bridge.installUpdate({token:'fresh-token',version:'0.86.0',url:'https://ignored.example'});assert.deepEqual(calls.find(([name])=>name==='install_desktop_update')[1],{token:'fresh-token',version:'0.86.0'});
 let progress;const stop=await bridge.onUpdateProgress(value=>{progress=value;});events.get('desktop-update-progress')({payload:{stage:'downloading',downloaded:42}});assert.equal(progress.downloaded,42);stop();
 bridge.finishUpdateAttempt();await events.get('desktop-close-requested')();assert.equal(calls.some(([name])=>name==='close_window'),true);
}

function uiHarness(desktop){
 const nodes=new Map(),doc={activeElement:{focus(){}}};
 const element=tag=>({tag,attributes:{},children:[],dataset:{},hidden:false,disabled:false,listeners:new Map(),textContent:'',open:false,setAttribute(key,value){this.attributes[key]=String(value);},removeAttribute(key){delete this.attributes[key];},append(...children){this.children.push(...children);for(const child of children){if(child.id)nodes.set(child.id,child);}},addEventListener(name,fn){this.listeners.set(name,fn);},showModal(){this.open=true;},close(){this.open=false;this.listeners.get('close')?.();},focus(){doc.activeElement=this;},remove(){this.removed=true;}});
 doc.body=element('body');doc.createElement=element;doc.getElementById=id=>nodes.get(id);const button=element('button');button.id='desktop-update';nodes.set(button.id,button);const ui=installDesktopUpdaterUI(desktop,{doc,button});return {ui,button,nodes};
}
{
 const h=uiHarness(null);assert.equal(h.button.hidden,true);assert.equal(h.ui,null);
}
{
 let checkFails=false;const calls=[],desktop={getUpdateInfo:async()=>({currentVersion:'0.85.0'}),checkUpdate:async()=>{calls.push('check');if(checkFails)throw Error('Connection unavailable');return {currentVersion:'0.85.0',available:false};},onUpdateProgress:async()=>()=>{},prepareForUpdate:async()=>true,finishUpdateAttempt(){},installUpdate:async()=>{calls.push('install');},restartAfterUpdate:async()=>{}};
 const h=uiHarness(desktop);await settle();assert.equal(h.ui.element.open,false,'startup check is silent');assert.equal(h.button.textContent,'v0.85.0');assert.equal(h.button.disabled,false);await h.button.onclick();assert.equal(h.ui.element.open,true);assert.match(h.nodes.get('desktop-update-status').textContent,/já usa a versão mais recente/);assert.deepEqual(calls,['check','check']);
 setLanguage('en',{persist:false});assert.match(h.nodes.get('desktop-update-status').textContent,/latest available version/);setLanguage('es',{persist:false});assert.match(h.nodes.get('desktop-update-status').textContent,/última versión/);setLanguage('pt',{persist:false});
 for(const [lang,latest] of [['de','neueste verfügbare Version'],['it','versione più recente'],['fr','dernière version disponible'],['ru','последняя доступная версия'],['tr','En güncel sürümü']]){
  setLanguage(lang,{persist:false});assert.ok(h.nodes.get('desktop-update-status').textContent.includes(latest));
  assert.ok(h.button.title.includes('0.85.0'));assert.equal(h.ui.element.open,true);
 }
 setLanguage('pt',{persist:false});checkFails=true;await h.button.onclick();assert.match(h.nodes.get('desktop-update-status').textContent,/Não foi possível verificar/);assert.doesNotMatch(h.nodes.get('desktop-update-status').textContent,/já usa/);h.ui.destroy();
}

console.log('PASS: desktop update version/check UI, explicit installation only, fresh release checks, persistence/close guards, progress, signature failure, retry/restart, offline state, translations and browser fallback.');
