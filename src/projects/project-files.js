import {t} from '../i18n/i18n.js';
import {getDesktop} from '../desktop/desktop.js';
// A source link is a browser-granted handle, or a desktop-local native grant.
// Project files remain portable without this optional, origin-local cache.
function projectFileError(name,message){const error=new Error(message);error.name=name;return error;}
function projectSourceFileHandle(handle){return handle?.kind==='file'&&typeof handle.getFile==='function';}
function projectFileKey(key){return typeof key==='string'&&key.length>0&&key.length<=120&&/^[a-zA-Z0-9_.:-]+$/.test(key);}

export function canPickSTL(environment=globalThis){
 if(getDesktop(environment))return true;
 try{return typeof environment.showOpenFilePicker==='function'&&environment.isSecureContext!==false;}catch{return false;}
}

export function showSTLPicker(environment=globalThis,{allFormats=false}={}){
 const desktop=getDesktop(environment);if(desktop)return desktop.pick(allFormats?'model':'stl').then(async handle=>({handle,file:await handle.getFile()}));
 // Invoke the picker before the first await so the button's user activation is
 // available. Unsupported browsers should use the ordinary input[type=file].
 if(!canPickSTL(environment))return Promise.reject(projectFileError('NotSupportedError','Este navegador usa o seletor de arquivo convencional.'));
 return (async()=>{
  const images={'image/png':['.png'],'image/jpeg':['.jpg','.jpeg']};
  const types=allFormats?[
   {description:t('Modelos, desenhos e imagens'),accept:{...images,'image/svg+xml':['.svg'],'application/octet-stream':['.stl','.step','.stp','.ste','.igs','.iges','.obj','.dxf']}},
   {description:t('Imagens PNG e JPEG'),accept:images}
  ]:[{description:t('Modelo STL'),accept:{'model/stl':['.stl']}}];
  const handles=await environment.showOpenFilePicker({id:'oficina-cam-stl',multiple:false,types});
  const handle=handles?.[0];
  if(!projectSourceFileHandle(handle))throw projectFileError('AbortError','Nenhum STL selecionado.');
  const file=await handle.getFile();
  return {file,handle};
 })();
}

export function pickLocalFileInput(input){
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{input.removeEventListener('change',change);input.removeEventListener('cancel',cancel);input.value='';};
  const change=()=>{const file=input.files?.[0]??null;cleanup();resolve({file,handle:null});};
  const cancel=event=>{event.stopPropagation?.();cleanup();resolve({file:null});};
  input.value='';input.addEventListener('change',change);input.addEventListener('cancel',cancel);
  try{input.click();}catch(error){cleanup();reject(error);}
 });
}

export function readLinkedSTL(handle){
 return (async()=>{
  if(!projectSourceFileHandle(handle))throw projectFileError('NotFoundError','O vínculo com o STL não está disponível neste navegador.');
  // Some implementations expose a readable file handle without the optional
  // permission-query extension. getFile still enforces the browser's access.
  if(typeof handle.queryPermission!=='function')return handle.getFile();
  const options={mode:'read'};
  let permission=await handle.queryPermission(options);
  if(permission==='prompt'&&typeof handle.requestPermission==='function')permission=await handle.requestPermission(options);
  if(permission!=='granted')throw projectFileError('NotAllowedError','Sem permissão para ler o STL vinculado. Selecione o arquivo novamente.');
  return handle.getFile();
 })();
}

function projectFileStore(key,handle,write,environment){
 const unavailable=write?false:null;
 if(!projectFileKey(key)||(write&&!projectSourceFileHandle(handle)))return Promise.resolve(unavailable);
 const desktop=getDesktop(environment);if(desktop)return write?desktop.remember(key,handle).catch(error=>{desktop.reportError(error);return false;}):desktop.recall(key);
 return new Promise(resolve=>{
  let database=null,settled=false,request;
  const finish=value=>{if(settled)return;settled=true;database?.close();resolve(value);};
  try{
   const indexedDB=environment.indexedDB;
   if(!indexedDB||typeof indexedDB.open!=='function'){finish(unavailable);return;}
   request=indexedDB.open('oficina-cam-source-links',1);
   request.onblocked=()=>finish(unavailable);
   request.onerror=()=>finish(unavailable);
   request.onupgradeneeded=()=>{
    const db=request.result;
    if(!db.objectStoreNames.contains('sources'))db.createObjectStore('sources');
   };
   request.onsuccess=()=>{
    database=request.result;
    if(settled){database.close();return;}
    try{
     const transaction=database.transaction('sources',write?'readwrite':'readonly'),store=transaction.objectStore('sources');
     let value=unavailable;
     transaction.onabort=transaction.onerror=()=>finish(unavailable);
     transaction.oncomplete=()=>finish(value);
     const operation=write?store.put(handle,key):store.get(key);
     operation.onerror=()=>finish(unavailable);
     operation.onsuccess=()=>{value=write?true:projectSourceFileHandle(operation.result)?operation.result:null;};
    }catch{finish(unavailable);}
   };
  }catch{finish(unavailable);}
 });
}

export function rememberSTLHandle(key,handle,environment=globalThis){return projectFileStore(key,handle,true,environment);}
export function recallSTLHandle(key,environment=globalThis){return projectFileStore(key,null,false,environment);}
