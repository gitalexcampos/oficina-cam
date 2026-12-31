// Change the whole-stock quality at the current simulation time. A change
// can replace a collision with a warning or stop earlier on a finer grid.
// No click on Play, programmatic selection or synthetic change event.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

function observe(){
 const el=k=>document.getElementById('sim-'+k),quality=el('quality');
 const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
 const contact=h=>h?{component:h.component,obstacle:h.obstacle,collision:h.collision,
  fraction:h.fraction,gap:h.gap}:null;
 const clock=()=>({time:sim.time,target:simTarget,playing:simPlaying,frame:simFrame,last:simLast,
  revision:sim.stock.revision,volume:sim.stock.removed,quality:sim.stock.quality,paused:sim.safety.paused,
  acknowledged:!!sim.safety.checkpoint().acknowledged,hit:contact(sim.safety.event)});
 let prior=sim,requested=-1;
 const events=[];
 function log(e){
  events.push({type:e.type,field:e.currentTarget.id,trusted:e.isTrusted,key:e.key,
   value:e.currentTarget.value,focus:document.activeElement.id,...clock()});
 }
 quality.addEventListener('keydown',log,true);
 quality.addEventListener('change',log,true);
 quality.addEventListener('change',e=>{log(e);events.at(-1).type='after-change'});
 el('progress').addEventListener('input',e=>{log(e);requested=Number(e.target.value)},true);
 el('play').addEventListener('click',log,true);
 el('reset').addEventListener('click',log,true);

 function available(goal){
  const option=Array.from(quality.options).find(o=>o.value===goal);
  return {current:quality.value,visible:quality.checkVisibility({visibilityProperty:true,opacityProperty:true}),
   enabled:!quality.matches(':disabled')&&!quality.closest('[inert],[aria-disabled="true"]'),
   optionEnabled:!!option&&!option.hidden&&!option.matches(':disabled')};
 }
 async function capture(){
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const s=sim.stock,b=document.getElementById('view').getBoundingClientRect();
  const box=e=>{
   if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
   const r=e.getBoundingClientRect();
   return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
  };
  const cube=document.querySelector('.view-cube'),safety=el('safety');
  const checkbox=document.getElementById('showlimits');
  const trace={events:events.splice(0),replaced:sim!==prior,newStock:s!==prior.stock};
  prior=sim;
  if(trace.replaced||trace.events.some(e=>e.field==='sim-reset'))requested=-1;
  const bits=await crypto.subtle.digest('SHA-256',s.heights);
  return {...clock(),trace,requested,pending:!!simFrame,duration:sim.plan.duration,
   speed:Number(el('speed').value),progress:Number(el('progress').value),index:sim.index,kind:sim.kind,
   position:sim.position.slice(),selected:el('region').value,region:s.region?.id??'',
   quality:quality.value,qualityText:quality.selectedOptions[0]?.textContent,stockQuality:s.quality,
   nx:s.nx,ny:s.ny,pitch:[s.dx,s.dy],origin:[s.x0,s.y0],
   heights:Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join(''),
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
   samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,s.bottom]].map(p=>faceProjection(p)),
   timeline:controls.map(k=>box(el(k))),cube:box(cube),home:box(cube?.querySelector('.cube-home')),
   fields:[box(el('region')),box(quality)],playBox:box(el('play')),safetyBox:box(safety),
   messageBox:box(safety.querySelector('.sim-alert-message')),contactBox:box(el('contact')),
   scrollTop:quality.closest('.inspector-content')?.scrollTop,
   boxes:[document.querySelector('.viewport .touch-size'),document.getElementById('viewport-dimensions'),
    checkbox.closest('.legend'),checkbox,...['iso','topview','sideview','fit'].map(k=>document.getElementById(k))].map(box),
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent),
   recent:contact(sim.safety.recent),level:safety.dataset.level,alertTitle:el('alert-title').textContent,
   alertHit:el('alert-hit').textContent,contact:el('contact').hidden?'':el('contact').textContent,
   toolVisible:el('show-tool').checked,limits:checkbox.checked};
 }
 return {available,capture};
}

