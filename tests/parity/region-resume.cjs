// One real Continue on the first stock/shank stop. Never click Play a second
// time: the button may have become Continue again between two input events.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');

// Read the proposed motions independently of the live cursor and its stops.
// Keep whole profiles past the window, allowing for the final capped 100 ms.
function inputs(){
 const {operation,tool,diameter,step,marginX,marginY,resolution}=result.p;
 const monitor=sim.safety,mount=monitor.tool(sim.currentParameters);
 const motion=[],segments=[];
 for(const s of simulationMotionSegments(sim.result,sim.timingProfile)){
  const {kind,a,b,start,end,motion:profile,arc}=s;
  motion.push({kind,a,b,start,end,profile,arc:!!arc});
  segments.push({path:s.pathIndex,point:s.pointIndex??null,operation:s.operationIndex??0,
   feed:s.feed,link:!!s.link,microLift:!!s.microLift,smoothLoop:!!s.smoothLoop});
  if(motion.length>3&&end>=motion[2].end+.5)break;
 }
 return {setup:{operation,tool,diameter,step,marginX,marginY,resolution,size:result.modelSize,
  offset:activeWorkOffset(),duration:sim.plan.duration,initial:sim.plan.start.slice(),motion,
  components:mount.components.map(({name,low,high,radius})=>({name,low,high,radius})),
  margin:monitor.margin,missing:mount.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
  instances:[...document.getElementById('sim-region').options].map(o=>o.value)},
  segments,count:sim.plan.segmentCount};
}

// Observe UI publications as in detail-play and region-playing. No replacement
// of the animation clock, worker or handlers. Do not serialize tool parameters.
function observe(limit){
 const owner=sim,stock=sim.stock,parameters=sim.currentParameters;
 const el=k=>document.getElementById('sim-'+k),play=el('play');
 const digest=async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',stock.heights)),
  x=>x.toString(16).padStart(2,'0')).join('');
 const contact=e=>e?{component:e.component,obstacle:e.obstacle,collision:e.collision,
  fraction:e.fraction,gap:e.gap}:null;
 const frames=[],clicks=[],pending=[];
 let done=false;
 function sample(){
  const s=sim.stock,m=sim.safety,c=m.checkpoint();
  const row={time:sim.time,target:simTarget,last:simLast,lastDraw:simLastDraw,frame:simFrame,
   playing:simPlaying,paused:m.paused,acknowledged:!!c.acknowledged,ack:contact(c.acknowledged),
   recent:contact(c.recent),hit:contact(m.event),position:sim.position.slice(),index:sim.index,
   kind:sim.kind,path:sim.pathIndex,operation:sim.operationIndex,revision:s.revision,volume:s.removed,
   same:owner===sim&&stock===s&&parameters===sim.currentParameters,
   quality:el('quality').value,selected:el('region').value,region:s.region?.id??'',stockQuality:s.quality,
   nx:s.nx,ny:s.ny,speed:Number(el('speed').value),progress:Number(el('progress').value),
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   level:el('safety').dataset.level,alertTitle:el('alert-title').textContent,
   alertHit:el('alert-hit').textContent,contact:el('contact').hidden?'':el('contact').textContent,
   toolVisible:el('show-tool').checked,
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent)};
  pending.push(digest().then(value=>{row.heights=value}));
  return row;
 }
 async function stable(){
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const row=sample(),b=document.getElementById('view').getBoundingClientRect();
  const box=e=>{
   if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
   const r=e.getBoundingClientRect();
   return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
  };
  const cube=document.querySelector('.view-cube');
  const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
  await Promise.all(pending);
  return {...row,rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
   samples:[sim.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,stock.bottom]].map(p=>faceProjection(p)),
   timeline:controls.map(k=>box(el(k))),fields:[box(el('region')),box(el('quality'))],
   cube:box(cube),home:box(cube?.querySelector('.cube-home')),contactBox:box(el('contact')),
   safetyBox:box(el('safety')),playBox:box(play)};
 }
 const observer=new MutationObserver(()=>{
  const row=sample();
  frames.push(row);
  if(!row.playing||row.time>=limit||!row.same||row.speed!==1){
   done=true;
   observer.disconnect();
  }
 });
 function clicked(e){
  clicks.push({trusted:e.isTrusted,paused:sim.safety.paused,playing:simPlaying,time:sim.time});
 }
 return {stable,done:()=>done,arm(){
  play.addEventListener('click',clicked,true);
  observer.observe(play,{attributes:true,attributeFilter:['data-playing']});
 },async finish(){
  observer.disconnect();
  play.removeEventListener('click',clicked,true);
  await Promise.all(pending);
  const [start,...ticks]=frames;
  return {clicks,start,frames:ticks,limit};
 }};
}

