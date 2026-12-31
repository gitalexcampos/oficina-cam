// Only the frame interval and target. No worker or machine access.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {playbackTarget} from '../../src/simulation/stock-playback.js';

const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--quiet',sha,'--','src/simulation/stock-playback.js','src/app/app.js'],{windowsHide:true});
const bytes=readFileSync('artifacts/131/detail-range/reference/report.json');
assert.equal(createHash('sha256').update(bytes).digest('hex'),'d4ba20ef97f9e6a262eed088ce490834c21648ac7e0fe010378c275fd0513022');
const reference=JSON.parse(bytes);
assert.equal(reference.sha,sha);
const {states,data}=reference.runs[0];
const {duration}=data;
const speedValues=readFileSync('src/index.html','utf8').match(/<select id="sim-speed">([^]*?)<\/select>/)[1];
const speeds=Array.from(speedValues.matchAll(/value="(\d+)"/g),v=>Number(v[1]));
assert.deepEqual(speeds,[1,10,50,200]);
const rows=[];
const times=new Set([0,...states.map(s=>s.time),duration-0.01,duration]);
for(const time of times)for(const target of new Set([time,time+1e-7,time+5e-8,duration])){
 for(const speed of speeds)for(const playing of [true,false])for(const indexed of [true,false]){
  for(const [last,now] of [[0,1000],[1000,1016.5],[1000,1100],[1000,1250]]){
   // The cap belongs to tickSimulation. No real wall clock in these cases.
   const dt=last?Math.min(.1,(now-last)/1000):0;
   let calls=0;
   const sim={time,plan:{duration},indexed,playTarget:delta=>{calls++;return delta/2}};
   const t=playbackTarget(sim,target,playing,dt,speed);
   const line=['playback',last,now,time,duration,target,+playing,speed,+indexed].join('\t');
   rows.push({line,expected:[now,dt,t,calls]});
  }
 }
}
const options=['--offline','--locked','--quiet','--manifest-path','native/Cargo.toml'];
const actual=execFileSync('cargo',['run',...options,'--example','compare'],{
 input:rows.map(r=>r.line+'\n').join(''),windowsHide:true,encoding:'utf8'
}).trim().split(/\r?\n/);
assert.equal(actual.length,rows.length);
const check=(s,r)=>assert.deepEqual(s.split(' ').map(Number),r.expected,r.line);
for(const [i,r] of rows.entries())check(actual[i],r);
console.log('Playback clock Windows',rows.length);
execFileSync('cargo',['build',...options,'--target','wasm32-unknown-unknown','--example','web_compare'],{windowsHide:true});
const wasm=await WebAssembly.compile(readFileSync('native/target/wasm32-unknown-unknown/debug/examples/web_compare.wasm'));
assert.deepEqual(WebAssembly.Module.imports(wasm),[]);
const {exports:api}=await WebAssembly.instantiate(wasm);
for(const r of rows){
 api.reset_case();
 for(const byte of Buffer.from(r.line))api.append_byte(byte);
 const result=Buffer.alloc(api.compare_case());
 for(let i=0;i<result.length;i++)result[i]=api.read_byte(i);
 check(result.toString(),r);
}
console.log('Playback clock Node WASM',rows.length,'hash',createHash('sha256').update(JSON.stringify(rows)).digest('hex'));
