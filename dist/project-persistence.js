import {getDesktop} from './desktop.js';
// File handles and recovery data stay in this installation. A portable .ofcam never
// contains a filesystem path or grants access to files on another computer.
const projectRecoveryLimit=40*1024*1024;
function persistenceError(name,message){return Object.assign(new Error(message),{name});}
function persistenceHandle(handle){return handle?.kind==='file'&&typeof handle.getFile==='function';}
function persistencePicker(environment,name){try{return !!getDesktop(environment)||(typeof environment[name]==='function'&&environment.isSecureContext!==false);}catch{return false;}}
function persistenceProjectName(name){return (typeof name==='string'&&name.trim()?name.trim():'Projeto CAM.ofcam').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,160);}
function persistenceRaw(raw){if(typeof raw!=='string'||!raw.length||raw.length>projectRecoveryLimit||new TextEncoder().encode(raw).byteLength>projectRecoveryLimit)throw persistenceError('DataError','Projeto vazio, inválido ou maior que 40 MB.');return raw;}

export function projectFileTitle(filename,fallback='Projeto CAM'){
 const leaf=typeof filename==='string'?filename.split(/[\\/]/).pop().trim():'';
 return (leaf.replace(/\.(?:ofcam|json)$/i,'').trim()||fallback).slice(0,120);
}
// The document title is portable project data. Sanitize only its suggested
// filename; choosing or renaming a file must not overwrite the saved title.
export function projectSuggestedFilename(name){
 const title=typeof name==='string'&&name.trim()?name.trim():'Projeto CAM';
 const stem=title.replace(/\.ofcam$/i,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').replace(/[. ]+$/,'').slice(0,154)||'Projeto CAM';
 return stem+'.ofcam';
}
// Ask for edit access once, in the explicit Open interaction. An unavailable or
// declined grant must not prevent reading a portable project. Autosave itself
// only queries permission and always keeps a local recovery fallback.
export async function projectWritePermission(handle,{interactive=false}={}){
 if(!persistenceHandle(handle)||typeof handle.createWritable!=='function'||typeof handle.queryPermission!=='function')return false;
 try{const options={mode:'readwrite'};let permission=await handle.queryPermission(options);if(permission==='prompt'&&interactive&&typeof handle.requestPermission==='function')permission=await handle.requestPermission(options);return permission==='granted';}catch{return false;}
}

export function canPickProjectOpen(environment=globalThis){return persistencePicker(environment,'showOpenFilePicker');}
export function canPickProjectSave(environment=globalThis){return persistencePicker(environment,'showSaveFilePicker');}
export function showProjectOpenPicker(environment=globalThis){
 const desktop=getDesktop(environment);if(desktop)return desktop.pick('project').then(async handle=>({handle,file:await handle.getFile()}));
 if(!canPickProjectOpen(environment))return Promise.reject(persistenceError('NotSupportedError','Este navegador usa o seletor de arquivo convencional.'));
 // The native picker is called before the first await, while click activation
 // is still available. Ask for edit permission before reading the chosen file.
 return (async()=>{const handles=await environment.showOpenFilePicker({id:'oficina-cam-project',multiple:false,types:[{description:'Projeto Oficina CAM',accept:{'application/json':['.ofcam','.json']}}]});const handle=handles?.[0];if(!persistenceHandle(handle))throw persistenceError('AbortError','Nenhum projeto selecionado.');await projectWritePermission(handle,{interactive:true});return {handle,file:await handle.getFile()};})();
}
export function showProjectSavePicker(suggestedName,environment=globalThis){
 const desktop=getDesktop(environment);if(desktop)return desktop.pick('project',true,persistenceProjectName(suggestedName));
 if(!canPickProjectSave(environment))return Promise.reject(persistenceError('NotSupportedError','Este navegador salva o projeto por download.'));
 return (async()=>{const handle=await environment.showSaveFilePicker({id:'oficina-cam-project',suggestedName:persistenceProjectName(suggestedName),types:[{description:'Projeto Oficina CAM',accept:{'application/json':['.ofcam']}}]});if(!persistenceHandle(handle)||typeof handle.createWritable!=='function')throw persistenceError('AbortError','Nenhum arquivo de projeto selecionado.');return handle;})();
}
export async function writeProjectHandle(handle,raw,{interactive=false}={}){
 persistenceRaw(raw);
 if(!persistenceHandle(handle)||typeof handle.createWritable!=='function')throw persistenceError('NotFoundError','O arquivo do projeto não está vinculado neste navegador.');
 if(typeof handle.queryPermission!=='function')throw persistenceError('NotSupportedError','Este navegador não permite salvar novamente no arquivo vinculado.');
 const options={mode:'readwrite'};let permission=await handle.queryPermission(options);
 if(permission==='prompt'&&interactive&&typeof handle.requestPermission==='function')permission=await handle.requestPermission(options);
 if(permission!=='granted')throw persistenceError('NotAllowedError','Sem permissão para gravar no arquivo do projeto. Clique em Salvar projeto para autorizar novamente.');
 let writable;
 try{writable=await handle.createWritable();await writable.write(raw);await writable.close();}
 catch(error){try{await writable?.abort?.();}catch{}throw error;}
 return {name:typeof handle.name==='string'?handle.name:''};
}

function persistenceRecoveryRecord(input){
 if(!input||typeof input!=='object')throw persistenceError('DataError','Cópia de recuperação inválida.');
 const savedAt=input.savedAt??Date.now();if(!Number.isFinite(savedAt)||savedAt<0)throw persistenceError('DataError','Data da recuperação inválida.');
 return {raw:persistenceRaw(input.raw),name:persistenceProjectName(input.name),savedAt,projectHandle:persistenceHandle(input.projectHandle)?input.projectHandle:null,sourceHandle:persistenceHandle(input.sourceHandle)?input.sourceHandle:null};
}
function persistenceRecoveryStore(action,record,environment){
 const desktop=getDesktop(environment);if(desktop){if(action==='read')return desktop.readRecovery().then(value=>value?persistenceRecoveryRecord(value):null);if(action==='write')return desktop.saveRecovery(record);return desktop.removeRecovery().then(()=>true);}
 return new Promise((resolve,reject)=>{
  let database=null,settled=false,request;
  const finish=(error,value)=>{if(settled)return;settled=true;database?.close();error?reject(error):resolve(value);};
  try{
   const storage=environment.indexedDB;
   if(!storage||typeof storage.open!=='function')throw persistenceError('NotSupportedError','A recuperação automática não está disponível neste navegador.');
   request=storage.open('oficina-cam-project-recovery',1);
   request.onblocked=()=>finish(persistenceError('InvalidStateError','A gravação da recuperação está bloqueada por outra aba.'));
   request.onerror=()=>finish(request.error??persistenceError('UnknownError','Não foi possível abrir a recuperação automática.'));
   request.onupgradeneeded=()=>{try{const db=request.result;if(!db.objectStoreNames.contains('projects'))db.createObjectStore('projects');}catch(error){try{request.transaction?.abort();}catch{}finish(error);}};
   request.onsuccess=()=>{
    database=request.result;if(settled){database.close();return;}
    try{
     const tx=database.transaction('projects',action==='read'?'readonly':'readwrite'),store=tx.objectStore('projects');let value=null;
     tx.onabort=()=>finish(tx.error??persistenceError('AbortError','A gravação da recuperação foi interrompida.'));
     tx.onerror=()=>{const error=tx.error??persistenceError('UnknownError','Falha no armazenamento da recuperação.');try{tx.abort();}catch{}finish(error);};
     tx.oncomplete=()=>finish(null,value);
     const op=action==='read'?store.get('latest'):action==='write'?store.put(record,'latest'):store.delete('latest');
     op.onerror=()=>{const error=op.error??persistenceError('UnknownError','Falha ao acessar a recuperação automática.');try{tx.abort();}catch{}finish(error);};
     op.onsuccess=()=>{try{value=action==='read'?(op.result===undefined?null:persistenceRecoveryRecord(op.result)):action==='write'?record:true;}catch(error){finish(error);}};
    }catch(error){finish(error);}
   };
  }catch(error){finish(error);}
 });
}
export function saveProjectRecovery(record,environment=globalThis){try{return persistenceRecoveryStore('write',persistenceRecoveryRecord(record),environment);}catch(error){return Promise.reject(error);}}
export function readProjectRecovery(environment=globalThis){return persistenceRecoveryStore('read',null,environment);}
export function removeProjectRecovery(environment=globalThis){return persistenceRecoveryStore('remove',null,environment);}

// One serial save lane. Debouncing avoids serializing a large mesh on each
// keystroke; maxDelay bounds postponement while the user keeps changing inputs.
export function createProjectAutosave({save,onState=()=>{},delayMs=4000,maxDelayMs=30000,setTimer=setTimeout,clearTimer=clearTimeout,now=()=>Date.now()}={}){
 if(typeof save!=='function')throw new TypeError('A função de salvamento é obrigatória.');
 if(!Number.isFinite(delayMs)||delayMs<0||!Number.isFinite(maxDelayMs)||maxDelayMs<delayMs)throw new RangeError('Intervalos de salvamento inválidos.');
 let generation=0,revision=0,savedRevision=0,firstDirtyAt=null,lastChangeAt=null,lastSavedAt=null,error=null,state='idle',enabled=true,timer=null,active=null;
 const getState=()=>({state,revision,savedRevision,pending:revision>savedRevision,busy:!!active,lastSavedAt,error,generation});
 const emit=()=>{try{onState(getState());}catch{/* A display callback must never break persistence. */}};
 const clear=()=>{if(timer!==null){clearTimer(timer);timer=null;}};
 function schedule(){
  clear();if(!enabled||active||revision<=savedRevision||error)return;
  const due=Math.min((lastChangeAt??now())+delayMs,(firstDirtyAt??now())+maxDelayMs),scheduledGeneration=generation;
  timer=setTimer(()=>{timer=null;if(enabled&&generation===scheduledGeneration)void flush().catch(()=>{});},Math.max(0,due-now()));
 }
 function markDirty(){
  revision++;const time=now();if(firstDirtyAt===null)firstDirtyAt=time;lastChangeAt=time;error=null;
  if(enabled){state=active?'saving':'pending';schedule();}emit();return revision;
 }
 async function flush(){
  if(!enabled)return false;
  if(active){try{await active.promise;}catch{}return flush();}
  if(revision<=savedRevision)return true;
  clear();const token={generation,revision,promise:null};active=token;state='saving';error=null;
  // Defer the callback one microtask so active.promise is assigned before it
  // can synchronously mark another edit or request a flush.
  token.promise=Promise.resolve().then(()=>{if(enabled&&generation===token.generation)return save({revision:token.revision,generation:token.generation,isCurrent:()=>enabled&&generation===token.generation});});
  emit();
  try{
   await token.promise;
   if(enabled&&generation===token.generation){savedRevision=Math.max(savedRevision,token.revision);lastSavedAt=now();error=null;if(revision===savedRevision){firstDirtyAt=lastChangeAt=null;state='saved';}else state='pending';}
   return enabled&&generation===token.generation;
  }catch(failure){if(enabled&&generation===token.generation){error=failure;state='error';}throw failure;}
  finally{if(active===token)active=null;if(enabled&&generation===token.generation){emit();schedule();}else if(enabled){if(revision>savedRevision)state='pending';emit();schedule();}}
 }
 function reset(){generation++;clear();revision=savedRevision=0;firstDirtyAt=lastChangeAt=lastSavedAt=null;error=null;state='idle';enabled=true;emit();}
 function stop(){generation++;clear();enabled=false;state='stopped';emit();}
 return {markDirty,flush,reset,stop,getState};
}
