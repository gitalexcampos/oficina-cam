// Use only reachable pick points. Move the timeline with its real keyboard
// command so the portrait crop exposes the same SVG that is used on desktop.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
module.exports=async({page,record,hit,probe,dir})=>{
 const rows=[];
 const snap=async state=>{
  await page.waitForTimeout(170);
  const data=await page.evaluate(async()=>{
   const rect=document.querySelector('#view').getBoundingClientRect();
   const stock=sim.displayStock??sim.stock;
   const box=e=>{
    const b=e.getBoundingClientRect();
    return [b.x-rect.x,b.y-rect.y,b.width,b.height];
   };
   const cube=document.querySelector('.view-cube'),home=cube.querySelector('.cube-home');
   const nums=t=>t.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi).map(Number);
   const attr=(el,key)=>+el.getAttribute(key);
   const faces=Array.from(cube.querySelectorAll('.cube-face'),e=>{
    const hidden=e.getAttribute('aria-hidden')==='true';
    if(hidden)return {hidden,tab:e.tabIndex};
    return {hidden,tab:e.tabIndex,pressed:e.getAttribute('aria-pressed')==='true',title:e.getAttribute('aria-label'),
     points:nums(e.querySelector('polygon').getAttribute('points')),grid:nums(e.querySelector('path').getAttribute('d')),
     matrix:nums(e.querySelector('text').getAttribute('transform'))};
   });
   const axes=Array.from(cube.querySelectorAll('.cube-axes line'),e=>{
    const t=e.nextElementSibling;
    return {line:['x1','y1','x2','y2'].map(k=>attr(e,k)),label:[attr(t,'x'),attr(t,'y')],visible:t.style.display!=='none'};
   });
   const focus=[...cube.querySelectorAll('.cube-face'),home].indexOf(document.activeElement);
   const bits=await crypto.subtle.digest('SHA-256',stock.heights);
   return {box:box(cube),home:box(home),faces,axes,focus,ring:focus>=0&&document.activeElement.matches(':focus-visible'),
    timeline:box(document.querySelector('#sim-timeline')),view:[yaw,pitch,roll,panX,panY,zoom],region:stock.region.id,
    revision:stock.revision,time:sim.time,paused:!!sim.safety?.paused,removed:stock.removed,
    tip:faceProjection(sim.position),origin:faceProjection([0,0,0]),
    heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('')};
  });
  assert.equal(data.region,'i1');
  assert.equal(data.heights,record.data.heights);
  assert.equal(data.revision,record.data.grid.revision);
  assert.equal(data.time,record.data.time);
  assert.equal(data.paused,true);
  assert.equal(data.removed,record.data.grid.removed);
  assert.equal(data.faces.length,5);
  assert.equal(data.axes.length,3);
  for(const face of data.faces)assert.equal(face.tab,face.hidden?-1:0);
  if(!probe){
   const file=record.mode+'-'+state+'.png';
   const image=await page.locator('#view').screenshot();
   fs.writeFileSync(join(dir,file),image,{flag:'wx'});
   data.shot={file,hash:createHash('sha256').update(image).digest('hex')};
  }
  console.log('CUBE',record.mode,state,data.focus,data.ring,data.box,data.home,data.timeline,data.view.slice(0,3));
  rows.push({state,...data});
 };
 async function face(index){
  const data=rows.at(-1),active=data.faces[index];
  assert.ok(!active.hidden);
  const [x,y,w]=data.box;
  const [left,top]=record.data.rect;
  const point=[left+x+w*active.matrix[4]/176,top+y+w*active.matrix[5]/176];
  const target=await page.evaluate(([x,y])=>Array.from(document.querySelectorAll('.cube-face')).indexOf(document.elementFromPoint(x,y)?.closest('.cube-face')),point);
  assert.equal(target,index);
  if(record.hasTouch)await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
 }
 await snap('pause');
 if(record.hasTouch){
  await hit('#sim-timeline-handle');
  for(let i=0;i<5;i++)await page.keyboard.press('Shift+ArrowUp');
  await snap('lift');
 }
 await face(2);await snap('right');
 await hit('.cube-home');await snap('home');
 await page.keyboard.press('Tab');await snap('tab');
 await page.keyboard.press('Enter');await snap('top');
 await hit('.cube-home');await snap('again');
 await face(1);await snap('front');
 await page.keyboard.press('Space');await snap('space');
 await hit('.cube-home');await snap('return');
 return rows;
};
