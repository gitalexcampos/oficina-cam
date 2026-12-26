import assert from 'node:assert/strict';
import {checkRecoveryIndex} from '../../helpers/recovery-index-cases.mjs';
import {canPickProjectOpen,canPickProjectSave,showProjectOpenPicker,showProjectSavePicker,projectFileTitle,projectSuggestedFilename,projectWritePermission,writeProjectHandle,saveProjectRecovery,readProjectRecovery,listProjectRecoveries,removeProjectRecovery,createProjectAutosave} from '../../../src/projects/project-persistence.js';

const failure=name=>Object.assign(new Error(name),{name});
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
function fileHandle(permission='granted'){
 const calls=[],file={name:'Peca.ofcam'},handle={kind:'file',name:file.name,getFile:async()=>file,
  async queryPermission(options){calls.push(['query',options]);return permission;},
  async requestPermission(options){calls.push(['request',options]);return 'granted';},
  async createWritable(){calls.push(['create']);return {async write(raw){calls.push(['write',raw]);},async close(){calls.push(['close']);},async abort(){calls.push(['abort']);}};}
 };return {handle,file,calls};
}

assert.equal(projectFileTitle('Suporte final.OFCAM'),'Suporte final');assert.equal(projectFileTitle('exportacao.json'),'exportacao');assert.equal(projectFileTitle('C:\\Projetos\\Peça revisada.ofcam'),'Peça revisada');assert.equal(projectFileTitle(''),'Projeto CAM');assert.equal(projectFileTitle('.ofcam'),'Projeto CAM');assert.equal(projectFileTitle('A'.repeat(130)+'.ofcam').length,120);
assert.equal(projectSuggestedFilename('Cruz: São José / teste?'), 'Cruz- São José - teste-.ofcam');
assert.equal(projectSuggestedFilename('  Peça.ofcam  '), 'Peça.ofcam');
assert.equal(projectSuggestedFilename(''), 'Projeto CAM.ofcam');
assert.equal(projectSuggestedFilename('...'), 'Projeto CAM.ofcam');
assert.equal(projectSuggestedFilename('A'.repeat(200)).length, 160);
assert.equal(await projectWritePermission(null),false);
const readOnly=fileHandle('prompt');assert.equal(await projectWritePermission(readOnly.handle),false);assert.deepEqual(readOnly.calls,[['query',{mode:'readwrite'}]],'background permission check never prompts');
const openEditable=fileHandle('prompt');assert.deepEqual(await showProjectOpenPicker({showOpenFilePicker:async()=>[openEditable.handle]}),{handle:openEditable.handle,file:openEditable.file});assert.deepEqual(openEditable.calls,[['query',{mode:'readwrite'}],['request',{mode:'readwrite'}]],'explicit open requests write access once before reading');
for(const unavailable of ['denied','SecurityError']){
 const readable=fileHandle('prompt');readable.handle.requestPermission=async()=>{readable.calls.push(['request']);if(unavailable==='SecurityError')throw failure(unavailable);return unavailable;};
 const result=await showProjectOpenPicker({showOpenFilePicker:async()=>[readable.handle]});assert.equal(result.file,readable.file,'declined or unavailable write permission does not block read access');assert.equal(readable.calls.filter(call=>call[0]==='request').length,1);
}

