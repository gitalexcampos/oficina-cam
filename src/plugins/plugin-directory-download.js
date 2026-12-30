import {check,PACKAGE_LIMIT} from './plugin-package.js';
import {directoryLimit,repositoryPath} from './plugin-directory.js';

export async function download(entry,signal){
 check(entry?.kind!=='paid','denied');
 check(navigator.onLine!==false,'offline');
 const revision=entry?.revision??'main';
 const file=entry?.file??'index.json';
 const max=entry?PACKAGE_LIMIT:directoryLimit;
 const repository=entry?.kind==='community'?entry.repository:null;
 const external=repository===null?null:repositoryPath(repository,revision,file);
 const invoke=globalThis.__TAURI__?.core?.invoke;
 const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 if(invoke){
  const result=await invoke('get_official_plugin',{revision,file,repository});
  check(!signal?.aborted&&result instanceof ArrayBuffer&&result.byteLength<=max,'network');
  return decoder.decode(result);
 }
 const local=location.origin==='http://127.0.0.1:19109';
 const path=entry?'official/setup-sheet/'+file:'catalog/index.json';
 check(!entry||external||/^Oficina-Setup-Sheet-\d+\.\d+\.\d+\.ofplugin$/.test(file));
 check(!entry||/^[a-f0-9]{40}$/.test(revision)||local&&revision==='preview');
 const base=local?location.origin:'https://raw.githubusercontent.com/gitalexcampos/oficina-cam/'+revision;
 const url=external?(local?location.origin+'/mirror':'https://raw.githubusercontent.com')+'/'+external:base+'/plugins/'+path;
 const controller=new AbortController();
 const abort=()=>controller.abort();
 const timeout=setTimeout(abort,15000);
 signal?.addEventListener('abort',abort);
 try{
  check(!signal?.aborted,'network');
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
   cache:'no-store',signal:controller.signal});
  check(response.status===200&&!response.redirected&&Number(response.headers.get('Content-Length'))<=max,'network');
  const reader=response.body.getReader();
  let text='',size=0;
  while(true){
   const {value,done}=await reader.read();
   if(done)break;
   size+=value.length;
   check(size<=max,'limit');
   text+=decoder.decode(value,{stream:true});
  }
  return text+decoder.decode();
 }finally{
  abort();
  clearTimeout(timeout);
  signal?.removeEventListener('abort',abort);
 }
}
