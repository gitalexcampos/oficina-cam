// Local portable reference. No synthetic state, continue, export, or machine access.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
module.exports=async({page,record,hit,probe,dir})=>{
 const rows=[];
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
   return {boxes,region:s.region?.id,removed:s.removed,revision:s.revision,time:sim.time,paused:sim.safety.paused,
    camera:[yaw,pitch,roll,panX,panY,zoom],focus:document.activeElement?.id,
    saved:JSON.parse(localStorage.getItem('oficina-cam-simulation-timeline-v1')),
    heights:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  const reset=state==='reset';
  assert.equal(data.region,'i1');
  assert.equal(data.time,reset?0:record.data.time);
  assert.equal(data.paused,!reset);
  assert.equal(data.revision,reset?4:3);
  assert.equal(data.removed,reset?0:record.data.grid.removed);
  assert.equal(data.heights,reset?requireSaved(record.mode):record.data.heights);
  if(rows.length)assert.deepEqual(data.camera,rows[0].camera);
  if(shot&&!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log(state,data.boxes[0].join(','),data.focus,data.saved);
  rows.push({state,...data});
 };
 function requireSaved(mode){
  const bytes=fs.readFileSync(join(dir,'../../detail-controls/reference/report.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'97522e4b0cdeb41f98caa70eb4145a180b1c5a29002afdbdc5efc46c1f43ea94');
  return JSON.parse(bytes).runs.find(r=>r.mode===mode&&r.route==='parallel').states[1].heights;
 }
 await snap('pause',true);
 await hit('#sim-timeline-handle');
 await page.keyboard.press('ArrowUp');
 await snap('up');
 await page.keyboard.press('Shift+ArrowLeft');
 await snap('left');
 await page.keyboard.press('Home');
 await snap('home');
 const h=await page.locator('#sim-timeline-handle').boundingBox();
 const x=Math.floor(h.x+h.width/2),y=Math.floor(h.y+h.height/2);
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.move(x+62,y-95,{steps:5});
 await page.mouse.up();
 await snap('drag',true);
 await hit('#sim-timeline-reset');
 await snap('restore');
 await hit('#sim-reset');
 await page.waitForFunction(()=>sim.time===0&&!sim.safety.paused);
 await snap('reset',true);
 return rows;
};
