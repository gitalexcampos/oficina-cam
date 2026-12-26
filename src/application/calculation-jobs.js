import {plungeReview} from './plunge-review.js';

// Operator messages stay separate from the stable job states and error codes.
const calculationNotices={
 cancelled:[
  'Recálculo cancelado. Nenhum percurso foi alterado.',
  'Recalculation cancelled. All toolpaths are unchanged.',
  'Recálculo cancelado. No se ha modificado ninguna trayectoria.',
  'Neuberechnung abgebrochen. Alle Werkzeugwege sind unverändert.',
  'Ricalcolo annullato. Nessun percorso è stato modificato.',
  'Recalcul annulé. Aucun parcours n’a été modifié.',
  'Пересчёт отменён. Все траектории остались без изменений.',
  'Yeniden hesaplama iptal edildi. Hiçbir takım yolu değiştirilmedi.',
  'Anulowano ponowne obliczanie. Wszystkie ścieżki narzędzia pozostały bez zmian.'
 ],
 failed:[
  'Recálculo incompleto. Nenhum percurso foi alterado.',
  'Recalculation failed. All toolpaths are unchanged.',
  'El recálculo ha fallado. No se ha modificado ninguna trayectoria.',
  'Neuberechnung fehlgeschlagen. Alle Werkzeugwege sind unverändert.',
  'Ricalcolo non riuscito. Nessun percorso è stato modificato.',
  'Le recalcul a échoué. Aucun parcours n’a été modifié.',
  'Не удалось пересчитать траектории. Все траектории остались без изменений.',
  'Yeniden hesaplama başarısız oldu. Hiçbir takım yolu değiştirilmedi.',
  'Nie udało się ponownie obliczyć ścieżek narzędzia. Wszystkie ścieżki pozostały bez zmian.'
 ],
 REFRESH_OR_AUTOSAVE_FAILED:[
  'Percursos atualizados. Falha ao atualizar a tela ou o salvamento automático. Salve o projeto manualmente e confira a simulação.',
  'Toolpaths updated. The display refresh or autosave failed. Save the project manually and check the simulation.',
  'Trayectorias actualizadas. Ha fallado la actualización de la pantalla o el guardado automático. Guarde el proyecto manualmente y revise la simulación.',
  'Werkzeugwege aktualisiert. Die Anzeige konnte nicht aktualisiert oder das Projekt nicht automatisch gespeichert werden. Speichern Sie das Projekt manuell und prüfen Sie die Simulation.',
  'Percorsi aggiornati. Aggiornamento dello schermo o salvataggio automatico non riuscito. Salvare il progetto manualmente e verificare la simulazione.',
  'Parcours mis à jour. L’actualisation de l’écran ou l’enregistrement automatique a échoué. Enregistrez le projet manuellement et vérifiez la simulation.',
  'Траектории обновлены. Не удалось обновить экран или автоматически сохранить проект. Сохраните проект вручную и проверьте симуляцию.',
  'Takım yolları güncellendi. Ekran yenilenemedi veya otomatik kaydetme başarısız oldu. Projeyi elle kaydedin ve simülasyonu kontrol edin.',
  'Zaktualizowano ścieżki narzędzia. Nie udało się odświeżyć widoku lub automatycznie zapisać projektu. Zapisz projekt ręcznie i sprawdź symulację.'
 ]
};
export function calculationNotice(key,language){
 const row=calculationNotices[key];
 return row[['pt','en','es','de','it','fr','ru','tr','pl'].indexOf(language)]??row[1];
}

const calculationErrors={
 UNSUPPORTED_OPERATION:'This operation requires manual confirmation in the editor.',
 REVISION_CONFLICT:'Project changed. Refresh the project.',
 APP_BUSY:'Finish pending work in the editor.',
 GEOMETRY_REVIEW_REQUIRED:'Review the geometry in the editor.',
 MEMORY_LIMIT:'Calculation exceeds the host memory budget.',
 TIME_LIMIT:'Calculation exceeded the host time limit.',
 CALCULATION_FAILED:'Calculation failed. Review the operations in the editor.'
};
function assertJob(ok,code='JOB_NOT_FOUND'){
 if(!ok)throw Object.assign(Error(calculationErrors[code]??'Unknown or expired job.'),{code});
}
function owns(record,context){
 return record.session===context.session&&record.owner===(context.owner??context.session)&&record.generation===context.generation;
}

function pathBytes(paths){
 return paths.reduce((sum,row)=>sum+row.length*3*8,0);
}

