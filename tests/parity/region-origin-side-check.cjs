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
const root=resolve('artifacts/131/region-origin-side/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'e5d9639faf2a61ada5efcaf41829fd15ee244b2d022c52efdd01d83b63619f74');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-side'),ref.script);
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
const presets=fs.readFileSync(resolve('artifacts/131/region-origin-view/reference/report.json'));
assert.equal(hash(presets),'c185636b6df9c9094074e7907e472bf913cd837b43008585ea386712dfa3735e');
for(const r of input){
 const mode=r.mode,route=browser?routes[mode]:'native';
 const name=mode+'-side.'+route;
 const a=r.states.find(s=>s.state==='side'),end=r.states.at(-1);
 assert.ok(r.passed&&!r.errors.length&&a.picking&&a.paused&&!a.acknowledged);
 assert.ok(!end.hasSimulation&&!end.hasResult&&!end.picking);
 const heights=browser?get(name+'.sha256').toString():hash(get(name+'.bin'));
 assert.equal(heights,a.stock.heights);
 const values=get(name+'.txt').toString().trim().split(/\s+/).map(Number);
 const boxes=JSON.parse(presets).runs.find(x=>x.mode===mode).states.find(x=>x.state==='side').boxes;
 const indexes=a.handles.map(h=>h.id);
 const hits=a.handles.map(h=>{
  assert.equal(h.exactHit.winner,h.roundedHit.winner);
  return indexes.indexOf(h.roundedHit.winner);
 });
 const at=r.selection.actual.point.map((v,i)=>Math.round(v-a.screen[i]));
 const expected=[...keys.flatMap(key=>boxes[key]),...a.view,keys.indexOf(a.focus)+1,
  +a.ring,a.form.cameraEdits,a.form.revision,a.form.version,+(a.focus==='pick-zero'),+a.picking,
  ...a.handles.flatMap(h=>h.box),...hits,...at,...end.origin.xyz];
 assert.equal(expected.length,124);
 assert.equal(values.length,expected.length);
 for(const [i,n] of values.entries())assert.equal(n===0?0:n,expected[i],mode+' field '+i+' '+n+' vs '+expected[i]);
 const row={mode,route,heights,values,chosen:r.selection.resolved};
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
   row.shot=pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},'Lateral',name,{file:a.shot.file,hash:hash(left)});
  }
 rows.push(row);
 console.log(mode,route,values.length,'fields',row.chosen,end.origin.xyz,'pixels different',row.shot?.different);
}
if(!probe){
 const shots=rows.filter(r=>r.shot);
 assert.equal(shots.length,input.length);
 put('origin-side'+(browser?'-web':'')+(only?'-'+only:'')+'.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(r=>r.shot.different===0),'different pixels');
}
