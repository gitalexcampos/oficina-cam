// Compare the fixed single-instance detail in all three workspaces.
'use strict';
const assert=require('node:assert/strict');
const pair=require('./viewport-pair.cjs');
const focus=['sim-end','touch-size','viewport-dimensions','sim-speed','sim-timeline-reset','sim-reset'];
function states(tablet){
 return ['pause',...(tablet?['open']:[]),'group',...(tablet?['closed','space','enter','reopen']:[]),
  'cancel','choose','restore','ten','one','fast','fifty','max','next','prev','reset'];
}
async function exercise({page,r,route,put}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const key=route+'-'+r.mode+'-';
 const events=[];
 const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
 const click=async offset=>{
  const m=events.at(-1).metrics;
  const [x,y,w,h]=offset===null?await page.evaluate(()=>Array.from(window.detailProbe.snapshot().slice(12,16))):m.slice(offset,offset+4);
  assert.ok(w>0&&h>0);
  if(r.hasTouch)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await settle();
 };
 const press=async k=>{await page.keyboard.press(k);await settle();};
 for(const state of states(r.hasTouch)){
  switch(state){
   case 'pause':break;
   case 'open':case 'reopen':case 'closed':await click(0);break;
   case 'group':await click(4);break;
   case 'cancel':await click(9);await press('Escape');break;
   case 'choose':await click(9);await press('ArrowUp');await press('Enter');break;
   case 'reset':await click(null);break;
   default:await press(({space:'Space',enter:'Enter',restore:'ArrowDown',ten:'ArrowUp',one:'Home',
    fast:'End',fifty:'ArrowLeft',max:'ArrowRight',next:'Tab',prev:'Shift+Tab'})[state]);
  }
  await settle();
  const value=await page.evaluate(async()=>{
   const p=window.detailProbe;
   const digest=await crypto.subtle.digest('SHA-256',p.heights());
   return {metrics:Array.from(p.panel()),measures:p.measures(),heights:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  events.push({state,...value});
  put(key+state+'.png',await page.screenshot());
 }
 put(key+'events.json',JSON.stringify({backend,events}));
 console.log(key,backend,events.map(e=>[e.state,...e.metrics.slice(13,16)].join('/')).join(' '));
}
function expected(s){
 const hidden=[-1,-1,-1,-1];
 assert.ok(focus.includes(s.focus));
 return [...(s.button??hidden),...(s.group??hidden),s.expanded===null?-1:Number(s.expanded==='true'),
  ...s.speed,s.multiplier,focus.indexOf(s.focus),Number(s.ring),s.time,s.revision,s.removed,Number(s.paused),...s.view];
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
   const measures=web?web.events[n].measures:get(name+'.labels').toString('utf8');
   const goals=expected(s);
   assert.equal(actual.length,goals.length);
   const differences=goals.flatMap((v,i)=>v===actual[i]?[]:[[i,v,actual[i]]]);
   const heights=web?web.events[n].heights:hash(get(key+(s.state==='reset'?'reset':'pause')+'.heights'));
   assert.equal(heights,s.heights);
   const words=s.group?s.groupText.replace('X × Y × Z · mm','').replace('STL','STL ').replace('Bloco',' Bloco '):'';
   if(measures!==words)differences.push(['measures',words,measures]);
   if(differences.length)console.log(name,differences.slice(0,4));
   rows.push({...pair({ref,get,put,hash,PNG},'Bloco',name,s.shot),differences,heights});
  }
 }
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 assert.equal(rows.length,196);
 assert.ok(rows.every(r=>!r.differences.length),'panel, focus, speed, stock or projection mismatch');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.different),'visual differences');
 console.log('Panel metrics passed',rows.length);
}
module.exports={measure,exercise,expected};
