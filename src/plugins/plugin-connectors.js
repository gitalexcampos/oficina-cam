import {check,shape} from './plugin-package.js';
import {authorize,nonce,segment,sendObject} from './plugin-transport.js';

export function exclusiveReceipt(id,run){
 check(navigator.locks?.request,'unavailable');
 return navigator.locks.request('oficina-cam.connector.v1.'+id,{ifAvailable:true},lock=>{
  check(lock,'busy');
  return run();
 });
}

// Only host-chosen metadata, never guest strings or credentials. The browser
// profile / desktop webview owns its own storage partition. Keep evidence of
// an uncertain PUT across reloads and package updates, independently of CAM.
export function privateJournal(storage,id){
 const key='oficina-cam.connector.v1.'+id;
 function read(){
  const text=storage.getItem(key)??'[]';
  check(text.length<=32768,'quota');
  const rows=JSON.parse(text);
  check(Array.isArray(rows)&&rows.length<=64,'quota');
  for(const row of rows){
   shape(row,['target','request','digest','revision','pending','match']);
   check(typeof row.target==='string'&&typeof row.request==='string'&&/^[a-f0-9]{32}$/.test(row.request)&&
    typeof row.digest==='string'&&/^[a-f0-9]{64}$/.test(row.digest)&&typeof row.pending==='boolean'&&
    Number.isSafeInteger(row.revision)&&typeof row.match==='string'&&
    (row.match==='*'||/^"[A-Za-z0-9][A-Za-z0-9_-]{0,47}"$/.test(row.match)),'storage');
  }
  return rows;
 }
 return {
  find:target=>read().find(row=>row.target===target),
  write(target,record){
   const rows=read().filter(row=>row.target!==target);
   rows.push({target,...record});
   while(rows.length>64||JSON.stringify(rows).length>32768){
    const index=rows.findIndex(row=>!row.pending&&row.target!==target);
    check(index>=0,'quota');rows.splice(index,1);
   }
   const text=JSON.stringify(rows);
   storage.setItem(key,text);check(storage.getItem(key)===text,'storage');
  }
 };
}

export function objectWorker(packet,signal){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const worker=new Worker('./plugin-object-worker.js');
  const abort=()=>finish();
  const timer=setTimeout(abort,15000);
  function finish(result){
   clearTimeout(timer);signal.removeEventListener('abort',abort);worker.terminate();
   if(!result||result.error)reject(Error('invalid'));else resolve(result);
  }
  signal.addEventListener('abort',abort,{once:true});
  worker.onmessage=event=>finish(event.data);
  worker.onerror=worker.onmessageerror=event=>{event.preventDefault();finish();};
  try{worker.postMessage(packet,packet.input instanceof Uint8Array?[packet.input.buffer]:[]);}
  catch{finish();}
 });
}

function context(ports,committing=false){
 const value=ports.context(committing);
 check(value&&Number.isSafeInteger(value.revision)&&value.revision>=0&&
  ['projectId','tabId','setupId','authorization'].every(k=>typeof value[k]==='string'&&value[k]),'stale');
 return JSON.stringify(value);
}

