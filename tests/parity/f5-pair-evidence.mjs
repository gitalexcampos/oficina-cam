// @ts-check
// Test only. Two independent questions about the archived DXF pair fixtures.
// No result from this script is consumed by the editor, worker or planner.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {planarCutRadius} from '../../src/tools/cutter.js';
import {cases} from './f5/profile-extra.mjs';

const base='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const entry='0aaae41ec33ca6760a078a2a080f5483628bceb3';
const file='docs/migracao-rust/inventario/fe9df17/F5-TESTEMUNHAS-DADOS.json';
const data=name=>JSON.parse(readFileSync(file.replace('TESTEMUNHAS',name),'utf8'));
const digest=value=>createHash('sha256').update(value).digest('hex');
const hash=value=>digest(JSON.stringify(value));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const exe='native/ui/target/debug/examples/pair_evidence.exe';
const web=resolve('artifacts/131/pair-evidence-01/pair_evidence_web.js');
const wasm=resolve('artifacts/131/pair-evidence-01/pair_evidence_web_bg.wasm');
const record=process.argv[2]==='--record';
const inspect=process.argv[2]==='--inspect';
const previous=record||inspect?null:data('TESTEMUNHAS');
const tested=previous?.tested??git('rev-parse','HEAD');
function guard(){
 git('merge-base','--is-ancestor',entry,tested);
 git('merge-base','--is-ancestor',tested,'HEAD');
 git('diff','--quiet',base,'--','src','tests/fixtures','tests/helpers','tests/auto');
 git('diff','--quiet',entry,'--','native/project/src','cam-core','native/src','native/ui/src',
  'tests/parity/f5','native/project/Cargo.lock',file.replace('TESTEMUNHAS','PARES'),file.replace('TESTEMUNHAS','PREPARACAO'));
 if(!inspect){
  const paths=['tests/parity/f5-pair-evidence.mjs','native/project/Cargo.toml',
   'native/project/examples/pair_evidence.rs','native/project/examples/pair_evidence_web.rs'];
  git('diff','--quiet',tested,'--',...paths);
  assert.equal(git('ls-files','--others','--exclude-standard','--',...paths),'');
 }
}
guard();
const api=await import(pathToFileURL(web).href);
api.initSync({module:readFileSync(wasm)});
const inconclusive={kind:'inconclusive'};
for(const raw of ['null','[]','[[[],[]],[[],[]]]']){
 assert.deepEqual(JSON.parse(api.inspect(raw)),inconclusive);
 assert.deepEqual(JSON.parse(execFileSync(exe,{input:raw+'\n',encoding:'utf8'})),inconclusive);
}
const src=readFileSync('src/cam/2d/profile-2d.js','utf8').replaceAll('\r\n','\n');
const start=src.indexOf('function profileCirclePoints(');
const end=src.indexOf('\n\n',start);
assert(start>0&&end>start);
const sample=runInNewContext('('+src.slice(start,end)+')');
const scale=1n<<52n;
const threshold=BigInt(1.0015*2**52);
function fixed([x,y]){
 for(const v of [x,y])assert(v>=1&&v<=64);
 return [BigInt(x*2**52),BigInt(y*2**52)];
}
function square(x,y){
 return x*x+y*y;
}
function verify(proof,[samples,loops]){
 const {owner,edge,kind}=proof;
 const neighbor=loops[1-owner].map(fixed);
 const [x,y]=fixed(samples[owner][edge]);
 if(kind==='inside'){
  for(const [i,[u,v]] of neighbor.slice(1).entries()){
   const [a,b]=neighbor[i];
   assert((u-a)*(y-b)>(v-b)*(x-a));
  }
  return;
 }
 assert.equal(kind,'pair');
 const [a,b]=fixed(samples[owner][edge+Number(proof.mid)]);
 const [u,v]=neighbor[proof.vertex];
 const d=square(x+a-2n*u,y+b-2n*v);
 assert(d<4n*threshold**2n);
 assert(d*2000n**2n<(2n*2003n*scale)**2n);
}

// Exact squared distance to a finite output chord in units of 2^-52 mm.
// Store numerator and denominator without evaluating a rounded projection.
function squaredDistance([x,y],[a,b],[c,d]){
 const u=c-a;
 const v=d-b;
 const len=square(u,v);
 const t=(x-a)*u+(y-b)*v;
 if(t<=0n)return [square(x-a,y-b),1n];
 if(t>=len)return [square(x-c,y-d),1n];
 return [((x-a)*v-(y-b)*u)**2n,len];
}

