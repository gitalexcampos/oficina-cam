// The Edge select UI is outside the page. Read the focused control and
// committed selection at each step. Never infer popup pixels from the DOM.
'use strict';
const assert=require('node:assert/strict');
const sequence=['#sim-region','Escape','#sim-region','ArrowDown','Enter',
 '#sim-region','ArrowUp','Escape','#sim-quality','Escape','#sim-quality',
 'ArrowDown','Enter','#sim-quality','ArrowUp','Escape'];
require('./assembly-reference.cjs')({name:'region-pointer',file:__filename,ops:['parallel'],
 async check({page,mode,region,progress,record,hit}){
  await progress.press('ArrowRight');
  await region.scrollIntoViewIfNeeded();
  const ready=()=>page.waitForFunction(()=>sim.time>0&&!simPlaying&&Math.abs(sim.time-simTarget)<1e-7);
  await ready();
  for(const [index,key] of sequence.entries()){
   if(key.startsWith('#'))await hit(key);
   else await page.keyboard.press(key);
   const closed=key==='Escape'||key==='Enter';
   const id=index<8?'sim-region':'sim-quality';
   await page.waitForFunction(({id,closed})=>{
    const f=document.activeElement;
    return f.id===id&&f.matches(':open')!==closed;
   },{id,closed});
   if(closed)await ready();
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const f=document.activeElement;
    const bytes=await crypto.subtle.digest('SHA-256',sim.stock.heights);
    return {focus:f.id,visible:f.matches(':focus-visible'),open:f.matches(':open'),
     selected:document.querySelector('#sim-region').value,quality:document.querySelector('#sim-quality').value,
     detail:!!sim.stock.region,nx:sim.stock.nx,ny:sim.stock.ny,time:sim.time,
     revision:sim.stock.revision,removed:sim.stock.removed,
     heights:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')};
   });
   assert.equal(row.focus,id);
   assert.equal(row.open,!closed);
   assert.equal(row.detail,index>=4&&index<7);
   assert.equal(row.selected,row.detail?'i1':'');
   assert.equal(row.quality,index>=12&&index<15?'finish':'detail');
   assert.equal(row.removed,0);
   assert.equal(row.revision,1);
   record.states.push({key,...row});
  }
  console.log(mode,record.states.length,'events, visible focus',record.states.map(s=>+s.visible).join(''));
 }}).catch(e=>{console.error(e);process.exitCode=1});
