// Classic legend and the normally hidden tablet version at the i1 pause.
// Use #showlimits. #view-limits is a different command and resets the camera.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
module.exports=async({page,record,hit,probe,dir})=>{
 const rows=[];
 const snap=async state=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const overlays=await page.evaluate(require('./detail-overlays.cjs'));
  const data=await page.evaluate(async()=>{
   const rect=document.querySelector('#view').getBoundingClientRect();
   const stock=sim.displayStock??sim.stock;
   const box=e=>{
    if(!e||!e.getClientRects().length)return null;
    const b=e.getBoundingClientRect();
    return [b.x-rect.x,b.y-rect.y,b.width,b.height];
   };
   const check=document.querySelector('#showlimits'),legend=check.closest('.legend'),label=check.closest('label');
   const entries=Array.from(legend.children).filter(e=>box(e)).map(e=>{
    const mark=e.querySelector('i');
    return {box:box(e),text:e.textContent.trim(),mark:box(mark),color:mark?getComputedStyle(mark).backgroundColor:null};
   });
   const bits=await crypto.subtle.digest('SHA-256',stock.heights);
   return {box:box(legend),entries,check:box(check),label:box(label),enabled:!check.disabled,checked:check.checked,
    touch:box(document.querySelector('.viewport .touch-legend')),focus:document.activeElement?.id,
    ring:check.matches(':focus-visible'),view:[yaw,pitch,roll,panX,panY,zoom],region:stock.region.id,
    revision:stock.revision,time:sim.time,paused:!!sim.safety?.paused,removed:stock.removed,
    tip:faceProjection(sim.position),origin:faceProjection([0,0,0]),
    heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  data.planes=overlays.boxes;
  data.labels=overlays.texts.filter(x=>x[0].includes('G54'));
  assert.equal(data.region,'i1');
  assert.equal(data.heights,record.data.heights);
  assert.equal(data.revision,record.data.grid.revision);
  assert.equal(data.time,record.data.time);
  assert.equal(data.paused,true);
  assert.equal(data.removed,record.data.grid.removed);
  assert.equal(data.touch,null);
  assert.equal(data.enabled,true);
  assert.equal(data.planes.length,data.checked?3:0);
  assert.equal(data.labels.filter(e=>e[0]==='G54 · ZERO').length,1);
  if(!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log('LEGEND',record.mode,state,data.focus,data.ring,data.checked,data.box,data.check,data.planes.length);
  if(!rows.length)console.log('LAYOUT',JSON.stringify(data.entries),JSON.stringify(data.labels));
  rows.push({state,...data});
 };
 await snap('pause');
 if(!record.hasTouch){
  await hit('#showlimits');
  await snap('off');
  await page.keyboard.press('Enter');
  await snap('enter');
  await page.keyboard.press('Space');
  await snap('space');
  await hit('label:has(#showlimits)');
  await snap('label');
 }
 await hit('#sideview');
 await snap('side');
 await hit('#iso');
 await snap('iso');
 if(!record.hasTouch){
  await hit('#showlimits');
  await snap('back');
 }
 return rows;
};
