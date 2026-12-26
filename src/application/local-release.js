// Private storage lasts only as long as the live local review. A release
// identifier is a receipt, never a capability. Nothing here is a tool.
async function digestOf(bytes){
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
}
export async function sealProgram(text){
 if(typeof text!=='string'||!text.length||text.length>8*1024*1024)throw Error('RELEASE_FAILED');
 const bytes=new TextEncoder().encode(text);
 if(bytes.length>8*1024*1024||new TextDecoder('utf8',{fatal:true}).decode(bytes)!==text)throw Error('RELEASE_FAILED');
 return Object.freeze({bytes,sha256:await digestOf(bytes)});
}

// A deliberate local decision consumes this review, even if the native
// picker is cancelled. Stage exact bytes in memory, then recheck after
// every yield. Only close() dispatches the native write.
export function startLocalReview({ports,now,signal,check,receipt,details,seal}){
 const life=new AbortController();
 let timer,operator=null,committed=false;
 const {releaseId,expiresAt}=receipt;
 const fingerprint=seal?.sha256;
 function record(status){
  ports.recordRelease({releaseId,status,at:now(),operator,sha256:fingerprint,...details.audit});
 }
 function stop(status){
  if(life.signal.aborted)return;
  clearInterval(timer);
  signal.removeEventListener('abort',revoke);
  life.abort();
  seal?.bytes.fill(0);seal=null;
  // A native write already dispatched cannot be recalled.
  if(committed)return;
  receipt.status=status;
  try{record(status);}catch{receipt.status='failed';}
 }
 function revoke(){stop('revoked');}
 function refresh(){
  if(life.signal.aborted)return;
  if(now()>=expiresAt)return stop('expired');
  try{check();}catch{revoke();}
 }
 function current(){
  refresh();
  life.signal.throwIfAborted();
 }
 async function review(){
  current();
  const program=seal?new TextDecoder('utf8',{fatal:true}).decode(seal.bytes):null;
  if(seal){
   if(await digestOf(seal.bytes)!==fingerprint)throw Error();
   intact();
  }
  const decision=await ports.reviewRelease({...details,program,sha256:fingerprint,expiresAt,
   blocked:receipt.status==='blocked',findings:structuredClone(receipt.findings),blockers:receipt.blockers.slice()},life.signal);
  current();
  if(receipt.status==='blocked')return stop('blocked');
  if(decision?.approved!==true||typeof decision.operator!=='string'||!decision.operator.trim()||
     decision.operator.length>80||/[\x00-\x1f\x7f]/.test(decision.operator))return stop('refused');
  operator=decision.operator.trim();
  if(receipt.status!=='awaiting_operator'||receipt.blockers.length||!seal)throw Error();
  // The renderer receives a string. Never trust DOM text, edited or not.
  function intact(){
   current();
   if(seal.sha256!==fingerprint||new TextDecoder('utf8',{fatal:true}).decode(seal.bytes)!==program)throw Error();
  }
  intact();
  record('approved');
  receipt.status='approved';
  intact();
  const file=await ports.pickRelease();
  intact();
  if(!file)return stop('cancelled');
  const writer=await file.createWritable();
  try{
   intact();
   await writer.write(new Blob([seal.bytes],{type:'application/octet-stream'}));
   intact();
   if(await digestOf(seal.bytes)!==fingerprint)throw Error();
   intact();
   record('consumed');
   intact();
   committed=true;
   await writer.close();
  }catch(error){
   await writer.abort?.();
   throw error;
  }
  receipt.status='written';
  record('written');
  stop('written');
 }
 signal.addEventListener('abort',revoke,{once:true});
 timer=setInterval(refresh,500);timer.unref?.();
 review().catch(error=>{
  if(committed){
   receipt.status=receipt.status==='written'?'written_audit_failed':'failed';
   try{record(receipt.status);}catch{/* The pre-write record is retained. */}
  }
  stop(error?.name==='AbortError'?'cancelled':'failed');
 });
 return {refresh,revoke};
}
