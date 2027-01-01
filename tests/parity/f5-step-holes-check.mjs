// @ts-check
// Geometry only. Compare the unrounded JSON structure on both targets.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {cases} from './f5/step-holes.mjs';
import {cases as assembly} from './f5/assembly-cad.mjs';

const entry='fcdcfca83071087163b847e24915a9396f1f2fc6';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const file='docs/migracao-rust/inventario/fe9df17/F5-FUROS-STEP-DADOS.json';
const native='native/ui/target/debug/examples/step_holes.exe';
const web=resolve('artifacts/131/step-holes-01/step_holes_web.js');
const binary=resolve('artifacts/131/step-holes-01/step_holes_web_bg.wasm');
const digest=value=>createHash('sha256').update(value).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const record=process.argv[2]==='--record';
const inspect=process.argv[2]==='--inspect';
const previous=record||inspect?null:JSON.parse(readFileSync(file,'utf8'));
const tested=previous?.tested??git('rev-parse','HEAD');
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/fixtures','tests/auto','tests/helpers','package.json','package-lock.json');
 git('diff','--quiet',entry,'--','cam-core','native/src','native/project/src/drafts','native/project/src/machining/planar',
  'native/project/src/machining/surface','tests/parity/f5/assembly-cad.mjs','native/project/Cargo.lock');
 if(!inspect){
  const paths=['native/project','tests/parity/f5/step-holes.mjs','tests/parity/f5-step-holes-check.mjs'];
  git('diff','--quiet',tested,'--',...paths);
  assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
 }
}
guard();
const wasm=await import(pathToFileURL(web).href);
wasm.initSync({module:readFileSync(binary)});
const clean=value=>JSON.parse(JSON.stringify(value));
function compare(rows){
 const hash=createHash('sha256');
 for(let start=0;start<rows.length;start+=4){
  const batch=rows.slice(start,start+4);
  const lines=batch.map(row=>JSON.stringify(row.input));
  const request={input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024};
  const answer=execFileSync(native,[],request).trim().split(/\r?\n/);
  assert.equal(answer.length,lines.length);
  for(const [i,row] of batch.entries()){
   const expected=clean(row.expected);
   assert.deepEqual(clean(JSON.parse(answer[i])),expected,'Windows '+row.id);
   let value;
   try{
    value=JSON.parse(wasm.inspect(lines[i]));
   }catch(error){
    value={error};
   }
   assert.deepEqual(clean(value),expected,'WASM '+row.id);
   hash.update(JSON.stringify(row)+'\n');
  }
 }
 return {total:rows.length,sha256:hash.digest('hex')};
}
const {matched:inputs,legacy}=await cases();
const holes=compare(inputs);
// Separate origin defect. Never count this conservative refusal as parity.
const drilling=legacy.expected.profiles[0].drilling;
assert.deepEqual(drilling,{type:'through',entryZ:0,bottomZ:-8});
const blocked={profiles:[],faces:[],rows:[],suggestion:null};
const origin={id:legacy.id,drilling,request:digest(JSON.stringify(legacy.input)),port:blocked};
compare([{id:legacy.id,input:legacy.input,expected:blocked}]);
const profiles=inputs.flatMap(row=>row.expected.profiles??[]);
const summary={
 profiles:profiles.length,
 points:profiles.reduce((s,p)=>s+p.points.length,0),
 through:profiles.filter(p=>p.drilling.type==='through').length,
 blind:profiles.filter(p=>p.drilling.type==='blind').length,
 unknown:profiles.filter(p=>p.drilling.type===null).length,
 empty:inputs.filter(row=>row.expected.profiles?.length===0).length,
 heights:inputs.filter(row=>row.expected.suggestion?.type).length,
 refusedHeights:inputs.filter(row=>row.expected.suggestion?.error).length,
 invalid:inputs.filter(row=>row.expected.error&&row.expected.error!=='cancelled').length,
 cancelled:inputs.filter(row=>row.expected.error==='cancelled').length,
};
const controls=await assembly();
assert(controls.every(row=>row.input.probe==='instances'));
const regression=compare(controls);
assert.deepEqual([holes.total,summary.cancelled,regression.total],[35,4,50]);
const artifacts={windows:digest(readFileSync(native)),js:digest(readFileSync(web)),wasm:digest(readFileSync(binary))};
const report={base,entry,tested,holes,summary,regression,artifacts,origin,ids:inputs.map(row=>row.id)};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else if(previous)assert.deepEqual(report,previous);
console.log({tested,holes,summary,regression});
