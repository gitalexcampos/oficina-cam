// @ts-check
// Ordinary editor and worker, without geometry-review or expected data in the job.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {initSync,calculate,calculate_interruptible} from '../../artifacts/131/floor-editor-01/machining_web.js';
import {original,plain} from './f5-floor-panel.mjs';

const dir='artifacts/131/floor-editor-01/';
initSync({module:readFileSync(dir+'machining_web_bg.wasm')});
const exe='native/ui/target/debug/examples/machining.exe';
const run=(rows,path=exe)=>execFileSync(path,[],{
 input:rows.map(row=>JSON.stringify(row)).join('\n')+'\n',encoding:'utf8',maxBuffer:32e6
}).trim().split(/\r?\n/).map(s=>JSON.parse(s));
const web=(input,stop=0)=>{
 try{return {expected:JSON.parse(calculate(JSON.stringify(input),stop))}}
 catch(e){if(typeof e!=='string')throw e;return {error:e}}
};
function same(actual,want,label){
 assert.deepEqual(Object.keys(actual).sort(),Object.keys(want).sort(),label);
 for(const k of Object.keys(want))assert.deepEqual(plain(actual[k]),want[k],label+'.'+k);
}
function next(x){
 const v=new Float64Array([x]);
 const raw=new BigUint64Array(v.buffer);
 raw[0]+=1n;
 return v[0];
}
function controls(direct){
 const rows=[];
 const change=fn=>{const copy=structuredClone(direct);fn(copy);rows.push(copy)};
 for(const [k,value] of Object.entries(direct.p)){
  change(({p})=>{p[k]=typeof value==='number'?next(value):typeof value==='string'?value+'!':[11,10]});
  change(({p})=>{delete p[k]});
 }
 for(const k of ['model','p',null])change(r=>{(k?r[k]:r).extra=true});
 for(const v of ['exact','',null])change(({p})=>{p.pathControl=v});
 for(const k of ['assemblyIds','rotaryAngle','restMachining','adaptiveEngagement'])change(({p})=>{p[k]=true});
 change(r=>{r.fixtures=[{}]});
 change(r=>{r.machine={}});
 change(r=>{r.jobContext={}});
 change(r=>{r.model.triangles.push([2,2,0, 3,4,0, 2,3,-1])});
 for(let i=0;i<direct.model.triangles.length;i++)change(({model})=>{
  const row=model.triangles[i];
  row[i%9]=next(row[i%9]);
 });
 return rows;
}
for(const {id,input,expected,direct,reopened,fresh,edited} of await original()){
 const jobs=[input,direct,reopened,{probe:'delivery',request:direct}];
 const want=[expected,fresh,edited,{stale:false,current:fresh}];
 const native=run(jobs);
 for(const [i,job] of jobs.entries()){
  const wasm=web(job);
  for(const reply of [native[i],wasm]){
   assert.equal(reply.error,undefined,id+'.'+i+' '+reply.error);
   same(reply.expected,want[i],id+'.'+i);
  }
 }
 let polls=0;
 const raw=JSON.stringify(direct);
 same(JSON.parse(calculate_interruptible(raw,{cancelled(){polls++;return false}})),fresh,id);
 assert(polls>1000);
 for(const stop of [1,80,Math.floor(polls/2),polls-2]){
  assert.deepEqual(web(direct,stop),{error:'cancelled'},id+' at '+stop);
 }
 same(web(direct).expected,fresh,id+' retry');
 const changes=controls(direct);
 const before=run(changes,dir+'machining.before.exe');
 const after=run(changes);
 assert.equal(before.length,changes.length);
 assert.equal(after.length,changes.length);
 for(const [i,row] of changes.entries()){
  assert.deepEqual(after[i],before[i],id+'.native.'+i);
  assert.deepEqual(web(row),before[i],id+'.web.'+i);
 }
 console.log(JSON.stringify({id,paths:fresh.paths.length,points:fresh.paths.flat().length,
  fields:Object.keys(fresh).length,eligible:expected.eligible,polls,cancellations:4,controls:changes.length,
  refusals:before.filter(v=>v.error).length}));
}
