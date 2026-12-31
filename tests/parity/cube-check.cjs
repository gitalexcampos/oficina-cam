// Trace geometry in the original SVG space as well as the physical crop.
// The keyboard and tap actions derive their hit points from the candidate.
'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');
const states=touch=>['pause',...(touch?['lift']:[]),'right','home','tab','top','again','front','space','return'];
async function exercise({page,r,route,put}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const key=route+'-'+r.mode+'-';
 const events=[];
 const click=async (x,y)=>{
  if(r.hasTouch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
 };
 for(const state of states(r.hasTouch)){
  const m=events.at(-1)?.metrics;
  switch(state){
   case 'pause':break;
   case 'lift':{
    const [x,y,w,h]=await page.evaluate(()=>Array.from(window.detailProbe.snapshot().slice(4,8)));
    await click(x+w/2,y+h/2);
    for(let n=0;n<5;n++)await page.keyboard.press('Shift+ArrowUp');
    break;
   }
   case 'right':case 'front':{
    const i=state==='right'?2:1;
    const start=30+i*31;
    assert.ok(m[start]>=0);
    await click(m[0]+m[start+29]*m[2]/176,m[1]+m[start+30]*m[2]/176);
    break;
   }
   case 'home':case 'again':case 'return':await click(m[4]+m[6]/2,m[5]+m[7]/2);break;
   case 'tab':await page.keyboard.press('Tab');break;
   case 'top':await page.keyboard.press('Enter');break;
   case 'space':await page.keyboard.press('Space');break;
   default:throw Error(state);
  }
  await page.waitForTimeout(170);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const value=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const digest=await crypto.subtle.digest('SHA-256',p.heights());
   return {metrics:Array.from(p.cube()),heights:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  events.push({state,...value});
  put(key+state+'.png',await page.screenshot());
 }
 put(key+'events.json',JSON.stringify({backend,events}));
 console.log(key,backend,events.map(e=>[e.state,...e.metrics.slice(8,10),...e.metrics.slice(14,16)].join('/')).join(' '));
}
function expected(s){
 return [...s.box,...s.home,s.focus,Number(s.ring),...s.timeline,...s.view,...s.tip,...s.origin,
  s.time,s.revision,s.removed,Number(s.paused),
  ...s.faces.flatMap(f=>f.hidden?[-1]:[Number(f.pressed),...f.points,...f.grid,...f.matrix]),
  ...s.axes.flatMap(a=>[...a.line,...a.label,Number(a.visible)])];
}
function measure({reference,sha,raw,hash,ref,get,put,backends,PNG}){
 const rows=[];
 for(const r of reference.runs)for(const b of ['windows',...backends]){
  const key=b+'-'+r.mode+'-';
  const web=b==='windows'?null:JSON.parse(get(key+'events.json'));
  assert.deepEqual(r.states.map(s=>s.state),states(r.hasTouch));
  if(web){
   assert.equal(web.backend,b==='gpu'?'BrowserWebGpu':'Gl');
   assert.deepEqual(web.events.map(e=>e.state),states(r.hasTouch));
  }
  for(const [n,s] of r.states.entries()){
   const name=key+s.state;
   const actual=web?web.events[n].metrics:Array.from(new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer));
   const goals=expected(s);
   const differences=goals.flatMap((v,i)=>v===actual[i]?[]:[[i,v,actual[i]]]);
   if(actual.length!==goals.length)differences.push(['length',goals.length,actual.length]);
   const heights=web?web.events[n].heights:hash(get(key+'pause.heights'));
   assert.equal(heights,s.heights);
   assert.equal(s.faces.length,5);
   assert.equal(s.axes.length,3);
   if(differences.length)console.log(name,differences.slice(0,4));
   rows.push({...pair({ref,get,put,hash,PNG},'Cubo',name,s.shot),differences,heights});
  }
 }
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 assert.equal(rows.length,116);
 assert.ok(rows.every(r=>!r.differences.length),'cube, focus, matrix or projection mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
 console.log('Cube metrics passed',rows.length);
}
module.exports={measure,exercise,expected};
