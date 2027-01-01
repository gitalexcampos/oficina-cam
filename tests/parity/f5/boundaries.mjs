// @ts-check
// Separate host refusals and non-finite legacy output from the parity total.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {limitRotaryTrace} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {trimTrace} from '../../../src/cam/rotary/rotary-avoidance.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

const file=process.env.OFICINA_F5_WASM;
assert(file);
const url=pathToFileURL(resolve(file));
const wasm=await import(url.href);
wasm.initSync({module:readFileSync(new URL('machining_web_bg.wasm',url))});
const requests=new Map();
for(const name of ['setup','holes','planar','surface','pockets']){
 for(const {input,expected} of await (await import('./'+name+'.mjs')).cases()){
  if(input.probe||!expected?.paths?.length)continue;
  const key=input.p.operation;
  if(!requests.has(key))requests.set(key,input);
 }
}
assert.equal(requests.size,18);
let checked=0;
function reject(input,reason){
 const line=JSON.stringify(input);
 const run=spawnSync('native/ui/target/debug/examples/machining.exe',[],{input:line+'\n',encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
 const error=JSON.parse(run.stdout).error;
 assert.equal(error,reason,input.p.operation??input.probe);
 assert.throws(()=>wasm.calculate(line,0),e=>e===reason);
 checked++;
}
for(const request of requests.values()){
 for(const key of ['job','jobContext',null]){
  for(const fixtures of [[{id:'stop'}],{},null]){
   const context=key?{[key]:{...request[key],fixtures}}:{fixtures};
   reject({...request,...context},'UNSUPPORTED_OPERATION');
  }
 }
 reject({...request,needsAreaReview:true},'GEOMETRY_REVIEW_REQUIRED');
 reject({...request,needsAreaReview:1},'GEOMETRY_REVIEW_REQUIRED');
 reject({...request,p:{...request.p,rotaryFinish:{}}},'X/Z/A · Mach3 · G93');
}
const p={tool:'ball',diameter:4,depth:.0002,flute:12,plunge:150,feed:300,rpm:12000,
 cylinderTrace:{length:40,diameter:20.0008,offsetX:.25},rotarySides:{left:1,right:1}};
const input={probe:'trim',lang:'pt',p,modelSize:[40,40,10],paths:[[[0,2,0],[15,2,-1]]]};
const raw=limitRotaryTrace(structuredClone(input),{cutterProfile},'pt',{trimTrace});
const bad=raw.paths.flat(2).filter(v=>!Number.isFinite(v));
assert.equal(bad.length,6);
let depth='';
try{
 limitRotaryTrace({...input,p:{...p,depth:0}},{cutterProfile},'pt',{trimTrace});
}catch(e){
 assert(e instanceof Error);
 depth=e.message;
}
assert(depth);
reject(input,depth);
console.log({families:requests.size,checked,nonFiniteLegacy:bad.length,blocked:depth});
