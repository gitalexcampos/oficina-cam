// The camera buttons in the portable app. Never change the mounted tool,
// acknowledge a warning or issue any machining command.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
module.exports=async({page,record,hit,probe,dir})=>{
 const rows=[];
 const snap=async state=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const data=await page.evaluate(async()=>{
   const rect=document.querySelector('#view').getBoundingClientRect();
   const stock=sim.displayStock??sim.stock;
   const tools=['pick-zero','iso','topview','sideview','fit'].map(id=>{
    const b=document.getElementById(id),r=b.getBoundingClientRect(),s=getComputedStyle(b);
    const css=['fontFamily','fontWeight','fontSize','color','borderTopColor','borderTopWidth','borderRadius','backgroundColor','padding','lineHeight','minWidth','minHeight'];
    return {id,text:b.textContent,title:b.title,disabled:b.disabled,
     box:[r.x-rect.x,r.y-rect.y,r.width,r.height],style:Object.fromEntries(css.map(k=>[k,s[k]]))};
   });
   const bits=await crypto.subtle.digest('SHA-256',stock.heights);
   return {tools,axis:workAxisAngle(),focus:document.activeElement?.id,view:[yaw,pitch,roll,panX,panY,zoom],
    samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,stock.bottom]].map(p=>faceProjection(p)),
    region:stock.region.id,revision:stock.revision,time:sim.time,paused:sim.safety.paused,removed:stock.removed,
    heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  assert.equal(data.region,'i1');
  assert.equal(data.revision,record.data.grid.revision);
  assert.equal(data.time,record.data.time);
  assert.equal(data.paused,true);
  assert.equal(data.removed,record.data.grid.removed);
  assert.equal(data.heights,record.data.heights);
  if(rows.length)assert.deepEqual(data.tools.map(t=>t.box),rows[0].tools.map(t=>t.box));
  if(!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log('CAMERA',record.mode,state,data.focus,data.axis,data.view.join(','),data.samples[0].join(','));
  if(!rows.length)console.log('BUTTONS',record.mode,JSON.stringify(data.tools));
  rows.push({state,...data});
 };
 await snap('pause');
 for(const id of ['topview','sideview','iso','fit']){
  await hit('#'+id);
  await snap(id);
 }
 return rows;
};
