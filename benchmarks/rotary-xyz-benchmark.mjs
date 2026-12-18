// Run from the feature worktree with node benchmarks/rotary-xyz-benchmark.mjs ../main
// Keep each sample in a fresh Node process so the GC and peak RSS are independent.
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const baseline=process.argv[2];
if(!baseline)throw Error('Provide the path to the baseline checkout.');
const cases=[resolve(baseline),process.cwd()];
const samples=[[],[]],hashes=new Set();
const runs=Number(process.argv[3]??9);
assert(Number.isInteger(runs)&&runs>0);
for(let i=0;i<runs;i++){
 for(const side of [i%2,1-i%2]){
  const output=execFileSync(process.execPath,['--input-type=module','-'], {
   cwd:cases[side],input:source(),encoding:'utf8'
  }).trim().split(/\r?\n/);
  const row=JSON.parse(output.at(-1));
  hashes.add(row.sha256);
  samples[side].push(row);
 }
}
for(const [i,series] of samples.entries()){
 const summary=key=>{
  const values=series.map(r=>r[key]).sort((a,b)=>a-b);
  return {median:values[Math.floor(values.length/2)],range:[values[0],values.at(-1)]};
 };
 console.log(cases[i],{runs,ms:summary('ms'),peakMiB:summary('peakMiB'),points:series[0].points,sha256:series[0].sha256});
}
assert.equal(hashes.size,1,'3-axis toolpaths changed');

// Surface of a twisted lobe with two closed ends, 31,040 triangles.
function source(){return `
import {existsSync} from 'node:fs';
const {normalize,rotateModel,generate}=await import(existsSync('src/cam/engine.js')?'./src/cam/engine.js':'./dist/engine.js');
import {createHash} from 'node:crypto';
const verts=[], n=96, sides=160, L=100, v=(i,j)=>{
 const a=j*2*Math.PI/sides;
 const radius=17+1.25*Math.sin(i/n*4*Math.PI)+1.1*Math.cos(3*a+i/n*2)+.55*Math.cos(5*a);
 return [L*i/n,radius*Math.cos(a),radius*Math.sin(a)];
};
for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
 const a=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
 verts.push([...a,...c,...b],[...a,...d,...c]);
}
for(let j=0;j<sides;j++)verts.push([0,0,0,...v(0,j+1),...v(0,j)],[L,0,0,...v(n,j),...v(n,j+1)]);
const model=normalize(verts);verts.length=0;
const p={operation:'parallel',tool:'ball',diameter:4,flute:45,step:.75,resolution:.5,
 feed:800,plunge:150,rpm:12000,safe:10,depth:1,allowance:0,marginX:0,marginY:0,top:0,
 direction:'x',areaMode:'stock',meshMode:'adaptive',meshTolerance:.05};
const t0=performance.now(),m=rotateModel(model,[0,0,0]),t1=performance.now(),r=generate(m,{...p},()=>{});
const ms=Math.round(t1-t0)+Math.round(performance.now()-t1);
const peakMiB=Math.round(process.resourceUsage().maxRSS/1024);
console.log(JSON.stringify({ms,peakMiB,points:r.paths.reduce((s,p)=>s+p.length,0),
 sha256:createHash('sha256').update(JSON.stringify([r.paths])).digest('hex')}));
`;
}
