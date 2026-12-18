import assert from 'node:assert/strict';
import {canPickSTL,showSTLPicker,readLinkedSTL,rememberSTLHandle,recallSTLHandle} from '../../../src/projects/project-files.js';

const file={name:'modelo.stl',size:84,arrayBuffer:async()=>new ArrayBuffer(84)};
const failure=name=>Object.assign(new Error(name),{name});
function linked(permission='granted'){
 const calls=[];
 const handle={kind:'file',name:file.name,async queryPermission(options){calls.push(['query',options]);return permission;},async requestPermission(options){calls.push(['request',options]);return 'granted';},async getFile(){calls.push(['read']);return file;}};
 return {handle,calls};
}
assert.equal(canPickSTL({}),false);
assert.equal(canPickSTL({showOpenFilePicker(){},isSecureContext:false}),false);
assert.equal(canPickSTL({showOpenFilePicker(){},isSecureContext:true}),true);
assert.equal(canPickSTL({get showOpenFilePicker(){throw failure('SecurityError');}}),false);
await assert.rejects(showSTLPicker({}),{name:'NotSupportedError'});
let pickerCalled=false;
const first=linked(),pickerEnvironment={isSecureContext:true,showOpenFilePicker(options){assert.equal(this,pickerEnvironment);pickerCalled=true;assert.equal(options.multiple,false);assert.deepEqual(options.types[0].accept,{'model/stl':['.stl']});return Promise.resolve([first.handle]);}};
const picked=showSTLPicker(pickerEnvironment);
assert.equal(pickerCalled,true,'picker starts synchronously within the click activation');
assert.deepEqual(await picked,{file,handle:first.handle});
assert.deepEqual(first.calls,[['read']],'new picker handles already have read access');
const drawing={name:'profile.dxf'},drawingHandle={kind:'file',getFile:async()=>drawing};
const pickedDrawing=await showSTLPicker({showOpenFilePicker:async options=>{
 assert.deepEqual(options.types[0].accept['application/octet-stream'],['.stl','.step','.stp','.ste','.igs','.iges','.obj','.dxf']);
 const images={'image/png':['.png'],'image/jpeg':['.jpg','.jpeg']};
 for(const [type,extensions] of Object.entries(images))assert.deepEqual(options.types[0].accept[type],extensions);
 assert.deepEqual(options.types[1].accept,images);
 return [drawingHandle];
}},{allFormats:true});
assert.equal(pickedDrawing.file,drawing);

await assert.rejects(showSTLPicker({showOpenFilePicker:async()=>{throw failure('AbortError');}}),{name:'AbortError'});
await assert.rejects(showSTLPicker({showOpenFilePicker:async()=>[]}),{name:'AbortError'});

const granted=linked();assert.equal(await readLinkedSTL(granted.handle),file);
assert.deepEqual(granted.calls,[['query',{mode:'read'}],['read']]);
const prompted=linked('prompt');assert.equal(await readLinkedSTL(prompted.handle),file);
assert.deepEqual(prompted.calls,[['query',{mode:'read'}],['request',{mode:'read'}],['read']]);
const denied=linked('denied');await assert.rejects(readLinkedSTL(denied.handle),{name:'NotAllowedError'});
assert.deepEqual(denied.calls,[['query',{mode:'read'}]],'denied permission does not read or request wider access');
const declined=linked('prompt');declined.handle.requestPermission=async()=> 'denied';await assert.rejects(readLinkedSTL(declined.handle),{name:'NotAllowedError'});
assert.equal(declined.calls.some(call=>call[0]==='read'),false);
const cancelled=linked('prompt');cancelled.handle.requestPermission=async()=>{throw failure('AbortError');};await assert.rejects(readLinkedSTL(cancelled.handle),{name:'AbortError'});
const missing=linked();missing.handle.getFile=async()=>{throw failure('NotFoundError');};await assert.rejects(readLinkedSTL(missing.handle),{name:'NotFoundError'});
await assert.rejects(readLinkedSTL(null),{name:'NotFoundError'});
await assert.rejects(readLinkedSTL({kind:'directory',getFile(){}}),{name:'NotFoundError'});
let liveFile=file,liveReads=0;
const readableHandle={kind:'file',getFile:async()=>{liveReads++;return liveFile;}};
assert.equal(await readLinkedSTL(readableHandle),file,'a handle without permission-query extensions remains readable');
liveFile={...file,lastModified:99};
assert.equal(await readLinkedSTL(readableHandle),liveFile,'every refresh reads the handle again, never a cached File snapshot');
assert.equal(liveReads,2);
await assert.rejects(readLinkedSTL({kind:'file',getFile:async()=>{throw failure('NotAllowedError');}}),{name:'NotAllowedError'});

for(const environment of [{},{indexedDB:null},{get indexedDB(){throw failure('SecurityError');}},{indexedDB:{open(){throw failure('SecurityError');}}}]){
 assert.equal(await rememberSTLHandle('source-1',granted.handle,environment),false);
 assert.equal(await recallSTLHandle('source-1',environment),null);
}
// A small asynchronous IndexedDB boundary mock checks commit/abort behavior,
// not the browser's database implementation or the structured clone algorithm.
function storage(mode='ok'){
 const records=new Map(),calls=[],environment={indexedDB:{open(name,version){
  calls.push(['open',name,version]);const request={};
  queueMicrotask(()=>{
   if(mode==='blocked'){request.onblocked();return;}
   if(mode==='open-error'){request.onerror();return;}
   const database={objectStoreNames:{contains:()=>false},createObjectStore(name){calls.push(['create',name]);},close(){calls.push(['close']);},transaction(name,access){
    calls.push(['transaction',name,access]);const transaction={objectStore(){return {
     put(value,key){const operation={};queueMicrotask(()=>{if(mode==='clone-error'){operation.onerror();return;}records.set(key,value);operation.onsuccess();if(mode==='abort')transaction.onabort();else transaction.oncomplete();});return operation;},
     get(key){const operation={};queueMicrotask(()=>{operation.result=records.get(key);operation.onsuccess();transaction.oncomplete();});return operation;}
    };}};return transaction;
   }};
   request.result=database;request.onupgradeneeded();request.onsuccess();
  });return request;
 }}};
 return {environment,records,calls};
}
const local=storage();
assert.equal(await rememberSTLHandle('source-1',granted.handle,local.environment),true);
assert.equal(await recallSTLHandle('source-1',local.environment),granted.handle);
assert.equal(await recallSTLHandle('foreign-pc-key',local.environment),null);
assert.ok(local.calls.some(call=>call[0]==='transaction'&&call[2]==='readwrite'));
assert.ok(local.calls.some(call=>call[0]==='transaction'&&call[2]==='readonly'));
local.records.set('bad-record',{kind:'directory'});assert.equal(await recallSTLHandle('bad-record',local.environment),null);
for(const mode of ['blocked','open-error','clone-error','abort'])assert.equal(await rememberSTLHandle('source-1',granted.handle,storage(mode).environment),false,mode);
assert.equal(await rememberSTLHandle('../path',granted.handle,local.environment),false);
assert.equal(await rememberSTLHandle('source-1',null,local.environment),false);
console.log('Project file links: read-only permissions, picker cancellation and optional local persistence OK');
