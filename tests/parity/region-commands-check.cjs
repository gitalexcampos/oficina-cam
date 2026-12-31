// Frame and control comparison for the unmodified full viewport at 18/1000.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join,dirname,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const pair=require('./viewport-pair.cjs');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const hash=x=>createHash('sha256').update(x).digest('hex');
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-fields'));
assert.match(dir.slice(dirname(dir).length+1),/^run-\d+$/);
const get=name=>fs.readFileSync(join(dir,name));
const put=(name,bytes)=>fs.writeFileSync(join(dir,name),bytes,{flag:'wx'});
const source=name=>fs.readFileSync(join('artifacts/131/region-commands/reference',name));
const raw=source('report.json');
assert.equal(hash(raw),'5030c2f1f04682d69a75273f71ef9bbc99117b9caf3df378bdbe08f69c35286c');
const ref=JSON.parse(raw);
const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
assert.equal(ref.script,script('region-commands'));
assert.equal(ref.producer,script('assembly-reference'));
assert.equal(ref.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.equal(ref.browser,'159.0.4402.78');
assert.deepEqual(ref.runs.map(r=>r.mode),['classic','landscape','portrait']);
const floats=file=>Array.from(new Float64Array(Uint8Array.from(get(file)).buffer));
const rows=[];
const inspect=process.argv.includes('--diagnose');
function readback(bytes,r,s,original){
 const [x,y,w,h]=s.rect.map(Math.round);
 const png=PNG.sync.read(bytes);
 assert.deepEqual([png.width,png.height],original?[r.width,r.height]:[r.width-x,h]);
 const target=new PNG({width:w,height:h});
 PNG.bitblt(png,target,original?x:0,original?y:0,w,h,0,0);
 return PNG.sync.write(target);
}
for(const r of ref.runs){
 assert.ok(r.passed&&!r.errors.length&&r.op==='parallel');
 assert.deepEqual(r.states.map(s=>s.state),['whole','toggle','restore','top','side','iso','fit']);
 for(const s of r.states){
  const main=source(s.shot.file);
  assert.equal(hash(main),s.shot.hash);
  const refShot=inspect?null:readback(main,r,s,true);
  // workspace/dimensions.rs draws the group relative to the first physical
  // scanline. The other boxes use the CSS origin of the viewport.
  const fy=s.rect[1]-Math.floor(s.rect[1]);
  const boxes=s.boxes.flatMap((v,i)=>{
   if(!v)return [-1,-1,-1,-1];
   const [x,y,w,h]=v;
   return [x,y+(i===1?fy:0),w,h];
  });
  const focus=['sim-region','touch-size','viewport-dimensions','showlimits','iso','topview','sideview','fit'].indexOf(s.focus);
  assert.ok(focus>=0,'untracked focus '+s.focus);
  const expected=[focus,+s.limits,...boxes,+(focus===0),0,s.time,s.revision,s.volume,
   ...s.position,...s.view.slice(3),...s.samples.flat()];
  for(const route of ['windows','gpu','gl','absent']){
   const name=route+'-'+r.mode+'-parallel-'+s.state;
   if(inspect&&!fs.existsSync(join(dir,name+'.png')))continue;
   const m=floats(name+'.metrics');
   assert.equal(m.length,63);
   const actual=[...floats(name+'.controls'),m[24],m[27],...m.slice(28,31),...m.slice(38,41),...m.slice(42)];
   assert.equal(actual.length,expected.length);
   const delta=expected.flatMap((x,i)=>actual[i]===x?[]:[[i,actual[i],x]]);
   const heights=route==='windows'?hash(get(name+'.heights')):get(name+'.digest').toString();
   if(heights!==s.heights)delta.push(['stock']);
   if(delta.length)console.log(name,delta.length,delta.slice(0,3));
   const pixels=inspect?{}:pair({ref:()=>refShot,get:file=>readback(get(file),r,s,false),PNG,hash,put},
    'Comandos',name,{file:s.shot.file,hash:hash(refShot)});
   rows.push({name,...pixels,actual,delta,heights});
  }
 }
}
console.log('commands',rows.length,'mismatch',rows.filter(r=>r.delta.length).length);
if(!inspect){
 assert.equal(rows.length,84);
 put('commands.json',JSON.stringify({sha:ref.sha,rows},null,2)+'\n');
 assert.ok(rows.every(r=>!r.delta.length),'controls or simulation mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
}