function ideal(plan,profiles){
 assert.equal(plan.pathArcs.flat().length,0);
 const centers=profiles.map(p=>fixed(p.circle.center));
 assert(profiles.every(p=>p.circle.radius===4));
 let least=null;
 let chords=0;
 for(const [path,row] of plan.paths.entries()){
  const points=row.map(fixed);
  // On this fixture exactly one source contains the entire row in this
  // annulus. Assigning just the first point would mislabel boundary.
  const owners=centers.map(([x,y])=>points.every(([a,b])=>{
   const q=square(a-x,b-y)*1000n**2n;
   return q>=(5003n*scale)**2n&&q<=(5005n*scale)**2n;
  }));
  assert.equal(owners.filter(Boolean).length,1);
  const owner=owners.indexOf(true);
  for(const [i,point] of points.slice(1).entries()){
   const [n,d]=squaredDistance(centers[1-owner],points[i],point);
   if(!least||n*least.d<least.n*d)least={n,d,path,edge:i,owner};
   chords++;
  }
 }
 assert(least);
 const {n,d,path,edge,owner}=least;
 assert(n>d*(5n*scale)**2n);
 const sign=x=>x<0n?-1:x>0n?1:0;
 const binary=sign(n-d*(4n*scale+threshold)**2n);
 const decimal=sign(n*2000n**2n-d*(10003n*scale)**2n);
 const gapMM=Math.sqrt(Number(n)/Number(d))/Number(scale)-4;
 return {path,edge,owner,chords,binary,decimal,gapMM};
}
const archive=data('PARES').observations;
const inputs=cases();
assert.equal(hash(inputs),data('PREPARACAO').profile.sha256);
const rows=archive.map(({id,sha256,reference})=>{
 const row=inputs.find(r=>r.id===id);
 assert.equal(hash(row),sha256);
 const {model,p}=row.input;
 assert.equal(p.silhouetteSide,'outside');
 assert.equal(p.diameter,2);
 const {profiles}=resolveProfileGeometry(model,p);
 assert.equal(profiles.length,2);
 const compensation=planarCutRadius(p,-3)+p.allowance+p.profileWidth;
 const samples=profiles.map(({circle:c})=>sample({center:c.center,radius:c.radius+(compensation+.004)}));
 const geometry=[samples,profiles.map(p=>p.loop)];
 const line=JSON.stringify(geometry);
 const proof=JSON.parse(execFileSync(exe,{input:line+'\n',encoding:'utf8'}));
 assert.deepEqual(JSON.parse(api.inspect(line)),proof,id);
 assert.equal(proof.kind==='inconclusive',reference==='accepted',id);
 if(reference==='refusal')verify(proof,geometry);
 return {id,reference,geometry:hash(geometry),proof,...(row.expected?{ideal:ideal(row.expected,profiles)}:{})};
});
const count=kind=>rows.filter(r=>r.proof.kind===kind).length;
const accepted=rows.filter(r=>r.ideal);
const below=accepted.filter(r=>r.ideal.binary<0).map(r=>r.id.slice(14));
assert.deepEqual([count('inside'),count('pair'),count('inconclusive')],[3,6,10]);
assert.deepEqual(below,['diagonal-above','oblique-above','y-axis']);
assert.deepEqual(accepted.filter(r=>r.ideal.decimal<0).map(r=>r.id.slice(14)),below);
assert.deepEqual(accepted.filter(r=>r.ideal.binary===0).map(r=>r.id),['profile-extra-boundary']);
assert.equal(accepted.find(r=>r.id==='profile-extra-boundary').ideal.decimal,1);
const chords=accepted.reduce((sum,r)=>sum+r.ideal.chords,0);
assert.equal(chords,12152-72);
const artifacts={windows:digest(readFileSync(exe)),web:digest(readFileSync(web)),wasm:digest(readFileSync(wasm))};
const report={base,entry,tested,artifacts,chords,below,rows};
guard();
if(record)writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
else if(previous)assert.deepEqual(report,previous);
console.log({tested,chords,below,inside:count('inside'),pair:count('pair'),inconclusive:count('inconclusive')});