for(const capability of [canPickProjectOpen,canPickProjectSave]){
 assert.equal(capability({}),false);
 assert.equal(capability({showOpenFilePicker(){},showSaveFilePicker(){},isSecureContext:false}),false);
 assert.equal(capability({showOpenFilePicker(){},showSaveFilePicker(){}}),true);
 assert.equal(capability({get showOpenFilePicker(){throw failure('SecurityError');},get showSaveFilePicker(){throw failure('SecurityError');}}),false);
}
await assert.rejects(showProjectOpenPicker({}),{name:'NotSupportedError'});
await assert.rejects(showProjectSavePicker('Peca.ofcam',{}),{name:'NotSupportedError'});
const picked=fileHandle();let openCalled=false,saveCalled=false;
const pickerEnvironment={showOpenFilePicker(options){assert.equal(this,pickerEnvironment);openCalled=true;assert.equal(options.multiple,false);assert.deepEqual(options.types[0].accept,{'application/json':['.ofcam','.json']});return Promise.resolve([picked.handle]);},showSaveFilePicker(options){assert.equal(this,pickerEnvironment);saveCalled=true;assert.equal(options.suggestedName,'Peca-01.ofcam');return Promise.resolve(picked.handle);}};
const opened=showProjectOpenPicker(pickerEnvironment);assert.equal(openCalled,true,'open picker is invoked before yielding click activation');assert.deepEqual(await opened,{file:picked.file,handle:picked.handle});
const chosen=showProjectSavePicker('Peca:01.ofcam',pickerEnvironment);assert.equal(saveCalled,true,'save picker is invoked before yielding click activation');assert.equal(await chosen,picked.handle);
await assert.rejects(showProjectOpenPicker({showOpenFilePicker:async()=>[]}),{name:'AbortError'});
await assert.rejects(showProjectSavePicker('Peca.ofcam',{showSaveFilePicker:async()=>{throw failure('AbortError');}}),{name:'AbortError'});

const granted=fileHandle();assert.deepEqual(await writeProjectHandle(granted.handle,'{"version":1}'),{name:'Peca.ofcam'});
assert.deepEqual(granted.calls,[['query',{mode:'readwrite'}],['create'],['write','{"version":1}'],['close']]);
const prompted=fileHandle('prompt');await assert.rejects(writeProjectHandle(prompted.handle,'project'),{name:'NotAllowedError'});assert.deepEqual(prompted.calls,[['query',{mode:'readwrite'}]],'autosave never opens a permission prompt');
await writeProjectHandle(prompted.handle,'project',{interactive:true});assert.ok(prompted.calls.some(call=>call[0]==='request'));
const denied=fileHandle('denied');await assert.rejects(writeProjectHandle(denied.handle,'project',{interactive:true}),{name:'NotAllowedError'});assert.deepEqual(denied.calls,[['query',{mode:'readwrite'}]]);
const missing=fileHandle();delete missing.handle.queryPermission;await assert.rejects(writeProjectHandle(missing.handle,'project'),{name:'NotSupportedError'});
await assert.rejects(writeProjectHandle(null,'project'),{name:'NotFoundError'});
await assert.rejects(writeProjectHandle(granted.handle,''),{name:'DataError'});
const closed=deferred(),closing=fileHandle();let committed=false;
closing.handle.createWritable=async()=>({write:async()=>{},close:()=>closed.promise});
const pendingWrite=writeProjectHandle(closing.handle,'project').then(()=>{committed=true;});await settle();assert.equal(committed,false,'a successful write alone is not a committed file');closed.resolve();await pendingWrite;assert.equal(committed,true);
for(const stage of ['write','close']){
 const damaged=fileHandle(),calls=[];damaged.handle.createWritable=async()=>({async write(){calls.push('write');if(stage==='write')throw failure('QuotaExceededError');},async close(){calls.push('close');throw failure('QuotaExceededError');},async abort(){calls.push('abort');}});
 await assert.rejects(writeProjectHandle(damaged.handle,'project'),{name:'QuotaExceededError'});assert.equal(calls.at(-1),'abort');
}

