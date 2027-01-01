// @ts-check
// Isolated host adapter. Rust owns the session, queue, timestamps and admission.
import {recovery,writer} from './recovery-store.mjs';
export async function install(probe){
 const wasm=await import('./documents_web.js');
 await wasm.default();
 const db=recovery(wasm);
 const prefix=crypto.randomUUID();
 const encoder=new TextEncoder();
 const read=async(file,dropped)=>{
  if(!file){if(!dropped)probe.open_cancel();return;}
  const ticket=probe.begin_file(file.name,file.size,dropped);
  if(!ticket)return;
  let data;
  try{data=new Uint8Array(await file.arrayBuffer());}
  catch{data=new Uint8Array();}
  probe.deliver_file(ticket,data);
 };
 window.oficinaOpenProject=()=>{
  if(!navigator.userActivation.isActive)throw new Error('User activation required');
  const input=document.createElement('input');
  input.type='file';
  input.accept='.ofcam';
  input.onchange=()=>void read(input.files[0],false);
  input.oncancel=()=>probe.open_cancel();
  input.click();
 };
 window.addEventListener('dragover',event=>event.preventDefault());
 window.addEventListener('drop',event=>{
  event.preventDefault();
  const files=event.dataTransfer?.files;
  if(files?.length===1)void read(files[0],true);
 });
 const lane=writer(wasm,db,{onRecovery:record=>probe.recovery(encoder.encode(record.raw))});
 const last=await db.read();
 if(last)probe.recovery(encoder.encode(last.raw));
 window.requestCopy131=(name,bytes)=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 let running=false;
 async function tick(flush=false){
  if(running)return;
  if(probe.savePhase()==='prompt')probe.answer(window.prompt('Nome do projeto',probe.saveDefault()));
  const explicit=probe.savePhase()==='requested';
  const bytes=explicit?probe.saveBytes():probe.autosave(Date.now(),flush);
  if(!bytes)return;
  running=true;
  let ok=false;
  try{
   const slotId=probe.recovery_slot(prefix);
   const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   const name=explicit?probe.saveName():JSON.parse(raw).name;
   const result=await lane.persist({raw,name,slotId,savedAt:Date.now()},{interactive:explicit});
   ok=result?.recoverySaved===true;
  }finally{
   if(explicit)probe.recovered(ok);
   else probe.autosaved(Date.now(),ok);
   running=false;
  }
 }
 const run=()=>tick().catch(e=>console.error(e.name));
 setInterval(run,150);
 window.addEventListener('pagehide',()=>{void tick(true);});
 return db;
}
