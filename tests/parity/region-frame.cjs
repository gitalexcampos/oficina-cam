// Zoom the stock, inspect i1, zoom it independently and leave it.
// Compare stock measurements with the earlier no-zoom observations.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
require('./assembly-reference.cjs')({name:'region-frame',file:__filename,ops:['parallel'],
 async check({page,mode,region,progress,quality,record,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-plunge/reference/report.json');
  assert.equal(hash(raw),'bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570');
  const source=JSON.parse(raw).runs.find(r=>r.mode===mode);
  await progress.press('Home');
  for(let i=1;i<=18;i++){
   await progress.press('ArrowRight');
   await page.waitForFunction(i=>!simPlaying&&Number(document.querySelector('#sim-progress').value)===i&&Math.abs(sim.time-simTarget)<1e-7,i);
  }
  await region.scrollIntoViewIfNeeded();
  const rect=await page.locator('#view').boundingBox();
  async function wheel(delta){
   const previous=await page.evaluate(()=>zoom);
   await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
   await page.mouse.wheel(0,delta);
   await page.waitForFunction(z=>zoom!==z,previous);
  }
  async function capture(state,base=state){
   await page.waitForFunction(()=>sim.time>0&&!simPlaying&&Math.abs(sim.time-simTarget)<1e-7);
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const s=sim.stock, v=limitView(), c=id=>document.getElementById(id).checked;
    const b=document.querySelector('#view').getBoundingClientRect();
    const bits=await crypto.subtle.digest('SHA-256',s.heights);
    const {height,radius,top}=sim.safety.bounds;
    return {rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],frame:cameraFrame,
     options:[c('sim-show-tool'),c('sim-show-paths'),c('showlimits'),c('sim-transparent'),activeWorkOffset()],
     upper:top,mount:[v.limits.top,v.limits.bottom,v.safeZ+v.origin.position[2],height,radius],
     samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
     heights:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''),
     revision:s.revision,time:sim.time,position:sim.position,volume:s.removed,selected:s.region?.id??'',
     alert:!!sim.safety.event,paused:!!sim.safety.paused,focus:document.activeElement.id};
   });
   const control=source.states.find(s=>s.state===base);
   assert.deepEqual(row.options,[true,false,true,false,'G54']);
   assert.ok(!row.paused&&!row.alert);
   assert.deepEqual([row.focus,row.heights,row.revision,row.volume,row.time,row.position,row.selected,row.rect],
    [control.focus,control.heights,control.material.revision,control.material.removed,control.clock,control.position,control.selected,control.view]);
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.view.slice(3),row.frame.scale,row.upper,row.mount);
   record.states.push({state,base,...row});
   return row;
  }
  await capture('advanced');
  await wheel(-120);
  const first=await capture('enlarged','advanced');
  await region.press('ArrowDown');
  const part=await capture('i1');
  assert.deepEqual(part.view.slice(3),[0,0,1]);
  await wheel(60);
  const reduced=await capture('reduced','i1');
  assert.ok(reduced.view[5]<1);
  await region.press('ArrowUp');
  const back=await capture('whole');
  assert.deepEqual(back.view,first.view);
  assert.deepEqual(back.samples,first.samples);
  for(const [key,id] of [['Home','standard'],['End','finish'],['ArrowUp','detail']]){
   await quality.press(key);
   await page.waitForFunction(value=>sim.stock.quality===value,id);
   const row=await capture(id);
   assert.deepEqual(row.samples,back.samples);
  }
 }}).catch(e=>{console.error(e);process.exitCode=1});
