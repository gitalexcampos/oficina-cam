import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';
import {createDesktopUpdaterController} from '../../../src/desktop/desktop-updater-ui.js';

// Execute the callback actually registered by app.js, with its balanced body.
// The persistence and updater adapters below are the production implementations.
const source=fs.readFileSync('src/app/app.js','utf8');
const registration='getDesktop()?.setUpdateHandler(',registrationStart=source.indexOf(registration);
assert.ok(registrationStart>=0,'the application must register an update preflight');
function balancedBody(text,opening){
 let depth=0,quote=null,escape=false,lineComment=false,blockComment=false;
 for(let i=opening;i<text.length;i++){
  const char=text[i],next=text[i+1];
  if(lineComment){if(char==='\n')lineComment=false;continue;}
  if(blockComment){if(char==='*'&&next==='/'){blockComment=false;i++;}continue;}
  if(quote){if(escape){escape=false;continue;}if(char==='\\'){escape=true;continue;}if(char===quote)quote=null;continue;}
  if(char==='/'&&next==='/'){lineComment=true;i++;continue;}if(char==='/'&&next==='*'){blockComment=true;i++;continue;}
  if(char==='"'||char==="'"||char==='`'){quote=char;continue;}
  if(char==='{')depth++;else if(char==='}'&&--depth===0)return i+1;
 }
 throw Error('Unclosed update preflight callback');
}
const opening=source.indexOf('{',registrationStart),end=balancedBody(source,opening),register=source.slice(registrationStart,end)+');';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
async function harness(overrides={}){
 const calls=[],events=new Map();let rejectNativeWrite=false;
 const host={dispatchEvent(){},__TAURI__:{event:{async listen(name,callback){events.set(name,callback);return ()=>events.delete(name);}},core:{async invoke(command,args){
  calls.push({command,args});
  if(command==='read_app_data')return {};
  if(command==='write_app_data'){if(rejectNativeWrite)throw 'NotAllowedError: Disco cheio.';return;}
  if(command==='desktop_update_info')return {currentVersion:'0.85.0'};
  if(command==='check_desktop_update')return {currentVersion:'0.85.0',available:true,version:'0.86.0',token:'checked-release'};
  if(command==='install_desktop_update')return {installed:true,restartRequired:true};
  if(command==='confirm_close')return false;
 }}}};
 const bridge=createDesktopBridge(host);await bridge.initialize();bridge.setCloseHandler(async()=>true);
 const context={getDesktop:()=>bridge,projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,startupBusy:false,
  editingId:null,editingDirty:false,draftPending:false,toolDirty:false,presetDirty:false,pendingImport:false,
  $:{shelf:{get length(){return context.parkedCount;}}},parkedCount:0,
  projectAutosaveEnabled:false,projectDirty:false,
  startupUI:{isBusy:()=>context.startupBusy},toolLibrary:{hasUnsavedChanges:()=>context.toolDirty},presetLibraryUI:{hasUnsavedChanges:()=>context.presetDirty},settingsBackupUI:{hasPendingImport:()=>context.pendingImport},
  projectAutosave:{flush:async()=>{calls.push({command:'project-autosave'});}},
  saveProjectFile:async()=>{calls.push({command:'project-save'});context.projectDirty=false;return {ok:true};},...overrides
 };
 vm.runInNewContext(register,context);
 const controller=createDesktopUpdaterController({getInfo:()=>bridge.getUpdateInfo(),check:()=>bridge.checkUpdate(),install:update=>bridge.installUpdate(update),restart:()=>bridge.restartAfterUpdate(),listen:callback=>bridge.onUpdateProgress(callback),beforeInstall:()=>bridge.prepareForUpdate(),afterAttempt:()=>bridge.finishUpdateAttempt()});
 return {context,bridge,controller,calls,events,set rejectNativeWrite(value){rejectNativeWrite=value;},names:()=>calls.map(call=>call.command),dispose:()=>controller.destroy()};
}

// Busy computations/imports and incomplete setup/drafts cannot be restarted.
// These cases execute app.js, so removing any application guard breaks the test.
for(const [key,value] of [
 ['parkedCount',1],['projectIOBusy',true],['worker',{}],['cavityWorker',{}],['recalculationRun',{}],['rotationPending',true],['startupBusy',true],['editingDirty',true],['draftPending',true],['toolDirty',true],['presetDirty',true],['pendingImport',true]]){
 const h=await harness({[key]:value});await h.controller.start();assert.equal(await h.controller.activate(),false,key);assert.equal(h.controller.getState().mode,'blocked',key);
 assert.equal(h.names().includes('project-save'),false,key);assert.equal(h.names().includes('install_desktop_update'),false,key);assert.equal(h.names().includes('restart_desktop_after_update'),false,key);
 await h.events.get('desktop-close-requested')();assert.equal(h.names().includes('confirm_close'),true,key+' does not leave the close guard stuck');h.dispose();
}
{
 const h=await harness();await h.controller.start();assert.equal(await h.controller.activate(),true);assert.equal(h.names().includes('project-save'),false,'clean project needs no destination picker');assert.ok(h.names().indexOf('install_desktop_update')<h.names().indexOf('restart_desktop_after_update'));h.dispose();
}

