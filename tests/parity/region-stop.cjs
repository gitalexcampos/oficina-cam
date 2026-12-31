// First stop only. The only action allowed at an alert is an explicit reset.
// A fresh material grid and an unacknowledged monitor precede every End.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');

require('./assembly-reference.cjs')({name:'region-stop',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,quality,probe,dir,hash}){
  const setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step,marginX,marginY,resolution}=result.p;
   const monitor=sim.safety,mount=monitor.tool(sim.currentParameters);
   const motion=[];
   for(const s of simulationMotionSegments(sim.result,sim.timingProfile)){
    const {kind,a,b,start,end,motion:profile,arc}=s;
    motion.push({kind,a,b,start,end,profile,arc:!!arc});
    if(motion.length===3)break;
   }
   return {operation,tool,diameter,step,marginX,marginY,resolution,size:result.modelSize,
    offset:activeWorkOffset(),duration:sim.plan.duration,initial:sim.plan.start.slice(),motion,
    components:mount.components.map(({name,low,high,radius})=>({name,low,high,radius})),
    margin:monitor.margin,missing:mount.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
    instances:[...document.getElementById('sim-region').options].map(o=>o.value)};
  });
  const {motion,initial,duration}=setup;
  assert.deepEqual([setup.operation,setup.tool,setup.diameter,setup.step,setup.marginX,setup.marginY,
   setup.resolution,setup.offset,setup.margin,setup.fixtures,setup.missing,setup.instances],
   ['parallel','ball',4,1,0,0,0.5,'G54',1,0,[],['','i1']]);
  assert.deepEqual(setup.size,[72,72,14.53082010059234]);
  assert.deepEqual(setup.components.map(c=>[c.name,c.low,c.high,c.radius]),
   [['cutter',0,12,2],['shank',12,40,2],['holder',40,75,14]]);
  assert.deepEqual(motion.map(s=>[s.kind,s.arc]),[['dwell',false],['plunge',false],['cut',false]]);
  assert.deepEqual(initial,[69.5,3,10]);
  assert.deepEqual([motion[0].a,motion[0].b,motion[1].a],[initial,initial,initial]);
  assert.deepEqual(motion[1].b,[69.5,3,-12.253]);
  assert.deepEqual(motion[2].a,motion[1].b);
  assert.deepEqual(motion[2].b,[69,3,-12.248]);
  assert.deepEqual([motion[0].start,motion[0].end,motion[1].start,motion[1].end,motion[2].start,
   motion[2].end,duration],[0,3,3,7.470891010582769,7.470891010582769,7.5366689552894925,288.29518944158207]);
  record.setup=setup;
  record.resets=[];

  async function zero(q,id,revision){
   await page.waitForFunction(()=>!simPlaying&&!simFrame&&sim.time===0&&simTarget===0);
   const row=await page.evaluate(()=>{
    const s=sim.stock,safety=sim.safety,el=k=>document.getElementById('sim-'+k);
    return {time:sim.time,target:simTarget,index:sim.index,kind:sim.kind,position:sim.position.slice(),
     revision:s.revision,volume:s.removed,progress:Number(el('progress').value),
     selected:el('region').value,region:s.region?.id??'',quality:el('quality').value,stockQuality:s.quality,
     nx:s.nx,ny:s.ny,ready:!simPlaying&&!simFrame&&!safety.paused&&!safety.event&&!safety.recent&&
      !safety.checkpoint().acknowledged&&el('contact').hidden&&!sim.displayStock&&!sim.indexed&&
      !sim.cylindrical&&!s.undercut&&!s.barrelBands&&!s.voids&&s.heights.every(h=>h===0)};
   });
   const stockQuality=id?'finish':q,n={standard:100,detail:288,finish:576}[stockQuality];
   assert.deepEqual(row,{time:0,target:0,index:0,kind:'ready',position:initial,revision,volume:0,
    progress:0,selected:id,region:id,quality:q,stockQuality,nx:n,ny:n,ready:true});
   return row;
  }

  async function stop(state,before){
   assert.ok(await progress.isVisible()&&await progress.isEnabled());
   // Read the requested step before the app replaces it with actual progress.
   await progress.evaluate(e=>{
    window.stopRequest=null;
    e.addEventListener('input',()=>{window.stopRequest=Number(e.value)},{capture:true,once:true});
   });
   await progress.press('End');
   await page.waitForFunction(end=>sim.safety.paused||sim.time>=end||simPlaying,
    motion[2].end,{timeout:45000});
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const el=k=>document.getElementById('sim-'+k);
    const s=sim.stock,b=document.getElementById('view').getBoundingClientRect();
    const box=e=>{
     if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
     const r=e.getBoundingClientRect();
     return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
    };
    const cube=document.querySelector('.view-cube'),checkbox=document.getElementById('showlimits');
    const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
    const words=['time','position','volume','state','play','percent'];
    const monitor=sim.safety,event=monitor.event;
    const bits=await crypto.subtle.digest('SHA-256',s.heights);
    return {rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
     samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
     time:sim.time,target:simTarget,duration:sim.plan.duration,revision:s.revision,volume:s.removed,
     heights:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''),
     position:sim.position.slice(),index:sim.index,kind:sim.kind,selected:el('region').value,
     quality:el('quality').value,stockQuality:s.quality,region:s.region?.id??'',nx:s.nx,ny:s.ny,
     focus:document.activeElement.id,timeline:controls.map(k=>box(el(k))),texts:words.map(k=>el(k).textContent),
     cube:box(cube),home:box(cube?.querySelector('.cube-home')),fields:[box(el('region')),box(el('quality'))],
     boxes:[document.querySelector('.viewport .touch-size'),document.getElementById('viewport-dimensions'),
      checkbox.closest('.legend'),checkbox,...['iso','topview','sideview','fit'].map(k=>document.getElementById(k))].map(box),
     limits:checkbox.checked,requested:window.stopRequest,progress:Number(el('progress').value),
     playing:simPlaying,paused:monitor.paused,pending:!!simFrame,acknowledged:!!monitor.checkpoint().acknowledged,
     hit:event?{component:event.component,obstacle:event.obstacle,collision:event.collision,
      fraction:event.fraction,gap:event.gap}:null,
     level:el('safety').dataset.level,alertTitle:el('alert-title').textContent,alertHit:el('alert-hit').textContent,
     contact:el('contact').hidden?'':el('contact').textContent,contactBox:box(el('contact')),
     toolVisible:el('show-tool').checked};
   });
   assert.deepEqual([row.requested,row.paused,row.playing,row.pending,row.acknowledged],
    [1000,true,false,false,false]);
   assert.deepEqual([row.kind,row.index,row.level,row.hit?.collision,row.hit?.component,row.hit?.obstacle,row.hit?.gap],
    ['cut',2,'collision',true,'shank','stock',0]);
   assert.ok(row.hit.fraction>0&&row.hit.fraction<1&&row.time>motion[2].start&&row.time<motion[2].end);
   assert.deepEqual([row.target,row.duration,row.progress,row.revision],[row.time,duration,Math.round(row.time/duration*1000),3]);
   for(const k of ['selected','quality','region','stockQuality','nx','ny'])assert.equal(row[k],before[k]);
   assert.ok(row.volume>0&&row.toolVisible&&row.contact&&row.alertTitle&&row.alertHit);
   assert.equal(row.focus,'sim-progress');
   assert.ok(row.timeline.every(Boolean)&&row.fields[0]);
   assert.equal(!!row.fields[1],!row.region);
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   record.states.push({state,...row});
   console.log(mode,state,row.time,row.hit.fraction,row.progress,row.volume,row.revision);
  }

  await region.scrollIntoViewIfNeeded();
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await zero('detail','',1);
  for(const [key,q,id] of [['Home','standard',''],['ArrowDown','detail',''],['End','finish',''],['ArrowUp','detail','i1']]){
   assert.ok(await quality.isVisible());
   await quality.press(key);
   let before=await zero(q,'',1);
   if(id){
    await region.press('ArrowDown');
    before=await zero(q,id,1);
   }
   await park();
   const state=id||q;
   await stop(state,before);
   if(!id){
    assert.ok(await by('#sim-reset').isVisible());
    await hit('#sim-reset');
    record.resets.push({state,...await zero(q,'',record.states.at(-1).revision+1)});
   }
  }
  const [fast,detail,finish,part]=record.states;
  assert.ok(fast.time>detail.time&&detail.time>finish.time);
  for(const k of ['time','position','volume','heights','hit','revision'])assert.deepEqual(part[k],finish[k]);
 }}).catch(e=>{console.error(e);process.exitCode=1});