function verify(row,control){
 assert.ok(!row.playing&&!row.pending&&!row.acknowledged&&row.time===row.target);
 for(const e of row.trace.events)assert.ok(e.trusted&&e.field!=='sim-play'&&!e.playing&&!e.acknowledged);
 assert.equal(row.progress,Math.round(row.time/row.duration*1000));
 assert.equal(row.quality,row.stockQuality);
 assert.equal(row.heights.length,64);
 for(const k of ['rect','view','nx','ny','region','selected','duration','limits','toolVisible']){
  assert.deepEqual(row[k],control[k],k);
 }
 assert.ok(row.timeline.every(Boolean)&&row.fields[0]&&row.safetyBox&&row.messageBox);
 assert.equal(row.paused,!!row.hit?.collision);
 assert.equal(row.level,row.paused?'collision':row.hit?'near':'normal');
 assert.equal(!!row.contact,!!row.hit);
 assert.equal(!!row.contactBox,!!row.hit);
 if(row.hit){
  assert.deepEqual([row.hit.component,row.hit.obstacle],['shank','stock']);
  assert.ok(row.hit.fraction>=0&&row.hit.fraction<=1);
  assert.equal(row.alertTitle,row.paused?'Pausa automática · Possível colisão':'Proximidade');
  assert.ok(row.alertHit.startsWith('Haste / Material restante')&&row.contact.startsWith(row.alertTitle));
 }else{
  assert.equal(row.alertTitle,'Sem alerta no trecho');
  assert.equal(row.alertHit,'');
 }
 assert.match(row.texts[4],row.paused?/Continuar simulação$/:/Simular$/);
}

