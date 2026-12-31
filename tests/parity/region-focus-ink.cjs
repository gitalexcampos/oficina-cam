// DPR 1, four camera buttons. Diagnose solid ink separately from edge AA.
// Never omit corners, neighbours, text or the rest of the scene from RGBA.
'use strict';
const fs=require('node:fs');
const {dirname,join,resolve}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const dir=resolve(process.env.OFICINA_REGION_FIELDS);
assert.equal(dirname(dir),resolve('artifacts/131/region-live'));
assert.match(dir.slice(dirname(dir).length+1),/^run-\d+$/);
const ref=resolve('artifacts/131/region-focus/reference');
const read=(folder,file)=>fs.readFileSync(join(folder,file));
const hash=b=>createHash('sha256').update(b).digest('hex');
const raw=read(ref,'report.json');
assert.equal(hash(raw),'341060aae8d0c8b83ebc005fbe73743f84ec5ae1d9a24b35239f1ff86cceea00');
const report=JSON.parse(raw);
assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
assert.deepEqual(report.runs.map(r=>r.mode),['classic','landscape','portrait']);
const probe=process.argv.includes('--probe');
const ink=0x9bd3ffff; // RGBA, opaque
const pairs={'tab-top':'iso','tab-side':'top',back:'side',fit:'back'};
const rows=[];

function crop(bytes,r,s,main){
 const image=PNG.sync.read(bytes);
 const [x,y,width,height]=s.rect.map(Math.round);
 assert.deepEqual([image.width,image.height],main?[r.width,r.height]:[r.width-x,height]);
 const result=new PNG({width,height});
 PNG.bitblt(image,result,main?x:0,main?y:0,width,height,0,0);
 return result;
}
const pixel=(p,x,y)=>p.data.readUInt32BE(4*(y*p.width+x));
function rgba(a,b){
 let different=0;
 for(let i=0;i<a.data.length;i+=4)different+=Number(a.data.readUInt32BE(i)!==b.data.readUInt32BE(i));
 return different;
}
// Round the four absolute CSS edges separately, then translate to the crop.
function boxes(s){
 const [ox,oy]=s.rect;
 const x=v=>Math.round(ox+v)-Math.round(ox),y=v=>Math.round(oy+v)-Math.round(oy);
 return s.tools.map(({box:[l,t,w,h]})=>[x(l),y(t),x(l+w),y(t+h)]);
}
// Scan outward across each straight segment. Trim only the 3px CSS corner
// radius along the tangent. A 2px tablet gap can expose the neighbouring
// button under an outline: retain every observed pixel, even on that side.
function edges(image,[l,t,r,b]){
 const count=(n,at)=>[n,...[-1,0,1,2,3].map(d=>{
  let hits=0;
  for(let i=0;i<n;i++)hits+=Number(at(i,d)===ink);
  return hits;
 })];
 return [
  count(r-l-6,(i,d)=>pixel(image,l+3+i,t-1-d)),
  count(b-t-6,(i,d)=>pixel(image,r+d,t+3+i)),
  count(r-l-6,(i,d)=>pixel(image,l+3+i,b+d)),
  count(b-t-6,(i,d)=>pixel(image,l-1-d,t+3+i))
 ];
}
function toolbar(image,rects,active){
 const [x0,y0,,y1]=rects[0],x1=rects.at(-1)[2];
 const pixels=[],points=[];
 let outside=0;
 for(let y=y0-4;y<y1+4;y++)for(let x=x0-4;x<x1+4;x++){
  const color=pixel(image,x,y);
  pixels.push(color);
  if(color!==ink)continue;
  points.push([x,y]);
  if(!active||x<active[0]-3||x>=active[2]+3||y<active[1]-3||y>=active[3]+3)outside++;
 }
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const bounds=points.length?[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]:null;
 return {pixels,stats:{solid:points.length,bounds,outside,edges:rects.map(b=>edges(image,b))}};
}
function compare(main,next,previous){
 let different=0,missing=0,extra=0;
 const transition=previous?{main:0,candidate:0,disagree:0}:null;
 for(let i=0;i<main.length;i++){
  different+=Number(main[i]!==next[i]);
  missing+=Number(main[i]===ink&&next[i]!==ink);
  extra+=Number(main[i]!==ink&&next[i]===ink);
  if(transition){
   const a=main[i]!==previous.main[i],b=next[i]!==previous.next[i];
   transition.main+=Number(a);
   transition.candidate+=Number(b);
   transition.disagree+=Number(a!==b);
  }
 }
 return {different,missing,extra,transition};
}
for(const r of report.runs){
 assert.ok(r.passed&&!r.errors.length);
 const rects=boxes(r.states[0]);
 const last={};
 for(const s of r.states){
  assert.deepEqual(boxes(s),rects);
  const bytes=read(ref,s.shot.file);
  assert.equal(hash(bytes),s.shot.hash);
  const main=crop(bytes,r,s,true);
  const active=s.ring?rects[s.tools.findIndex(t=>t.id===s.focus)]:null;
  const a=toolbar(main,rects,active);
  const from=pairs[s.state];
  for(const route of ['native','web','gl','absent']){
   const key=r.mode+'-'+s.state+'.'+route;
   const file=key+'.png';
   if(probe&&!fs.existsSync(join(dir,file)))continue;
   const output=read(dir,file),next=crop(output,r,s,false),b=toolbar(next,rects,active);
   const prev=from&&last[route]?.state===from?last[route]:null;
   if(from&&!probe)assert.ok(prev);
   if(prev)assert.deepEqual(prev.view,s.view);
   const delta=compare(a.pixels,b.pixels,prev);
   rows.push({key,source:s.shot.hash,candidate:hash(output),sceneDifferent:rgba(main,next),
    focus:s.focus,ring:s.ring,rects,main:a.stats,current:b.stats,from,...delta});
   last[route]={state:s.state,view:s.view,main:a.pixels,next:b.pixels};
   if(probe)console.log(key,JSON.stringify([a.stats.bounds,b.stats.bounds,delta]));
  }
 }
}
if(probe)return;
assert.equal(rows.length,84);
const metrics={
 sceneDifferent:'Full RGBA viewport mismatch count. different is the same metric in the toolbar plus 4px.',
 solid:'Exact #9bd3ffff in toolbar. Missing/extra compare coordinates. Bounds are inclusive, relative to #view.',
 outside:'Solid pixels outside the active box expanded by 3px, or anywhere in the toolbar when no ring.',
 edges:'3D, Topo, Lateral, Ajustar. Top/right/bottom/left: length then solid counts at offsets -1,0,1,2,3. Offset 0 is the first outside pixel.',
 transition:'Same-view changes versus from, all toolbar RGBA. disagree counts positions changing on only one side.'
};
fs.writeFileSync(join(dir,'focus-ink.json'),JSON.stringify({sha:report.sha,reference:hash(raw),metrics,rows})+'\n',{flag:'wx'});
console.log('frames',rows.length,'solid mismatches',rows.filter(t=>t.missing||t.extra).length,
 'outside',rows.filter(t=>t.current.outside).length,'different scenes',rows.filter(t=>t.sceneDifferent).length);
assert.ok(rows.every(t=>!t.main.outside&&!t.current.outside),'unexpected ink outside the active outline');
assert.ok(rows.every(t=>!t.missing&&!t.extra),'solid outline pixels differ');
assert.ok(rows.every(t=>!t.sceneDifferent),'scene pixels differ');
