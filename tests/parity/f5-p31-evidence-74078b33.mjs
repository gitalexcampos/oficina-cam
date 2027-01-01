// @ts-check
// Read-only cross-check of this capture. No package imports, planner, new paths or product acceptance.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const dir='docs/migracao-rust/inventario/fe9df17/';
const pkg='artifacts/131/P31-EVIDENCIAS-74078b33/';
const frozen='artifacts/131/p31-reference-9c409485/reference.json';
const index=dir+'p24-p31-c64a2453/P31-TESTEMUNHAS-9c409485.json';
const digest=value=>createHash('sha256').update(value).digest('hex');
const hash=value=>digest(JSON.stringify(value));
const raw=file=>readFileSync(file,'utf8');
const read=file=>JSON.parse(raw(file));
const manifest=raw(pkg+'HASHES.sha256');
assert.equal(digest(manifest),'7287cfd1932bd0272b3adf6895e967986a8bb33921094fca40c9210157b6d623');
const checked=new Set();
for(const line of manifest.trimEnd().split(/\r?\n/)){
 const match=/^([a-f0-9]{64}) \*\.\/([\w+./-]+)$/.exec(line);
 assert(match&&!match[2].includes('..'));
 assert.equal(digest(readFileSync(pkg+match[2])),match[1]);
 checked.add(match[2]);
}
assert.equal(checked.size,38);
assert.equal(digest(raw(index)),'c7ff489c87485907e23996e1f937994ee4da5ebde98032644577005d5b1ac241');
const data=read(index);
assert.equal(digest(raw(frozen)),data.frozenHash);
const refs=read(frozen);
const panels=read(dir+'F5-PAINEIS-DADOS.json').pending;
const queries=read(dir+'F5-CONSULTAS-DADOS.json').rough;
const tags=queries.map(row=>row.id.slice('surface-rough-'.length));
assert.equal(new Set(tags).size,12);
assert.equal(tags.length,12);
assert.deepEqual(refs.map(r=>r.id),queries.map(r=>r.id));
assert.deepEqual(data.cases.map(r=>r.id),queries.map(r=>r.id));
const record=(type,tag)=>{
 const file='registros/'+type+'-'+tag+'.json';
 assert(checked.has(file));
 return read(pkg+file);
};
const int=Number.isSafeInteger;
const micro=z=>Math.round(Number(z.toFixed(3))*1000);
const unit=1n<<72n;
function scale(mm){
 const x=mm*Number(unit);
 assert(Number.isInteger(x));
 return BigInt(x)*1000n;
}

// The stock tests use only previously recorded, rounded work coordinates.
// Transform back by the transpose of the signed permutation, keeping the Z datum separate.
function positions(paths,{position,axes}){
 assert.deepEqual(axes[2],[0,0,1]);
 for(const a of axes)assert.deepEqual(a.map(Math.abs).sort(),[0,0,1]);
 assert.equal(axes[0][0]*axes[1][1]-axes[0][1]*axes[1][0],1);
 return paths.map(row=>row.map(q=>{
  const g=axes.map(a=>micro(a.reduce((s,v,k)=>s+v*(q[k]-position[k]),0)));
  return [0,1,2].map(i=>axes.reduce((s,a,k)=>s+BigInt(a[i])*BigInt(g[k]),0n));
 }));
}

// An uncut point under the flat tip gives an upper bound, independent of both clearance grids.
// Cross-feed +500 µm and move 250 µm inwards along the new row. Check every earlier row,
// the full nominal block, the flat tip disk and the actual Z. The point is never used to plan.
function topWitness(r,nc,i,entry,retract){
 const {p,model}=r.input.request;
 const {position}=r.expected.origin;
 assert.equal(p.tool,'flat');
 assert.equal(p.diameter,2);
 assert.equal(entry,retract);
 assert.equal(retract,544);
 for(const z of r.pathRetractHeights.slice(0,i))assert(micro(z-position[2])>=retract);
 const start=nc[i][0];
 const across=r.id.startsWith('surface-rough-x')?0:1;
 const along=1-across;
 const point=start.slice(0,2);
 point[across]+=500n;
 point[along]+=nc[i].at(-1)[along]>start[along]?250n:-250n;
 for(const [k,m] of [p.marginX,p.marginY].entries()){
  const x=point[k]*unit+scale(position[k]);
  assert(-scale(m)<x&&x<scale(model.size[k])+scale(m));
 }
 assert(point.reduce((d,x,k)=>d+(x-start[k])**2n,0n)<1000n**2n);
 for(const row of nc.slice(0,i))assert(row.every(q=>point[across]-q[across]>1000n));
 const z=BigInt(retract)*unit+scale(position[2])-scale(p.top);
 assert(500699n*unit<1000n*z&&1000n*z<500701n*unit);
 return [i,...point.map(Number),retract];
}

function structure(tokens,i,nc){
 assert(tokens.length>0&&tokens.every(int));
 let open=1;
 let k=0;
 while(open){
  assert(k<tokens.length);
  const kind=tokens[k++];
  if(kind===-1)open++;
  else{
   open--;
   if(kind===-2)continue;
   assert(kind>=0&&kind<i);
   const segment=tokens[k++];
   const t=tokens[k++];
   assert(segment>=0&&segment+1<nc[kind].length&&t>=0&&t<=4096);
  }
 }
 assert.equal(k,tokens.length);
}

