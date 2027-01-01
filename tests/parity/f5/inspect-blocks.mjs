// @ts-check
// Keep all known differences separate from parity. No path is sent to a
// machine, postprocessor, playback or stock model.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {limitRotaryTrace} from '../../../src/cam/rotary/rotary-trace-plan.js';
import {trimTrace} from '../../../src/cam/rotary/rotary-avoidance.js';
import {cutterProfile} from '../../../src/tools/cutter.js';
import {gaps} from './editor-gaps.mjs';
import {cases as profiles} from './profile-extra.mjs';
import {cases as rough} from './rough-limits.mjs';
import {cases as trace} from './trace-review.mjs';

const hash=row=>createHash('sha256').update(JSON.stringify(row)).digest('hex');
const normalize=row=>JSON.parse(JSON.stringify(row));
const sum=(rows,key)=>rows.reduce((n,row)=>n+row[key],0);

export async function inspect(exe,binding,previous,profile){
 const pending=await gaps(exe,binding);
 assert.deepEqual(pending,previous);
 const wasm=await import(pathToFileURL(binding).href);
 function compare(input,expected,id){
  const raw=JSON.stringify(input);
  const reply=JSON.parse(execFileSync(exe,{input:raw+'\n',encoding:'utf8',maxBuffer:8*1024*1024}));
  assert.deepEqual(normalize(reply),normalize(expected),id+' Windows');
  let web;
  try{
   web={expected:JSON.parse(wasm.calculate(raw,0))};
  }catch(e){
   web={error:String(e)};
  }
  assert.deepEqual(normalize(web),normalize(expected),id+' WASM');
 }
 const rows=profiles();
 assert.equal(hash(rows),profile.sha256);
 const differences=rows.filter(r=>!profile.controls.includes(r.id));
 assert.deepEqual(differences.map(r=>r.id),profile.pending.map(r=>r.id));
 const circles=[];
 for(const row of rows){
  const {id,input,...ref}=row;
  const old=profile.pending.find(r=>r.id===id);
  if(!old){
   assert(profile.controls.includes(id));
   compare(input,ref,id);
   continue;
  }
  assert.equal(old.sha256,hash(row));
  assert.equal(old.actual,'unsupported planar context');
  compare(input,{error:old.actual},id);
  if(ref.error){
   assert.equal(ref.error,old.source.error);
  }else{
   const points=ref.expected.paths.flat();
   assert(points.every(p=>p.length===3&&p.every(Number.isFinite)));
   assert.equal(points.length,old.source.points);
   assert.equal(ref.expected.paths.length,old.source.paths);
  }
  circles.push(old);
 }
 const groups=[
  ['rough',pending.filter(r=>r.id.startsWith('surface-rough-'))],
  ['adaptive3d',pending.filter(r=>r.id.startsWith('stock-edit-'))],
  ['profile2d',circles.filter(r=>r.source.paths).map(r=>r.source)],
 ];
 const refused=groups.map(([name,list])=>({name,cases:list.length,paths:sum(list,'paths'),points:sum(list,'points')}));
 assert.deepEqual(refused.map(group=>group.cases),[12,2,10]);
 const diagnostics=circles.filter(r=>r.source.error).length;
 assert.equal(diagnostics,9);
 // Never ask JS to sample a full 175,000-row grid. At the exact limit the
 // original unsupported-operation refusal must still be returned on both hosts.
 const guards=[];
 for(const {id,input} of rough().filter(r=>r.id.startsWith('rough-limits-row-budget-'))){
  const {model,p}=structuredClone(input);
  const axis=p.originAxis.startsWith('x')?0:1;
  const across=model.size[axis]+2*(axis===0?p.marginX:p.marginY);
  p.step=across/174998.5;
  assert.equal(Math.ceil(across/p.step)+1,175000);
  compare({model,p},{error:'UNSUPPORTED_OPERATION'},id);
  guards.push(id);
 }
 assert.equal(guards.length,12);
 const p={tool:'ball',diameter:4,depth:.0002,flute:12,plunge:150,feed:300,rpm:12000,
  cylinderTrace:{length:40,diameter:20.0008,offsetX:.25},rotarySides:{left:1,right:1}};
 const input={probe:'trim',lang:'pt',p,modelSize:[40,40,10],paths:[[[0,2,0],[15,2,-1]]]};
 const trim=request=>limitRotaryTrace(structuredClone(request),{cutterProfile},request.lang,{trimTrace});
 const paths=trim(input).paths;
 const bad=paths.flat().filter(pt=>pt.some(v=>!Number.isFinite(v)));
 assert.equal(bad.length,2);
 const coordinates=bad.flat().filter(v=>!Number.isFinite(v)).length;
 assert.equal(coordinates,6);
 const languages=['pt','en','es','de','it','fr','ru','tr','pl','zh-TW'];
 const errors=[];
 for(const lang of languages){
  let error;
  try{
   trim({...input,lang,p:{...p,depth:0}});
  }catch(e){
   assert(e instanceof Error);
   error=e.message;
  }
  assert(error);
  compare({...input,lang},{error},'B20 '+lang);
  errors.push({lang,error});
 }
 const first=trace()[0];
 const request=structuredClone(first.input);
 request.p.cylinderTrace=p.cylinderTrace;
 request.p.rotarySides=p.rotarySides;
 const actual='unsupported planar context';
 compare(request,{error:actual},'B20 cylinder');
 const b20={points:bad.length,coordinates,request:hash(input),errors,cylinder:{js:first.error,rust:actual}};
 return {refused,diagnostics,sha256:hash({pending,circles}),guards:guards.length,b20};
}
