// @ts-check
// Reproduce missing coverage as differences. A Rust refusal is never a
// successful match to a JavaScript path, even when both hosts refuse it.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {generate} from '../../../src/cam/engine.js';
import {cases as surface} from './surface.mjs';
import {observations,missing} from './stock-edit.mjs';

export async function gaps(exe,binding){
 const url=pathToFileURL(binding);
 const wasm=await import(url.href);
 wasm.initSync({module:readFileSync(new URL('machining_web_bg.wasm',url))});
 const open=(await observations()).filter(row=>missing.includes(row.id));
 assert.deepEqual(open.map(r=>r.id),missing);
 for(const {input:request,id,expected} of surface()){
  if(request.p?.operation!=='rough'||!expected?.paths?.length)continue;
  const current={...request.p,meshMode:'adaptive',pathControl:'continuous'};
  const {paths,origin,limits}=generate(request.model,current);
  open.push({id,input:{probe:'editor',request,number:3,id:6},expected:{paths,origin,limits}});
 }
 assert.equal(open.length,14);
 const error='UNSUPPORTED_OPERATION';
 return open.map(({id,input,expected})=>{
  const raw=JSON.stringify(input);
  assert.deepEqual(JSON.parse(execFileSync(exe,{input:raw+'\n',encoding:'utf8'})),{error},id);
  assert.throws(()=>wasm.calculate(raw,0),e=>e===error,id);
  let points=0;
  for(const path of expected.paths){
   assert(path.length&&path.every(p=>p.length===3&&p.every(Number.isFinite)),id);
   points+=path.length;
  }
  assert(points>0);
  const sha256=createHash('sha256').update(JSON.stringify({id,input,expected})).digest('hex');
  return {id,error,paths:expected.paths.length,points,sha256};
 });
}
