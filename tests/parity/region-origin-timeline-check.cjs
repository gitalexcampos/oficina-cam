// Full picker area, including overlays, before and after Reset and End.
// Never align pixels or subtract a difference already seen in an earlier cut.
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
const root=resolve('artifacts/131/region-origin-timeline-touch/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'472799abc74d487f29aa9e37d9a8ddd040d4a3920f571d2f2c1d816d52b58dba');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-timeline'),ref.script);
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
for(const r of input){
 const mode=r.mode,route=browser?routes[mode]:'native';
 assert.ok(r.passed&&!r.errors.length);
 assert.deepEqual(r.keyboardRoute,['sim-speed','sim-timeline-reset','sim-progress']);
 const [, ...steps]=r.states;
 assert.deepEqual(steps.map(a=>a.state),['pick','reset','progress-focus','again',...r.hasTouch?['covered']:[]]);
 let fields=0;
 for(const a of steps){
  const state=a.state,name=mode+'-picker-'+state+'.'+route;
  const [line,text]=get(name+'.txt').toString().replaceAll('\r','').split('\n');
  const values=line.split(' ').map(Number);
  const focus={BODY:[0,0],'pick-zero':[0,0],'sim-reset':[3,5],'sim-progress':[4,6]}[a.focus];
  const expected=[...a.timeline.flat(),focus[0],a.revision,a.volume,a.time,a.progress,+!!a.contactBox,
   a.index,...a.position,...a.view,...a.size,+a.paused,+a.playing,
   a.hit?.fraction??-1,a.hit?.gap??-1,focus[1],+a.ring,a.project[0],a.project[3],+a.picking];
  assert.ok(a.picking&&a.active&&a.open&&!a.acknowledged&&a.identity.every(Boolean));
  assert.equal(expected.length,63);
  assert.equal(values.length,expected.length);
  for(const [j,v] of values.entries()){
   assert.equal(v===0?0:v,expected[j],mode+' '+state+' field '+j+' '+v+' != '+expected[j]);
  }
  const words=text.split('\t').slice(0,9);
  assert.deepEqual(words,[...a.texts.slice(0,5),a.alertTitle,a.alertHit,a.texts[5],a.contact],mode+' '+state+' labels');
  const stem=state==='progress-focus'?mode+'-picker-reset.'+route:name;
  const heights=browser?get(stem+'.sha256').toString():hash(get(stem+'.bin'));
  assert.equal(heights,a.heights);
  fields+=values.length;
  const row={mode,route,state,heights,values,words};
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
   row.shot=pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},'Linha-zero',name,{file:a.shot.file,hash:hash(left)});
  }
  rows.push(row);
 }
 console.log(mode,route,fields,'measurements, reset and repeat stop',rows.filter(v=>v.mode===mode&&v.shot).map(v=>v.shot.different));
}
if(!probe){
 const shots=rows.filter(r=>r.shot);
 assert.equal(shots.length,2*input.length);
 put('origin-timeline'+(browser?'-web':'')+(only?'-'+only:'')+'.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(r=>r.shot.different===0),'different pixels');
}
