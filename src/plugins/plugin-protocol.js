// Private protocol, version 1. A message action has at most two synchronous
// steps. All counters belong to the task, never to an individual worker.
export const limits=Object.freeze({
 calls:2,messages:4,computeMs:500,watchdogMs:4000,waitMs:30000,
 heapBytes:16*1024*1024,stepHeap:8*1024*1024,stackBytes:256*1024,
 sourceBytes:256*1024,totalSourceBytes:384*1024,envelopeBytes:4*1024*1024,
 textBytes:4096,outputBytes:6144,transferBytes:16384,
 wasmCalls:16,wasmPages:256,points:1024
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
function array(value,min,max,copy){
 requirePlugin(Array.isArray(value)&&Object.getPrototypeOf(value)===Array.prototype);
 requirePlugin(value.length>=min&&value.length<=max,'limit');
 requirePlugin(Reflect.ownKeys(value).length===value.length+1);
 return Array.from({length:value.length},(_,i)=>{
  const d=Object.getOwnPropertyDescriptor(value,i);
  requirePlugin(d?.enumerable&&Object.hasOwn(d,'value'));
  return copy(d.value);
 });
}
function finite(value){requirePlugin(Number.isFinite(value));return value;}
function points(value,max){
 return array(value,2,max,p=>array(p,3,3,finite));
}
export function copyBatch(type,value,max=limits.points){
 if(type==='bytes'){
  exact(value,['values']);
  return {values:array(value.values,1,limits.transferBytes,n=>{
   requirePlugin(Number.isInteger(n)&&n>=0&&n<=255);
   return n;
  })};
 }
 const field=['region','faces','cylinder'].includes(type)?'points':'values';
 exact(value,['unit',field]);
 requirePlugin(value.unit==='mm');
 if(field==='points')return {unit:'mm',points:points(value.points,max)};
 requirePlugin(type==='measurements');
 return {unit:'mm',values:array(value.values,1,max,finite)};
}
export function copyCuts(value,max=limits.points){
 exact(value,['kind','unit','paths']);
 requirePlugin(value.kind==='cuts'&&value.unit==='mm');
 const paths=array(value.paths,1,max,path=>{
  const result=points(path,max);
  max-=result.length;
  return result;
 });
 return {kind:'cuts',unit:'mm',paths};
}
// SDK 2. Only these bounded values may cross the read-only setup port.
export function copySummary(value){
 exact(value,['schema','stock','zero','offset','fixtures','tools','operations','seconds']);
 requirePlugin(value.schema==='setup-summary');
 const optional=n=>n===null?null:finite(n);
 const vector=v=>array(v,3,3,finite);
 const index=(n,max)=>{
  requirePlugin(Number.isSafeInteger(n)&&n>=0&&n<max);
  return n;
 };
 const tools=array(value.tools,0,40,t=>{
  exact(t,['number','diameter','reach']);
  requirePlugin(index(t.number,1000)>0&&finite(t.diameter)>0);
  return {number:t.number,diameter:t.diameter,reach:optional(t.reach)};
 });
 const operations=array(value.operations,0,20,o=>{
  exact(o,['state','tools','seconds']);
  const state=index(o.state,8);
  if(state!==0)requirePlugin(o.seconds===null&&o.tools.length===0);
  return {state,tools:array(o.tools,0,2,i=>index(i,tools.length)),seconds:optional(o.seconds)};
 });
 requirePlugin(typeof value.offset==='string'&&/^G5[4-9]$/.test(value.offset));
 const fixtures=array(value.fixtures,0,64,f=>array(f,9,9,finite));
 const copy={schema:value.schema,stock:vector(value.stock),zero:vector(value.zero),offset:value.offset,
  fixtures,tools,operations,seconds:optional(value.seconds)};
 requirePlugin(byteCount(copy)<=8192,'limit');
 return copy;
}
export function copyReport(value,toolCount){
 exact(value,['kind','sections','tools']);
 requirePlugin(value.kind==='setup-report');
 function order(refs,size){
  const items=array(refs,size,size,n=>{
   requirePlugin(Number.isInteger(n)&&n>=0&&n<size);
   return n;
  });
  requirePlugin(new Set(items).size===size);
  return items;
 }
 const report={kind:value.kind,sections:order(value.sections,4),tools:order(value.tools,toolCount)};
 requirePlugin(byteCount(report)<=2048,'limit');
 return report;
}
export function copyInput(value){
 if(value?.schema==='setup-summary')return copySummary(value);
 if(value===null)return null;
 if(value&&Object.hasOwn(value,'text'))return copyMessage(value);
 if(value&&Object.hasOwn(value,'points'))return copyBatch('region',value);
 return copyBatch(value&&Object.hasOwn(value,'unit')?'measurements':'bytes',value);
}
export function checkAction(action,input,contributions){
 if(action?.output==='setup-report'){
  requirePlugin(action.version===1&&action.input==='setup-summary'&&action.entry.endsWith('.js')&&
   action.scopes.length===1&&action.scopes[0]==='setup.summary.read'&&action.requires.length===1&&
   action.requires[0]==='js'&&!action.helpers&&!action.connector,'denied');
  return copySummary(input).tools.length;
 }
 requirePlugin(action?.version===1&&!action.scopes.length&&action.requires.every(item=>['js','wasm'].includes(item)),'denied');
 const cuts=action.output==='cuts',js=action.entry.endsWith('.js');
 if(js&&action.input==='files'&&action.output==='geometry'){
  const rules=contributions.importers.filter(i=>i.action===action.id);
  requirePlugin(rules.length===1,'denied');
  const files=JSON.parse(copyMessage(input).text);
  exact(files,rules[0].files.map(f=>f.role));
  let total=0;
  for(const {role,maxBytes} of rules[0].files){
   const size=encoder.encode(plainText(files[role])).length;
   requirePlugin(size&&size<=maxBytes,'limit');total+=size;
  }
  requirePlugin(total<=rules[0].maxBytes,'limit');
  return 0;
 }
 if(js&&action.input==='none'&&action.output==='operation'){
  requirePlugin(input===null);return 0;
 }
 requirePlugin(cuts?['region','faces','cylinder'].includes(action.input):js&&action.output==='message','denied');
 let max=limits.points;
 if(cuts){
  const ops=contributions.operations.filter(op=>op.action===action.id);
  requirePlugin(ops.length===1&&ops[0].family===({region:'xyz',faces:'rotary.indexed',cylinder:'rotary.cylinder'})[action.input],'denied');
  if(action.input!=='region')requirePlugin(!!ops[0].strategy,'denied');
  max=Math.min(max,ops[0].maxPoints);
 }
 if(action.input==='none')requirePlugin(input===null);
 else if(action.input==='message')copyMessage(input);
 else copyBatch(action.input,input,max);
 return max;
}
export function checkStep(step){
 exact(step,['input','state','reply']);
 copyInput(step.input);
 if(step.state===null)requirePlugin(step.reply===null);
 else{plainText(step.state);copyMessage(step.reply);}
}
export function checkOutput(result,action,max){
 if(action.output==='setup-report')return copyReport(result,max);
 if(action.output==='cuts')return copyCuts(result,max);
 requirePlugin(result?.kind==='message'||action.output==='message'&&result?.kind==='pause');
 const field=result.kind==='message'?'text':'state';
 exact(result,['kind',field]);
 return {kind:result.kind,[field]:plainText(result[field])};
}

export function bindings(action,contributions){
 const entries=new Map();
 function add(mod,fn,required){
  entries.set(mod.id+'.'+fn.id,{mod,fn,required});
 }
 if(action.entry.endsWith('.wasm')){
  const mod=contributions.modules.find(m=>m.path===action.entry);
  add(mod,mod.functions[0],true);
 }
 for(const h of action.helpers??[]){
  const mod=contributions.modules.find(m=>m.id===h.module);
  add(mod,mod.functions.find(f=>f.id===h.function),h.required);
 }
 return entries;
}
