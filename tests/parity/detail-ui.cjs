// UI-7D2980227142 and VIS-CAFEE9232F5C. Inspect real events and measured
// styles in the portable app. Never call sim.advance or acknowledge a contact.
'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const {join}=require('node:path');
const read=async page=>page.evaluate(async()=>{
 const scene=document.getElementById('view').getBoundingClientRect();
 const fields=['display','top','left','fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor',
  'borderTopWidth','borderTopColor','borderRadius','padding','boxShadow','pointerEvents','opacity','textAlign','transform'];
 const controls={};
 for(const el of document.querySelectorAll('[id^="sim-"]')){
  const s=getComputedStyle(el),r=el.getBoundingClientRect(),active=document.activeElement===el;
  controls[el.id]={tag:el.tagName,active,hidden:el.hidden,disabled:el.disabled,checked:el.checked,value:el.value,
   level:el.dataset.level,playing:el.dataset.playing,role:el.getAttribute('role'),aria:el.getAttribute('aria-label'),
   rect:r.width&&r.height?[r.x-scene.x,r.y-scene.y,r.width,r.height]:null,
   text:el.children.length?null:el.textContent,
   options:el.options?Array.from(el.options,o=>[o.textContent,o.value,o.selected,o.disabled]):undefined,
   css:Object.fromEntries(fields.map(f=>[f,s[f]]))};
 }
 const stock=sim.displayStock??sim.stock;
 const digest=await crypto.subtle.digest('SHA-256',stock.heights);
 return {region:stock.region?.id,time:sim.time,position:sim.position,kind:sim.kind,paused:sim.safety.paused,
  removed:stock.removed,revision:stock.revision,heights:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''),controls};
});

module.exports=async function observe({page,record,hit,probe,dir}){
 const data=record.data;
 const rows=[];
 const snap=async state=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const snap=await read(page);
  const banner=snap.controls['sim-contact'];
  assert.equal(snap.region,'i1');
  assert.equal(snap.paused,state==='pause'||state==='repeat');
  assert.equal(banner.hidden,!snap.paused);
  if(snap.paused){
   assert.equal(banner.text,'Pausa automática · Possível colisão · Haste / Material restante');
   assert.equal(banner.level,'collision');
   assert.equal(snap.time,data.time);
   assert.equal(snap.removed,data.grid.removed);
   assert.equal(snap.heights,data.heights);
   assert.deepEqual(snap.position,data.target);
  }else{
   assert.equal(snap.time,0);
   assert.equal(snap.removed,0);
  }
  const pick=key=>snap.controls['sim-'+key];
  const fields=['play','time','percent','position','volume','progress','state','region','speed'].map(k=>[k,pick(k).value||pick(k).text]);
  if(probe)console.log('UI',record.mode,state,JSON.stringify({fields,banner}));
  if(!probe){
   const file=record.mode+'-'+record.route+'-'+state+'.png';
   const image=await page.screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   snap.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  rows.push({state,...snap});
 };
 await snap(data.paused?'pause':'ready');
 if(data.paused){
  await hit('#sim-reset');
  await page.waitForFunction(()=>sim.time===0&&!sim.safety.paused);
  await snap('reset');
  await hit('#sim-end');
  await page.waitForFunction(()=>sim.safety.paused||sim.time>=sim.plan.duration-1e-7,null,{timeout:45000});
  await snap('repeat');
 }
 return rows;
};