// Called only by the opt-in editor lease. Object identities never leave the
// page. The worker receives a bounded key, never a STEP file or a project.
// Cavities and large/complex selections are deliberately outside this trial.
function batchGeometryKeys(state){
 const ids=new WeakMap();
 let serial=0;
 function identity(value){
  if(!value)return null;
  if(!ids.has(value))ids.set(value,++serial);
  return ids.get(value);
 }
 const triple=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const scalar=v=>v==null||Number.isFinite(v)||typeof v==='string'&&v.length<=128;
 return ({model,p,context})=>{
  if(p?.operation!=='parallel'||!['stock','silhouette','faces'].includes(p.areaMode??'stock'))return null;
  const s=state(),source=s.source,step=source?.step;
  if(!s.project||!s.tab||!s.setup||!s.originalModel||!triple(s.rotation)||!triple(model.size)||
   model.orientation&&!triple(model.orientation)||!['fixed','adaptive'].includes(p.meshMode)||
   !Number.isFinite(p.resolution)||!Number.isFinite(p.meshTolerance)||
   ![s.document,s.revision,s.modelRevision].every(Number.isSafeInteger)||
   !['in','mm'].includes(s.units.display)||!['project','in','mm'].includes(s.units.output)||
   source&&!source.key||source?.format==='step'&&!step||!!step!==!!context?.parallelCAD||
   step&&(step.encoding!=='base64'||!step.data||!triple(step.translationMM)||!Number.isFinite(step.toleranceMM)))return null;
  const faces=[p.areaFaces,p.cadFaces,p.cadParallelFaces];
  if(faces.some(a=>a!=null&&(!Array.isArray(a)||a.length>256||!a.every(scalar))))return null;
  const fields=['parallel-order-v1',identity(s.project),s.tab,s.setup,s.document,s.revision,s.modelRevision,
   identity(s.originalModel),identity(model),identity(source),source?.key,source?.format,source?.stlUnit,
   identity(step),step?.toleranceMM,model.cadTessellationToleranceMM,model.triangles.length,
   s.units.display,s.units.output,p.originRef,p.originPoint,p.originAxis,p.originZ,
   p.originRef==='custom'?p.originX:null,p.originRef==='custom'?p.originY:null,p.originZ==='custom'?p.originZValue:null,
   p.marginX,p.marginY,p.top,p.bottomMargin,p.areaMode,p.faceSelectionMode,p.resolution,p.meshMode,p.meshTolerance];
  if(!fields.every(scalar))return null;
  const key=JSON.stringify([fields,s.rotation,model.orientation,model.size,step?.translationMM,...faces]);
  return key.length<=8192?key:null;
 };
}

// Owned by one manual editor batch. Keep at most one idle worker, never a
// queue, and drop its references to the previous operation before parking it.
function manualBatchWorkers(reuse,geometryState){
 const geometryKey=reuse&&geometryState?batchGeometryKeys(geometryState):null;
 const idleMs=2000,clock=()=>performance.timeOrigin+performance.now();
 let idle=null,timer,expires=0,uses=0;
 function clear(){
  clearTimeout(timer);idle?.terminate();idle=null;
 }
 function park(worker){
  idle=worker;expires=clock()+idleMs;
  worker.onmessage=worker.onerror=worker.onmessageerror=clear;
  timer=setTimeout(clear,idleMs);
 }
 function acquire(create,workerGeneration){
  if(clock()>=expires)clear();
  const start=clock(),reused=!!idle,worker=idle??create(),created=clock();
  clearTimeout(timer);idle=null;uses=reused?uses+1:1;
  let sent;
  function send(request){
   const message={...request,workerGeneration};
   delete message.geometryKey;
   if(geometryKey){
    try{message.geometryKey=geometryKey(request);}catch{message.geometryKey=null;}
   }
   worker.postMessage(message);
   sent=clock();
  }
  function finish(timing){
   // Different time origins in the page and the worker. Dispatch includes
   // module loading on a cold start. No project data or unbounded history.
   const {received,finished,progressCalls,progressSent}=timing??{};
   if(!Number.isFinite(received)||!Number.isFinite(finished)||finished<received||
    !Number.isSafeInteger(progressCalls)||!Number.isSafeInteger(progressSent)||
    progressSent<0||progressSent>progressCalls){worker.terminate();return;}
   if(reuse&&uses<8)park(worker);
   else worker.terminate();
   const detail={workerGeneration,reused,createMs:created-start,sendMs:sent-created,
    dispatchMs:Math.max(0,received-sent),calculateMs:finished-received,
    returnMs:Math.max(0,clock()-finished),progressCalls,progressSent};
   const g=timing.geometry;
   if(geometryKey&&g&&[g.hits,g.misses,g.bytes,g.evictions].every(n=>Number.isSafeInteger(n)&&n>=0)){
    detail.geometry={hits:g.hits,misses:g.misses,bytes:g.bytes,evictions:g.evictions};
   }
   try{
    performance.measure('cam-worker',{start:start-performance.timeOrigin,detail});
    performance.clearMeasures('cam-worker');
   }catch{/* Timing support is optional. */}
  }
  return {worker,send,finish};
 }
 return {acquire,clear};
}

