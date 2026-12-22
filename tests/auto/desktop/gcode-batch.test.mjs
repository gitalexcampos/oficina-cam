import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initializeDesktop,saveGcodeFiles} from '../../../src/desktop/desktop.js';

const jobs=()=>['01-T1-rough.nc','02-T2-ball.nc','03-T1-profile.nc'].map((name,index)=>({
 name,blob:new Blob(['(Ø ',String(index),')\r\nG0 Z5\nM30'])
}));
const setup=async invoke=>{
 const environment={__TAURI__:{event:{listen:async()=>{}},core:{invoke:(command,options)=>{
  if(command==='read_app_data')return {'oficina-cam.language.v1':'de'};
  return invoke(command,options);
 }}}};
 await initializeDesktop(environment);
 return files=>saveGcodeFiles(files,{environment});
};

test('Native batch picks one folder and transfers bounded slices in exact NC order',async()=>{
 const files=jobs(),parts=files.map(()=>[]),calls=[];
 files[1].blob=new Blob(['A'.repeat(768*1024-1),'Ø\r\nM30']);
 const save=await setup((command,options)=>{
  calls.push(command);
  if(command==='begin_gcode_batch'){
   assert.deepEqual(options,{language:'de',files:files.map(({name,blob})=>({name,size:blob.size}))});
   return 'test-ticket';
  }
  assert.equal(options.ticket,'test-ticket');
  if(command==='write_gcode_chunk'){
   const bytes=Buffer.from(options.bytesBase64,'base64');
   const written=parts[options.index];
   assert.equal(options.offset,Buffer.concat(written).length);
   assert.ok(bytes.length<=768*1024);
   written.push(bytes);
   return;
  }
  assert.equal(command,'end_gcode_batch');
  assert.equal(options.commit,true);
  return 'Oficina-CAM-2';
 });
 assert.equal(await save(files),'Oficina-CAM-2');
 assert.deepEqual(calls,['begin_gcode_batch',...Array(4).fill('write_gcode_chunk'),'end_gcode_batch']);
 for(const [i,file] of files.entries())assert.deepEqual(Buffer.concat(parts[i]),Buffer.from(await file.blob.arrayBuffer()));
});

test('Cancellation, invalid files and excessive sizes do not start any writes',async()=>{
 let calls=0;
 const save=await setup(command=>{assert.equal(command,'begin_gcode_batch');calls++;return null;});
 const files=jobs();
 await assert.rejects(save(files.slice(0,1)),{code:'batchInvalid'});
 const empty=jobs();empty[1].blob=new Blob();
 await assert.rejects(save(empty),{code:'batchInvalid'});
 const tooLarge=jobs();Object.defineProperty(tooLarge[2].blob,'size',{value:256*1024*1024+1});
 await assert.rejects(save(tooLarge),{code:'batchTooLarge'});
 assert.equal(calls,0);
 assert.equal(await save(files),false);
 assert.equal(calls,1);
 const invalid=await setup(()=>{throw 'DataError: batchInvalid';});
 await assert.rejects(invalid(files),{code:'batchInvalid'});
});

test('An interrupted native export discards the entire batch and releases the writer',async()=>{
 let discarded=0,attempt=0;
 const save=await setup((command,options)=>{
  if(command==='begin_gcode_batch')return 'ticket-'+(++attempt);
  if(command==='write_gcode_chunk'&&options.index===1&&attempt===1)throw 'OperationError: no space';
  if(command==='end_gcode_batch'){
   if(!options.commit){discarded++;return null;}
   return 'Oficina-CAM';
  }
 });
 await assert.rejects(save(jobs()),{code:'batchWriteFailed'});
 assert.equal(discarded,1);
 assert.equal(await save(jobs()),'Oficina-CAM');
 assert.equal(attempt,2);
});
