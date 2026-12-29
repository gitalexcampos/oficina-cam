// SDK 1 only. Never link this code to the native kernel or its linear memory.
import {limits,requirePlugin,copyBatch,copyCuts} from './plugin-protocol.js';

const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const types=['region','measurements','bytes'];
const valid=condition=>requirePlugin(condition,'invalid');

// JS reflection omits memory limits, start sections and function signatures.
// Parse a restricted subset before compilation. The engine still validates
// the complete binary, including instruction bodies and initializer types.
export function compileGuest(bytes,mod){
 requirePlugin(bytes.length<=limits.sourceBytes,'limit');
 let pos=8,end=bytes.length,pages;
 const byte=()=>{valid(pos<end);return bytes[pos++];};
 function uint(){
  let value=0;
  for(let shift=0;shift<=28;shift+=7){
   const part=byte();
   valid(shift<28||part<16);
   value+=(part&127)*2**shift;
   if(part<128)return value;
  }
  throw Error('invalid');
 }
 function vector(max,read){
  const n=uint();
  requirePlugin(n<=max,'limit');
  return Array.from({length:n},read);
 }
 function signature(){
  valid(byte()===96);
  const scalar=()=>{const b=byte();valid(b>=124&&b<=127);return b;};
  const args=vector(32,scalar),results=vector(1,scalar);
  return args.every(type=>type===127)&&results[0]===127?args.length:-1;
 }
 const abi=mod.abi==='planner/1'?'planner_abi':'helper_abi';
 let signatures=[],functions=[],abiIndex,constantVersion=false;
 const exports=new Map();
 while(pos<bytes.length){
  end=bytes.length;
  const section=byte(),size=uint();
  end=pos+size;
  valid(end<=bytes.length);
  switch(section){
   case 1:signatures=vector(1024,signature);break;
   case 2:valid(uint()===0);break;
   case 3:functions=vector(4096,uint);break;
   case 4:
    valid(uint()===1&&byte()===112&&uint()===1&&uint()<=1024&&uint()<=1024);
    break;
   case 5:
    // Exactly one wasm32, unshared memory with an explicit maximum.
    valid(uint()===1&&uint()===1);
    uint();
    pages=uint();
    requirePlugin(pages>0&&pages<=mod.memoryPages&&pages<=limits.wasmPages,'limit');
    break;
   case 7:
    vector(128,()=>{
     const n=uint();valid(n<=128&&pos+n<=end);
     const name=decoder.decode(bytes.subarray(pos,pos+n));pos+=n;
     const kind=byte(),index=uint();
     if(kind===0)exports.set(name,signatures[functions[index]]);
     if(kind===0&&name===abi)abiIndex=index;
     if(kind===2)valid(index===0&&name==='memory');
    });
    break;
   case 8:throw Error('invalid');
   case 10:
    // SDK 1 fixes the version getter to a literal, including when the
    // optional engine is unavailable and we must not instantiate the guest.
    vector(4096,(_,index)=>{
     const length=uint();
     valid(pos+length<=end);
     if(index===abiIndex){
      constantVersion=length===4&&bytes[pos]===0&&bytes[pos+1]===65&&bytes[pos+2]===1&&bytes[pos+3]===11;
     }
     pos+=length;
    });
    break;
   default:
    valid([0,6,9,11,12].includes(section));
    pos=end;
  }
  valid(pos===end);
 }
 valid(constantVersion);
 valid(pages&&exports.get(abi)===0&&exports.get('alloc')===1&&exports.get('result_ptr')===0&&exports.get('result_len')===0);
 valid(!exports.has(abi==='planner_abi'?'helper_abi':'planner_abi'));
 for(const fn of mod.functions){
  valid(exports.get(fn.id)===2&&(types.includes(fn.input)||['faces','cylinder'].includes(fn.input)&&fn.output==='cuts')&&
   (types.includes(fn.output)||fn.output==='cuts'));
 }
 let code;
 try{code=new WebAssembly.Module(bytes);}catch{throw Error('invalid');}
 valid(!WebAssembly.Module.imports(code).length&&WebAssembly.Module.exports(code).some(e=>e.kind==='memory'&&e.name==='memory'));
 return {code,abi,pages,functions:new Set(mod.functions.map(fn=>fn.id))};
}

function encode(type,batch){
 if(type==='bytes')return Uint8Array.from(batch.values);
 const numbers=batch.points?batch.points.flat():batch.values;
 const view=new DataView(new ArrayBuffer(4+8*numbers.length));
 view.setUint32(0,batch.points?.length??numbers.length,true);
 numbers.forEach((n,i)=>view.setFloat64(4+i*8,n,true));
 return new Uint8Array(view.buffer);
}
function decode(type,bytes,maxPoints){
 if(type==='bytes')return copyBatch(type,{values:Array.from(bytes)});
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
 let pos=0;
 function count(){
  valid(pos+4<=bytes.length);
  const n=view.getUint32(pos,true);pos+=4;
  valid(n>0&&n<=limits.points);
  return n;
 }
 function number(){
  valid(pos+8<=bytes.length);
  const value=view.getFloat64(pos,true);pos+=8;
  valid(Number.isFinite(value));
  return value;
 }
 const list=read=>Array.from({length:count()},read);
 const path=()=>list(()=>[number(),number(),number()]);
 let out;
 if(type==='cuts')out=copyCuts({kind:'cuts',unit:'mm',paths:list(path)},maxPoints);
 else if(type==='region')out=copyBatch(type,{unit:'mm',points:path()});
 else out=copyBatch(type,{unit:'mm',values:list(number)});
 valid(pos===bytes.length);
 return out;
}
function span(memory,ptr,size){
 const buffer=memory.buffer;
 valid(ptr>0&&size>0&&ptr<=buffer.byteLength-size);
 return new Uint8Array(buffer,ptr,size);
}
export function invokeGuest(compiled,fn,input,budget,maxPoints,record){
 const batch=copyBatch(fn.input,input),bytes=encode(fn.input,batch);
 return decode(fn.output,invokeBinary(compiled,fn,bytes,budget,record),maxPoints);
}
// The connector worker charges its own bounded stream of binary blocks.
// QuickJS keeps the smaller JSON step budgets above.
export function invokeBinary(compiled,fn,bytes,budget,record){
 record.inputBytes=bytes.length;
 requirePlugin(bytes.length<=fn.maxInput&&bytes.length<=budget.transfer,'limit');
 budget.transfer-=bytes.length;
 requirePlugin(compiled.pages<=budget.pages,'limit');
 budget.pages-=compiled.pages;
 const guest=new WebAssembly.Instance(compiled.code).exports;
 valid(compiled.functions.has(fn.id)&&Object.hasOwn(guest,fn.id));
 const entry=Object.getOwnPropertyDescriptor(guest,fn.id)?.value;
 valid(typeof entry==='function'&&entry.length===2);
 valid(compiled.abi==='planner_abi'||compiled.abi==='helper_abi');
 valid((compiled.abi==='planner_abi'?guest.planner_abi():guest.helper_abi())===1);
 const ptr=guest.alloc(bytes.length);
 span(guest.memory,ptr,bytes.length).set(bytes);
 valid(entry(ptr,bytes.length)===0);
 // Every export may grow memory, detaching all previous views.
 const out=guest.result_ptr(),length=guest.result_len();
 valid(length>0);
 record.outputBytes=length;
 requirePlugin(length<=fn.maxOutput&&length<=budget.transfer&&length<=budget.output,'limit');
 budget.transfer-=length;budget.output-=length;
 span(guest.memory,ptr,bytes.length);
 return span(guest.memory,out,length).slice();
}
