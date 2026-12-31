'use strict';
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const digest='e1efe31f41265744bbdce47b0654569310d0d3c5a68deff8f76e2867add3c919';
function source(read,hash,observations){
 const raw=read('region-pointer','report.json');
 assert.equal(hash(raw),digest);
 const source=JSON.parse(raw);
 const file=name=>hash(readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
 assert.equal(source.script,file('region-pointer'));
 assert.equal(source.producer,file('assembly-reference'));
 for(const key of ['sha','browser','bundle'])assert.equal(source[key],observations[key]);
 assert.deepEqual(source.runs.map(r=>r.mode),['classic','landscape','portrait']);
 assert.ok(source.runs.every(r=>r.passed&&r.states.length===16&&!r.errors.length&&r.op==='parallel'));
 return source.runs;
}
async function drive({page,route,r,rows,settle,put,encode,width,input}){
 const height=r.hasTouch?44:37;
 const top=new Float64Array(Uint8Array.from(input).buffer)[9]+23+height/2;
 for(const [i,{key}] of rows.entries()){
  if(key.startsWith('#')){
   const x=width/2,y=key==='#sim-region'?top:top+height+33;
   if(r.hasTouch)await page.touchscreen.tap(x,y);
   else await page.mouse.click(x,y);
  }else await page.keyboard.press(key);
  await settle();
  const m=await page.evaluate(async()=>{
   const p=window.regionProbe;
   const bytes=await crypto.subtle.digest('SHA-256',p.heights());
   return {values:Array.from(p.pointer_snapshot()),
    heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  const file=route+'-'+r.mode+'-popup-'+i;
  put(file+'.popup',encode(m.values));
  put(file+'.digest',m.heights);
 }
}
function compare({runs,targets,hash,put,get,inspect}){
 const rows=[];
 for(const r of runs)for(const b of ['windows',...targets])for(const [i,s] of r.states.entries()){
  const file=b+'-'+r.mode+'-popup-'+i;
  let bytes;
  try{bytes=get(file+'.popup')}catch(e){if(inspect&&e.code==='ENOENT')continue;throw e}
  const actual=Array.from(new Float64Array(Uint8Array.from(bytes).buffer));
  const expected=[s.focus==='sim-region'?1:2,+s.visible,['standard','detail','finish'].indexOf(s.quality),
   +s.detail,s.time,s.revision,s.removed,s.nx,s.ny,+s.open];
  assert.equal(actual.length,expected.length);
  const delta=expected.flatMap((v,j)=>v===actual[j]?[]:[[j,actual[j],v]]);
  const heights=b==='windows'?hash(get(file+'.heights')):get(file+'.digest').toString();
  if(heights!==s.heights)delta.push(['heights']);
  if(delta.length)console.log(file,s.key,delta.slice(0,3));
  rows.push({file,key:s.key,actual,heights,delta});
 }
 console.log('popup',rows.length,'mismatch',rows.filter(r=>r.delta.length).length);
 if(inspect)return;
 assert.equal(rows.length,192);
 put('popup.json',JSON.stringify({digest,rows},null,2)+'\n');
 assert.ok(rows.every(r=>!r.delta.length),'popup mismatch');
}
module.exports={source,drive,compare};