// This boundary mock models IndexedDB transaction commit/abort. It does not
// replace browser structured-clone or filesystem permission behavior.
function storage(initialMode='ok'){
 const records=new Map(),calls=[],control={mode:initialMode,commit:null};
 let writer=Promise.resolve();
 const environment={indexedDB:{open(name,version){
  calls.push(['open',name,version]);const request={};queueMicrotask(()=>{
   if(control.mode==='blocked'){request.onblocked();return;}
   if(control.mode==='open-error'){request.error=failure('SecurityError');request.onerror();return;}
   const database={objectStoreNames:{contains:()=>false},createObjectStore(name){calls.push(['store',name]);if(control.mode==='upgrade-error')throw failure('QuotaExceededError');},close(){calls.push(['close']);},transaction(name,access){
    calls.push(['transaction',name,access]);let aborted=false,completed=false,pending=0,revision=0;const staged=new Map();
    // IndexedDB serializes readwrite transactions covering the same store.
    const previous=writer,done=Promise.withResolvers();
    if(access==='readwrite')writer=done.promise;
    const transaction={abort(){if(aborted||completed)return;aborted=true;done.resolve();queueMicrotask(()=>transaction.onabort?.());},objectStore(){
     function operation(action,key,value){
      calls.push([action,key]);
      if(control.mode==='clone-error'){transaction.abort();throw failure('DataCloneError');}
      pending++;revision++;const op={};previous.then(()=>{
       if(aborted)return;
       if(control.mode==='request-error'||control.mode==='index-error'&&action==='write'&&key==='recovery-index'){
        op.error=failure(control.failureName??'QuotaExceededError');op.onerror();return;
       }
       op.result=action==='read'?(staged.has(key)?staged.get(key):records.get(key)):undefined;
       if(action==='write')staged.set(key,value);if(action==='remove')staged.set(key,undefined);
       op.onsuccess();pending--;
       if(control.mode==='abort'){transaction.error=failure('AbortError');transaction.abort();return;}
       if(pending!==0)return;const ticket=revision;
       const commit=()=>{if(aborted||completed||pending!==0||ticket!==revision)return;completed=true;for(const [key,value]of staged){if(value===undefined)records.delete(key);else records.set(key,value);}done.resolve();transaction.oncomplete();};
       if(control.mode==='deferred')control.commit=commit;else queueMicrotask(commit);
      });return op;
     }
     return {get:key=>operation('read',key),put:(value,key)=>operation('write',key,value),delete:key=>operation('remove',key)};
    }};return transaction;
   }};request.result=database;request.transaction={abort(){}};request.onupgradeneeded();request.onsuccess();
  });return request;
 }}};
 return {records,calls,control,environment};
}
for(const environment of [{},{indexedDB:null},{get indexedDB(){throw failure('SecurityError');}}])await assert.rejects(readProjectRecovery(environment));
const local=storage();assert.equal(await readProjectRecovery(local.environment),null);
const source=fileHandle().handle,record={raw:'{"project":"one"}',name:'Peca.ofcam',savedAt:42,projectHandle:granted.handle,sourceHandle:source};
assert.deepEqual(await saveProjectRecovery(record,local.environment),record);
const restored=await readProjectRecovery(local.environment);assert.deepEqual(restored,record);assert.equal(restored.projectHandle,granted.handle);assert.equal(restored.sourceHandle,source);
assert.ok(local.calls.some(call=>call[0]==='transaction'&&call[2]==='readwrite'));
assert.ok(local.calls.some(call=>call[0]==='transaction'&&call[2]==='readonly'));
local.control.mode='deferred';let recovered=false;const pendingRecovery=saveProjectRecovery({...record,raw:'next'},local.environment).then(()=>{recovered=true;});await settle();assert.equal(recovered,false);assert.equal(local.records.get('latest').raw,record.raw);local.control.commit();await pendingRecovery;assert.equal(recovered,true);
local.control.mode='abort';await assert.rejects(saveProjectRecovery({...record,raw:'lost'},local.environment),{name:'AbortError'});assert.equal(local.records.get('latest').raw,'next','an aborted replacement keeps the previously committed recovery');
local.control.mode='ok';assert.equal(await removeProjectRecovery(local.environment),true);assert.equal(await readProjectRecovery(local.environment),null);
for(const [mode,name] of Object.entries({
 blocked:'InvalidStateError','open-error':'SecurityError','upgrade-error':'QuotaExceededError',
 'clone-error':'DataCloneError','request-error':'QuotaExceededError','index-error':'QuotaExceededError',abort:'AbortError'
})){
 const h=storage(),old={...record,slotId:'old'};
 await saveProjectRecovery(old,h.environment);
 const before=await listProjectRecoveries(h.environment);
 h.control.mode=mode;
 await assert.rejects(saveProjectRecovery({...record,slotId:'replacement',raw:'new'},h.environment),{name},mode);
 h.control.mode='ok';
 assert.deepEqual(await listProjectRecoveries(h.environment),before,mode);
 assert.deepEqual(await readProjectRecovery(h.environment),old,mode);
 assert.equal(await readProjectRecovery(h.environment,'replacement'),null,mode);
}
await checkRecoveryIndex((index,records=[])=>{
 const h=storage();
 if(index)h.records.set('recovery-index',index);
 for(const record of records)h.records.set(record.slotId?'tab:'+record.slotId:'latest',record);
 return {environment:h.environment,writeCount:()=>h.calls.filter(([op])=>op==='write'||op==='remove').length,
  failIndex(enabled){h.control.mode=enabled?'index-error':'ok';h.control.failureName='OperationError';},
  restart(){const reopened=storage();for(const [key,value] of h.records)reopened.records.set(key,structuredClone(value));return reopened.environment;}};
});
local.records.delete('recovery-index');local.records.set('latest',{raw:17,name:'bad',savedAt:1});await assert.rejects(readProjectRecovery(local.environment),{name:'DataError'});
await assert.rejects(saveProjectRecovery({...record,savedAt:NaN},local.environment),{name:'DataError'});

