// Fixed assembly, single example instance. Size and speed interact only
// with the UI. Never acknowledge the first shank contact in this probe.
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
   const box=(e,relative=false)=>{
    if(!e||!e.getClientRects().length)return null;
    const b=e.getBoundingClientRect();
    return [b.x-(relative?rect.x:Math.floor(rect.x)),b.y-(relative?rect.y:Math.floor(rect.y)),b.width,b.height];
   };
   const group=document.querySelector('#viewport-dimensions'),button=document.querySelector('.viewport .touch-size');
   const speed=document.querySelector('#sim-speed');
   const bits=await crypto.subtle.digest('SHA-256',stock.heights);
   const focus=document.activeElement;
   return {button:box(button),group:box(group),expanded:button?.getAttribute('aria-expanded')??null,
    groupText:group.textContent,groupRole:group.getAttribute('role'),groupIndex:group.tabIndex,
    speed:box(speed,true),multiplier:Number(speed.value),options:[...speed.options].map(o=>[o.text,o.value]),disabled:speed.disabled,
    focus:focus===button?'touch-size':focus.id,ring:focus.matches(':focus-visible'),
    view:[yaw,pitch,roll,panX,panY,zoom],region:stock.region.id,revision:stock.revision,time:sim.time,
    paused:!!sim.safety?.paused,removed:stock.removed,
    heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  assert.equal(data.region,'i1');
  if(state!=='reset'){
   assert.equal(data.revision,record.data.grid.revision);
   assert.equal(data.time,record.data.time);
   assert.equal(data.paused,true);
   assert.equal(data.removed,record.data.grid.removed);
   assert.equal(data.heights,record.data.heights);
  }else{
   assert.equal(data.time,0);
   assert.equal(data.paused,false);
  }
  if(rows.length)assert.deepEqual(data.view,rows[0].view);
  assert.equal(data.groupText,'X × Y × Z · mmSTL72.00 × 72.00 × 14.53Bloco72.00 × 72.00 × 14.53');
  assert.equal(data.groupRole,'group');
  assert.equal(data.groupIndex,0);
  assert.equal(data.disabled,false);
  assert.deepEqual(data.options,[1,10,50,200].map(v=>[v+'×',String(v)]));
  if(!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log('PANEL',record.mode,state,data.focus,data.ring,data.multiplier,data.expanded,data.group,data.speed);
  rows.push({state,...data});
 };
 await snap('pause');
 if(record.hasTouch){await hit('.viewport .touch-size');await snap('open');}
 await hit('#viewport-dimensions');
 await snap('group');
 if(record.hasTouch){
  await hit('.viewport .touch-size');
  await snap('closed');
  await page.keyboard.press('Space');await snap('space');
  await page.keyboard.press('Enter');await snap('enter');
  await hit('.viewport .touch-size');await snap('reopen');
 }
 await hit('#sim-speed');
 await page.keyboard.press('Escape');
 await snap('cancel');
 await hit('#sim-speed');
 await page.keyboard.press('ArrowUp');
 await page.keyboard.press('Enter');
 await snap('choose');
 await page.keyboard.press('ArrowDown');
 await snap('restore');
 for(const [key,state] of [['ArrowUp','ten'],['Home','one'],['End','fast'],['ArrowLeft','fifty'],['ArrowRight','max'],['Tab','next'],['Shift+Tab','prev']]){
  await page.keyboard.press(key);
  await snap(state);
 }
 await hit('#sim-reset');
 await snap('reset');
 return rows;
};