// One worker at a time in the editor. Nothing queues behind a stalled worker.
// Completed records retain only bounded scalar evidence and opaque ownership.
export function createCalculationJobs({uuid=()=>crypto.randomUUID(),now=()=>Date.now(),limit=30,maxBytes=512*1024*1024,maxMs=30*60*1000,batchMode=null,geometryState=null,progressRedraw=null}={}){
 assertJob(Number.isSafeInteger(limit)&&limit>0&&Number.isSafeInteger(maxMs)&&maxMs>0,'INVALID_ARGUMENT');
 const records=new Map();
 let active=null,attempt=0,workerGeneration=0;
 function prune(){
  for(const [id,r] of records)if(r!==active&&(r.signal?.aborted||now()-r.info.finishedAt>=30*60*1000))records.delete(id);
 }
 function lookup(id,context){
  prune();
  const record=records.get(id);
  assertJob(record&&owns(record,context)&&!context.signal?.aborted&&now()<(record.expiresAt??Infinity));
  return record;
 }
 function get(id,context){return structuredClone(lookup(id,context).info);}
 function cancel(id,context){
  const record=lookup(id,context);record.cancel?.();
  return {jobId:id,state:record.info.state};
 }
 function start(s,operationId,context,launch){
  const {session,generation,owner=session,signal}=context;
  assertJob(session&&typeof session==='object'&&owner&&Number.isSafeInteger(generation)&&generation>0&&context.allowChanges===true&&!signal?.aborted,'REQUEST_EXPIRED');
  assertJob(!active,'APP_BUSY');
  assertJob(!s.entries.some(e=>(operationId==null||e.id===operationId)&&plungeReview(e.parameters??e.result?.p)),'UNSUPPORTED_OPERATION');
  prune();
  while(records.size>=limit)records.delete(records.keys().next().value);
  const jobId=uuid(),projectId=s.id,revision=s.revision,startedAt=now();
  const operations=s.entries.filter(e=>operationId==null||e.id===operationId).map(e=>({id:e.id,state:'pending'}));
  const progress={state:'running',completed:0,total:operations.length,operations,heartbeat:startedAt,phase:'queued'};
  const info={jobId,projectId,setupId:s.setupId,revision,state:'running',startedAt,progress,attempt:++attempt};
  const record={session,owner,generation,signal,info,expiresAt:context.sessionExpiresAt??Infinity};
  const current=()=>active===record&&!signal?.aborted&&now()<record.expiresAt&&context.allowChanges===true&&owns(record,context);
  let run,accepted=false,bytes=0,timer,draft;
  function budget(size){
   assertJob(Number.isSafeInteger(size)&&size>=0&&size+bytes<=maxBytes,'MEMORY_LIMIT');
  }
  function finish(state,code){
   if(active!==record)return;
   active=null;workerGeneration++;progressRedraw?.cancel();clearTimeout(timer);
   signal?.removeEventListener('abort',revoke);
   delete record.cancel;
   info.state=state;
   info.finishedAt=progress.heartbeat=now();
   progress.state=state==='completed'?'done':state==='failed'?'error':'cancelled';
   progress.phase='finished';
   for(const row of operations){
    if(row.state==='running')row.state=state;
    else if(row.state==='staged')row.state='discarded';
    if(row.evidence)row.evidence.accepted=state==='completed';
   }
   if(state==='failed'){
    info.code=Object.hasOwn(calculationErrors,code)?code:'CALCULATION_FAILED';
    info.error=calculationErrors[info.code];
   }
   const owned=run;run=null;
   if(state!=='completed')owned?.cancel();
  }
  function revoke(){finish('cancelled');records.delete(jobId);}
  record.cancel=()=>finish('cancelled');
  active=record;records.set(jobId,record);
  signal?.addEventListener('abort',revoke,{once:true});
  const control={
   session,owner,generation,valid:current,cancel:record.cancel,
   bind(ticket){
    assertJob(!draft&&current()&&ticket.projectId===projectId&&ticket.setupId===info.setupId&&
     ticket.expectedRevision===revision&&ticket.draftId&&Number.isSafeInteger(ticket.draftRevision),'REVISION_CONFLICT');
    draft=ticket;
   },
   report(id,fraction){
    if(!current())return;
    const row=operations.find(row=>row.id===id);
    if(!row)return;
    progress.phase='calculating';progress.heartbeat=now();row.state='running';
    if(Number.isFinite(fraction))row.fraction=Math.max(0,Math.min(1,fraction));
   },
   // Bound the numeric payload retained between operations as well as the
   // temporary copy sent to a worker. This is not an estimate of JS heap.
   checkInput(model,context){
    let size=(model.triangles?.length??0)*9*8;
    for(const e of context.previousOperations??[])size+=pathBytes(e.result.paths);
    budget(size);
   },
   reserve(size){budget(size);bytes+=size;},
   record(id,evidence){
    assertJob(current(),'REQUEST_EXPIRED');
    const row=operations.find(row=>row.id===id);
    assertJob(row&&row.state==='running','CALCULATION_FAILED');
    row.evidence=evidence;
    row.state='staged';progress.completed++;progress.heartbeat=now();
   },
   warn(){
    if(info.state==='completed')info.warning='REFRESH_OR_AUTOSAVE_FAILED';
   },
   publish(impact,commit){
    assertJob(current()&&accepted,'REQUEST_EXPIRED');
    assertJob(now()-startedAt<maxMs,'TIME_LIMIT');
    assertJob(draft&&draft.draftId===impact.draftId&&impact.draftRevision===draft.draftRevision+1&&
     impact.projectId===projectId&&impact.setupId===info.setupId&&impact.expectedRevision===revision,'REVISION_CONFLICT');
    assertJob(operations.length&&operations.every(row=>row.state==='staged'&&
     impact.operations.some(e=>e.id===row.id&&e.calculated)),'CALCULATION_FAILED');
    info.revision=commit();
    for(const row of operations)row.state='completed';
    progress.completed=progress.total;
    finish('completed');
   }
  };
  function acknowledge(ok){
   if(active!==record||accepted)return;
   if(!ok||!current())return revoke();
   accepted=true;
   try{
    run=launch(control);
    Promise.resolve(run.completion).then(()=>{
     if(active!==record)return;
     if(!current()||run.cancelled?.())finish('cancelled');
     else finish('failed');
    },error=>finish('failed',error?.code));
   }catch(error){finish('failed',error?.code);}
  }
  try{
   timer=setTimeout(()=>finish('failed','TIME_LIMIT'),Math.min(maxMs,record.expiresAt-startedAt));
   timer.unref?.();
   if(context.onAcknowledgement)context.onAcknowledgement(acknowledge);
   else acknowledge(true);
  }catch(error){revoke();throw error;}
  return {jobId,projectId,revision,state:info.state};
 }
 // Manual calculation, manual batch and automated batches use the same
 // attempt fence. A local operation may preempt a pending transport ACK.
 function beginWorker(control){
  if(!control)active?.cancel();
  else assertJob(control.valid(),'REQUEST_EXPIRED');
  progressRedraw?.cancel();
  const generation=++workerGeneration,started=now();
  const current=()=>generation===workerGeneration&&(!control||control.valid());
  function stop(){
   if(generation!==workerGeneration)return;
   workerGeneration++;progressRedraw?.cancel();
  }
  function notify(show,fraction){
   if(!current())return;
   if(!progressRedraw)return show(fraction);
   progressRedraw.request(value=>{if(current())show(value);},fraction);
  }
  function result(id,value,kernel){
   assertJob(current(),'REQUEST_EXPIRED');
   if(!control)return;
   const bytes=pathBytes(value.paths);
   control.reserve(bytes);
   const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
   const called=count(kernel?.calls),completed=count(kernel?.completed);
   const evidence={workerGeneration:generation,executor:called?'js+wasm':'js',version:kernel?.version===1?1:null,
    wasmAvailable:typeof kernel?.available==='boolean'?kernel.available:null,called,completed,accepted:false,elapsedMs:Math.max(0,now()-started),pathBytes:bytes,
    fallback:['disabled','unavailable'].includes(kernel?.fallback)?kernel.fallback:null};
   control.record(id,evidence);
   return evidence;
  }
  return {generation,current,stop,result,notify};
 }
 // An input worker shares the editor's single calculation slot. Manual
 // work preempts it through the same cancellation hook as a pending batch.
 function reserveInput(cancel){
  assertJob(!active,'APP_BUSY');
  const lease={cancel};
  active=lease;
  return ()=>{if(active===lease)active=null;};
 }
 function manualBatch(){
  return ['0','1'].includes(batchMode)?manualBatchWorkers(batchMode==='1',geometryState):null;
 }
 return {start,get,cancel,beginWorker,reserveInput,manualBatch,plungeReview};
}
