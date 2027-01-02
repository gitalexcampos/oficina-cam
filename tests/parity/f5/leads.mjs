// @ts-check
// Entries and exits turned off: the reference removes the option before any
// planner reads it, whatever else it carries. One accepted case per operation,
// tool and area. An active or malformed option is still refused by the port.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {checkedLeadParameters} from '../../../src/cam/leads/lead-motion.js';

const off={enabled:false,in:{length:-3,radius:'x'},entry:{mode:'nowhere'}};
const on={enabled:true,in:{length:1}};
const malformed=[null,{enabled:0},[],'off'];
const url=process.env.OFICINA_F5_WASM?pathToFileURL(resolve(process.env.OFICINA_F5_WASM)):null;
const wasm=url?await import(url.href):null;
if(wasm&&url)wasm.initSync({module:readFileSync(new URL('machining_web_bg.wasm',url))});

const samples=new Map();
for(const name of ['setup','holes','planar','surface','pockets']){
 for(const {id,input,expected} of await (await import('./'+name+'.mjs')).cases()){
  const {operation,tool,areaMode}=input.p??{};
  const key=[operation,tool,areaMode].join(' ');
  if(!expected||input.probe||samples.has(key))continue;
  samples.set(key,{id,input});
 }
}
const requests=[];
for(const {id,input} of samples.values()){
 const {leads:ignored,...p}=input.p;
 const {p:cleared}=JSON.parse(JSON.stringify({p:checkedLeadParameters({...p,leads:off},input.model)}));
 assert.deepEqual(cleared,JSON.parse(JSON.stringify(p)),id);
 for(const leads of malformed)assert.throws(()=>checkedLeadParameters({...p,leads},input.model),id);
 for(const leads of [undefined,off,on,...malformed])requests.push({id,leads,text:JSON.stringify({...input,p:{...p,leads}})});
}
function windows(){
 const out=spawnSync('native/ui/target/debug/examples/machining.exe',[],{
  input:requests.map(r=>r.text).join('\n')+'\n',encoding:'utf8',maxBuffer:512*1024*1024});
 assert.equal(out.status,0,String(out.error??out.stderr));
 return out.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
}
function web(){
 return requests.map(({text})=>{
  try{return {expected:JSON.parse(wasm.calculate(text,0))};}
  catch(e){return {error:String(e)};}
 });
}
const targets=wasm?{Windows:windows(),WASM:web()}:{Windows:windows()};
for(const [target,replies] of Object.entries(targets)){
 assert.equal(replies.length,requests.length);
 let plain;
 for(const [i,{id,leads}] of requests.entries()){
  const at=[target,id,JSON.stringify(leads)].join(' ');
  if(leads===undefined)plain=replies[i];
  if(leads===undefined||leads===off){
   assert(replies[i].expected?.paths.length,at+' '+replies[i].error);
   assert.deepEqual(replies[i],plain,at);
  }else{
   // A refusal of the option, and not a crash or an unrelated message.
   assert.match(String(replies[i].error),/^(UNSUPPORTED_OPERATION|unsupported planar context)$|entradas? e saídas?/,at);
  }
 }
}
console.log(JSON.stringify({samples:[...samples.keys()],requests:requests.length,targets:Object.keys(targets)}));
