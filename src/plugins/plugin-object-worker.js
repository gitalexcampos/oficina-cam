// Dedicated, disposable object worker. No account, URL, token, DOM or CAM
// instance is passed to a guest. Only one signed export sees one byte span.
import {verifyPackage,check} from './plugin-package.js';
import {compileGuest,invokeBinary} from './plugin-abi.js';
import {serializeProject,parseProject,PROJECT_MAX_BYTES as MAX} from '../projects/project.js';

const BLOCK=65536,WIRE=65*1024*1024;
const utf8=new TextEncoder(),strict=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const magic=0x3142464f; // OFB1, little endian

function verifyBlock(packed,raw){
 check(packed.length>1&&packed.length<=BLOCK+1&&raw.length>0&&raw.length<=BLOCK);
 if(packed[0]===0){
  check(packed.length===raw.length+1);
  for(let i=0;i<raw.length;i++)check(raw[i]===packed[i+1]);
 }else{
  check(packed[0]===1&&packed.length%2===1);
  let written=0;
  for(let i=1;i<packed.length;i+=2){
   const count=packed[i];
   check(count&&written+count<=raw.length);
   for(let j=0;j<count;j++)check(raw[written++]===packed[i+1]);
  }
  check(written===raw.length);
 }
}
function packBlocks(input,invoke){
 const output=new Uint8Array(8+input.length+5*Math.ceil(input.length/BLOCK));
 const view=new DataView(output.buffer);
 view.setUint32(0,magic,true);view.setUint32(4,input.length,true);
 let used=8;
 for(let i=0;i<input.length;i+=BLOCK){
  const raw=input.subarray(i,i+BLOCK),packed=invoke(raw);
  verifyBlock(packed,raw);
  view.setUint32(used,packed.length,true);used+=4;
  output.set(packed,used);used+=packed.length;
 }
 return output.subarray(0,used);
}
function unpackBlocks(input,invoke){
 const view=new DataView(input.buffer,input.byteOffset,input.byteLength);
 check(input.length>=8&&view.getUint32(0,true)===magic);
 const n=view.getUint32(4,true);
 check(n>0&&n<=MAX&&input.length<=8+n+5*Math.ceil(n/BLOCK)&&n<=input.length*128);
 const output=new Uint8Array(n);
 let pos=8;
 for(let i=0;i<n;i+=BLOCK){
  check(pos+4<=input.length);
  const length=view.getUint32(pos,true);pos+=4;
  check(length>1&&length<=BLOCK+1&&pos+length<=input.length);
  const packed=input.subarray(pos,pos+length),raw=invoke(packed);pos+=length;
  check(raw.length===Math.min(BLOCK,n-i));verifyBlock(packed,raw);output.set(raw,i);
 }
 check(pos===input.length);
 return output;
}
async function digest(bytes){
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function processObject({raw,edition,identity,action,input,expected}){
 const verified=await verifyPackage(raw,edition);
 const entry=verified.manifest.actions.find(a=>a.id===action);
 check(verified.identity===identity&&entry?.connector&&!verified.unavailable.includes(action));
 const save=entry.connector.purpose==='save',helper=entry.helpers?.[0];
 let bytes,body;
 if(save){
  const text=typeof input==='string'?input:serializeProject(input);
  check(text.length>0&&text.length<=MAX);
  bytes=utf8.encode(text);check(bytes.length<=MAX);
  // Reject embedded custom code and expansion a peer would have to reject.
  parseProject(text,{externalTransfer:true});
 }else{
  check(input instanceof Uint8Array&&input.length>0&&input.length<=WIRE);
  body=input;
 }
 let calls=0;
 if(helper){
  const mod=verified.manifest.contributions.modules.find(m=>m.id===helper.module);
  const fn=mod.functions.find(f=>f.id===helper.function);
  const file=JSON.parse(raw).files.find(f=>f.path===mod.path);
  const compiled=compileGuest(Uint8Array.from(atob(file.data),c=>c.charCodeAt(0)),mod);
  const budget={transfer:MAX+WIRE,output:save?WIRE:MAX,pages:16*1024};
  const transform=save?packBlocks:unpackBlocks;
  const result=transform(save?bytes:body,block=>{
   check(++calls<=1024);
   return invokeBinary(compiled,fn,block,budget,{});
  });
  if(save)body=result;else bytes=result;
 }else if(save)body=bytes;else bytes=body;
 check(bytes.length<=MAX&&body.length<=WIRE);
 const hash=await digest(bytes);
 if(save)return {body,digest:hash,calls};
 check(hash===expected);
 const project=parseProject(strict.decode(bytes),{externalTransfer:true});
 return {project,digest:hash,calls};
}
if(typeof DedicatedWorkerGlobalScope==='function'&&self instanceof DedicatedWorkerGlobalScope)self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 self.onmessage=null;
 try{
  const result=await processObject(data);
  self.postMessage(result,result.body?[result.body.buffer]:[]);
 }catch{self.postMessage({error:true});}
};
