// @ts-check
// P31. Only the two shapes supported by the existing public SweepReader.
// Prove the scalar subproblem separately from the unavailable row certificates.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {generate} from '../../src/cam/engine.js';
import {createSurfaceOracle} from '../../src/cam/3d/surface-resolution.js';
import {measure} from './f5-reference/capture.mjs';
import {cases} from './f5/surface.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='0aaae41ec33ca6760a078a2a080f5483628bceb3';
const file='docs/migracao-rust/inventario/fe9df17/F5-VARREDURAS-DADOS.json';
const data=name=>JSON.parse(readFileSync(file.replace('VARREDURAS',name),'utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const hash=value=>digest(JSON.stringify(value));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const exe='native/ui/target/debug/examples/sweep_evidence.exe';
const web=resolve('artifacts/131/sweep-evidence-01/sweep_evidence_web.js');
const wasm=resolve('artifacts/131/sweep-evidence-01/sweep_evidence_web_bg.wasm');
const record=process.argv[2]==='--record';
const inspect=process.argv[2]==='--inspect';
const previous=record||inspect?null:data('VARREDURAS');
const tested=previous?.tested??git('rev-parse','HEAD');
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/fixtures','tests/helpers','tests/auto');
 git('diff','--quiet',entry,'--','native/project/src','cam-core','native/src','native/ui/src','tests/parity/f5-reference',
  'tests/parity/f5','native/project/Cargo.lock',file.replace('VARREDURAS','CONSULTAS'),file.replace('VARREDURAS','PAINEIS'));
 if(!inspect){
  const paths=['tests/parity/f5-sweep-evidence.mjs','native/project/Cargo.toml',
   'native/project/examples/sweep_evidence.rs','native/project/examples/sweep_evidence_web.rs'];
  git('diff','--quiet',tested,'--',...paths);
  assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
 }
}
guard();
const api=await import(pathToFileURL(web).href);
api.initSync({module:readFileSync(wasm)});
const source=cases();
const pending=data('PAINEIS').pending;
const recorded=data('CONSULTAS').rough;
const rows=[];
for(const prior of recorded){
 const {id,kind}=prior;
 const request=source.find(row=>row.id===id).input;
 const {model}=request;
 const facets=model.triangles.map(t=>[t.slice(0,3),t.slice(3,6),t.slice(6)]);
 assert.equal(facets.length,6);
 const [radius,,,,,base,guard]=prior.tool;
 function compare(segments,expected){
  const raw=JSON.stringify({facets,kind,radius,base,guard,segments});
  const native=execFileSync(exe,{input:raw+'\n',encoding:'utf8'});
  assert.deepEqual(JSON.parse(native),expected,id+' Windows');
  assert.deepEqual(JSON.parse(api.inspect(raw)),expected,id+' WASM');
 }
 if(kind===2){
  compare([],null);
  rows.push({id,kind,excluded:true});
  continue;
 }
 const p={...request.p,meshMode:'adaptive',pathControl:'continuous'};
 const input={probe:'editor',request,number:3,id:6};
 const {calls,result}=measure(false,()=>generate(structuredClone(model),structuredClone(p)));
 const {paths,origin,limits}=result;
 const expected={paths,origin,limits};
 assert.equal(hash({id,input,expected}),pending.find(r=>r.id===id).sha256,id);
 assert.equal(hash(paths),prior.paths);
 const start=calls.filter(c=>c.name==='parallel_start').map(c=>c.input);
 assert.deepEqual(start,[[6,kind,...prior.tool]]);
 const hits=calls.filter(c=>c.name==='parallel_query'&&c.input[6]===2);
 const segments=hits.map(({input:q})=>[q.slice(0,3),q.slice(3,6)]);
 assert.equal(segments.length,prior.counts.sweeps);
 const js=measure(true,()=>createSurfaceOracle(model,p)).result;
 const lifts=segments.map(([a,b])=>js.violation(a,b,true));
 assert(lifts.every(Number.isFinite));
 compare(segments,lifts);
 rows.push({id,kind,queries:segments.length,positive:lifts.filter(v=>v>0).length,input:hash(segments),values:hash(lifts)});
}
assert.equal(rows.length,12);
assert.equal(rows.filter(row=>row.excluded).length,4);
const total=rows.reduce((s,row)=>s+(row.queries??0),0);
const positive=rows.reduce((s,row)=>s+(row.positive??0),0);
const artifacts={windows:digest(readFileSync(exe)),web:digest(readFileSync(web)),wasm:digest(readFileSync(wasm))};
const report={base,entry,tested,artifacts,total,positive,rows};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else if(previous)assert.deepEqual(report,previous);
console.log({tested,total,positive,excluded:4});
