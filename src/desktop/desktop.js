// The CAM stays browser-only. This adapter is activated only by the Tauri shell.
// Native paths are local grants, never part of a portable .ofcam project.
const desktopInstances=new WeakMap();
function desktopHost(environment){return environment?.window??environment;}
function desktopFailure(error){if(error instanceof Error)return error;const text=String(error),match=text.match(/^([A-Za-z]+Error):\s*(.*)$/s);return Object.assign(new Error(match?match[2]:text),{name:match?match[1]:'Error'});}
function desktopBytes(value,translate){if(value instanceof Uint8Array)return value;if(value instanceof ArrayBuffer)return new Uint8Array(value);if(typeof value==='string')return new TextEncoder().encode(value);throw new TypeError(translate('Conteúdo de arquivo inválido.'));}
function desktopEncode(bytes){let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(text);}
function desktopDecode(text){const raw=atob(text),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes;}
export function getDesktop(environment=globalThis){
 const host=desktopHost(environment);if(!host||typeof host.__TAURI__?.core?.invoke!=='function')return null;
 if(desktopInstances.has(host))return desktopInstances.get(host);
 const bridge=createDesktopBridge(host);desktopInstances.set(host,bridge);return bridge;
}
export function createDesktopBridge(host){
 let fileMessage=value=>value;
 const invoke=async(command,args={})=>{
  try{return await host.__TAURI__.core.invoke(command,args);}
  catch(error){
   const failure=desktopFailure(error);
   // Other controllers translate their original diagnostics on each render.
   if(['pick_open','pick_save','read_file','write_file','read_app_data','write_app_data','write_recovery_chunk','open_external'].includes(command)){
    const message=fileMessage(failure.message);
    if(message!==failure.message)throw Object.assign(new Error(message,{cause:failure}),{name:failure.name});
   }
   throw failure;
  }
 };
 let initialized=false,initializing=null,storageTimer=null,settingsRevision=0,savedRevision=0,settingsTail=Promise.resolve(),linksPromise=null,linksTail=Promise.resolve(),recoveryTail=Promise.resolve(),closeHandler=null,updateHandler=null,closing=false,updating=false,solidCraftHandlers=null,solidCraftController=null,mcpHandlers=null;
 const settings=new Map();
 const dialogLanguage=()=>{const language=settings.get('oficina-cam.language.v1');return ['pt','es','de','it','fr','ru','tr'].includes(language)?language:'en';};
 const announce=error=>{try{host.dispatchEvent(new CustomEvent('desktop-storage-error',{detail:desktopFailure(error)}));}catch{}};
 function schedule(){if(storageTimer!==null)clearTimeout(storageTimer);storageTimer=setTimeout(()=>{storageTimer=null;void flush().catch(announce);},250);}
 const storage={get length(){return settings.size;},key:index=>[...settings.keys()][index]??null,getItem:key=>settings.get(String(key))??null,setItem(key,value){settings.set(String(key),String(value));settingsRevision++;schedule();},removeItem(key){if(settings.delete(String(key))){settingsRevision++;schedule();}},clear(){if(settings.size){settings.clear();settingsRevision++;schedule();}}};
 function flush(){
  if(storageTimer!==null){clearTimeout(storageTimer);storageTimer=null;}
  const run=async()=>{while(savedRevision<settingsRevision){const revision=settingsRevision,value=Object.fromEntries(settings);await invoke('write_app_data',{key:'settings',value});savedRevision=revision;}};
  const result=settingsTail.catch(()=>{}).then(run);settingsTail=result;return result;
 }
 function handle(record){
  if(!record||typeof record.path!=='string'||!record.path)throw Object.assign(new Error(fileMessage('Arquivo não vinculado.')),{name:'NotFoundError'});
  const nativePath=record.path,name=record.name??nativePath.split(/[\\/]/).pop();
  return {kind:'file',name,nativePath,queryPermission:async()=> 'granted',requestPermission:async()=> 'granted',
   async getFile(){const data=await invoke('read_file',{path:nativePath});return new File([desktopDecode(data.bytesBase64)],data.name??name,{lastModified:data.lastModified??0});},
   async createWritable(){let data=null,closed=false;return {async write(value){if(closed)throw Error(fileMessage('Arquivo já fechado.'));data=value instanceof Blob?new Uint8Array(await value.arrayBuffer()):desktopBytes(value,fileMessage);},async close(){if(closed)throw Error(fileMessage('Arquivo já fechado.'));closed=true;if(data===null)throw Error(fileMessage('Nenhum conteúdo para salvar.'));await invoke('write_file',{path:nativePath,bytesBase64:desktopEncode(data)});},async abort(){closed=true;data=null;}};}
  };
 }
 const record=handle=>handle?.nativePath?{path:handle.nativePath,name:handle.name}:null;
 async function pick(kind,save=false,suggestedName){const choice=await invoke(save?'pick_save':'pick_open',{kind,...(save?{suggestedName}:{}),language:dialogLanguage()});if(!choice)throw Object.assign(new Error('Seleção cancelada.'),{name:'AbortError'});return handle(choice);}
 let savingBatch=false;
 async function saveBatch(files,check){
  if(savingBatch)throw Object.assign(Error('batchWriteFailed'),{code:'batchWriteFailed'});
  savingBatch=true;
  let ticket;
  try{
   if(!Array.isArray(files)||files.length<2||files.length>1000)throw Error('batchInvalid');
   const items=files.map(({name,blob})=>{
    if(typeof name!=='string'||!(blob instanceof Blob)||!blob.size)throw Error('batchInvalid');
    if(blob.size>256*1024*1024)throw Error('batchTooLarge');
    return {name,blob};
   });
   // Rust checks every proposed filename before displaying the folder picker.
   check?.();
   ticket=await invoke('begin_gcode_batch',{files:items.map(({name,blob})=>({name,size:blob.size})),language:dialogLanguage()});
   if(ticket===null)return false;
   if(!ticket||typeof ticket!=='string')throw Error('batchWriteFailed');
   check?.();
   // Only one bounded slice crosses the IPC bridge at a time, in NC order.
   const chunk=768*1024;
   for(const [index,{blob}] of items.entries()){
    for(let offset=0;offset<blob.size;offset+=chunk){
     const bytes=new Uint8Array(await blob.slice(offset,offset+chunk).arrayBuffer());
     await invoke('write_gcode_chunk',{ticket,index,offset,bytesBase64:desktopEncode(bytes)});
    }
   }
   check?.();
   const folder=await invoke('end_gcode_batch',{ticket,commit:true});
   if(!folder||typeof folder!=='string')throw Error('batchWriteFailed');
   return folder;
  }catch(cause){
   if(ticket)await invoke('end_gcode_batch',{ticket,commit:false}).catch(()=>{});
   if(cause.code==='OUTPUT_CHANGED')throw cause;
   if(cause.name==='AbortError'&&!ticket)return false;
   const code=['batchInvalid','batchTooLarge'].includes(cause.message)?cause.message:'batchWriteFailed';
   throw Object.assign(new Error(code,{cause}),{code});
  }finally{savingBatch=false;}
 }
 const links=()=>linksPromise??=(invoke('read_app_data',{key:'links'}).then(value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{}));
 async function remember(key,file){const task=async()=>{const data=await links();data[key]=record(file);await invoke('write_app_data',{key:'links',value:{...data}});return true;};const result=linksTail.catch(()=>{}).then(task);linksTail=result;return result;}
 async function recall(key){const data=await links();return data[key]?.path?handle(data[key]):null;}
 const recoverySlot=value=>{if(typeof value!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(value))throw Object.assign(Error(fileMessage('Identificador da cópia de recuperação inválido.')),{name:'DataError'});return value;};
 const recoveryKey=slot=>slot==='legacy'?'recovery':'recovery-tab-'+recoverySlot(slot);
 function recoveryIndex(value){
  if(value==null)return null;
  if(value.version!==1||!Array.isArray(value.slots)||value.slots.length>10000)throw Object.assign(Error(fileMessage('Índice de recuperação inválido.')),{name:'DataError'});
  const slots=value.slots.map(item=>{const slotId=recoverySlot(item?.slotId);if(typeof item.name!=='string'||!Number.isFinite(item.savedAt)||item.savedAt<0)throw Object.assign(Error(fileMessage('Índice de recuperação inválido.')),{name:'DataError'});return {slotId,name:item.name,savedAt:item.savedAt};});
  if(new Set(slots.map(item=>item.slotId)).size!==slots.length||value.latest!==null&&!slots.some(item=>item.slotId===value.latest))throw Object.assign(Error(fileMessage('Índice de recuperação inválido.')),{name:'DataError'});
  return {version:1,latest:value.latest,slots};
 }
 async function loadRecoveryIndex(){
  const index=recoveryIndex(await invoke('read_app_data',{key:'recovery-index'}));if(index)return index;
  const legacy=await invoke('read_app_data',{key:'recovery'});
  return {version:1,latest:legacy?'legacy':null,slots:legacy?[{slotId:'legacy',name:legacy.name,savedAt:legacy.savedAt}]:[]};
 }
 function recoveryTask(task){const pending=recoveryTail.catch(()=>{}).then(task);recoveryTail=pending;return pending;}
 function readRecovery(slotId=null){return recoveryTask(async()=>{
  if(slotId!==null)recoverySlot(slotId);const slot=slotId??(await loadRecoveryIndex()).latest;if(slot===null)return null;
  const value=await invoke('read_app_data',{key:recoveryKey(slot)});
  return value?{...value,projectHandle:value.projectHandle?.path?handle(value.projectHandle):null,sourceHandle:value.sourceHandle?.path?handle(value.sourceHandle):null}:null;
 });}
 function listRecoveries(){return recoveryTask(async()=>{const index=await loadRecoveryIndex();return index.slots.slice().sort((a,b)=>b.savedAt-a.savedAt);});}
 // Older shells return null. Only use a negotiated binary protocol: serializing
 // typed arrays through a JSON bridge would expand every byte to a number.
 let rawRecovery=false;
 async function ready(){rawRecovery=(await invoke('desktop_ready'))==='recovery-chunks-v1';}
 async function writeRecoveryChunks(bytes){
  // WebView2 reads a request body on the UI thread. Limit each turn, and
  // wait for acknowledgement before sending another chunk to the same slot.
  const size=512*1024;
  let id=0;
  async function send(offset,total,chunk){
   const packet=new Uint8Array(12+chunk.length),header=new DataView(packet.buffer);
   header.setUint32(0,id,true);header.setUint32(4,offset,true);header.setUint32(8,total,true);
   packet.set(chunk,12);
   // Never expand a typed array in Tauri's JSON-only postMessage fallback.
   packet.toJSON=()=>{rawRecovery=false;return null;};
   return invoke('write_recovery_chunk',packet);
  }
  try{
   for(let offset=0;offset<bytes.length;offset+=size){
    const next=await send(offset,bytes.length,bytes.subarray(offset,offset+size));
    if(!Number.isInteger(next)||next<1||next>0xffffffff||id&&next!==id)throw Object.assign(Error(fileMessage('Cópia de recuperação inválida.')),{name:'DataError'});
    id=next;
   }
  }catch(error){
   if(id&&rawRecovery)await send(0,0,new Uint8Array()).catch(()=>{});
   throw error;
  }
 }
 function saveRecovery(value){
  if(!value)return removeRecovery();
  const slot=recoverySlot(value.slotId??'legacy'),snapshot={...value,projectHandle:record(value.projectHandle),sourceHandle:record(value.sourceHandle)};
  return recoveryTask(async()=>{
   const index=await loadRecoveryIndex(),metadata={slotId:slot,name:snapshot.name,savedAt:snapshot.savedAt},next={version:1,latest:slot,slots:[...index.slots.filter(item=>item.slotId!==slot),metadata]};
   // Commit the independent snapshot first. If indexing fails, existing slots
   // and the old latest pointer remain intact; retry can repair the index.
   if(rawRecovery&&slot!=='legacy'&&!snapshot.projectHandle&&!snapshot.sourceHandle&&
      typeof snapshot.raw==='string'&&snapshot.raw.length>=1024*1024&&snapshot.raw.isWellFormed?.()&&
      typeof snapshot.name==='string'&&snapshot.name.length<=160&&Number.isSafeInteger(snapshot.savedAt)&&snapshot.savedAt>=0){
    await writeRecoveryChunks(new TextEncoder().encode(JSON.stringify(metadata)+'\n'+snapshot.raw));
   }else await invoke('write_app_data',{key:recoveryKey(slot),value:snapshot});
   await invoke('write_app_data',{key:'recovery-index',value:next});return value;
  });
 }
 function removeRecovery(slotId=null){return recoveryTask(async()=>{
  if(slotId!==null)recoverySlot(slotId);const index=await loadRecoveryIndex(),slot=slotId??index.latest;
  if(slot===null)return true;
  const slots=index.slots.filter(item=>item.slotId!==slot),latest=index.latest===slot?(slots.slice().sort((a,b)=>b.savedAt-a.savedAt)[0]?.slotId??null):index.latest;
  await invoke('write_app_data',{key:'recovery-index',value:{version:1,latest,slots}});
  await invoke('write_app_data',{key:recoveryKey(slot),value:null});return true;
 });}
 async function closeRequested(){if(closing||updating)return;closing=true;try{let dirty=false;try{if(closeHandler)dirty=!(await closeHandler());await flush();await linksTail;await recoveryTail;}catch(error){announce(error);dirty=true;}if(await invoke('confirm_close',{dirty,language:dialogLanguage()}))await invoke('close_window');}catch(error){announce(error);}finally{closing=false;}}
 async function prepareForUpdate(){
  if(updating||closing)return false;updating=true;
  try{
   const result=updateHandler?await updateHandler():closeHandler?await closeHandler():false;
   if(result!==true&&result?.ok!==true){updating=false;return result??false;}
   await flush();await linksTail;await recoveryTail;return true;
  }catch(error){updating=false;throw error;}
 }
 async function initialize(){
  if(initialized)return;if(initializing)return initializing;
  initializing=(async()=>{const values=await invoke('read_app_data',{key:'settings'});if(values&&typeof values==='object'&&!Array.isArray(values))for(const [key,value]of Object.entries(values))if(typeof value==='string')settings.set(key,value);
   if(typeof host.__TAURI__.event?.listen==='function')await host.__TAURI__.event.listen('desktop-close-requested',closeRequested);else throw Error('A comunicação de fechamento do aplicativo não está disponível.');
   initialized=true;
  })();return initializing;
 }
 return {initialize,storage,setFileMessageTranslator:translate=>{fileMessage=translate;},flush,pick,handle,record,remember,recall,readRecovery,listRecoveries,saveRecovery,reportError:announce,removeRecovery,setCloseHandler:fn=>{closeHandler=fn;},setUpdateHandler:fn=>{updateHandler=fn;},prepareForUpdate,finishUpdateAttempt:()=>{updating=false;},ready,openExternal:url=>invoke('open_external',{url}),
  saveBatch,takeProjectLaunches:()=>invoke('take_project_launches'),
  onProjectLaunch:callback=>host.__TAURI__.event.listen('desktop-project-launch',callback),
  isUpdating:()=>updating,
  getUpdateInfo:()=>invoke('desktop_update_info'),checkUpdate:()=>invoke('check_desktop_update'),installUpdate:update=>invoke('install_desktop_update',{token:update.token,version:update.version}),restartAfterUpdate:()=>invoke('restart_desktop_after_update'),onUpdateProgress:callback=>host.__TAURI__.event.listen('desktop-update-progress',event=>callback(event.payload)),
  solidcraftStatus:()=>invoke('solidcraft_status'),solidcraftExport:selection=>invoke('solidcraft_export',{selection:{documentId:selection.documentId,bodyId:selection.bodyId,revision:selection.revision,...(selection.meshOnly===true?{meshOnly:true}:{}),...(selection.documentKey===undefined?{}:{documentKey:selection.documentKey})}}),
  setSolidCraftHandlers:handlers=>{solidCraftHandlers=handlers;},getSolidCraftHandlers:()=>solidCraftHandlers,
  setSolidCraftController:controller=>{solidCraftController=controller;},getSolidCraftController:()=>solidCraftController,
  mcpStatus:()=>invoke('mcp_status'),mcpConfigure:options=>invoke('mcp_configure',{enabled:options.enabled,port:options.port,allowChanges:options.allowChanges}),mcpRotateToken:()=>invoke('mcp_rotate_token'),mcpClaim:requestId=>invoke('mcp_claim',{requestId}),mcpComplete:(requestId,result)=>invoke('mcp_complete',{requestId,result}),onMCPToolCall:callback=>host.__TAURI__.event.listen('mcp-tool-call',event=>callback(event.payload)),
  setMCPHandlers:handlers=>{mcpHandlers=handlers;},getMCPHandlers:()=>mcpHandlers,
  async save(value,name,kind='export',check,authorize){
   check?.();
   const file=await pick(kind,true,name);
   check?.();
   const writer=await file.createWritable();
   await writer.write(value);
   // Blob decoding and the native picker can both yield to an editor change.
   if(authorize)await authorize();
   check?.();
   await writer.close();
   return file.name;
  }
 };
}
export function appStorage(environment=globalThis){return getDesktop(environment)?.storage??desktopHost(environment)?.localStorage;}
export async function connectDesktopProjectLaunches(desktop,{canOpen,open,reportError}){
 const pending=[];
 let requested=false,running=false,retry=null;
 async function drain(){
  if(running||retry!==null)return;
  running=true;
  try{
   while(requested||pending.length){
    if(requested){requested=false;pending.push(...await desktop.takeProjectLaunches());}
    if(!pending.length)continue;
    if(!canOpen()){retry=setTimeout(()=>{retry=null;void drain();},350);return;}
    const entry=pending.shift();
    try{
     if(entry.Err)throw desktopFailure(entry.Err);
     const handle=desktop.handle(entry.Ok);
     await open(await handle.getFile(),handle);
    }catch(error){reportError(error);}
   }
  }catch(error){reportError(error);}
  finally{running=false;if(requested&&retry===null)void drain();}
 }
 const wake=()=>{requested=true;void drain();};
 await desktop.onProjectLaunch(wake);
 wake();
}
export async function initializeDesktop(environment=globalThis){const desktop=getDesktop(environment);if(desktop)await desktop.initialize();return desktop;}
export async function saveGcodeFiles(files,{environment=globalThis,check}={}){
 const desktop=getDesktop(environment);
 if(!desktop)throw Object.assign(Error('batchWriteFailed'),{code:'batchWriteFailed'});
 return desktop.saveBatch(files,check);
}
export async function saveDownload(value,name,{type='application/octet-stream',kind='export',environment=globalThis,check,authorize}={}){
 const desktop=getDesktop(environment);if(desktop){try{await desktop.save(value,name,kind,check,authorize);return true;}catch(error){if(error.name==='AbortError')return false;throw error;}}
 if(authorize)await authorize();
 check?.();
 const blob=value instanceof Blob?value:new Blob([value],{type}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
}