// Each project owns a durable recovery slot. The legacy recovery remains
// separately selectable, and failed transactions cannot erase another project.
{
 const h=storage(),legacy={...record,name:'Legacy.ofcam',savedAt:1};
 await saveProjectRecovery(legacy,h.environment);
 const a={...record,slotId:'tab-a',raw:'A',name:'A.ofcam',savedAt:2},b={...record,slotId:'tab-b',raw:'B',name:'B.ofcam',savedAt:3};
 await saveProjectRecovery(a,h.environment);await saveProjectRecovery(b,h.environment);
 assert.deepEqual(await readProjectRecovery(h.environment,'tab-a'),a);
 assert.deepEqual(await readProjectRecovery(h.environment,'tab-b'),b);
 assert.deepEqual(await readProjectRecovery(h.environment,'legacy'),legacy);
 assert.deepEqual(await readProjectRecovery(h.environment),b);
 assert.deepEqual(await listProjectRecoveries(h.environment),[{slotId:'tab-b',name:'B.ofcam',savedAt:3},{slotId:'tab-a',name:'A.ofcam',savedAt:2},{slotId:'legacy',name:'Legacy.ofcam',savedAt:1}]);
 const updated={...a,raw:'A2',savedAt:4};await saveProjectRecovery(updated,h.environment);
 assert.deepEqual(await readProjectRecovery(h.environment),updated);assert.deepEqual(await readProjectRecovery(h.environment,'tab-b'),b);
 assert.equal(h.records.get('latest').raw,legacy.raw,'new tabs never overwrite the legacy snapshot');
 assert.equal(JSON.stringify(h.records.get('recovery-index')).includes('projectHandle'),false,'index only contains compact metadata');
 assert.equal((await readProjectRecovery(h.environment,'tab-a')).sourceHandle,source);
 h.control.mode='abort';await assert.rejects(saveProjectRecovery({...b,raw:'lost B',savedAt:5},h.environment));h.control.mode='ok';
 assert.deepEqual(await readProjectRecovery(h.environment,'tab-b'),b);assert.deepEqual(await readProjectRecovery(h.environment),updated);
 for(const slot of ['', '../a', 'a/b', 'a\\b', 'a.json', 'x'.repeat(81),null,7])await assert.rejects(saveProjectRecovery({...a,slotId:slot},h.environment),{name:'DataError'});
 assert.equal(await readProjectRecovery(h.environment,'missing'),null);
 await removeProjectRecovery(h.environment,'tab-a');assert.deepEqual(await readProjectRecovery(h.environment),b);assert.deepEqual(await readProjectRecovery(h.environment,'legacy'),legacy);
 await removeProjectRecovery(h.environment,'tab-b');assert.deepEqual(await readProjectRecovery(h.environment),legacy);
}

