// Continue once, with the picker still owning the original simulation.
// Only the source linear motions and this run's rAF timestamps enter the UI.
'use strict';
const fs=require('node:fs');
const {join,dirname,resolve,basename}=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const pair=require('./viewport-pair.cjs');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(basename(dir),/^run-\d+$/);
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=resolve('artifacts/131/region-origin-resume/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'69cead8cef51b02132571445aa1e45750afc501b51c4187b41610567faf8b0c9');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-resume'),ref.script);
assert.equal(script('assembly-reference'),ref.producer);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const rows=[];
const browser=process.argv.includes('--web-samples');
const probe=process.argv.includes('--probe');
const only=process.env.OFICINA_ONLY;
if(only)assert.ok(ref.runs.some(r=>r.mode===only));
const routes={classic:'web',landscape:'gl',portrait:'absent'};
const input=ref.runs.filter(r=>!only||r.mode===only);
const prefix=fs.readFileSync(resolve('artifacts/131/region-resume/reference/report.json'));
assert.equal(hash(prefix),'5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
const prepare=process.argv.includes('--prepare');
for(const r of input){
 const mode=r.mode,route=browser?routes[mode]:'native';
 assert.ok(r.passed&&!r.errors.length&&r.secondPause&&r.trace.reason==='second-stop');
 const earlier=JSON.parse(prefix).runs.find(x=>x.mode===mode&&x.op===r.op);
 assert.ok(earlier.passed&&earlier.hasTouch===r.hasTouch);
 assert.deepEqual(r.motion.segments,earlier.setup.motion.slice(0,r.motion.segments.length));
 const [[feedfile,feeds]]=require('./region-resume-ui.cjs').inputs(earlier);
 const ticks=r.trace.ticks;
 assert.ok(ticks.length>=2&&ticks.every((v,i)=>Number.isFinite(v)&&v>(ticks[i-1]??0)));
 assert.ok(r.trace.frames.every(v=>v.requestedTarget<r.motion.segments.at(-1).end));
 for(const [key,data] of [[feedfile,feeds],[mode+'.ticks',ticks.join(' ')+'\n']]){
  if(prepare)put(key,data);
  else assert.equal(get(key).toString(),data);
 }
 if(prepare)continue;
 const stem=mode+'-continuation';
 const lines=get(stem+'.'+route+'.txt').toString().trimEnd().split(/\r?\n/);
 assert.ok(lines.length>=4&&lines.length<=ticks.length+2);
 const refRows=[r.states[0],r.trace.start,...r.trace.frames];
 const yielded=fs.existsSync(join(dir,stem+'.'+route+'.yield'));
 if(yielded){
  // Explicit worker-boundary test, never evidence of automatic scheduling.
  const proof=fs.readFileSync(resolve('artifacts/131/region-origin-rebuild/reference/report.json'));
  assert.equal(hash(proof),'1357b80e8bfca147aa0c70ab4680857b2204b05d1a195de14a19cfcc31246c36');
  const oracle=JSON.parse(proof);
  assert.equal(oracle.sha,sha);
  assert.equal(script('region-origin-rebuild'),oracle.script);
  assert.equal(script('assembly-reference'),oracle.producer);
  const run=oracle.runs.find(s=>s.mode===mode);
  assert.ok(run.passed&&!run.errors.length);
  assert.equal(lines.length,refRows.length);
  assert.equal(lines.length,5);
  for(const trial of run.rebuild.routes.slice(1)){
   assert.equal(trial.first.reached,false);
   assert.equal(trial.first.cursor.rebuilding,1);
   assert.equal(trial.target,refRows[3].target);
   assert.equal(trial.retained,trial.target);
   for(const k of ['time','position','revision','volume','heights','index','paused','hit']){
    assert.deepEqual(trial.first.state[k],refRows[3][k]);
    assert.deepEqual(trial.terminal.state[k],r.states.at(-1)[k]);
   }
  }
 }
 const diff=[];
 for(const [i,line] of lines.entries()){
  const last=i===lines.length-1;
  const name=stem+'-'+i+'.'+route;
  const [raw,...words]=line.split('\t');
  const values=raw.split(' ').map(Number).map(n=>n===0?0:n);
  assert.ok(values.length===36&&values.every(Number.isFinite)&&words.length===9);
  const heights=browser?get(name+'.sha256').toString():hash(get(name+'.bin'));
  const row={mode,route,i,values,words,heights,yielded};
  const expected=a=>[a.target,a.last,a.time,+a.playing,+a.paused,3,a.index,...a.position,
   a.revision,a.volume,a.progress,+a.hit.collision,a.hit.fraction,a.hit.gap,a.speed,...a.playBox,
   ...a.timeline,{'sim-play':5,'pick-zero':0}[a.focus],...a.view,a.project[0],a.project[3],+a.picking,+a.acknowledged];
  const labels=a=>[...a.texts.slice(0,5),a.alertTitle,a.alertHit,a.texts[5],a.contact];
  const published=refRows[i];
  const mismatch=expected(published).flatMap((n,j)=>values[j]===n?[]:[j]);
  const textDiff=labels(published).flatMap((s,j)=>words[j]===s?[]:[j]);
  if(mismatch.length||textDiff.length||heights!==published.heights){
   diff.push({i,mismatch,textDiff,heights:heights!==published.heights});
  }
  // Require the full settled state at both stops. The browser publishes
  // before ResizeObserver. Keep its raw mismatches for the strict gate.
  const a=last?r.states.at(-1):published;
  const wanted=expected(a);
  for(const [j,n] of wanted.entries()){
   if(i===1&&j>=17&&j<25)continue; // box transient is recorded above
   assert.equal(values[j],n,mode+' '+i+' field '+j+' '+values[j]+' vs '+n);
  }
  assert.deepEqual(words,labels(a));
  assert.equal(heights,a.heights);

  if(a.shot&&!probe){
   const original=fs.readFileSync(join(root,a.shot.file));
   assert.equal(hash(original),a.shot.hash);
   const [x,y,w]=a.rect;
   const h=a.group[3];
   const crop=(buf,left)=>{
    const src=PNG.sync.read(buf);
    assert.deepEqual([src.width,src.height],left?[r.width,r.height]:[r.width-Math.round(x),Math.round(h)]);
    const dst=new PNG({width:Math.round(w),height:Math.round(h)});
    PNG.bitblt(src,dst,left?Math.round(x):0,left?Math.round(y):0,dst.width,dst.height,0,0);
    return PNG.sync.write(dst);
   };
   const left=crop(original,true);
   row.shot=pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},yielded?'Espera-controlada':'Continuar-zero',name,{file:a.shot.file,hash:hash(left)});
  }
  rows.push(row);
 }
 if(lines.length!==refRows.length)diff.push({frames:lines.length,expected:refRows.length});
 console.log(mode,route,lines.length,'samples; both stops exact; published differences',JSON.stringify(diff),
  rows.filter(x=>x.mode===mode&&x.shot).map(x=>x.shot.different));
 rows.at(-1).publicationDifferences=diff;
}
if(!prepare&&!probe){
 const shots=rows.filter(r=>r.shot);
 assert.equal(shots.length,2*input.length);
 put('origin-resume'+(browser?'-web':'')+(only?'-'+only:'')+'.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure')){
  assert.ok(rows.every(r=>!r.yielded),'controlled yield is not automatic scheduling');
  assert.ok(rows.every(r=>!r.publicationDifferences?.length),'publication differs');
  assert.ok(shots.every(r=>r.shot.different===0),'different pixels');
 }
}
