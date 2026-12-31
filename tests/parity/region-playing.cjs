// Real play/change transitions before any warning. No clock injection, worker
// replacement or writes to the simulation. Only replay trace.ticks as input.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

// Runs in the reference page. Keep the old owner alive until the new view
// has settled so a late publication on either object is observable.
function observe(field){
 const old=sim,stock=old.stock,play=document.getElementById('sim-play');
 const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',s.heights)),
  x=>x.toString(16).padStart(2,'0')).join('');
 function material(owner){
  const s=owner.stock,m=owner.safety;
  return {time:owner.time,index:owner.index,position:owner.position.slice(),revision:s.revision,
   volume:s.removed,region:s.region?.id??'',quality:s.quality,nx:s.nx,ny:s.ny,
   paused:!!m.paused,alert:!!m.event,recent:!!m.recent};
 }
 function sample(){
  return {...material(sim),target:simTarget,playing:simPlaying,frame:simFrame,last:simLast,
   lastDraw:simLastDraw,speed:Number(document.getElementById('sim-speed').value)};
 }
 const trace={ready:sample(),frames:[],rebuild:[]};
 let beforeHash,next;
 const observer=new MutationObserver(()=>{
  const frame=sample();
  if(sim!==old)trace.rebuild.push(frame);
  else if(frame.playing&&!frame.last)trace.start=frame;
  else trace.frames.push(frame);
 });
 observer.observe(play,{attributes:true,attributeFilter:['data-playing']});
 // Capturing listener runs before the app's onchange. The ordinary listener
 // was registered after it and sees the replacement before its first rAF.
 field.addEventListener('change',event=>{
  trace.trusted=event.isTrusted;
  trace.before=sample();
  beforeHash=hash(stock);
 },{capture:true,once:true});
 field.addEventListener('change',()=>{
  next=sim;
  trace.after=sample();
  trace.newOwner=next!==old;
  trace.newStock=next.stock!==stock&&next.stock.heights!==stock.heights;
 },{once:true});
 return async()=>{
  trace.settled=sample();
  const heights=hash(sim.stock);
  for(let i=0;i<4;i++)await new Promise(done=>requestAnimationFrame(done));
  observer.disconnect();
  trace.frozen=sample();
  trace.sameOwner=sim===next&&old.stock===stock;
  trace.old=material(old);
  [trace.oldBefore,trace.oldAfter,trace.newBefore,trace.newAfter]=
   await Promise.all([beforeHash,hash(stock),heights,hash(sim.stock)]);
  return trace;
 };
}

function checkTrace(t,previous,limit){
 const {ready,start,frames,before,after,settled,frozen}=t;
 assert.ok(t.trusted&&t.newOwner&&t.newStock&&t.sameOwner);
 assert.deepEqual([ready.time,ready.target,ready.playing,ready.frame],[previous.time,previous.time,false,0]);
 assert.deepEqual([start.playing,start.last,start.time,start.target],[true,0,ready.time,ready.time]);
 assert.ok(frames.length>=2&&frames[0].time===ready.time&&before.time>ready.time);
 assert.ok(before.playing&&before.target<limit&&before.target>=before.time);
 for(const f of [ready,start,...frames,before,after,...t.rebuild,settled,frozen]){
  assert.ok(!f.alert&&!f.paused&&!f.recent&&f.speed===1&&f.target<limit);
 }
 // A requested worker tick can still be outstanding at change. It is not
 // a published cut, but its requested target belongs to the new grid.
 const last=frames.at(-1);
 t.unpublished=before.last!==last.last;
 const requests=t.unpublished?[...frames,before]:frames;
 t.ticks=requests.map(f=>f.last);
 let prev=start;
 for(const f of requests){
  assert.ok(f.playing&&f.last>prev.last);
  const dt=prev.last?Math.min(.1,(f.last-prev.last)/1000):0;
  const wanted=Math.abs(prev.target-prev.time)>=1e-7?prev.target:prev.target+dt;
  assert.equal(f.target,wanted);
  prev=f;
 }
 assert.equal(before.target,prev.target);
 assert.deepEqual([before.time,before.revision,before.volume],[last.time,last.revision,last.volume]);
 assert.deepEqual([after.playing,after.time,after.target,after.last,after.lastDraw,after.volume],
  [false,0,before.target,0,0,0]);
 assert.ok(after.frame>0&&after.frame!==before.frame);
 assert.ok(t.rebuild.length&&t.rebuild.every(f=>!f.playing&&f.target===before.target));
 assert.deepEqual([settled.time,settled.target,settled.playing,settled.frame],[before.target,before.target,false,0]);
 assert.ok(settled.last>before.last);
 assert.deepEqual(frozen,settled);
 for(const k of Object.keys(t.old))assert.deepEqual(t.old[k],before[k],'old owner '+k);
 assert.equal(t.oldBefore,t.oldAfter);
 assert.equal(t.newBefore,t.newAfter);
}

