// @ts-check
// Measure only the frozen reference in this process. Count completed calls,
// retain scalar inputs until comparison and restore every original export.
import assert from 'node:assert/strict';

const flags=['OFICINA_CONVENTIONAL_JS','OFICINA_GEOMETRY_JS','OFICINA_PLANAR_JS'];
const names=['parallel_start','parallel_row','parallel_query','geometry_start','geometry_point','geometry_segment','planar_query'];
export function measure(fallback,run){
 const instance=WebAssembly.Instance;
 const calls=[];
 for(const name of [...flags,'OFICINA_CAM_CORE_JS','OFICINA_ROUGHING_JS']){
  assert.equal(process.env[name],undefined,'Use a fresh Node process without '+name);
 }
 try{
  if(fallback)for(const name of flags)process.env[name]='1';
  WebAssembly.Instance=new Proxy(instance,{construct(target,args){
   const k=Reflect.construct(target,args).exports;
   const api={...k};
   let cutoff=null;
   for(const name of names){
    if(!k[name])continue;
    api[name]=(...input)=>{
     const value=k[name](...input);
     if(name==='geometry_start')cutoff=input[0];
     calls.push({name,input,cutoff});
     return value;
    };
   }
   return {exports:api};
  }});
  const result=run();
  if(fallback)assert.equal(calls.length,0);
  return {calls,result};
 }finally{
  WebAssembly.Instance=instance;
  if(fallback)for(const name of flags)delete process.env[name];
 }
}