require('./assembly-reference.cjs')({name:'region-stop-quality',file:__filename,ops:['parallel'],
 async check({page,mode,by,hit,record,region,quality,progress,probe,dir,hash}){
  const raw=fs.readFileSync('artifacts/131/region-stop/reference/report.json');
  assert.equal(hash(raw),'781e0ea66f703d6613be24a3d7c4204e708c8f0376efc5eb9f15c2d71f0e5002');
  const sealed=JSON.parse(raw);
  assert.equal(sealed.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  const script=name=>hash(fs.readFileSync(join(__dirname,name),'utf8').replaceAll(/\r\n/g,'\n'));
  assert.equal(script('assembly-reference.cjs'),sealed.producer);
  assert.equal(script('region-stop.cjs'),sealed.script);
  const run=sealed.runs.find(r=>r.mode===mode&&r.op==='parallel');
  assert.ok(run.passed&&!run.errors.length);
  assert.deepEqual([record.width,record.height,record.hasTouch],[run.width,run.height,run.hasTouch]);
  const reference=q=>run.states.find(s=>s.state===q);

  await region.scrollIntoViewIfNeeded();
  record.setup=await page.evaluate(()=>{
   const {operation,tool,diameter,step,marginX,marginY,resolution}=result.p;
   const monitor=sim.safety,mount=monitor.tool(sim.currentParameters),motion=[];
   for(const {kind,a,b,start,end,motion:profile,arc} of simulationMotionSegments(sim.result,sim.timingProfile)){
    motion.push({kind,a,b,start,end,profile,arc:!!arc});
    if(motion.length===3)break;
   }
   return {operation,tool,diameter,step,marginX,marginY,resolution,size:result.modelSize,
    offset:activeWorkOffset(),duration:sim.plan.duration,initial:sim.plan.start.slice(),motion,
    components:mount.components.map(({name,low,high,radius})=>({name,low,high,radius})),
    margin:monitor.margin,missing:mount.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
    instances:[...document.getElementById('sim-region').options].map(o=>o.value)};
  });
  assert.deepEqual(record.setup,run.setup);
  assert.ok(await page.evaluate(()=>document.getElementById('assembly-mode').value==='fixed'&&
   !simPlaying&&!simFrame&&!simTarget&&!sim.time&&!sim.safety.paused&&!sim.safety.event&&
   sim.stock.quality==='detail'&&!sim.stock.region&&!sim.displayStock&&!sim.stock.undercut&&
   !sim.stock.voids&&!sim.stock.barrelBands&&!sim.indexed&&!sim.cylindrical));

  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  const watch=await page.evaluateHandle(observe);
  async function capture(state,action){
   await park();
   await page.waitForFunction(()=>!simPlaying&&!simFrame&&sim.time===simTarget,null,{timeout:45000});
   const row=await watch.evaluate(m=>m.capture());
   verify(row,reference(row.quality));
   if(state!=='reset'){
    const cut=record.setup.motion[2];
    assert.ok(row.kind==='cut'&&row.index===2&&row.time>cut.start&&row.time<cut.end);
    assert.ok(row.revision===3&&row.volume>0);
    assert.ok(row.position.every((p,i)=>p>=Math.min(cut.a[i],cut.b[i])&&p<=Math.max(cut.a[i],cut.b[i])));
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const image=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(image)};
   }
   record.states.push({state,action,...row});
   console.log(mode,state,action.outcome,row.quality,row.time,row.revision,row.level,row.focus);
   return row;
  }

  try{
   await park();
   await progress.press('End');
   const first=await capture('stop',{key:'End',outcome:'stop'});
   assert.equal(first.requested,1000);
   for(const k of ['quality','time','position','volume','heights','hit','texts','focus','samples']){
    assert.deepEqual(first[k],reference('detail')[k],k);
   }

   for(const [key,goal] of [['Home','standard'],['ArrowDown','detail'],['End','finish']]){
    const prev=record.states.at(-1);
    const before=await watch.evaluate((m,q)=>m.available(q),goal);
    const active=before.visible&&before.enabled&&before.optionEnabled;
    const attempted=active&&before.current!==goal;
    if(attempted)await quality.press(key);
    const changed=await quality.inputValue()!==before.current;
    const outcome=!active?'inactive':!attempted?'already-selected':changed?'changed':'unchanged';
    const row=await capture(goal,{key,goal,before,attempted,outcome});
    const {events,replaced,newStock}=row.trace;
    assert.equal(replaced,newStock);
    if(attempted)assert.ok(events.some(e=>e.type==='keydown'&&e.key===key&&e.focus==='sim-quality'));
    if(!changed){
     assert.ok(!replaced);
     for(const k of ['quality','time','target','position','revision','volume','heights','hit','paused']){
      assert.deepEqual(row[k],prev[k],k);
     }
     continue;
    }
    assert.ok(replaced&&row.quality===goal&&row.focus==='sim-quality');
    const old=events.find(e=>e.type==='change'),fresh=events.find(e=>e.type==='after-change');
    assert.deepEqual([old.time,old.target,old.quality,old.paused],[prev.time,prev.target,prev.stockQuality,prev.paused]);
    assert.deepEqual([fresh.time,fresh.target,fresh.quality,fresh.revision,fresh.paused],[0,prev.target,goal,1,false]);
    // The new monitor may interrupt its own seek before the old target.
    // A truncated sweep has a different local hit fraction than a full End.
    assert.ok(row.paused?row.time<=prev.target:row.time===prev.target);
   }

   const prev=record.states.at(-1);
   assert.ok(await by('#sim-reset').isVisible()&&await by('#sim-reset').isEnabled());
   await hit('#sim-reset');
   const reset=await capture('reset',{outcome:'reset'});
   assert.ok(reset.trace.events.some(e=>e.field==='sim-reset'&&e.type==='click'));
   assert.deepEqual([reset.time,reset.volume,reset.index,reset.position,reset.kind,reset.revision,
    reset.focus,reset.hit,reset.recent,reset.quality],[0,0,0,record.setup.initial,'ready',prev.revision+1,
    'sim-reset',null,null,prev.quality]);
   assert.ok(await page.evaluate(()=>sim.stock.heights.every((v,i)=>v===sim.stock.initialHeights[i])));
  }finally{await watch.dispose()}
 }}).catch(e=>{console.error(e);process.exitCode=1});
