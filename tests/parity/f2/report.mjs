// @ts-check
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {hash} from './meter.mjs';
import fixtures from '../preview-fixture.cjs';
const root='artifacts/131/';
const num=n=>Math.round(n*1000)/1000;
const median=values=>{
 const sorted=values.toSorted((a,b)=>a-b);
 return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;
};
function stats(groups){
 const values=groups.flat().sort((a,b)=>a-b);
 assert.ok(groups.every(row=>row.length>0) && values.every(n=>Number.isFinite(n)&&n>=0));
 const centers=groups.map(median);
 return [values.length,num(median(values)),num(values[Math.ceil(.95*values.length)-1]),num(values.at(-1)),
  num(Math.min(...centers)),num(Math.max(...centers))];
}
function memory(batches){
 const stable=batches.filter(b=>!b.changed);
 for(const b of batches){
  assert.ok(b.processes>0 && b.cpuMs>=0 && b.beforeMiB>0 && b.afterMiB>0);
 }
 return [stable.length,stable.length?num(median(stable.map(b=>b.cpuMs))):null,
  num(median(batches.map(b=>b.beforeMiB))),num(median(batches.map(b=>b.afterMiB)))];
}
function samples(rows,n){
 assert.ok(rows.every(row=>row.samples.length===n));
 return rows.map(row=>row.samples);
}

