// Full picker area, including overlays, before and after view commands.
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
const root=resolve('artifacts/131/region-origin-view/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'c185636b6df9c9094074e7907e472bf913cd837b43008585ea386712dfa3735e');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-view'),ref.script);
assert.equal(script('assembly-reference'),ref.producer);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const rows=[];
const browser=process.argv.includes('--web-samples');
const probe=process.argv.includes('--probe');
const only=process.env.OFICINA_ONLY;
if(only)assert.ok(ref.runs.some(r=>r.mode===only));
const keys=['iso','topview','sideview','fit'];
const routes={classic:'web',landscape:'gl',portrait:'absent'};
const input=ref.runs.filter(r=>!only||r.mode===only);
for(const r of input){
 const mode=r.mode;
 const route=browser?routes[mode]:'native';
 const base=mode+'-views.'+route;
 assert.ok(r.passed&&!r.errors.length);
 const heights=browser?get(base+'.sha256').toString():hash(get(base+'.bin'));
 const lines=get(base+'.txt').toString().trim().split(/\r?\n/);
 assert.equal(lines.length,12);
 assert.equal(lines.length,r.states.length);
 let fields=0;
 for(const [i,a] of r.states.entries()){
  const [state,...words]=lines[i].split(/\s+/);
  assert.equal(state,a.state);
  assert.ok(a.paused&&!a.acknowledged&&!a.playing&&a.active&&a.open&&a.speed===1);
  assert.ok(Object.values(a.identity).every(Boolean));
  assert.equal(heights,a.heights);
  const values=words.map(Number);
  const expected=[...keys.flatMap(key=>a.boxes[key]),...a.view,keys.indexOf(a.focus)+1,
   +a.ring,a.project.cameraDelta,a.project.revision,a.publication.version,+(a.focus==='pick-zero'),+a.picking];
  if(a.picking)for(const h of a.handles)expected.push(...(h.box??[-1,-1,-1,-1]));
  assert.equal(values.length,expected.length);
  for(const [j,value] of values.entries()){
   // JS JSON encodes signed zero as 0. All other doubles are compared as is.
   assert.equal(value===0?0:value,expected[j],mode+' '+state+' field '+j);
  }
  fields+=values.length;
  const row={mode,route,state,heights,values};
  if(a.shot&&!probe){
   const original=fs.readFileSync(join(root,a.shot.file));
   assert.equal(hash(original),a.shot.hash);
   const [x,y,w]=a.screen;
   const h=a.group[3];
   const crop=(buf,left)=>{
    const src=PNG.sync.read(buf);
    assert.deepEqual([src.width,src.height],left?[r.width,r.height]:[r.width-Math.round(x),Math.round(h)]);
    const dst=new PNG({width:Math.round(w),height:Math.round(h)});
    PNG.bitblt(src,dst,left?Math.round(x):0,left?Math.round(y):0,dst.width,dst.height,0,0);
    return PNG.sync.write(dst);
   };
   const left=crop(original,true);
   const name=mode+'-views-'+state+'.'+route;
   row.shot=pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},'Vistas',name,{file:a.shot.file,hash:hash(left)});
  }
  rows.push(row);
 }
 console.log(mode,route,fields,'measurements, stock',heights.slice(0,12),rows.filter(v=>v.mode===mode&&v.shot).map(v=>v.shot.different));
}
if(!probe){
 const shots=rows.filter(r=>r.shot);
 assert.equal(shots.length,4*input.length);
 put('origin-views'+(browser?'-web':'')+(only?'-'+only:'')+'.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(r=>r.shot.different===0),'different pixels');
}
