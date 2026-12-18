// Reproduce the vendored desktop-safe distribution from the official 4.10.0
// https://docs.opencv.org/4.10.0/opencv.js. The embedded WASM is unchanged.
// Emscripten's four dynamic JS wrapper factories are expressed as closures.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const input=fs.readFileSync(process.argv[2]);
if(createHash('sha256').update(input).digest('hex')!=='e9aa95159522347410aba2321a72b19a71764de737b29030a341439ab60ea724')
 throw Error('Expected the official OpenCV.js 4.10.0 distribution.');
let source=input.toString('utf8');
function replace(start,end,fn){
 const a=source.indexOf(start),b=source.indexOf(end,a);
 if(a<0||b<a)throw Error('OpenCV glue changed.');
 source=source.slice(0,a)+fn.toString()+source.slice(b);
}
replace('function createNamedFunction(','function extendError(',function createNamedFunction(name,body){
 const wrapper=function(){'use strict';return body.apply(this,arguments);};
 Object.defineProperty(wrapper,'name',{value:makeLegalFunctionName(name)});
 return wrapper;
});
replace('function makeDynCaller(dynCall)','var fp;',function makeDynCaller(dynCall){
 return (...args)=>dynCall(rawFunction,...args);
});
replace('function craftInvokerFunction(','function heap32VectorToArray(',function craftInvokerFunction(humanName,types,classType,invoke,target){
 if(types.length<2)throwBindingError('argTypes array size mismatch');
 const method=types[1]!==null&&classType!==null;
 const stackNeeded=types.slice(1).some(t=>t!==null&&t.destructorFunction===undefined);
 const wrapper=function(...args){
  if(args.length!==types.length-2)throwBindingError('Wrong number of arguments to '+humanName);
  const stack=stackNeeded?[]:null,wired=[];
  if(method)wired.push(types[1].toWireType(stack,this));
  for(let i=0;i<args.length;i++)wired.push(types[i+2].toWireType(stack,args[i]));
  const result=invoke(target,...wired);
  if(stackNeeded)runDestructors(stack);
  else wired.forEach((v,i)=>types[i+(method?1:2)].destructorFunction?.(v));
  if(types[0].name!=='void')return types[0].fromWireType(result);
 };
 Object.defineProperties(wrapper,{length:{value:types.length-2},name:{value:makeLegalFunctionName(humanName)}});
 return wrapper;
});
replace('function __emval_get_method_caller(','function __emval_get_property(',function __emval_get_method_caller(count,typePointer){
 const [ret,...types]=__emval_lookupTypes(count,typePointer);
 return __emval_addMethodCaller((obj,name,destructors,ptr)=>{
  const args=types.map(t=>{const arg=t.readValueFromPointer(ptr);ptr+=t.argPackAdvance;return arg;});
  const result=obj[name](...args);
  types.forEach((t,i)=>t.deleteObject?.(args[i]));
  if(!ret.isVoid)return ret.toWireType(destructors,result);
 });
});
fs.writeFileSync(new URL('../../dist/vendor/opencv-4.10.0/opencv.js',import.meta.url),'// OpenCV 4.10.0, Apache-2.0. Oficina CAM adapted JS bindings for CSP (build-opencv.mjs).\n'+source);
