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
const root=resolve('artifacts/131/region-origin-cube/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'879f932acf76b7c8ef2ef128668604de8106c22ec6e5fdef42302404fda9b29f');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-cube'),ref.script);
assert.equal(script('assembly-reference'),ref.producer);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const browser=process.argv.includes('--web-samples');
const probe=process.argv.includes('--probe');
const only=process.env.OFICINA_ONLY;
const input=ref.runs.filter(r=>!only||r.mode===only);
assert.ok(input.length);
const prepare=process.argv.includes('--prepare');
const rows=[];
for(const r of input){
 const {mode}=r;
 const [stop,...steps]=r.states;
 assert.equal(stop.state,'stop');
 assert.ok(r.passed&&!r.errors.length&&stop.paused&&!stop.acknowledged);
 assert.deepEqual(steps.map(a=>a.state),['pick',...(r.hasTouch?['home-covered','right-covered']:[]),'upper','home','cancel']);
 if(prepare){
  // Recorded physical inputs only. No camera angles, hit outcome or material.
  const clicks=steps.map(a=>{
   const [x,y]=a.target.point;
   return [a.state,x-stop.rect[0],y-stop.rect[1]].join(' ');
  });
  put(mode+'.cube-clicks',clicks.join('\n')+'\n');
  continue;
 }
 const route=browser?({classic:'web',landscape:'gl',portrait:'absent'})[mode]:'native';
 const stem=mode+'-cube.'+route;
 const heights=browser?get(stem+'.sha256').toString():hash(get(stem+'.bin'));
 assert.equal(heights,stop.heights);
 const lines=get(stem+'.txt').toString().trim().split(/\r?\n/);
 assert.equal(lines.length,steps.length);
 for(const [i,a] of steps.entries()){
  const [state,...words]=lines[i].split(/\s+/);
  const values=words.map(Number);
  assert.equal(state,a.state);
  assert.equal(a.heights,heights);
  assert.ok(a.paused&&!a.acknowledged&&a.identity.every(Boolean));
  const f=a.focus.target;
  assert.ok(['upper','home','body','picker'].includes(f));
  const expected=[...a.cube,...a.home,f==='upper'?0:f==='home'?5:-1,+a.focus.ring,
    ...a.view,a.project.revision,a.project.cameraEdits,a.publication[0],+a.picking,+(f==='picker')];
  assert.equal(values.length,expected.length);
  for(const [j,v] of values.entries()){
   assert.equal(v===0?0:v,expected[j],mode+' '+state+' field '+j+' '+v+' != '+expected[j]);
  }
  const row={mode,route,state,values,heights};
  if(a.shot&&!probe){
   const png=fs.readFileSync(join(root,a.shot.file));
   assert.equal(hash(png),a.shot.hash);
   const [x,y,w]=a.rect;
   const h=a.group[3];
   const crop=(bytes,left)=>{
    const src=PNG.sync.read(bytes);
    assert.deepEqual([src.width,src.height],left?[r.width,r.height]:[r.width-Math.round(x),Math.round(h)]);
    const dst=new PNG({width:Math.round(w),height:Math.round(h)});
    PNG.bitblt(src,dst,left?Math.round(x):0,left?Math.round(y):0,dst.width,dst.height,0,0);
    return PNG.sync.write(dst);
   };
   const left=crop(png,true);
   const name=mode+'-cube-'+state+'.'+route;
   row.shot=pair({ref:()=>left,get:n=>crop(get(n),false),put,hash,PNG},'Cubo-zero',name,{file:a.shot.file,hash:hash(left)});
  }
  rows.push(row);
 }
 console.log(mode,route,steps.length*21,'values equal',heights.slice(0,12),rows.filter(v=>v.mode===mode&&v.shot).map(v=>v.shot.different));
}
if(!prepare&&!probe){
 const shots=rows.filter(r=>r.shot);
 assert.equal(shots.length,2*input.length);
 put('origin-cube'+(browser?'-web':'')+(only?'-'+only:'')+'.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(shots.every(r=>r.shot.different===0),'different pixels');
}