function normalsAndCoverage(e,nc){
 const segments=nc.flat().length-nc.length;
 assert.equal(e.trechos,segments);
 assert.equal(e.faces,6);
 assert.equal(e.ligacoes,nc.length-1);
 assert.equal(e.cut.length,6*segments);
 assert.equal(e.link.length,6*e.ligacoes);
 assert.equal(e.cover.length,segments);
 for(const a of [...e.cut,...e.link]){
  assert(a.length===3&&a.every(v=>int(v)&&Math.abs(v)<=2**40)&&a[2]>0);
 }
 for(const intervals of e.cover){
  let prev=0;
  for(const row of intervals){
   const [end,face,u,v,x,y]=row;
   assert(row.length===6&&row.every(int));
   assert(prev<end&&end<=16384&&face>=-1&&face<6);
   assert(Math.min(u,v,x,y)>=0&&Math.max(u+v,x+y)<=2**30);
   prev=end;
  }
  assert.equal(prev,16384);
 }
}

const factors=raw(pkg+'evidencias/fatores.log').trim().split(/\r?\n/).slice(2).map(row=>JSON.parse(row));
const stats={cut:0,link:0,cover:0,heights:0,crossings:0,descents:0,cell:0,rectangle:0,flatTop:0};
const cases=[];
const limits=[];
const pairs=new Map();
for(const [j,tag] of tags.entries()){
 const e=record('separacao',tag);
 const b=record('bruto',tag);
 const r=refs[j];
 const h=data.cases[j];
 const {id,input,expected,pathEntryHeights,pathRetractHeights}=r;
 const {paths,origin}=expected;
 const {model,p}=input.request;
 assert.equal(id,'surface-rough-'+tag);
 assert.equal(e.id,id);
 assert.equal(b.id,id);
 assert.equal(b.folgaNm,500000);
 assert.equal(p.top,expected.limits.stockTop);
 assert.equal(expected.limits.assumesClearedAbove,false);
 assert(!p.holderDiameter&&!p.shankDiameter);
 assert.equal(model.triangles.length,6);
 const z=v=>micro(v-origin.position[2]);
 const heights=pathEntryHeights.map((a,i)=>[a,pathRetractHeights[i],z(a),z(pathRetractHeights[i])]);
 assert.equal(heights.length,paths.length);
 assert.deepEqual(h.heightRows,heights);
 assert.equal(h.fallback,0);
 assert.equal(h.heights,hash(heights));
 assert.equal(hash(paths),queries[j].paths);
 assert.equal(hash({id,input,expected}),panels.find(x=>x.id===id).sha256);
 assert.deepEqual(e.vinculo,{pedido:hash({id,input,expected}),caminhos:hash(paths),alturas:h.heights,faces:hash(model.triangles)});
 const nc=positions(paths,origin);
 normalsAndCoverage(e,nc);
 assert.equal(b.ligacoes.length,nc.length-1);
 const points=[];
 let descents=0;
 for(const [k,row] of b.ligacoes.entries()){
  const [i,x,y]=row;
  assert(row.length===3&&i===k+1);
  structure(x,i,nc);
  structure(y,i,nc);
  const [,,a,t]=heights[i];
  assert(int(a)&&int(t)&&a<=t);
  if(a<t)descents++;
  if(!h.lowCrossings.includes(i))points.push(topWitness(r,nc,i,a,t));
 }
 assert.equal(descents,h.descents);
 assert.deepEqual(b.limites.map(x=>x.i),h.replayHigher.map(x=>x[0]));
 for(const [k,l] of b.limites.entries()){
  const [i,de,dt]=h.replayHigher[k];
  const matches=factors.filter(x=>x.id===tag&&x.i===i);
  assert.equal(matches.length,1);
  const f=matches[0];
  assert.deepEqual(f.B,[de,dt]);
  if(f.eixoUnico){
   assert.deepEqual(f.soRetangulo,[0,0]);
   assert.deepEqual(f.soCelula,[de,dt]);
   stats.cell++;
  }else{
   assert(f.soRetangulo[1]>0&&f.soCelula[1]<0&&dt>0);
   stats.rectangle++;
  }
  for(const [clear,tokens] of [l.travessia,l.descida]){
   assert(int(clear)&&clear>=500);
   structure(tokens,i,nc);
   limits.push(clear);
  }
 }
 stats.cut+=e.cut.length;
 stats.link+=e.link.length;
 stats.cover+=e.cover.flat().length;
 stats.heights+=heights.length;
 stats.crossings+=b.ligacoes.length;
 stats.descents+=descents;
 stats.flatTop+=points.length;
 const group=tag[0]+tag.slice(2);
 const key=hash([paths,heights,model.triangles,e.cut,e.link,e.cover,b.ligacoes,b.limites]);
 if(pairs.has(group))assert.equal(key,pairs.get(group));
 else pairs.set(group,key);
 cases.push({id,key,points});
}
assert.equal(factors.length,36);
assert.equal(limits.length,72);
assert.equal(Math.min(...limits),517);
assert.equal(new Set(pairs.values()).size,6);
assert.deepEqual(stats,{cut:36828,link:5256,cover:6668,heights:888,crossings:876,descents:84,cell:30,rectangle:6,flatTop:66});
const report={entry:'74078b33f5dceb9fa9cda77f547a62c0d0d8f91e',manifest:digest(manifest),stats,minLimitUm:Math.min(...limits),cases};
console.log(JSON.stringify(report,null,1));
