import {requireInput} from './input-resources.js';
import {inputFailure} from './input-failure.js';

export {inputFailure};

// One bounded job table per authenticated owner. ACK grants permission to
// start work, never to bypass the live policy or revision at publication.
export function createInputJobs({jobs,uuid,now,signal,expiresAt}){
 const records=new Map();
 function lookup({jobId,draftId,projectId,setupId,expectedRevision}){
  const job=records.get(jobId),info=job?.info;
  requireInput(info&&info.draftId===draftId&&info.projectId===projectId&&info.setupId===setupId&&
   info.expectedRevision===expectedRevision,'JOB_NOT_FOUND');
  return job;
 }
 function get(args){return structuredClone(lookup(args).info);}
 function cancel(args){
  const job=lookup(args);
  job.cancel?.();
  return {jobId:args.jobId,state:job.info.state};
 }
 function start({draftId,projectId,setupId,expectedRevision},context,check,run,publish,budget){
  requireInput(records.size<32,'LIMIT_REACHED');
  const startedAt=now(),startTick=performance.now(),duration=Math.min(120000,budget?.remainingMs??Infinity,expiresAt-startedAt);
  requireInput(duration>0,'TIME_LIMIT');
  const elapsed=()=>Math.max(now()-startedAt,performance.now()-startTick);
  const controller=new AbortController();
  const progress={phase:'queued',completed:0,total:null,heartbeat:startedAt};
  const info={jobId:uuid(),projectId,draftId,setupId,expectedRevision,state:'queued',startedAt,progress};
  const record={info,cancel:stop};
  const release=jobs.reserveInput(stop);
  budget?.reserve?.();
  records.set(info.jobId,record);
  const timeout=()=>finish('failed',inputFailure({code:'TIME_LIMIT'},expectedRevision,draftId));
  const alarm=setTimeout(timeout,Math.ceil(duration));
  alarm.unref?.();
  const timer=setInterval(()=>{
   if(elapsed()>=duration)return timeout();
   try{check();progress.heartbeat=now();}catch{finish('stale',inputFailure({code:'REVISION_CONFLICT'},expectedRevision,draftId));}
  },1000);
  timer.unref?.();
  signal.addEventListener('abort',stop,{once:true});
  function finish(state,error){
   if(!record.cancel)return;
   clearInterval(timer);clearTimeout(alarm);signal.removeEventListener('abort',stop);
   budget?.charge(elapsed());
   delete record.cancel;
   info.finishedAt=progress.heartbeat=now();info.state=state;progress.phase='finished';
   if(error)info.error=error;
   release();controller.abort();
  }
  function stop(){
   if(!record.cancel)return;
   info.state='cancel_requested';
   // All owned workers terminate synchronously when their signal fires.
   finish('cancelled');
  }
  function phase(name,completed=0,total=null){
   controller.signal.throwIfAborted();
   requireInput(elapsed()<duration,'TIME_LIMIT');
   check();Object.assign(progress,{phase:name,completed,total,heartbeat:now()});
  }
  async function acknowledge(ok){
   if(!record.cancel||info.state!=='queued')return;
   if(!ok){stop();return;}
   info.state='running';
   try{
    phase('starting');
    const value=await run(controller.signal,phase);
    phase('publishing');
    info.result=publish(value);
    progress.completed=progress.total=1;
    const code=info.result.pending?.[0];
    if(value.needsInput)finish('needs_input',inputFailure({code},expectedRevision,draftId));
    else finish('succeeded');
   }catch(error){
    if(!record.cancel)return;
    try{check();}catch{error={code:'REVISION_CONFLICT'};}
    const failure=inputFailure(error,expectedRevision,draftId);
    const state=failure.code==='REVISION_CONFLICT'?'stale':['UNSUPPORTED_BODY','UNSUPPORTED_TOPOLOGY','FILE_NOT_APPROVED',
     'SCALE_MISMATCH','LOCAL_PROFILE_REQUIRED','RESOURCE_MISMATCH','INVALID_GEOMETRY'].includes(failure.code)?'needs_input':'failed';
    finish(state,failure);
   }
  }
  try{
   if(context.onAcknowledgement)context.onAcknowledgement(acknowledge);
   else queueMicrotask(()=>acknowledge(true));
  }catch(error){stop();throw error;}
  return structuredClone(info);
 }
 function discard(draftId){
  for(const record of records.values())if(record.info.draftId===draftId)record.cancel?.();
 }
 return {get,cancel,start,discard};
}
