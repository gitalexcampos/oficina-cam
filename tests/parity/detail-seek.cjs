// Local portable reference. No synthetic state, continue, export, or machine access.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
module.exports=async({page,record,hit,probe,dir})=>{
 const rows=[];
 const slider=page.locator('#sim-progress');
 // Capture the requested range step before updateSimulationUI writes back actual progress.
 await slider.evaluate(e=>e.addEventListener('input',()=>{window.lastStep=Number(e.value)},{capture:true}));
 const snap=async(state,shot=false)=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const data=await page.evaluate(async()=>{
   const view=document.querySelector('#view').getBoundingClientRect(),s=sim.displayStock??sim.stock;
   const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
   const boxes=controls.map(k=>document.getElementById('sim-'+k)).map(e=>{
    const r=e.getBoundingClientRect();
    return [r.x-view.x,r.y-view.y,r.width,r.height];
   });
   const hash=await crypto.subtle.digest('SHA-256',s.heights);
   const el=k=>document.getElementById('sim-'+k);
   const words=['time','position','volume','state','play','alert-title','alert-hit','percent','contact'];
   return {boxes,step:window.lastStep??null,progress:Number(el('progress').value),
    text:words.map(k=>el(k).hidden?'':el(k).textContent),kind:sim.kind,position:sim.position,index:sim.index,
    region:s.region?.id,removed:s.removed,revision:s.revision,time:sim.time,paused:sim.safety.paused,
    camera:[yaw,pitch,roll,panX,panY,zoom],focus:document.activeElement?.id,
    saved:JSON.parse(localStorage.getItem('oficina-cam-simulation-timeline-v1')),
    heights:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')};
  });

  assert.equal(data.region,'i1');
  if(state==='middle')assert.equal(data.focus,record.hasTouch?'sim-end':'sim-progress');
  if(!['middle','pause'].includes(state))assert.equal(data.focus,'sim-progress');
  if(rows.length)assert.deepEqual(data.camera,rows[0].camera);
  const overlay=await page.evaluate(require('./detail-overlays.cjs'));
  data.tip=overlay.texts[0][0];
  data.color=overlay.color;
  if(shot&&!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log('step',state,data.focus,data.tip,data.color,data.step,data.progress,data.revision,data.index,data.time,data.removed,data.position,JSON.stringify(data.text.slice(3)));
  rows.push({state,...data});
 };
 await snap('pause',true);
 // Aim inside the real track while paused, without acknowledging the contact.
 const b=await slider.boundingBox();
 const x=Math.floor(b.x+b.width/2),y=Math.floor(b.y+b.height/2);
 if(record.hasTouch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
 await snap('middle',true);
 // Tablet tap and mouse click do not give the same focus in Edge.
 // Click the middle again with a pointing device before keyboard navigation.
 await page.mouse.click(x,y);
 await snap('mouse');
 for(const [key,state] of [['End','end'],['ArrowLeft','back'],['ArrowRight','partial'],['Home','zero'],['ArrowRight','dwell'],
  ['PageUp','forward'],['PageDown','start'],['End','hit']]){
  await page.keyboard.press(key);
  await page.waitForFunction(()=>!simFrame||sim.safety.paused);
  await snap(state,['back','dwell','hit'].includes(state));
 }
 assert.deepEqual(rows.map(s=>s.step),[null,500,500,1000,25,26,0,1,101,0,1000]);
 assert.deepEqual(rows.map(s=>s.revision),[3,3,3,3,5,7,8,8,10,11,13]);
 return rows;
};