export function report(run,safety){
 const seals={};
 const read=(dir,name)=>{
  const data=readFileSync(join(root,dir,name));
  seals[dir+'/'+name]=hash(data);
  return data.toString('utf8');
 };
 const json=file=>JSON.parse(read(run,file+'.json'));
 const meta=json('meta');
 assert.equal(meta.probe,false);
 assert.equal(meta.pairs,4);
 assert.equal(meta.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 const input=json('inputs');
 const expected=JSON.parse(readFileSync(new URL('controls.json',import.meta.url),'utf8'));
 assert.deepEqual(meta.proofs,expected);
 assert.deepEqual(input.map(row=>row.proof),expected);
 for(const test of input){
  assert.equal(hash(JSON.stringify(test.input)),test.proof.sha256.input);
  const {model,p}=test.input;
  assert.deepEqual(model,input[0].input.model);
  assert.deepEqual(p.areaCavities,input[0].input.p.areaCavities);
  assert.deepEqual([p.diameter,p.depth,p.step,p.meshTolerance,p.resolution],[4,2,1.5,.2,.2]);
 }
 for(const [file,key] of [['scene_web_bg.wasm','wasm'],['scene_web.js','glue']]){
  assert.equal(hash(readFileSync(join(root,run,file))),meta[key]);
 }
 const archived=join(root,run,'f2-host.exe');
 const exe=existsSync(archived)?archived:'native/ui/target/debug/f2-host.exe';
 assert.equal(hash(readFileSync(exe)),meta.native);
 assert.equal(hash(readFileSync('portable-output/Oficina-CAM.html')),meta.bundle);
 const {line,oracle}=fixtures.command('classic','draft',meta.sha);
 assert.equal(hash(oracle),meta.preview);
 for(const [i,key] of ['draft-fragments','preview-model','preview-paths'].entries()){
  const layer=readFileSync(root+'gpu-command/classic-'+key+'.in');
  assert.equal(hash(layer),meta.layers[i]);
  if(i!==1)assert.ok(layer.subarray(-line.length).equals(line));
 }
 const pairs=Array.from({length:meta.pairs},(_,i)=>json('pair-'+i));
 const timing={},resources={},paired={};
 const scalar=(rows,key)=>stats(rows.map(v=>[v[key]]));
 for(const key of ['legacy','engagement','auto']){
  const ui=pairs.map(row=>row[key].ui);
  assert.ok(ui.every(u=>u.trusted));
  for(const stage of ['dispatch','worker','delivery'])timing[key+'.click.'+stage]=scalar(ui,stage);
  resources[key+'.click']=memory(ui);
  for(const host of ['node','edge']){
   const name=key+'.'+host;
   const rows=pairs.map(row=>row[key][host]);
   const data=samples(rows,7);
   for(const phase of ['calculate','elapsed']){
    timing[name+'.'+phase+'.cold']=stats(data.map(r=>[r[0][phase]]));
    timing[name+'.'+phase+'.warm']=stats(data.map(r=>r.slice(1).map(d=>d[phase])));
   }
   resources[name]=memory(rows);
  }
 }
 for(const host of ['windows','wasm','fallback']){
  const rows=pairs.map(r=>r[host]);
  assert.ok(rows.every(r=>r.backend===rows[0].backend));
  const prefix={windows:/^(Vulkan|Dx12)\//,wasm:/^BrowserWebGpu\//,fallback:/^Gl\//};
  assert.match(rows[0].backend,prefix[host]);
  for(const [key,n] of Object.entries({cold:1,warm:200,first:1,frames:24})){
   const groups=rows.map(row=>row[key]);
   timing[host+'.'+key]=stats(samples(groups,n));
   resources[host+'.'+key]=memory(groups);
  }
  if(host==='fallback')continue;
  const label=host+'JS';
  const groups=pairs.map(row=>row[label]);
  const control=samples(groups,201);
  resources[label]=memory(groups);
  timing[label+'.cold']=stats(control.map(r=>r.slice(0,1)));
  timing[label+'.warm']=stats(control.map(r=>r.slice(1)));
  paired[host]=rows.map((v,i)=>num(median(v.warm.samples)-median(control[i].slice(1))));
 }
 const rotary=pairs.map(r=>r.rotary);
 const {initial,poses,nc,angle,count,backend}=rotary[0];
 assert.deepEqual(poses,[[0,36],[90,28],[180,36],[270,28]]);
 assert.deepEqual([angle,count,backend],[0,161,'canvas2d']);
 assert.equal(nc,'04879967e0e981488e43fb7fbe0310e081f3e8e23b09e1ad363e6e34ed326c42');
 for(const row of rotary){
  assert.deepEqual([row.initial,row.poses,row.nc,row.angle,row.count,row.backend],[initial,poses,nc,angle,count,backend]);
  assert.equal(row.move.length,24);
  assert.equal(row.still.length,24);
 }
 timing['rotary.first']=scalar(rotary,'first');
 for(const mode of ['move','still']){
  for(const k of ['submit','readback','total','interval']){
   const offset=k==='interval'?1:0;
   timing['rotary.'+mode+'.'+k]=stats(rotary.map(r=>r[mode].slice(offset).map(f=>f[k])));
  }
 }
 resources.rotary=memory(rotary);
 const checks={};
 for(const key of ['direct','safety']){
  const text=read(safety,key+'.txt');
  for(const status of ['fail','cancelled','skipped','todo'])assert.ok(text.includes(status+' 0'));
  checks[key]=Number(text.match(/ℹ pass (\d+)/u)?.[1]);
  assert.ok(checks[key]>0);
 }
 assert.match(read(safety,'navigation.txt'),/PASS manual navigation, action guards, keyboard cancellation, late result/);
 assert.match(read(safety,'renderer.txt'),/PASS: offline WebGL2/);
 const [square]=JSON.parse(read(safety,'square.txt'));
 const viewport=read(safety,'viewport.txt').trim().split(/\r?\n/).map(v=>JSON.parse(v));
 assert.equal(square.name,'square');
 assert.equal(square.adaptive.strategy,'engagement');
 assert.deepEqual([square.contour.strategy,square.contour.segments,square.adaptive.segments],['contour',1555,2296]);
 assert.ok(square.adaptive.peak<=square.adaptive.target+square.angleStep);
 assert.equal(square.adaptive.projectedOverPercent,0);
 for(const v of [square.contour,square.adaptive])assert.equal(v.rapidRemovedMm3,0);
 assert.deepEqual(viewport.map(v=>v.id),['face','3d']);
 assert.ok(viewport.every(v=>v.n===24&&v.backend==='webgl'&&v.query==='?motionDetail=0'&&v.removed>0));
 assert.deepEqual(viewport.map(v=>[v.segments,v.index]),[[631,82],[40000,1]]);
 for(const [i,v] of viewport.entries()){
  assert.ok(Math.abs(v.removed-[40,23.073367729489277][i])<1e-9);
  assert.ok(Math.abs(v.time-[129.62,6.62][i])<1e-9);
 }
 return {meta,seals,timing,resources,paired,rotary:{initial,poses,nc,angle,count,backend},
  backends:['windows','wasm','fallback'].map(k=>pairs[0][k].backend),
  checks,square,viewport};
}