require('./assembly-reference.cjs')({name:'region-playing',file:__filename,ops:['parallel'],
 async check({page,by,hit,mode,record,region,progress,quality,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-live/reference/report.json');
  assert.equal(hash(raw),'75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c');
  const sealed=JSON.parse(raw);
  assert.equal(sealed.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const source=sealed.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(source.passed&&!source.errors.length);
  const reference=state=>source.states.find(s=>s.state===state);
  const limit=6.5; // Before the shank is within the 1 mm margin on this plunge.
  const setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step}=result.p;
   return [operation,tool,diameter,step,activeWorkOffset(),sim.plan.duration,sim.safety.margin,
    document.getElementById('assembly-mode').value];
  });
  assert.deepEqual(setup,['parallel','ball',4,1,'G54',288.29518944158207,1,'fixed']);
  const speed=by('#sim-speed');
  await speed.press('Home');
  assert.equal(await speed.inputValue(),'1');
  await region.scrollIntoViewIfNeeded();
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);

  async function settled(id,q,step=null){
   await page.waitForFunction(([id,q,step])=>{
    const s=sim.stock,el=k=>document.getElementById('sim-'+k);
    return sim.safety.paused||!!sim.safety.event||!!sim.safety.recent||(!simPlaying&&!simFrame&&
     (s.region?.id??'')===id&&s.quality===(id?'finish':q)&&el('quality').value===q&&
     el('region').value===id&&sim.time===simTarget&&(step===null||simTarget===step/1000*sim.plan.duration));
   },[id,q,step]);
   assert.ok(await page.evaluate(limit=>!simPlaying&&!simFrame&&!sim.safety.paused&&!sim.safety.event&&
    !sim.safety.recent&&!sim.safety.checkpoint().acknowledged&&sim.time<limit&&
    !sim.displayStock&&!sim.indexed&&!sim.cylindrical&&!sim.stock.undercut&&!sim.stock.barrelBands&&
    !sim.stock.voids&&document.getElementById('sim-speed').value==='1',limit));
  }

  async function capture(state,trace){
   await park();
   const row=await page.evaluate(async()=>{
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const s=sim.stock,b=document.getElementById('view').getBoundingClientRect();
    const el=k=>document.getElementById('sim-'+k);
    const box=e=>{
     if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
     const r=e.getBoundingClientRect();
     return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
    };
    const cube=document.querySelector('.view-cube');
    const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
    const words=['time','position','volume','state','play','percent'];
    const bits=await crypto.subtle.digest('SHA-256',s.heights);
    return {rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
     samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
     time:sim.time,revision:s.revision,volume:s.removed,
     heights:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join(''),
     position:sim.position.slice(),index:sim.index,selected:el('region').value,quality:el('quality').value,
     nx:s.nx,ny:s.ny,focus:document.activeElement.id,timeline:controls.map(k=>box(el(k))),
     texts:words.map(k=>el(k).textContent),cube:box(cube),home:box(cube?.querySelector('.cube-home')),
     fields:[box(el('region')),box(el('quality'))],progress:Number(el('progress').value),
     speed:Number(el('speed').value),target:simTarget,frame:simFrame,last:simLast,
     alert:!!sim.safety.event,recent:!!sim.safety.recent,paused:!!sim.safety.paused,playing:simPlaying};
   });
   const control=reference(state==='standard'?'fast':state);
   for(const k of ['rect','selected','quality','nx','ny','view','index','paused','playing']){
    assert.deepEqual(row[k],control[k],mode+' '+state+' '+k);
   }
   assert.ok(!row.alert&&!row.recent&&!row.frame&&row.time===row.target&&row.time<limit);
   assert.ok(row.timeline.every(Boolean)&&row.fields[0]&&!!row.fields[1]===!row.selected);
   assert.equal(row.focus,state==='advance'?'sim-progress':state==='standard'?'sim-quality':'sim-region');
   assert.ok(row.speed===1&&row.revision===2&&row.volume>0);
   if(trace){
    for(const k of ['time','target','last','position','volume','revision','nx','ny']){
     assert.deepEqual(row[k],trace.frozen[k],state+' '+k);
    }
    assert.equal(row.heights,trace.newAfter);
    row.trace=trace;
   }else{
    for(const k of ['time','progress','position','revision','volume','heights','samples']){
     assert.deepEqual(row[k],control[k],k);
    }
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   console.log(mode,state,row.time,row.volume,trace?.ticks,trace?.before.frame,trace?.unpublished);
   record.states.push({state,...row});
  }

  await settled('','detail',0);
  for(let step=1;step<=18;step++){
   await progress.press('ArrowRight');
   await settled('','detail',step);
  }
  await capture('advance');
  async function change(state,field,key,id,q){
   const previous=record.states.at(-1);
   assert.ok(previous.time<limit-.3&&await field.isVisible()&&await field.isEnabled());
   await settled(previous.selected,previous.quality);
   const monitor=await field.evaluateHandle(observe);
   try{
    await hit('#sim-play');
    await page.waitForFunction(time=>{
     if(sim.safety.paused||sim.safety.event||sim.safety.recent)throw Error('Unexpected safety alert');
     if(simTarget>=time+.4)throw Error('Missed initial playback window');
     return simPlaying&&sim.time>time;
    },previous.time);
    await field.press(key);
    await settled(id,q);
    const trace=await monitor.evaluate(f=>f());
    checkTrace(trace,previous,limit);
    await capture(state,trace);
   }finally{await monitor.dispose()}
  }
  await change('i1',region,'ArrowDown','i1','detail');
  await change('whole',region,'ArrowUp','','detail');
  await change('standard',quality,'Home','','standard');
 }}).catch(e=>{console.error(e);process.exitCode=1});
