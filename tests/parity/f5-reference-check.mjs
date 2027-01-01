// @ts-check
// Differential reference checks for the 33 blocked inputs. The Rust probes
// receive only their original requests. No path crosses the process boundary.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pairs} from './f5-reference/pairs.mjs';
import {surfaces} from './f5-reference/surfaces.mjs';

const entry='52b11906808bb60448a2e6e4f4d87d6b2d118e20';
const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const dir='docs/migracao-rust/inventario/fe9df17/';
const file=dir+'F5-CONSULTAS-DADOS.json';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const read=name=>JSON.parse(readFileSync(dir+name+'-DADOS.json','utf8'));
const digest=data=>createHash('sha256').update(data).digest('hex');
const hash=value=>digest(JSON.stringify(value));
const record=process.argv[2]==='--record';
const inspect=process.argv[2]==='--inspect';
const previous=record||inspect?null:read('F5-CONSULTAS');
const tested=previous?.tested??git('rev-parse','HEAD');
const review=read('F5-REVISAO');
const exe='native/ui/target/debug/examples/machining.exe';
const web=resolve('artifacts/131/f5-review/machining_web.js');
const wasm=resolve('artifacts/131/f5-review/machining_web_bg.wasm');
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/auto','tests/helpers','tests/fixtures');
 git('diff','--quiet',entry,'--','native','cam-core','tests/parity/f5','tests/parity/profile-witness.mjs',
  ...['F5-REVISAO','F5-PARES','F5-PREPARACAO','F5-PAINEIS'].map(n=>dir+n+'-DADOS.json'));
 const paths=['tests/parity/f5-reference','tests/parity/f5-reference-check.mjs'];
 if(!inspect){
  git('diff','--quiet',tested,'--',...paths);
  assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
 }
 assert.equal(review.tested,'6c4481cdb851be69969f6cecc4239dfc09dd212c');
 git('diff','--quiet',review.tested,'--','native/project','native/src/cam','cam-core');
 assert.equal(digest(readFileSync(exe)),review.artifacts.windows);
 assert.equal(digest(readFileSync(web)),review.artifacts['machining_web.js']);
 assert.equal(digest(readFileSync(wasm)),review.artifacts['machining_web_bg.wasm']);
}
guard();
const api=await import(pathToFileURL(web).href);
api.initSync({module:readFileSync(wasm)});
let blocked=0;
function refusal(input,error){
 const raw=JSON.stringify(input);
 const answer=execFileSync(exe,{input:raw+'\n',encoding:'utf8'});
 assert.deepEqual(JSON.parse(answer),{error});
 assert.throws(()=>api.calculate(raw,0),value=>value===error);
 blocked++;
}

const profiles=pairs(read('F5-PREPARACAO').profile,read('F5-PARES'),hash,refusal);
const rows=surfaces(read('F5-PAINEIS').pending,hash,refusal);
const rough=rows.filter(row=>row.counts);
const adaptive=rows.filter(row=>row.levels);
assert.deepEqual([blocked,profiles.shapes,rough.length,adaptive.length],[33,13,12,2]);
assert.equal(adaptive.filter(row=>row.floor).length,1);
assert.notEqual(adaptive[0].paths,adaptive[1].paths);
for(const ball of rough.filter(row=>row.kind===1)){
 const cone=rough.find(row=>row.id===ball.id.replace(/ball$/,'tapered-ball'));
 assert.equal(cone.paths,ball.paths);
 assert.notEqual(cone.trace,ball.trace);
 assert(cone.counts.intervals>ball.counts.intervals);
}
const sum=key=>rough.reduce((n,row)=>n+row.counts[key],0);
const totals=Object.fromEntries(Object.keys(rough[0].counts).map(key=>[key,sum(key)]));
const report={base,entry,tested,rust:review.tested,blockedPerTarget:blocked,totals,rough,adaptive,profiles};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else if(previous)assert.deepEqual(report,previous);
console.log({tested,blockedPerTarget:blocked,totals,queries:profiles.queries,refused:profiles.refused});
