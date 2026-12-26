// Private protocol, version 1. A message action has at most two synchronous
// steps. All counters belong to the task, never to an individual worker.
export const limits=Object.freeze({
 calls:2,messages:4,computeMs:500,watchdogMs:4000,waitMs:30000,
 heapBytes:16*1024*1024,stepHeap:8*1024*1024,stackBytes:256*1024,
 sourceBytes:256*1024,totalSourceBytes:384*1024,envelopeBytes:4*1024*1024,
 textBytes:4096,outputBytes:6144,transferBytes:16384
});
export function requirePlugin(ok,code='invalid'){
 if(!ok)throw Error(code);
}
export function exact(value,keys){
 requirePlugin(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype&&
  Reflect.ownKeys(value).length===keys.length&&keys.every(key=>{
   const d=Object.getOwnPropertyDescriptor(value,key);
   return d?.enumerable&&Object.hasOwn(d,'value');
  }));
}
const encoder=new TextEncoder();
export function byteCount(value){return encoder.encode(JSON.stringify(value)).length;}
export function plainText(value){
 requirePlugin(typeof value==='string');
 requirePlugin(value.length<=limits.textBytes&&encoder.encode(value).length<=limits.textBytes,'limit');
 requirePlugin(!/[\p{Cs}\p{Cf}\x00-\x08\x0b-\x1f\x7f-\x9f]/u.test(value));
 return value;
}
export function copyMessage(value){
 exact(value,['text']);
 return {text:plainText(value.text)};
}
export function checkAction(action,input){
 requirePlugin(action?.version===1&&action.entry.endsWith('.js')&&!action.scopes.length&&
  !action.helpers&&action.requires.every(item=>item==='js')&&action.output==='message','denied');
 requirePlugin(input===null?action.input==='none':action.input==='message');
}
export function checkStep(step){
 exact(step,['input','state','reply']);
 if(step.input!==null)copyMessage(step.input);
 if(step.state===null)requirePlugin(step.reply===null);
 else{plainText(step.state);copyMessage(step.reply);}
}
export function checkOutput(result){
 requirePlugin(result?.kind==='message'||result?.kind==='pause');
 const field=result.kind==='message'?'text':'state';
 exact(result,['kind',field]);
 return {kind:result.kind,[field]:plainText(result[field])};
}
