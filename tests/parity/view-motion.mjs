// @ts-check
// P51 motion input only. Exercise the existing camera builds for one full
// revolution per view. No machining result, projected path or playback.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {scenario} from './view/camera-oracle.mjs';

const proof=JSON.parse(readFileSync('docs/migracao-rust/inventario/fe9df17/VISTA-DADOS.json','utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
assert.equal(proof.base,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.equal(proof.tested,'fc43c2dc68a5cf13d8224871d7693cf6a4eb45be');
git('diff','--quiet',proof.base,'--','src');
git('diff','--quiet',proof.tested,'--','native','tests/parity/view','tests/parity/f2/rotary.mjs');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
for(const [file,value] of Object.entries(proof.artifacts))assert.equal(digest(readFileSync(file)),value,file);
const root=resolve('artifacts/131/view-01');
const {initSync,replay}=await import(pathToFileURL(resolve(root,'camera_web.js')).href);
initSync({module:readFileSync(resolve(root,'camera_web_bg.wasm'))});

function revolution(send){
 const {matrix:initial,pivot:center}=send('read');
 // Same 24 orientations and position rotation as f2/rotary.mjs.
 for(let i=0;i<24;i++){
  const angle=2*Math.PI*(i+1)/24;
  const s=Math.sin(angle);
  const co=Math.cos(angle);
  const m=initial.slice();
  for(const k of [0,4,8,12]){
   const x=k===12?center[0]:0;
   const y=k===12?center[1]:0;
   m[k]=x+(initial[k]-x)*co-(initial[k+1]-y)*s;
   m[k+1]=y+(initial[k]-x)*s+(initial[k+1]-y)*co;
  }
  const next=send('matrix',m);
  assert(next.accepted);
  assert.equal(next.changes,i+1);
  assert.equal(next.draws,3*(i+1));
  assert.deepEqual(next.pivot,center);
 }
}

const rows=[[2300,1757/1.5],[860,570],[768,1024],[1024,768]].map((viewport,i)=>
 scenario('revolution-'+i,revolution,{viewport}));
const lines=rows.map(r=>JSON.stringify(r.input));
const exe='native/ui/target/debug/examples/camera_probe.exe';
const windows=execFileSync(exe,{input:lines.join('\n')+'\n',encoding:'utf8'}).trim().split('\n').map(s=>JSON.parse(s));
const wasm=lines.map(s=>JSON.parse(replay(new TextEncoder().encode(s))));
function check(results){
 assert.equal(results.length,rows.length);
 let max=0;
 let closure=0;
 for(const [i,values] of results.entries()){
  assert.equal(values.length,25);
  for(const [j,value] of values.entries()){
   const ref=rows[i].expected[j];
   for(const key of ['changes','draws','accepted'])assert.equal(value[key],ref[key]);
   for(const key of ['matrix','view','pivot','extents','pixel']){
    assert.equal(value[key].length,ref[key].length);
    for(const [k,v] of value[key].entries()){
     assert(Number.isFinite(v));
     max=Math.max(max,Math.abs(v-ref[key][k]));
     if(j===24)closure=Math.max(closure,Math.abs(v-values[0][key][k]));
    }
   }
  }
 }
 assert(max<=1e-7&&closure<=1e-7);
 return {max,closure};
}
console.log({turns:rows.length,frames:24*rows.length,oracle:digest(JSON.stringify(rows)),windows:check(windows),wasm:check(wasm)});
