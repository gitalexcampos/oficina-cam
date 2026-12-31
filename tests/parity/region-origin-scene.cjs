// Compare the real paused material and the picking overlay, not an entire window.
// The whole crop is reported (including missing controls) and never used to draw.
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
const root=resolve('artifacts/131/region-origin-handles/reference');
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,b)=>fs.writeFileSync(join(dir,name),b,{flag:'wx'});
const raw=fs.readFileSync(join(root,'report.json'));
assert.equal(hash(raw),'261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
const ref=JSON.parse(raw);
assert.equal(ref.sha,sha);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(script('region-origin-handles'),ref.script);
assert.equal(script('assembly-reference'),ref.producer);
execFileSync('git',['diff','--quiet',sha,'--','src','tests/auto'],{windowsHide:true});
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const rows=[];
const browser=process.argv.includes('--web-samples');
const whole=!process.argv.includes('--legacy-canvas');
const only=process.env.OFICINA_ONLY;
if(only)assert.ok(ref.runs.some(r=>r.mode===only));
const routes={classic:'web',landscape:'gl',portrait:'absent'};
const probe=process.argv.includes('--probe');
for(const r of ref.runs){
 const {mode}=r;
 if(only&&only!==mode)continue;
 assert.ok(r.passed&&!r.errors.length);
 const [stop,pick]=r.states;
 const route=browser?routes[mode]:'native';
 const name=mode+'-origin';
 const stem=browser?name+'.'+route:name;
 assert.ok(pick.picking&&pick.paused&&pick.same&&pick.speed===1&&!pick.acknowledged);
 const heights=browser?get(stem+'.sha256').toString():hash(get(name+'.bin'));
 assert.equal(heights,stop.heights);
 assert.equal(heights,pick.heights);
 // Shortest decimal f32 display round-trips via f32 rather than f64.
 const v=get(stem+'.txt').toString().trim().split(/\s+/).map(x=>Math.fround(Number(x)));
 const [x,y,w,h]=pick.rect;
 const hover=pick.handles.findIndex(b=>b.style.backgroundColor==='rgb(165, 221, 255)');
 const boxes=[stop.picker.box,pick.picker.box,pick.timeline[0],...pick.handles.map(b=>b.box)];
 if(whole){
  if(r.hasTouch)boxes.push(pick.touch,pick.summary.box,pick.finish.box);
  else{
   const [l,t,width,height]=pick.message.box;
   // Classic has a single line, 1 px border plus 7/10 px vertical/horizontal padding.
   boxes.push(pick.message.box,[l+11,t+8,width-22,height-16]);
  }
 }
 const expected=[w,h,hover,...boxes.flat()];
 assert.equal(v.length,expected.length);
 for(const [i,a] of v.entries())assert.equal(a,expected[i],mode+' field '+i+' actual '+a+' expected '+expected[i]);
 console.log(mode,'all',v.length,'values equal, heights',heights.slice(0,12));
 if(probe)continue;
 const shot=fs.readFileSync(join(root,pick.shot.file));
 assert.equal(hash(shot),pick.shot.hash);
 const crop=(bytes,left)=>{
  const img=PNG.sync.read(bytes);
  const dst=new PNG({width:Math.round(w),height:Math.round(whole?pick.group[3]:h)});
  if(left)assert.deepEqual([img.width,img.height],[r.width,r.height]);
  else assert.deepEqual([img.width,img.height],[r.width-(mode==='classic'?Math.round(x):0),Math.round(stop.rect[3])]);
  PNG.bitblt(img,dst,left?Math.round(x):0,left?Math.round(y):0,dst.width,dst.height,0,0);
  return PNG.sync.write(dst);
 };
 const original=crop(shot,true);
 const data=pair({ref:()=>original,get:n=>crop(get(n),false),put,hash,PNG},whole?'Origem-painel':'Origem',name+'.'+route,
    {file:pick.shot.file,hash:hash(original)});
 console.log(data.file,data.different,'different pixels');
 rows.push({...data,mode,route,heights,values:v});
}
if(!probe){
 assert.equal(rows.length,only?1:3);
 const output='origin-scene'+(browser&&whole?'-web':'')+(only?'-'+only:'')+'.json';
 put(output,JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>r.different===0),'different pixels');
}