// Autosave and explicit save are awaited, including their final dirty state.
{
 const gate=deferred(),h=await harness({projectDirty:true,projectAutosaveEnabled:true});h.context.projectAutosave.flush=async()=>{h.calls.push({command:'project-autosave'});await gate.promise;h.context.projectDirty=false;};
 await h.controller.start();let finished=false;const attempt=h.controller.activate().then(result=>{finished=true;return result;});await settle();assert.equal(finished,false);assert.equal(h.names().includes('install_desktop_update'),false);assert.equal(h.names().includes('project-save'),false);
 await h.events.get('desktop-close-requested')();assert.equal(h.names().includes('confirm_close'),false,'closing is suspended while persistence is pending');gate.resolve();assert.equal(await attempt,true);assert.ok(h.names().indexOf('project-autosave')<h.names().indexOf('install_desktop_update'));h.dispose();
}
{
 const gate=deferred(),h=await harness({projectDirty:true});h.context.saveProjectFile=async()=>{h.calls.push({command:'project-save'});await gate.promise;h.context.projectDirty=false;return {ok:true};};
 await h.controller.start();let finished=false;const attempt=h.controller.activate().then(result=>{finished=true;return result;});await settle();assert.equal(finished,false);assert.equal(h.names().includes('install_desktop_update'),false);gate.resolve();assert.equal(await attempt,true);assert.ok(h.names().indexOf('project-save')<h.names().indexOf('install_desktop_update'));h.dispose();
}
{
 const h=await harness({projectDirty:true,projectAutosaveEnabled:true});await h.controller.start();assert.equal(await h.controller.activate(),true);const names=h.names();assert.ok(names.indexOf('project-autosave')<names.indexOf('project-save'));assert.ok(names.indexOf('project-save')<names.indexOf('install_desktop_update'));h.dispose();
}
for(const result of [{ok:false,cancelled:true},{ok:false,message:'Falha ao salvar'}, {ok:true}]){
 const h=await harness({projectDirty:true,saveProjectFile:async()=>result});await h.controller.start();assert.equal(await h.controller.activate(),false);assert.equal(h.context.projectDirty,true);assert.equal(h.names().includes('install_desktop_update'),false,'unsaved or newly dirty project remains protected');assert.equal(h.controller.getState().mode,'blocked');h.dispose();
}
for(const source of ['flush','save','native-settings']){
 const h=await harness({projectDirty:true,projectAutosaveEnabled:source==='flush'});
 if(source==='flush')h.context.projectAutosave.flush=async()=>{throw Error('Autosave failed');};
 if(source==='save')h.context.saveProjectFile=async()=>{throw Error('Save failed');};
 if(source==='native-settings'){h.bridge.storage.setItem('tools','pending library');h.rejectNativeWrite=true;}
 await h.controller.start();assert.equal(await h.controller.activate(),false);assert.equal(h.controller.getState().mode,'install-error');assert.equal(h.names().includes('install_desktop_update'),false,source);
 h.rejectNativeWrite=false;h.bridge.setUpdateHandler(async()=>true);assert.equal(await h.bridge.prepareForUpdate(),true,'failed '+source+' releases the in-flight update lock');h.bridge.finishUpdateAttempt();await h.events.get('desktop-close-requested')();assert.equal(h.names().includes('confirm_close'),true);h.dispose();
}

// Failed installation and restart also release the bridge guard; subsequent
// user close attempts must run the ordinary save/confirmation path.
for(const stage of ['install','restart']){
 const h=await harness();if(stage==='install')h.bridge.installUpdate=async()=>{throw Error('Signature mismatch');};else h.bridge.restartAfterUpdate=async()=>{throw Error('Restart failed');};
 await h.controller.start();assert.equal(await h.controller.activate(),false);assert.equal(h.controller.getState().mode,stage==='install'?'install-error':'restart-error');await h.events.get('desktop-close-requested')();assert.equal(h.names().includes('confirm_close'),true);h.dispose();
}
{
 const gate=deferred(),h=await harness({projectDirty:true});h.context.saveProjectFile=async()=>{await gate.promise;h.context.projectDirty=false;return {ok:true};};
 await h.controller.start();const attempt=h.controller.activate();await settle();h.controller.destroy();gate.resolve();assert.equal(await attempt,false);assert.equal(h.names().includes('install_desktop_update'),false);
 await h.events.get('desktop-close-requested')();assert.equal(h.names().includes('confirm_close'),true,'disposing the UI during a completed save also releases the close guard');
}

console.log('PASS: actual application update preflight blocks busy/unsaved state, awaits autosave and project save, rejects cancellation/write failures, installs only after persistence and releases close guards on every failure path.');
