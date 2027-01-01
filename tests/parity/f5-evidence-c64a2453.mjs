// @ts-check
// Audit records and replay the existing refusal only. This is not a CAM certificate.
// Never import, build or execute anything from the third-party package.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {simulationMotionSegments} from '../../src/simulation/simulation.js';
import {resolveProfileGeometry} from '../../src/cam/2d/profile-2d.js';
import {cases as profiles} from './f5/profile-extra.mjs';
import {cases as surface} from './f5/surface.mjs';

const inventory='docs/migracao-rust/inventario/fe9df17/';
const received=inventory+'p24-p31-c64a2453/recebido/';
const read=name=>readFileSync(name,'utf8');
const data=name=>JSON.parse(read(inventory+name+'-DADOS.json'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=read(received+'HASHES.sha256');
assert.equal(digest(manifest),'e56a1372337780ed612be35984e7a77d362dfa3c11c4371f7c552fa2440e39b3');
const entries=new Map();
for(const line of manifest.trimEnd().split('\n')){
 const m=/^([a-f0-9]{64}) \*\.\/([a-zA-Z0-9+._/-]+)$/.exec(line);
 assert(m&&!entries.has(m[2]));
 entries.set(m[2],m[1]);
}
assert.equal(entries.size,84);
const records=JSON.parse(read(received+'registros.json'));
assert.equal(Object.keys(records).length,39);
for(const [name,value] of Object.entries(records))assert.equal(digest(value),entries.get(name),name);
for(const name of ['README.md','P24-2A.md','P24-2B.md','P31.md'])assert.equal(digest(read(received+name)),entries.get(name),name);
const log=name=>records['evidencias/'+name+'.log'].trimEnd().split(/\r?\n/);

function directed(){
 const lines=log('p24-negativos');
 const counts=lines.slice(0,lines.findIndex(line=>line.startsWith('ablacao '))).map(line=>{
  const m=/((?: \d+)+)$/.exec(line);
  assert(m);
  return m[1].trim().split(' ').map(Number);
 });
 assert.match(lines[0],/^original /);
 const originals=counts.shift();
 assert.deepEqual(originals,[0,0,0,0,0,0]);
 const negatives=counts.flat();
 assert.equal(negatives.length,209);
 assert(negatives.every(n=>n>0));
 assert.match(lines.at(-1),/dirigidos 215 /);
 return {originals:originals.length,rejections:negatives.length};
}

const a=['multiple','single','steep','directed','continuous','tabs'];
const b=['boundary','diagonal-above','oblique-above','y-axis'];
const controls=['separate','above'];
const unit=2n**72n;
const exact=x=>{
 const scaled=x*Number(unit);
 assert(Number.isInteger(scaled));
 return BigInt(scaled);
};
const distance2=(p,q)=>(exact(p[0])-exact(q[0]))**2n+(exact(p[1])-exact(q[1]))**2n;
const planned=[];
const groups=data('F5-PREPARACAO').profile;
const rows=profiles();
assert.equal(digest(JSON.stringify(rows)),groups.sha256);

// Count vertices, including repeated visits. Do not round differences to microns before testing the raw cap.
function rawExcess(g,targets){
 const radius=5004n*unit;
 // Bound the observed difference to <10^-14 mm, for reporting only.
 const magnify=10n**11n;
 let over=0;
 for(const [i,path] of g.paths.entries()){
  const {center}=targets[Number(i>=g.paths.length/2)];
  for(const point of path){
   const squared=distance2(point,center)*1000000n;
   if(squared>radius**2n)over++;
   assert(squared*magnify**2n<(radius*magnify+unit)**2n);
  }
 }
 return over;
}

const p24=[];
const corridor={};
for(const name of [...a,...controls,...b]){
 const id='profile-extra-'+name;
 const item=rows.find(r=>r.id===id);
 assert(item?.expected,id);
 const {input,expected:g}=item;
 const {p}=input;
 const targets=resolveProfileGeometry(input.model,p).profiles.map(profile=>profile.circle);
 assert.equal(targets.length,2);
 assert.equal(p.diameter,2);
 assert.equal(p.allowance,0);
 for(const [i,t] of targets.entries()){
  assert.equal(t.radius,4);
  assert.deepEqual(t.center,g.profile2d.targetCircles[i].center);
  assert.equal(t.radius,g.profile2d.targetCircles[i].radius);
 }
 if(!controls.includes(name)){
  const base=groups.pending.find(r=>r.id===id);
  assert.equal(base.sha256,digest(JSON.stringify(item)));
  assert.equal(base.actual,'unsupported planar context');
  planned.push({id,probe:{probe:'editor',request:input,number:3},error:base.actual});
 }
 if(b.includes(name)){
  // Two radii of 4 mm and a 2 mm cutter. The test is necessary only, before quantization.
  const left=distance2(targets[0].center,targets[1].center)*10000n**2n;
  const right=(100045n*unit)**2n;
  corridor[name]=left<right?'below':left===right?'equal':'above';
 }
 const moves=Array.from(simulationMotionSegments({...g,p},3000));
 const tally=['rapid','plunge'].map(kind=>moves.filter(m=>m.kind===kind).length);
 const parts=[...tally,moves.length-tally[0]-tally[1]];
 const row=log('p24-seis').find(line=>line.startsWith(name+' '));
 assert(row.includes('movimentos '+moves.length+' (rapidos/mergulhos/avancos '+parts.join('/')+') iguais ao simulador: true'),name);
 const trace=moves.map(m=>[m.kind,m.a,m.b,m.feed,m.pathIndex]);
 const over=a.includes(name)?rawExcess(g,targets):null;
 const points=g.paths.reduce((n,row)=>n+row.length,0);
 p24.push({name,moves:moves.length,over,points,reference:digest(JSON.stringify(trace))});
}
assert.deepEqual(corridor,{boundary:'above','diagonal-above':'above','oblique-above':'below','y-axis':'above'});
const total=list=>list.reduce((n,r)=>n+r.moves,0);
const six=p24.filter(r=>a.includes(r.name));
assert.equal(total(six),7066);
assert.equal(six.reduce((n,r)=>n+r.points,0),7064);
assert.deepEqual(six.map(r=>r.over),[416,312,227,416,540,416]);
assert.equal(total(p24),14692);

// Machin's identity. Bound each rounded term and the alternating remainder, independently of the package.
function piFloor(bits){
 const scale=1n<<160n;
 function atan(d){
  let sum=0n;
  let power=d;
  for(let i=0n;i<48n;i++){
   const term=scale/(power*(2n*i+1n));
   sum+=i%2n?-term:term;
   power*=d*d;
  }
  assert(power>scale);
  return sum;
 }
 const center=16n*atan(5n)-4n*atan(239n);
 const error=20n*(48n+1n);
 const shift=160n-bits;
 assert.equal((center-error)>>shift,(center+error)>>shift);
 return (center-error)>>shift;
}
assert.equal(piFloor(60n),3622009729038561421n);
const pi90=piFloor(90n);
const reported=3889103337537244438117614092n;
const delta=reported-pi90;
// Even at 4 degrees the change in sine exceeds the declared half width.
// The two angles are below pi/3, hence cos > 1/2 along the intervening arc.
assert((delta-1n)*4n>2n*180n*(1n<<40n));
assert(reported<4n*(1n<<90n));
assert(pi90>3n*(1n<<90n));
const angleErrorLower=(delta-1n)*exact(4.18)/(180n*unit);
assert(angleErrorLower*10n**11n>8n*(1n<<90n));

const rough=data('F5-PAINEIS').pending.filter(r=>r.id.startsWith('surface-rough-'));
const requests=surface();
let links=0;
let cones=0;
for(const r of rough){
 const tag=r.id.slice('surface-rough-'.length);
 const request=requests.find(v=>v.id===r.id).input;
 assert.equal(request.p.meshMode,'fixed');
 if(request.p.tool==='tapered-ball'){
  assert.equal(request.p.taperAngle,4.18);
  cones++;
 }
 const match=log('p31-doze').filter(line=>line.startsWith(tag+' '));
 assert.equal(match.length,1);
 assert.match(match[0],/percursos = JS true .*codigo ligacoes reais 0 .*WASM igual true/);
 const key=tag.replace('tapered-ball','tap');
 const sample=log('p31-bruto-'+key);
 assert.equal(sample.length,1);
 assert(sample[0].startsWith(tag+' '));
 assert(sample[0].includes('ligacoes '+(r.paths-1)+' menor folga amostrada'));
 links+=r.paths-1;
 assert.equal(r.error,'UNSUPPORTED_OPERATION');
 planned.push({id:r.id,probe:{probe:'editor',request,number:3,id:6},error:r.error});
}
assert.equal(cones,4);
assert.equal(links,876);
assert.equal(planned.length,22);
assert.equal(new Set(planned.map(r=>r.id)).size,22);
const counts=JSON.parse(log('p31-doze').at(-1).split(' testemunhas')[0]);
assert.equal(counts.percursos,rough.reduce((s,r)=>s+r.paths,0));
assert.equal(counts.pontos,rough.reduce((s,r)=>s+r.points,0));
assert.equal(counts.ligacoes,links);
assert.equal(counts.paresLigacao,links*6);
const wall=JSON.parse(log('p31-tangencia')[0]);
assert.equal(wall.configuracoes,252);
assert.equal(wall.regraAntigaAceitaComViolacao,18);
assert.equal(wall.regraNovaAceitaComViolacao,0);

function windows(){
 const exe='artifacts/131/p24-diagnostic-01/machining.exe';
 assert.equal(digest(readFileSync(exe)),'55e4f0ebcea3ba545e1562fc7b0090e153539f5f443c336be3ced50f0d25aa89');
 const input=planned.map(v=>JSON.stringify(v.probe)).join('\n')+'\n';
 const out=execFileSync(exe,{input,encoding:'utf8',windowsHide:true}).trimEnd().split(/\r?\n/);
 assert.equal(out.length,planned.length);
 for(const [i,{id,error}] of planned.entries())assert.deepEqual(JSON.parse(out[i]),{error},id);
 return {refused:out.length,sha256:digest(out.join('\n'))};
}
const result={directed:directed(),moves2A:total(six),moves12:total(p24),points2A:7064,rawOver:six.map(r=>r.over),
 traceDigest:digest(JSON.stringify(six)),corridor,links,cones,pi90:String(pi90),excessUnits:String(delta),
 windows:process.argv.includes('--windows')?windows():null};
console.log(JSON.stringify(result));
