import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCalculationJobs} from '../../../src/application/calculation-jobs.js';

const target={id:'tab',setupId:'setup',revision:9,entries:[{id:17}]};
const context={session:{},generation:3,owner:{},allowChanges:true};
const ticket={projectId:'tab',setupId:'setup',expectedRevision:9,draftId:'proposal',draftRevision:0};
const impact={...ticket,draftRevision:1,operations:[{id:17,calculated:true}]};
const result={paths:[[[0,1,2],[3,4,5]]]};
function run(jobs,authority=context){
 let control,cancelled=false;
 const job=jobs.start(target,17,authority,value=>{
  control=value;control.bind(ticket);control.report(17,0);
  return {completion:new Promise(()=>{}),cancel(){cancelled=true;}};
 });
 return {id:job.jobId,get control(){return control;},get cancelled(){return cancelled;},get info(){return jobs.get(job.jobId,authority);}};
}
test('bounded history, owner isolation, safe evidence and stale worker fencing',()=>{
 let clock=1;
 const jobs=createCalculationJobs({now:()=>clock,limit:2}),first=run(jobs);
 assert.throws(()=>run(jobs),{code:'APP_BUSY'});
 const worker=jobs.beginWorker(first.control);
 first.control.report(17,.8);clock++;
 worker.result(17,result,{available:null,calls:0,completed:0,fallback:'private'});
 assert.throws(()=>first.control.publish({...impact,draftId:'other'},()=>assert.fail()),{code:'REVISION_CONFLICT'});
 assert.throws(()=>first.control.publish({...impact,operations:[]},()=>assert.fail()),{code:'CALCULATION_FAILED'});
 first.control.publish(impact,()=>10);
 const op=first.info.progress.operations[0];
 assert.deepEqual(op.evidence,{workerGeneration:1,executor:'js',version:null,wasmAvailable:null,called:0,completed:0,
  accepted:true,elapsedMs:1,pathBytes:48,fallback:null});
 op.evidence.accepted=false;
 assert.equal(first.info.progress.operations[0].evidence.accepted,true);
 assert.equal(worker.current(),false);
 assert.throws(()=>worker.result(17,result),{code:'REQUEST_EXPIRED'});
 assert.equal(jobs.cancel(first.id,context).state,'completed');
 const second=run(jobs);jobs.cancel(second.id,context);
 assert.equal(second.cancelled,true);
 const third=run(jobs);
 assert.throws(()=>first.info,{code:'JOB_NOT_FOUND'});
 assert.equal(second.info.state,'cancelled');
 jobs.cancel(third.id,context);clock+=30*60*1000;
 assert.throws(()=>third.info,{code:'JOB_NOT_FOUND'});
});
test('manual worker supersedes a pending ACK and attempts cannot publish into one another',()=>{
 const jobs=createCalculationJobs();
 let ack;
 const deferred=run(jobs,{...context,onAcknowledgement:fn=>{ack=fn;}});
 const manual=jobs.beginWorker();ack(true);
 assert.equal(deferred.info.state,'cancelled');assert.equal(deferred.control,undefined);
 assert.equal(manual.current(),true);manual.stop();
 const first=run(jobs),old=jobs.beginWorker(first.control);
 jobs.cancel(first.id,context);
 const second=run(jobs),next=jobs.beginWorker(second.control);
 assert.throws(()=>first.control.publish(impact,()=>10),{code:'REQUEST_EXPIRED'});
 old.stop();assert.equal(next.current(),true);assert.equal(second.info.state,'running');
 jobs.cancel(second.id,context);
});
test('job budget bounds retained paths and temporary worker inputs',()=>{
 const jobs=createCalculationJobs({maxBytes:96});
 const active=run(jobs),worker=jobs.beginWorker(active.control);
 worker.result(17,result);
 assert.throws(()=>active.control.checkInput({triangles:[[]]},{}),{code:'MEMORY_LIMIT'});
 assert.throws(()=>active.control.checkInput({triangles:[]},{previousOperations:[{result},{result}]}),{code:'MEMORY_LIMIT'});
 assert.throws(()=>active.control.reserve(49),{code:'MEMORY_LIMIT'});
 jobs.cancel(active.id,context);
 assert.equal(active.info.progress.operations[0].state,'discarded');
 assert.equal(active.info.progress.operations[0].evidence.accepted,false);
});
test('a stalled automated calculation releases its worker and rejects late completion',async()=>{
 const jobs=createCalculationJobs({maxMs:10}),active=run(jobs);
 await new Promise(resolve=>setTimeout(resolve,30));
 assert.equal(active.info.state,'failed');assert.equal(active.info.code,'TIME_LIMIT');assert.equal(active.cancelled,true);
 assert.throws(()=>active.control.publish(impact,()=>10),{code:'REQUEST_EXPIRED'});
});