function clock(){
 let time=0,id=0;const timers=new Map();
 return {now:()=>time,setTimer(fn,delay){const key=++id;timers.set(key,{fn,due:time+delay});return key;},clearTimer:key=>timers.delete(key),size:()=>timers.size,
  async advance(ms){const end=time+ms;for(;;){const next=[...timers].filter(([,timer])=>timer.due<=end).sort((a,b)=>a[1].due-b[1].due)[0];if(!next)break;time=next[1].due;timers.delete(next[0]);next[1].fn();await settle();}time=end;await settle();}
 };
}
assert.throws(()=>createProjectAutosave(),TypeError);
assert.throws(()=>createProjectAutosave({save(){},delayMs:20,maxDelayMs:10}),RangeError);
const debounceClock=clock(),debounced=[];
const debounce=createProjectAutosave({...debounceClock,save:async token=>debounced.push(token.revision)});
for(let i=0;i<100;i++){debounce.markDirty();await debounceClock.advance(10);}
assert.equal(debounced.length,0);await debounceClock.advance(3990);assert.deepEqual(debounced,[100]);assert.equal(debounce.getState().pending,false);assert.equal(debounce.getState().state,'saved');
const busyClock=clock(),bounded=[];const boundedSave=createProjectAutosave({...busyClock,save:async token=>bounded.push({revision:token.revision,time:busyClock.now()})});
for(let i=0;i<30;i++){boundedSave.markDirty();await busyClock.advance(1000);}
assert.deepEqual(bounded,[{revision:30,time:30000}],'continuous edits cannot postpone a save indefinitely');

const serialClock=clock(),writes=[],firstWrite=deferred();let concurrent=0,maxConcurrent=0;
const serial=createProjectAutosave({...serialClock,save:async token=>{concurrent++;maxConcurrent=Math.max(maxConcurrent,concurrent);writes.push(token);if(writes.length===1)await firstWrite.promise;concurrent--;}});
serial.markDirty();const firstFlush=serial.flush();await settle();serial.markDirty();await serialClock.advance(5000);assert.equal(writes.length,1);assert.equal(serial.getState().savedRevision,0);
const secondFlush=serial.flush();firstWrite.resolve();await Promise.all([firstFlush,secondFlush]);assert.deepEqual(writes.map(token=>token.revision),[1,2]);assert.equal(maxConcurrent,1);assert.equal(serial.getState().pending,false);

const resetClock=clock(),oldWrite=deferred(),generations=[];
const reset=createProjectAutosave({...resetClock,save:async token=>{generations.push(token);if(generations.length===1)await oldWrite.promise;}});
reset.markDirty();const oldFlush=reset.flush();await settle();reset.reset();reset.markDirty();assert.equal(generations[0].isCurrent(),false);oldWrite.resolve();assert.equal(await oldFlush,false);assert.equal(reset.getState().pending,true,'old completion cannot clear the newly opened project');assert.equal(reset.getState().savedRevision,0);await reset.flush();assert.deepEqual(generations.map(token=>token.generation),[0,1]);

const stoppedClock=clock(),stoppedWrites=[];const stopped=createProjectAutosave({...stoppedClock,save:async token=>stoppedWrites.push(token)});
stopped.markDirty();stopped.stop();await stoppedClock.advance(60000);assert.equal(stoppedWrites.length,0);assert.equal(await stopped.flush(),false);assert.equal(stopped.getState().state,'stopped');stopped.reset();stopped.markDirty();await stopped.flush();assert.equal(stoppedWrites.length,1);
for(const invalidate of ['reset','stop']){
 let writes=0;const queued=createProjectAutosave({save:async()=>{writes++;}});queued.markDirty();const saving=queued.flush();queued[invalidate]();assert.equal(await saving,false);assert.equal(writes,0,'invalidated microtask must not capture or write the next project');
}

const failedClock=clock(),errors=[];let attempts=0;
const failing=createProjectAutosave({...failedClock,save:async()=>{if(++attempts===1)throw failure('QuotaExceededError');},onState:state=>{if(state.error)errors.push(state.error);}});
failing.markDirty();await failedClock.advance(4000);assert.equal(failing.getState().state,'error');assert.equal(failing.getState().pending,true);assert.equal(failing.getState().savedRevision,0);assert.equal(errors.length,1);await failedClock.advance(120000);assert.equal(attempts,1,'a failed timer save does not spin in a retry loop');await failing.flush();assert.equal(attempts,2);assert.equal(failing.getState().pending,false);
const callbackFailure=createProjectAutosave({save:async()=>{},onState(){throw Error('view failed');}});callbackFailure.markDirty();await callbackFailure.flush();assert.equal(callbackFailure.getState().state,'saved');
console.log('Project persistence: activated pickers, permission-safe committed writes, durable recovery and serial debounced autosave OK');