function checkTrace(trace,stop,lastEnd){
 const {clicks,start,frames,limit}=trace;
 assert.deepEqual(clicks,[{trusted:true,paused:true,playing:false,time:stop.time}]);
 assert.ok(start.playing&&!start.paused&&start.last===0&&frames.length>=2);
 for(const row of [start,frames[0]]){
  for(const k of ['time','target','revision','position','volume','index','heights','hit','alertHit']){
   assert.deepEqual(row[k],stop[k],'resume changed '+k);
  }
  assert.ok(row.playing&&!row.paused&&row.acknowledged);
  assert.deepEqual(row.ack,stop.hit);
  assert.equal(row.level,'collision');
  assert.equal(row.alertTitle,'Possível colisão');
  assert.ok(row.contact.startsWith(row.alertTitle)&&!row.contact.includes('Pausa automática'));
  assert.match(row.texts[4],/Pausar$/);
 }
 let previous=start;
 trace.ticks=[];
 for(const row of frames){
  // Automatic pause resets simLast and replaces the requested target with
  // the stop time. simLastDraw still holds that request's rAF timestamp.
  const now=row.paused?row.lastDraw:row.last;
  assert.ok(previous.playing&&now>previous.last&&row.same&&row.speed===1);
  const dt=previous.last?Math.min(.1,(now-previous.last)/1000):0;
  const wanted=Math.abs(previous.target-previous.time)>=1e-7?previous.target:previous.target+dt;
  trace.ticks.push(now);
  row.requestedTarget=wanted;
  assert.ok(wanted<=lastEnd&&row.time>=previous.time&&row.time<=wanted);
  assert.ok(row.revision>=previous.revision&&row.volume>=previous.volume);
  assert.equal(row.heights.length,64);
  if(row.paused){
   assert.ok(!row.playing&&!row.acknowledged&&row.hit?.collision&&row.frame===0&&row.last===0);
   assert.equal(row.target,row.time);
  }else{
   assert.ok(row.playing);
   assert.equal(row.target,wanted);
  }
  previous=row;
 }
 assert.ok(previous.paused||previous.time>=limit);
 trace.reason=previous.paused?'second-stop':'window';
}

require('./assembly-reference.cjs')({name:'region-resume',file:__filename,ops:['parallel'],
 async check({page,by,hit,region,progress,mode,record,probe,dir,hash}){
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
  const control=run.states.find(s=>s.state==='detail');

  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.getElementById('assembly-mode').value==='fixed'&&
   document.getElementById('sim-speed').value==='1'&&sim.stock.quality==='detail'&&!sim.stock.region&&
   !sim.time&&!simTarget&&!simFrame&&!simPlaying&&!sim.safety.paused&&!sim.safety.event&&
   !sim.safety.checkpoint().acknowledged&&!sim.stock.undercut&&!sim.stock.barrelBands&&
   !sim.stock.voids&&!sim.displayStock&&!sim.indexed&&!sim.cylindrical));
  const {setup,segments,count}=await page.evaluate(inputs);
  const {motion}=setup;
  assert.deepEqual({...setup,motion:motion.slice(0,3)},run.setup);
  assert.ok(motion.length>3&&motion.length<=count&&segments.length===motion.length);
  for(const [i,s] of motion.entries()){
   assert.ok(s.end>s.start&&s.profile&&segments[i].operation===0);
   if(i){
    assert.deepEqual(s.a,motion[i-1].b);
    assert.equal(s.start,motion[i-1].end);
   }
  }
  const limit=motion[2].end+.3,lastEnd=motion.at(-1).end;
  assert.ok(lastEnd>=limit+.1);
  Object.assign(record,{setup,segments,count});

  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  await park();
  await progress.press('End');
  await page.waitForFunction(end=>sim.safety.paused||sim.time>=end||simPlaying,
   motion[2].end,{timeout:45000});
  const watch=await page.evaluateHandle(observe,limit);
  async function capture(state){
   await park();
   const row=await watch.evaluate(m=>m.stable());
   assert.ok(row.same&&row.speed===1&&row.paused&&!row.playing&&!row.frame&&!row.acknowledged);
   assert.ok(row.hit?.collision&&row.target===row.time&&row.contactBox&&row.playBox&&row.toolVisible);
   assert.match(row.texts[4],/Continuar simulação$/);
   if(!probe){
    const file=mode+'-'+state+'.png';
    const bytes=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(bytes)};
   }
   record.states.push({state,...row});
   return row;
  }
  try{
   const stop=await capture('stop');
   for(const k of ['time','target','position','kind','index','hit','revision','volume','heights','progress',
    'quality','selected','region','stockQuality','nx','ny','focus','texts','alertTitle','alertHit',
    'contact','level','rect','view','samples']){
    assert.deepEqual(stop[k],control[k],mode+' stop '+k);
   }
   await watch.evaluate(m=>m.arm());
   await hit('#sim-play');
   await page.waitForFunction(m=>m.done(),watch,{timeout:15000});
   const trace=await watch.evaluate(m=>m.finish());
   checkTrace(trace,stop,lastEnd);
   record.trace=trace;
   const last=trace.frames.at(-1);
   if(last.paused){
    const next=await capture('second-stop');
    for(const k of ['time','target','position','index','hit','revision','volume','heights','texts']){
     assert.deepEqual(next[k],last[k],mode+' second-stop '+k);
    }
   }
   // In the window case the context closes without another input. Do not
   // attribute a late screenshot of moving material to an earlier tick.
   console.log(mode,trace.reason,motion.length,'motions',trace.ticks.length,'ticks',
    stop.time,last.time,last.index,last.revision,last.hit);
  }finally{await watch.dispose()}
 }}).catch(e=>{console.error(e);process.exitCode=1});
