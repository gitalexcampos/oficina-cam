// Explicitly compare the absence of the legend on both tablet layouts.
'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');
const states=touch=>touch?['pause','side','iso']:['pause','off','enter','space','label','side','iso','back'];
async function exercise({page,r,route,put}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const key=route+'-'+r.mode+'-';
 const events=[];
 const click=async (camera,offset)=>{
  const m=await page.evaluate(c=>Array.from(c?window.detailProbe.camera():window.detailProbe.legend()),camera);
  const [x,y,w,h]=m.slice(offset,offset+4);
  assert.ok(w>0&&h>0);
  if(r.hasTouch)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
 };
 for(const state of states(r.hasTouch)){
  switch(state){
   case 'pause':break;
   case 'off':case 'back':await click(false,8);break;
   case 'label':await click(false,4);break;
   case 'space':await page.keyboard.press('Space');break;
   case 'enter':await page.keyboard.press('Enter');break;
   case 'side':await click(true,8);break;
   case 'iso':await click(true,0);break;
   default:throw Error(state);
  }
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const value=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const digest=await crypto.subtle.digest('SHA-256',p.heights());
   return {metrics:Array.from(p.legend()),heights:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  events.push({state,...value});
  put(key+state+'.png',await page.screenshot());
 }
 put(key+'events.json',JSON.stringify({backend,events}));
 console.log(key,backend,events.map(e=>[e.state,...e.metrics.slice(12,15),e.metrics[31]].join('/')).join(' '));
}
function expected(s){
 const hidden=[-1,-1,-1,-1];
 return [...(s.box??hidden),...(s.label??hidden),...(s.check??hidden),Number(s.checked),Number(s.focus==='showlimits'),
  Number(s.ring),...s.view,...s.tip,...s.origin,s.time,s.revision,s.removed,Number(s.paused),s.planes.length,...s.planes.flat()];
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
   assert.equal(s.entries.length,r.hasTouch?0:5);
   if(differences.length)console.log(name,differences.slice(0,4));
   rows.push({...pair({ref,get,put,hash,PNG},'Limites',name,s.shot),differences,heights});
  }
 }
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 assert.equal(rows.length,56);
 assert.ok(rows.every(r=>!r.differences.length),'legend, focus, planes or projection mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
 console.log('Legend metrics passed',rows.length);
}
module.exports={measure,exercise,expected};