// The returned closure belongs only to this surface and is consumed before
// the first await. Neither decisions nor callable handles cross into QuickJS.
export async function reviewConnector(request,ports){
 shape(request,['id','token','action','account','folder','name']);
 const {id,token,action,account,folder,name}=request;
 check([account,folder,name].every(segment),'destination');
 const owner=context(ports),revision=JSON.parse(owner).revision,title=ports.title();
 const lease=await ports.catalog.lease(token,id,action);
 const {entry,edition,identity,version}=lease;
 check(entry.connector&&entry.id===action,'denied');
 const {purpose,policy,client}=entry.connector,save=purpose==='save',origin=entry.origins[0];
 check(edition==='web'||!client,'unavailable');
 const destination=origin+'/v1/'+account+'/'+folder+'/'+name+'.ofcam';
 const target=JSON.stringify([action,purpose,destination]);
 const inputs=JSON.stringify([account,folder,name]);
 const summary=Object.freeze({id,action,identity,version,account,destination,purpose,title,revision,
  client,scopes:Object.freeze([...entry.scopes])});
 const controller=new AbortController(),{signal}=controller;
 const started=performance.now(),wall=Date.now();
 let used=false,approved,supervisor,popup,committing=false,uncertain=false;
 function cancel(){controller.abort();supervisor?.cancel();try{popup?.close();}catch{}}
 function current(){
  check(!signal.aborted&&!lease.signal.aborted&&!ports.hidden()&&
   Math.max(Date.now()-wall,performance.now()-started)<180000&&owner===context(ports,committing)&&
   ports.title()===title&&inputs===JSON.stringify(ports.selection()),'stale');
 }
 async function guard(...scopes){
  check(approved&&scopes.every(s=>approved.has(s)),'denied');
  current();await lease.assertCurrent();current();
 }
 function checkClick(event){check(ports.gesture(event)===true,'gesture');}
 async function run(event,scopes){
  check(!used,'denied');used=true;
  current();checkClick(event);
  check(Array.isArray(scopes)&&scopes.length===entry.scopes.length&&entry.scopes.every(s=>scopes.includes(s)),'denied');
  approved=new Set(scopes);
  lease.signal.addEventListener('abort',cancel,{once:true});
  const monitor=setInterval(()=>{try{current();}catch{cancel();}},100);
  let bearer;
  async function send(method,{match='',request='',digest='',body}={}){
   await guard('network.https',save?'project.read':'project.open',...(client?['credentials.secure']:[]));
   current();
   const deadline=setTimeout(cancel,22000);
   try{
    if(method==='PUT')uncertain=true;
    const result=await sendObject(ports,edition,{token,id,action,identity,method,account,folder,name,match,request,digest},
     destination,body,bearer,signal);
    await guard('network.https');
    return result;
   }finally{clearTimeout(deadline);}
  }
  async function decision(kind,description){
   const answer=await ports.decide(kind,description,signal);
   checkClick(answer);current();
  }
  async function process(input,expected){
   const result=await ports.process({raw:lease.raw,identity,edition,action,input,expected},signal);
   check(result&&Number.isInteger(result.calls)&&result.calls>=0&&result.calls<=1024&&
    (!!entry.helpers===!!result.calls)&&/^[a-f0-9]{64}$/.test(result.digest),'invalid');
   if(save)check(result.body instanceof Uint8Array&&result.body.length&&result.body.length<=65*1024*1024,'limit');
   else check(result.project&&result.digest===expected,'invalid');
   return result;
  }
  try{
   if(client){
    check(edition==='web'&&approved.has('browser.external')&&approved.has('credentials.secure'),'unavailable');
    popup=ports.popup();check(popup,'popup');
   }
   const opaque=nonce();
   supervisor=ports.supervisor();
   const proposal=await supervisor.run({token,id,action:policy,input:{text:JSON.stringify({account:opaque,folder,name,purpose})}});
   current();check(proposal.kind==='message','denied');
   const plan=JSON.parse(proposal.text);
   shape(plan,['account','object','conflict']);
   check(plan.account===opaque&&plan.object===folder+'/'+name+'.ofcam'&&
    plan.conflict===(save?'confirm-version':'new-tab'),'destination');
   if(client)bearer=await authorize(ports,popup,{origin,client,account},guard,signal);
   return await ports.exclusive(id,transfer);
  }catch(error){
   if(uncertain)throw Error('uncertain');
   throw error;
  }finally{
   clearInterval(monitor);lease.signal.removeEventListener('abort',cancel);
   cancel();bearer=approved=null;
  }
  async function transfer(){
   // The profile-wide lock spans the receipt read, conditional transfer and
   // receipt replacement. A second browser window cannot lose a pending PUT
   // by concurrently committing another destination in this package.
   await guard('storage.private');
   const journal=privateJournal(ports.storage(),id);
   const before=journal.find(target);
   if(!save){
    const remote=await send('GET');
    await guard('project.open');
    const {project,calls}=await process(remote.body,remote.digest);
    await guard('project.open');
    await decision('open',{title:project.name,etag:remote.etag,account,destination});
    await guard('storage.private','project.open');
    current();
    journal.write(target,{request:remote.request,digest:remote.digest,match:remote.etag,revision,pending:false});
    committing=true;
    const opened=await ports.open(project,name+'.ofcam',async()=>{await guard('project.open');return current;});
    check(opened?.ok&&!opened.existing,'stale');
    return {status:'opened',calls};
   }
   await guard('project.read');
   current();
   const frozen=await process(ports.capture());
   await guard('storage.private');
   const remote=await send('HEAD');
   await guard('storage.private');
   current();
   check(JSON.stringify(before)===JSON.stringify(journal.find(target)),'conflict');
   let request=nonce(),match=remote?.etag??'*';
   if(before?.pending){
    if(remote?.request===before.request&&remote.digest===before.digest&&remote.etag!==before.match){
     journal.write(target,{...before,pending:false,match:remote.etag});
     return {status:'reconciled',revision:before.revision,request:before.request};
    }
    // Repeat only a byte-identical request, against the *same* known
    // predecessor, with the same operation ID and another explicit click.
    check(remote?.request!==before.request&&before.digest===frozen.digest&&before.match===match,'unresolved');
    await decision('retry',{account,destination,revision:before.revision});
    request=before.request;
   }else if(remote){
    await decision('overwrite',{account,destination,etag:remote.etag,revision});
   }
   await guard('project.read','storage.private','network.https');
   current();
   check(JSON.stringify(before)===JSON.stringify(journal.find(target)),'conflict');
   const pending={request,match,digest:frozen.digest,revision,pending:true};
   journal.write(target,pending);
   let result=await send('PUT',{...pending,body:frozen.body});
   // HTTP stacks can transparently resend an idempotent PUT when the first
   // receipt is lost. A 412 on the replay can describe our own new object.
   // Only an authoritative, account-bound HEAD can settle this ambiguity.
   let conflict=false;
   if(result.conflict){
    result=await send('HEAD');
    check(result,'uncertain');
    conflict=result.request!==request;
   }
   if(!conflict)check(result.request===request&&result.digest===frozen.digest&&result.etag!==match,'uncertain');
   await guard('storage.private');
   current();
   check(journal.find(target)?.request===request,'conflict');
   journal.write(target,{...pending,pending:false,match:result.etag??match});
   uncertain=false;
   if(conflict)throw Error('conflict');
   return {status:'saved',revision,request,calls:frozen.calls};
  }
 }
 current();
 return Object.freeze({summary,run,cancel});
}
