import assert from 'node:assert/strict';
import {saveProjectRecovery,readProjectRecovery,listProjectRecoveries,removeProjectRecovery} from '../../src/projects/project-persistence.js';

const slot=i=>({slotId:'s'+i,name:'Peca.ofcam',savedAt:i});
const snapshot=i=>({...slot(i),raw:'project '+i,projectHandle:null,sourceHandle:null});
const index=count=>({version:1,latest:'s'+(count-1),slots:Array.from({length:count},(_,i)=>slot(i))});
const full={name:'QuotaExceededError',code:'RECOVERY_INDEX_FULL'};

// The adapters seed metadata directly. Only snapshots used by a read need a body.
export async function checkRecoveryIndex(open){
 {
  const {environment,writeCount,restart}=open(index(9999),[snapshot(9998)]);
  // Both tabs request the last free slot before either promise resolves.
  const [first,second]=await Promise.allSettled([saveProjectRecovery(snapshot(9999),environment),saveProjectRecovery(snapshot(10000),environment)]);
  assert.equal(first.status,'fulfilled');assert.equal(second.status,'rejected');
  assert.equal(second.reason.name,full.name);assert.equal(second.reason.code,full.code);
  assert.equal(writeCount(),2,'only the winning snapshot and index may be written');
  assert.equal((await listProjectRecoveries(environment)).length,10000);
  assert.deepEqual(await readProjectRecovery(environment),snapshot(9999));
  const replacement={...snapshot(9999),raw:'updated'};
  await saveProjectRecovery(replacement,environment);
  const before=writeCount();
  await assert.rejects(saveProjectRecovery(snapshot(10000),environment),full);
  assert.equal(writeCount(),before,'a full index must fail before the first write');
  const reopened=restart();
  assert.equal((await listProjectRecoveries(reopened)).length,10000);
  assert.deepEqual(await readProjectRecovery(reopened),replacement);
  assert.equal(await readProjectRecovery(reopened,'s10000'),null);
 }
 {
  const {environment,writeCount}=open({...index(10000),latest:null},[snapshot(9999)]);
  assert.equal((await listProjectRecoveries(environment)).length,10000);
  assert.equal(await readProjectRecovery(environment),null);
  assert.deepEqual(await readProjectRecovery(environment,'s9999'),snapshot(9999));
  assert.equal(writeCount(),0);
 }
 {
  const rescue=index(10001),h=open(rescue,[snapshot(9999),snapshot(10000)]);
  const {environment,writeCount}=h;
  assert.deepEqual(await listProjectRecoveries(environment),rescue.slots.slice().reverse());
  assert.deepEqual(await readProjectRecovery(environment),snapshot(10000));
  assert.deepEqual(await readProjectRecovery(environment,'s9999'),snapshot(9999));
  await assert.rejects(saveProjectRecovery({...snapshot(9999),raw:'overwrite'},environment),full);
  await assert.rejects(saveProjectRecovery(snapshot(10001),environment),full);
  await assert.rejects(removeProjectRecovery(environment),full);
  await assert.rejects(removeProjectRecovery(environment,'missing'),full);
  assert.equal(writeCount(),0,'rescue requires explicit removal of a listed ID');
  h.failIndex(true);
  await assert.rejects(removeProjectRecovery(environment,'s10000'),{name:'OperationError'});
  h.failIndex(false);
  assert.deepEqual(await readProjectRecovery(h.restart()),snapshot(10000),'a failed rescue must keep the original snapshot');
  await removeProjectRecovery(environment,'s10000');
  const reopened=h.restart();
  assert.equal((await listProjectRecoveries(reopened)).length,10000);
  assert.equal(await readProjectRecovery(reopened,'s10000'),null);
  assert.deepEqual(await readProjectRecovery(reopened),snapshot(9999));
  await saveProjectRecovery({...snapshot(9999),raw:'updated'},reopened);
  assert.equal((await readProjectRecovery(reopened)).raw,'updated');
 }
 const excess=index(10001);
 for(const malformed of [
  {version:1,latest:'s1',slots:[slot(1),slot(1)]},{...index(10000),latest:'missing'},
  index(10002),{...excess,latest:undefined},{...excess,latest:null},{...excess,latest:'missing'},
  {...excess,slots:excess.slots.with(0,slot(1))},
  {...excess,slots:excess.slots.with(0,{...slot(0),savedAt:-1})}
 ]){
  const {environment,writeCount}=open(malformed);
  await assert.rejects(listProjectRecoveries(environment),{name:'DataError'});
  await assert.rejects(readProjectRecovery(environment),{name:'DataError'});
  await assert.rejects(saveProjectRecovery(snapshot(9999),environment),{name:'DataError'});
  await assert.rejects(removeProjectRecovery(environment,'s1'),{name:'DataError'});
  assert.equal(writeCount(),0);
 }
 {
  const legacy={raw:'pre-tabs',name:'Peca.ofcam',savedAt:1,projectHandle:null,sourceHandle:null};
  const {environment,writeCount}=open(null,[legacy]);
  assert.deepEqual(await readProjectRecovery(environment),legacy);
  assert.deepEqual(await listProjectRecoveries(environment),[{...slot(1),slotId:'legacy'}]);
  assert.equal(writeCount(),0,'reading the pre-tabs backup must not migrate it');
 }
}
