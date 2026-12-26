import test from 'node:test';
import assert from 'node:assert/strict';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';

const metadata={slotId:'a_1-2',name:'Peça 🛠.ofcam',savedAt:1234};
const snapshot={...metadata,raw:'{\r\n  "title":"Peça 🛠 • 漢字","model":"'+'x'.repeat(1024*1024)+'"\n}\n',projectHandle:null,sourceHandle:null};

function harness(capability='recovery-chunks-v1'){
 const state=new Map(),writes=[];
 const h={state,writes,chunks:[]};
 let transfer=0,received=0,parts=[];
 h.bridge=createDesktopBridge({__TAURI__:{core:{async invoke(command,args){
  if(command==='desktop_ready')return capability;
  if(command==='read_app_data')return state.get(args.key)??null;
  if(command==='write_app_data'){
   writes.push(args.key);
   if(h.failIndex&&args.key==='recovery-index')throw 'OperationError: index';
   state.set(args.key,args.value);return;
  }
  assert.equal(command,'write_recovery_chunk');
  assert.ok(args instanceof Uint8Array);
  const view=new DataView(args.buffer,args.byteOffset,args.length);
  const id=view.getUint32(0,true),offset=view.getUint32(4,true),total=view.getUint32(8,true);
  h.chunks.push({id,offset,total,size:args.length-12});
  if(id===0){transfer++;received=0;parts=[];writes.push(command);}
  else assert.equal(transfer,id);
  if(!total){assert.equal(offset,0);assert.equal(args.length,12);parts=[];return transfer;}
  assert.equal(offset,received);assert.equal(args.length-12,Math.min(total-offset,512*1024));
  await h.beforeRaw?.(args,offset);
  parts.push(args.subarray(12));received+=args.length-12;
  if(received<total)return transfer;
  args=Buffer.concat(parts);
  const decoder=new TextDecoder('utf-8',{fatal:true}),line=args.indexOf(10);
  const header=JSON.parse(decoder.decode(args.subarray(0,line)));
  assert.deepEqual(Object.keys(header).sort(),['name','savedAt','slotId']);
  const raw=decoder.decode(args.subarray(line+1));
  state.set('recovery-tab-'+header.slotId,{...header,raw,projectHandle:null,sourceHandle:null});
  return transfer;
 }}}});
 return h;
}

test('large unlinked snapshots retain exact UTF-8 and publish their index only after the write',async()=>{
 const h=harness();await h.bridge.ready();
 const gate=Promise.withResolvers(),entered=Promise.withResolvers();
 h.beforeRaw=()=>{entered.resolve();return gate.promise;};
 const first=h.bridge.saveRecovery(snapshot);
 await entered.promise;
 const second=h.bridge.saveRecovery({...snapshot,slotId:'b',savedAt:1240});
 assert.deepEqual(h.writes,['write_recovery_chunk']);
 assert.equal(h.state.size,0);
 gate.resolve();await Promise.all([first,second]);
 assert.deepEqual(h.chunks.map(c=>c.id),[0,1,1,0,2,2]);
 assert.deepEqual(h.chunks.map(c=>c.offset),[0,524288,1048576,0,524288,1048576]);
 assert.deepEqual(h.writes,['write_recovery_chunk','recovery-index','write_recovery_chunk','recovery-index']);
 assert.deepEqual(await h.bridge.readRecovery(metadata.slotId),snapshot);
 assert.deepEqual(await h.bridge.listRecoveries(),[{...metadata,slotId:'b',savedAt:1240},metadata]);
 assert.equal((await h.bridge.readRecovery()).slotId,'b');
 assert.throws(()=>h.bridge.saveRecovery({...snapshot,slotId:'../settings'}),{name:'DataError'});
});

test('old hosts, legacy, small and linked recovery records keep their existing shape',async()=>{
 const old=harness(null);await old.bridge.ready();await old.bridge.saveRecovery(snapshot);
 assert.deepEqual(old.writes,['recovery-tab-a_1-2','recovery-index']);
 const h=harness();await h.bridge.ready();
 const handle={nativePath:'/test/Peça',name:'Peça'};
 for(const changes of [{slotId:'legacy'},{projectHandle:handle},{sourceHandle:handle},{raw:'small'}]){
  await h.bridge.saveRecovery({...snapshot,...changes});
  const record=h.state.get(changes.slotId?'recovery':'recovery-tab-a_1-2');
  for(const field of ['projectHandle','sourceHandle'])assert.deepEqual(record[field],changes[field]?{path:handle.nativePath,name:handle.name}:null);
  assert.equal(record.raw,changes.raw??snapshot.raw);
 }
 assert.equal(h.writes.includes('write_recovery_chunk'),false);
});

test('write errors do not retry, publish an index or block subsequent operations',async()=>{
 const h=harness();await h.bridge.ready();
 h.beforeRaw=()=>{throw 'NotAllowedError: read only';};
 await assert.rejects(h.bridge.saveRecovery(snapshot),{name:'NotAllowedError'});
 assert.deepEqual(h.writes,['write_recovery_chunk']);assert.equal(h.state.size,0);
 h.beforeRaw=null;h.failIndex=true;
 await assert.rejects(h.bridge.saveRecovery(snapshot),{name:'OperationError'});
 assert.equal(h.state.has('recovery-index'),false);
 assert.deepEqual(await h.bridge.readRecovery(metadata.slotId),snapshot);
 h.failIndex=false;await h.bridge.saveRecovery(snapshot);
 assert.deepEqual(await h.bridge.readRecovery(),snapshot);
});

test('aborted transfers discard their partial data before retrying a different tab',async()=>{
 const h=harness();await h.bridge.ready();
 h.beforeRaw=(_,offset)=>{if(offset)throw 'OperationError: interrupted';};
 await assert.rejects(h.bridge.saveRecovery(snapshot),{name:'OperationError'});
 assert.deepEqual(h.chunks.at(-1),{id:1,offset:0,total:0,size:0});
 assert.equal(h.state.size,0);
 h.beforeRaw=null;await h.bridge.saveRecovery({...snapshot,slotId:'new'});
 assert.equal((await h.bridge.readRecovery()).slotId,'new');
 assert.equal(await h.bridge.readRecovery(metadata.slotId),null);
});

test('an unexpected JSON-only transport refuses the packet without expanding its bytes',async()=>{
 const h=harness();await h.bridge.ready();
 h.beforeRaw=packet=>{assert.equal(JSON.stringify({payload:packet}),'{"payload":null}');throw 'DataError: invalid packet';};
 await assert.rejects(h.bridge.saveRecovery(snapshot),{name:'DataError'});
 await h.bridge.saveRecovery(snapshot);
 assert.deepEqual(h.writes,['write_recovery_chunk','recovery-tab-a_1-2','recovery-index']);
});
