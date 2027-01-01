// @ts-check
// Test-only observer. Keep each unmodified call's return value or exception.
// The legacy tests also run separately without an observer.
import {registerHooks} from 'node:module';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const folder=process.env.OFICINA_REGION_FIELDS;
if(!folder)throw Error('OFICINA_REGION_FIELDS');
globalThis.__recordF4=(raw,ok,external,error)=>{
 if(typeof raw!=='string'||Buffer.byteLength(raw)>1024*1024)return;
 const id=createHash('sha256').update(raw).digest('hex');
 const name=[ok?'ok':'err',external?'external':'local',id].join('-');
 const path=join(folder,'corpus',name+'.json');
 try{
  writeFileSync(path,JSON.stringify({raw,ok,external:!!external,error:error?.message}),{flag:'wx'});
 }catch(e){if(e.code!=='EEXIST')throw e;}
};
registerHooks({
 load(url,context,next){
  const result=next(url,context);
  if(!url.endsWith('/src/projects/project.js'))return result;
  const source=Buffer.from(result.source).toString()
   .replace('export function parseProject(','function observedParse(');
  return {...result,source:source+`
export function parseProject(raw,opts){
 let value;
 try{
  value=observedParse(raw,opts);
 }catch(e){
  globalThis.__recordF4(raw,false,opts?.externalTransfer,e);
  throw e;
 }
 globalThis.__recordF4(raw,true,opts?.externalTransfer);
 return value;
}`};
 }
});
