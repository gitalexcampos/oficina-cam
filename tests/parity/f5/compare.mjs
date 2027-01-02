// @ts-check
// Only the request crosses the boundary. Native and WASM do not read the oracle.
import assert from 'node:assert/strict';
import {spawnSync,execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {replay} from './delivery.mjs';
import {evidence} from './evidence.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',base,'--','src','tests/auto','tests/browser','tests/helpers','tests/fixtures']);
const native='native/ui/target/debug/examples/machining.exe';
const modules=process.argv.slice(2);
const all=['setup','selection','step','assembly','indexed','rotary','holes','planar','lines','closed','surface','area','pockets','contours','leads'];
const summary=[];
const url=process.env.OFICINA_F5_WASM?pathToFileURL(resolve(process.env.OFICINA_F5_WASM)):null;
const wasm=url?await import(url.href):null;
if(wasm&&url)wasm.initSync({module:readFileSync(new URL('machining_web_bg.wasm',url))});
const ids=new Set();
const normalize=x=>JSON.parse(JSON.stringify(x));
function compare(actual,expected,at){
 if(Object.is(actual,expected))return;
 if(actual&&expected&&typeof actual==='object'&&typeof expected==='object'){
  assert.equal(Array.isArray(actual),Array.isArray(expected),at);
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort(),at);
  for(const k of Object.keys(expected))compare(actual[k],expected[k],at+'.'+k);
 }else assert.equal(actual,expected,at);
}
for(const name of modules.length?modules:all){
 const source=await (await import('./'+name+'.mjs')).cases();
 for(const {id,expected} of source){
  for(const row of expected?.paths??[])for(const point of row)assert.ok(point.every(Number.isFinite),id);
 }
 const inputs=normalize(source);
 assert(inputs.length>0);
 const delivered=replay(inputs);
 const counts={};
 for(const {input,expected} of inputs){
  if(input.probe)continue;
  const key=input.p.operation;
  const stats=counts[key]??={paths:0,points:0,refusals:0};
  if(expected===undefined)stats.refusals++;
  else{
   assert.ok(expected.paths?.length,key);
   stats.paths++;
   for(const row of expected.paths)stats.points+=row.length;
  }
 }
 inputs.push(...delivered);
 const digest=createHash('sha256');
 let passed=0,errors=0,interrupted=0;
 const rejected=[];
 for(let start=0;start<inputs.length;start+=16){
  const batch=inputs.slice(start,start+16);
  const lines=batch.map(c=>JSON.stringify(c.input));
  const out=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
  assert.equal(out.status,0,String(out.error??out.stderr));
  const replies=out.stdout.trim().split(/\r?\n/);
  assert.equal(replies.length,batch.length);
  for(const [i,{id,input,...expected}] of batch.entries()){
   assert(id&&!ids.has(name+':'+id),id);
   ids.add(name+':'+id);
   assert.deepEqual(Object.keys(expected),[Object.hasOwn(expected,'error')?'error':'expected'],id);
   if('error' in expected)errors++;
   digest.update(JSON.stringify({id,input,...expected})+'\n');
   try{
    compare(normalize(JSON.parse(replies[i])),expected,id+'.Windows');
    if(wasm){
     let got;
     try{got={expected:JSON.parse(wasm.calculate(lines[i],0))};}
     catch(e){got={error:String(e)};}
     compare(normalize(got),expected,id+'.WASM');
     if(!input.probe&&'expected' in expected){
      assert.throws(()=>wasm.calculate(lines[i],2),e=>e==='cancelled',id+'.stop');
      interrupted++;
     }
    }
    passed++;
   }catch(e){
    rejected.push(String(e).slice(0,360));
   }
  }
 }
 const entry={name,passed,errors,total:inputs.length,wasm:!!wasm,interrupted,late:delivered.length,counts,sha256:digest.digest('hex')};
 console.log(JSON.stringify(entry));
 summary.push(entry);
 if(rejected.length){
  console.error(rejected.length,'differences',rejected.slice(0,10));
  process.exitCode=1;
 }
}
if(!modules.length&&process.env.OFICINA_F5_REPORT){
 assert.ok(wasm&&!process.exitCode);
 const {writeFileSync}=await import('node:fs');
 const tested=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 execFileSync('git',['diff','--exit-code','HEAD','--','native','cam-core','tests/parity/f5']);
 const report={base,tested,summary,artifacts:evidence('f5-worker-01')};
 writeFileSync(process.env.OFICINA_F5_REPORT,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
