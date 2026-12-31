// After region-live-check.cjs --measure (OFICINA_LIVE_RESUME), set
// OFICINA_RESUME_PREVIOUS and OFICINA_REGION_FIELDS to separate run folders.
// --probe reads only OFICINA_REGION_FIELDS and writes nothing.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {dirname,join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const resume=require('./region-resume-ui.cjs');
const probe=process.argv.includes('--probe');
const root=resolve('artifacts/131/region-live');
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
const prior=probe?dir:resolve(process.env.OFICINA_RESUME_PREVIOUS);
if(!probe)assert.notEqual(dir,prior);
const folders=probe?[dir]:[prior,dir];
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=(folder,name)=>fs.readFileSync(join(folder,name));
const ref=resolve('artifacts/131/region-resume/reference');
const raw=read(ref,'report.json');
assert.equal(hash(raw),'5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
const report=JSON.parse(raw);
assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
const runs=folders.map(folder=>{
 assert.equal(dirname(folder),root);
 assert.match(folder.slice(root.length+1),/^run-\d+$/);
 assert.ok(fs.lstatSync(folder).isDirectory());
 const data=JSON.parse(read(folder,'comparison.json'));
 assert.deepEqual([data.sha,data.browser,data.resume],[report.sha,report.browser,report.script]);
 assert.equal(data.rows.length,24);
 assert.ok(data.rows.every(t=>!t.delta.length));
 return new Map(data.rows.map(row=>[row.key,row]));
});
function unchanged(name){
 if(!probe)assert.ok(read(prior,name).equals(read(dir,name)),name+' changed');
}
function crop(image,x,y,width,height){
 const out=new PNG({width,height});
 PNG.bitblt(image,out,x,y,width,height,0,0);
 return out;
}
// CSS padding + border = 8px each side, line height 16px. Round outward
// only to include pixels intersecting the fractional text box at DPR 1.
function line([x,y,w,h],bg,fg){
 const cy=y+h/2;
 return {l:Math.floor(x+8),r:Math.ceil(x+w-8),t:cy-8,b:cy+8,split:Math.round(x)+19,cy,bg,fg};
}
const inside=(x,y,q)=>x>=q.l&&x<q.r&&y>=q.t&&y<q.b;
const offset=(p,x,y)=>4*(y*p.width+x);
function ink(p,q,left,right){
 let sum=0,moment=0,strong=0;
 // Flat button colours. Normalised green contrast estimates ink mass,
 // not physical alpha. These inner 14 rows reproduce the run-11 measure.
 for(let y=q.cy-7;y<q.cy+7;y++)for(let x=left;x<right;x++){
  const value=(p.data[offset(p,x,y)+1]-q.bg)/(q.fg-q.bg);
  sum+=value;
  moment+=value*(y+.5-q.cy);
  if(value>.8)strong++;
 }
 assert.ok(sum>0);
 return {sum,cy:moment/sum,strong};
}
function stats(p,main,q){
 let different=0,error=0;
 for(let y=q.t;y<q.b;y++)for(let x=q.l;x<q.r;x++){
  const i=offset(p,x,y),j=offset(main,x,y);
  if(p.data.readUInt32BE(i)!==main.data.readUInt32BE(j))different++;
  for(let c=0;c<4;c++)error+=Math.abs(p.data[i+c]-main.data[j+c]);
 }
 return {different,error,icon:ink(p,q,q.l,q.split),text:ink(p,q,q.split,q.r)};
}
function changes(a,b,lines){
 let changed=0,outside=0;
 // Full candidate frames, including the inspector, button borders and focus.
 for(let i=0;i<a.data.length;i+=4){
  if(a.data.readUInt32BE(i)===b.data.readUInt32BE(i))continue;
  changed++;
  if(!lines.some(q=>inside(i/4%a.width,Math.floor(i/4/a.width),q)))outside++;
 }
 return {changed,outside};
}
const rows=[];
for(const r of report.runs){
 assert.ok(r.passed&&!r.errors.length);
 assert.deepEqual(r.states.map(s=>s.state),['stop','second-stop']);
 for(const ext of ['input','ticks','feeds'])unchanged(r.mode+'.'+ext);
 for(const route of ['native','web','gl','absent']){
  unchanged(r.mode+'.'+route+'.resume');
  for(const folder of folders)resume.verify(r,route,name=>read(folder,name),
   (label,a,b)=>assert.deepEqual(a,b,label));
 }
 for(const s of r.states){
  assert.ok(s.paused&&!s.playing&&s.hit.collision&&s.texts[4]==='▶ Continuar simulação');
  const [x,y,w,h]=s.rect.map(Math.round);
  const shot=read(ref,s.shot.file);
  assert.equal(hash(shot),s.shot.hash);
  const main=crop(PNG.sync.read(shot),x,y,w,h);
  const source=hash(PNG.sync.write(main));
  const labels={play:line(s.playBox,207,45),reset:line(s.timeline[3],69,234)};
  for(const route of ['native','web','gl','absent']){
   const key=r.mode+'-'+s.state+'.'+route;
   const material=key+(route==='native'?'.bin':'.sha256');
   unchanged(key+'.txt');
   unchanged(material);
   const images=folders.map((folder,i)=>{
    const row=runs[i].get(key);
    assert.equal(row.source,source);
    const bytes=read(folder,material);
    assert.equal(route==='native'?hash(bytes):bytes.toString(),s.heights);
    const values=read(folder,key+'.txt').toString().split(/\r?\n/)[0].split(' ').map(Number);
    assert.deepEqual(values.map(v=>v===0?0:v),row.values);
    assert.deepEqual(values.slice(12,16),s.timeline[3]);
    const image=PNG.sync.read(read(folder,key+'.png'));
    assert.deepEqual([image.width,image.height],[r.width-x,h]);
    assert.equal(hash(PNG.sync.write(crop(image,0,0,w,h))),row.candidate);
    return image;
   });
   const row={key,sceneDifferent:runs.map(run=>run.get(key).different)};
   if(!probe)Object.assign(row,changes(images[0],images[1],Object.values(labels)));
   for(const [id,q] of Object.entries(labels)){
    const [reference,before,after]=[main,...images].map(p=>stats(p,main,q));
    row[id]={reference,before,after};
   }
   rows.push(row);
  }
 }
}
assert.equal(rows.length,24);
if(probe){
 console.log('Read-only frames:',rows.length,JSON.stringify(rows[0]));
 return;
}
const metrics={
 sceneDifferent:'Exact RGBA differences vs main over the whole viewport, before and after.',
 outside:'Changed RGBA pixels between candidates outside the two 16px text lines, including inspector.',
 error:'Sum of absolute RGBA errors vs main over the entire label. different counts unequal RGBA pixels.',
 ink:'sum is normalised green contrast. cy is its vertical centre relative to button centre; strong counts >80%. Icon/text split at x+19. Diagnostic only.'
};
const result={sha:report.sha,reference:hash(raw),runs:folders.map(f=>f.slice(root.length+1)),metrics,rows};
fs.writeFileSync(join(dir,'resume-ink.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('Frames:',rows.length,'changed outside labels:',rows.reduce((n,r)=>n+r.outside,0));
for(const row of rows){
 assert.equal(row.outside,0,row.key);
 assert.ok(row.changed>0,row.key+' unchanged');
 for(const name of ['play','reset']){
  const {before,after}=row[name];
  assert.ok(after.error<before.error,row.key+' '+name+' RGBA did not improve');
 }
}
