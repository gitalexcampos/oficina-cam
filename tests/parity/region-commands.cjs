// Whole-block camera and overlays after a round trip through i1.
// No quality change, safety acknowledgement or simulated control events.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-commands',file:__filename,ops:['parallel'],
 async check({page,mode,by,hit,hasTouch,region,progress,record,probe,dir,hash}){
  function whole(name,digest){
   const raw=fs.readFileSync(join('artifacts/131',name,'reference/report.json'));
   assert.equal(hash(raw),digest);
   const run=JSON.parse(raw).runs.find(r=>r.mode===mode&&r.op==='parallel');
   assert.ok(run.passed);
   assert.deepEqual(run.errors,[]);
   return run.states.find(s=>s.state==='whole');
  }
  const stock=whole('region-plunge','bae7c7685ff95b970443134133812cfbc6ad3f54f2b3d2092d96ea2248bb4570');
  const camera=whole('region-frame','4224d406faad15c0a74887670e5c00a8e58869324ef4094fd9c007374ce4dd53');
  assert.equal(stock.selected,'');
  assert.equal(stock.quality,'detail');
  const settled=async(id,step)=>page.waitForFunction(([id,step])=>
   !simPlaying&&!simFrame&&(sim.stock.region?.id??'')===id&&
   Number(document.getElementById('sim-progress').value)===step&&Math.abs(sim.time-simTarget)<1e-7,
   [id,step]);
  const safe=async()=>assert.ok(await page.evaluate(()=>
   !sim.safety.paused&&!sim.safety.event&&!sim.safety.recent&&!simPlaying&&!sim.displayStock));
  assert.ok(await progress.isVisible());
  await progress.press('Home');
  await settled('',0);
  await safe();
  for(let i=1;i<=18;i++){
   await progress.press('ArrowRight');
   await settled('',i);
   await safe();
  }
  assert.ok(await region.isVisible());
  await region.scrollIntoViewIfNeeded();
  // Park the mouse over the canvas, away from labels, buttons and menus.
  async function park(){
   const b=await by('#view').boundingBox();
   const x=b.x+b.width/2,y=b.y+b.height/2;
   assert.ok(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)===document.getElementById('view'),[x,y]));
   await page.mouse.move(x,y);
  }
  const previous=await page.evaluate(()=>zoom);
  await park();
  await page.mouse.wheel(0,-120);
  await page.waitForFunction(z=>zoom!==z,previous);
  for(const [key,id] of [['ArrowDown','i1'],['ArrowUp','']]){
   assert.ok(await region.isVisible());
   await region.press(key);
   await settled(id,18);
   await safe();
   if(id==='i1')assert.deepEqual(await page.evaluate(()=>[panX,panY,zoom]),[0,0,1]);
  }
  async function capture(state){
   await park();
   await settled('',18);
   await safe();
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const el=id=>document.getElementById(id),checked=id=>el(id).checked;
    const s=sim.stock,b=el('view').getBoundingClientRect();
    const dimButton=document.querySelector('.viewport .touch-size');
    const checkbox=el('showlimits'),legend=checkbox.closest('.legend');
    const box=e=>{
     if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
     const r=e.getBoundingClientRect();
     return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
    };
    const bits=await crypto.subtle.digest('SHA-256',s.heights);
    const active=document.activeElement;
    return {rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
     samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
     time:sim.time,revision:s.revision,volume:s.removed,position:sim.position.slice(),
     heights:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''),
     selected:el('sim-region').value,focus:active===dimButton?'touch-size':active.id,limits:checkbox.checked,
     boxes:[dimButton,el('viewport-dimensions'),legend,checkbox,el('iso'),el('topview'),el('sideview'),el('fit')].map(box),
     guards:[checked('sim-show-tool'),checked('sim-show-paths'),checked('sim-transparent'),activeWorkOffset(),
      s.quality,s.nx,s.ny,el('sim-quality').value,s.region?.id??'']};
   });
   assert.deepEqual(row.guards,[true,false,false,'G54','detail',stock.material.nx,stock.material.ny,'detail','']);
   delete row.guards;
   assert.deepEqual([row.rect,row.time,row.revision,row.volume,row.heights,row.position,row.selected],
    [stock.view,stock.clock,stock.material.revision,stock.material.removed,stock.heights,stock.position,stock.selected]);
   assert.equal(row.limits,hasTouch||state!=='toggle');
   assert.equal(!!row.boxes[0],hasTouch);
   assert.equal(!!row.boxes[1],!hasTouch||state==='toggle');
   assert.equal(!!row.boxes[2],!hasTouch);
   assert.equal(!!row.boxes[3],!hasTouch);
   assert.ok(row.boxes.slice(4).every(Boolean));
   if(state==='whole')assert.equal(row.focus,camera.focus);
   if(['whole','restore','iso'].includes(state)){
    assert.deepEqual(row.view,camera.view);
    assert.deepEqual(row.samples,camera.samples);
   }
   if(state==='toggle')assert.deepEqual(row.view,camera.view);
   if(state==='top'||state==='side'){
    assert.ok(row.view[0]===0&&row.view[1]===(state==='top'?Math.PI/2:0));
    assert.deepEqual(row.view.slice(2),camera.view.slice(2));
   }
   if(state==='fit')assert.deepEqual(row.view,[...camera.view.slice(0,3),0,0,1]);
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.focus,row.view,row.limits,row.boxes);
   record.states.push({state,...row});
  }
  await capture('whole');
  const toggle=hasTouch?'.viewport .touch-size':'#showlimits';
  for(const [state,selector] of [['toggle',toggle],['restore',toggle],['top','#topview'],
    ['side','#sideview'],['iso','#iso'],['fit','#fit']]){
   await safe();
   assert.ok(await by(selector).isVisible(),selector);
   await hit(selector);
   await capture(state);
  }
 }}).catch(e=>{console.error(e);process.exitCode=1});
