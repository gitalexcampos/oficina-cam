// Repeat the first shank stop after a single continuation and a real Reset.
// No Play event is sent at the second stop. Only public DOM inputs drive time.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {inputs}=require('./region-resume-ui.cjs');

// Read the unchanged fixture and the same full proposed segments. Never use
// the interrupted endpoint as a motion input.
function fixture(){
 const {operation,tool,diameter,step,marginX,marginY,resolution}=result.p;
 const mount=sim.safety.tool(sim.currentParameters),motion=[],segments=[];
 for(const s of simulationMotionSegments(sim.result,sim.timingProfile)){
  const {kind,a,b,start,end,motion:profile,arc}=s;
  motion.push({kind,a,b,start,end,profile,arc:!!arc});
  segments.push({path:s.pathIndex,point:s.pointIndex??null,operation:s.operationIndex??0,
   feed:s.feed,link:!!s.link,microLift:!!s.microLift,smoothLoop:!!s.smoothLoop});
  if(arc)break;
 }
 return {setup:{operation,tool,diameter,step,marginX,marginY,resolution,size:result.modelSize,
  offset:activeWorkOffset(),duration:sim.plan.duration,initial:sim.plan.start.slice(),motion,
  components:mount.components.map(({name,low,high,radius})=>({name,low,high,radius})),
  margin:sim.safety.margin,missing:mount.missing,fixtures:fixtureManager?.getFixtures()?.length??0,
  instances:[...document.getElementById('sim-region').options].map(o=>o.value)},
  segments,count:sim.plan.segmentCount};
}

// Observe both sides of Reset in the page. The ordinary click listener runs
// after the app's onclick, before any later message or animation frame.
function recorder(limit){
 const owner=sim,stock=sim.stock,parameters=sim.currentParameters;
 const el=k=>document.getElementById('sim-'+k),play=el('play'),reset=el('reset');
 const next=()=>new Promise(done=>requestAnimationFrame(done));
 const hit=h=>h?{component:h.component,obstacle:h.obstacle,collision:h.collision,
  fraction:h.fraction,gap:h.gap}:null;
 async function sample(){
  const m=sim.safety,c=m.checkpoint(),s=sim.stock;
  const row={time:sim.time,target:simTarget,last:simLast,lastDraw:simLastDraw,frame:simFrame,
   playing:simPlaying,paused:m.paused,acknowledged:!!c.acknowledged,ack:hit(c.acknowledged),
   recent:hit(c.recent),hit:hit(m.event),position:sim.position.slice(),index:sim.index,kind:sim.kind,
   path:sim.pathIndex,operation:sim.operationIndex,revision:s.revision,volume:s.removed,
   same:sim===owner&&s===stock&&parameters===sim.currentParameters,
   nx:s.nx,ny:s.ny,region:s.region?.id??'',stockQuality:s.quality,selected:el('region').value,
   quality:el('quality').value,speed:+el('speed').value,progress:+el('progress').value,
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   level:el('safety').dataset.level,alertTitle:el('alert-title').textContent,
   alertHit:el('alert-hit').textContent,toolVisible:el('show-tool').checked,
   contact:el('contact').hidden?'':el('contact').textContent,
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent)};
  const bits=await crypto.subtle.digest('SHA-256',s.heights);
  row.heights=Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('');
  return row;
 }
 async function stable(){
  await next();await next();
  const row=await sample(),b=document.getElementById('view').getBoundingClientRect();
  function box(e){
   if(!e||!e.getClientRects().length||getComputedStyle(e).visibility!=='visible')return null;
   const r=e.getBoundingClientRect();
   return r.width&&r.height?[r.x-b.x,r.y-b.y,r.width,r.height]:null;
  }
  const cube=document.querySelector('.view-cube');
  const controls=['timeline','timeline-handle','timeline-reset','reset','time','position','volume','progress','percent'];
  return {...row,rect:[b.x,b.y,b.width,b.height],view:[yaw,pitch,roll,panX,panY,zoom],
   samples:[row.position,[0,0,0],[72,0,0],[0,72,0],[72,72,0],[36,36,stock.bottom]].map(p=>faceProjection(p)),
   timeline:controls.map(k=>box(el(k))),fields:[box(el('region')),box(el('quality'))],
   cube:box(cube),home:box(cube?.querySelector('.cube-home')),contactBox:box(el('contact')),
   safetyBox:box(el('safety')),playBox:box(play)};
 }
 const clicks=[],frames=[],requests=[],resets=[];
 let immediate,done=false;
 const click=e=>({trusted:e.isTrusted,paused:sim.safety.paused,playing:simPlaying,time:sim.time});
 play.addEventListener('click',e=>clicks.push(click(e)),true);
 reset.addEventListener('click',e=>resets.push(click(e)),true);
 reset.addEventListener('click',()=>{immediate=sample()},{once:true});
 el('progress').addEventListener('input',e=>requests.push([e.isTrusted,+e.target.value]),true);
 const observer=new MutationObserver(()=>{
  frames.push(sample());
  if(!simPlaying||sim.time>=limit||sim!==owner){
   observer.disconnect();
   done=true;
  }
 });
 return {stable,arm:()=>observer.observe(play,{attributes:true,attributeFilter:['data-playing']}),
  done:()=>done,actions:()=>({clicks,resets,requests}),
  async trace(){
   const [start,...rest]=await Promise.all(frames);
   return {clicks,start,frames:rest,limit};
  },
  async afterReset(){
   const samples=[];
   for(let i=0;i<4;i++){await next();samples.push(await sample())}
   await new Promise(done=>setTimeout(done,250));
   samples.push(await sample());
   return {immediate:await immediate,samples};
  }};
}

function equalFields(row,base,keys){
 for(const k of keys)assert.deepEqual(row[k],base[k],k);
}
const cut=['time','target','position','kind','index','volume','heights','progress','hit',
 'paused','playing','acknowledged','ack','level','contact','alertTitle','alertHit','texts'];

require('./assembly-reference.cjs')({name:'region-resume-reset',file:__filename,ops:['parallel'],
 async check({page,by,hit,region,progress,mode,record,probe,dir,hash}){
  const script=name=>hash(fs.readFileSync(join(__dirname,name+'.cjs'),'utf8').replaceAll('\r\n','\n'));
  function reference(name,digest){
   const raw=fs.readFileSync(join('artifacts/131',name,'reference/report.json'));
   assert.equal(hash(raw),digest);
   const ref=JSON.parse(raw);
   assert.equal(ref.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
   assert.equal(ref.producer,script('assembly-reference'));
   assert.equal(ref.script,script(name));
   const run=ref.runs.find(r=>r.mode===mode&&r.op==='parallel');
   assert.ok(run.passed&&!run.errors.length);
   assert.deepEqual([record.width,record.height,record.hasTouch],[run.width,run.height,run.hasTouch]);
   return run;
  }
  const base=reference('region-resume','5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
  const zero=reference('region-live','75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c')
   .states.find(s=>s.state==='reset');
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(()=>document.getElementById('assembly-mode').value==='fixed'&&
   document.getElementById('sim-speed').value==='1'&&sim.stock.quality==='detail'&&!sim.stock.region&&
   !sim.time&&!simTarget&&!simFrame&&!simPlaying&&!sim.safety.paused&&!sim.safety.event&&
   !sim.safety.checkpoint().acknowledged&&!sim.stock.undercut&&!sim.stock.barrelBands&&
   !sim.stock.voids&&!sim.displayStock&&!sim.indexed&&!sim.cylindrical));
  Object.assign(record,await page.evaluate(fixture));
  equalFields(record,base,['setup','segments','count']);
  const view=await by('#view').boundingBox();
  const park=()=>page.mouse.move(view.x+view.width/2,view.y+view.height/2);
  const watch=await page.evaluateHandle(recorder,base.trace.limit);

  async function capture(state){
   await park();
   const row=await watch.evaluate(m=>m.stable());
   assert.ok(row.same&&!row.playing&&!row.frame&&!row.last&&!row.acknowledged&&row.time===row.target);
   assert.deepEqual([row.speed,row.region,row.quality,row.nx,row.ny],[1,'','detail',288,288]);
   if(state!=='reset'){
    assert.ok(row.paused&&row.level==='collision'&&row.contactBox&&row.playBox&&row.toolVisible);
    assert.deepEqual([row.hit?.component,row.hit?.obstacle,row.hit?.collision],['shank','stock',true]);
    assert.match(row.texts[4],/Continuar simulação$/);
   }
   if(!probe){
    const file=mode+'-'+state+'.png';
    const image=await page.screenshot({path:join(dir,file)});
    row.shot={file,hash:hash(image)};
   }
   record.states.push({state,...row});
   return row;
  }
  async function end(state){
   await progress.press('End');
   await page.waitForFunction(end=>sim.safety.paused||simPlaying||sim.time>=end,
    record.setup.motion[2].end,{timeout:45000});
   const row=await capture(state);
   equalFields(row,base.states[0],[...cut,'focus','view','samples']);
   return row;
  }
  try{
   await park();
   const stop=await end('stop');
   assert.equal(stop.revision,3);
   await watch.evaluate(m=>m.arm());
   await hit('#sim-play');
   await page.waitForFunction(m=>m.done(),watch,{timeout:15000});
   const trace=record.trace=await watch.evaluate(m=>m.trace());
   const [first,last]=trace.frames;
   assert.equal(trace.frames.length,2);
   for(const f of [trace.start,first]){
    assert.ok(f.same&&f.playing&&!f.paused&&f.acknowledged&&f.speed===1);
    equalFields(f,stop,['time','target','position','revision','volume','heights','hit']);
    assert.deepEqual(f.ack,stop.hit);
   }
   assert.ok(last.paused&&!last.playing&&!last.acknowledged&&last.speed===1);
   trace.reason='second-stop';
   trace.ticks=[first.last,last.lastDraw];
   assert.ok(trace.start.last===0&&trace.ticks[1]>trace.ticks[0]);
   first.requestedTarget=stop.time;
   last.requestedTarget=first.time+Math.min(.1,(last.lastDraw-first.last)/1000);
   assert.ok(last.time>stop.time&&last.time<=last.requestedTarget&&last.volume>stop.volume);
   inputs(record); // Same validation of actual ticks and linear coverage as the resume UI.
   const second=await capture('second-stop');
   equalFields(second,last,[...cut,'revision']);
   assert.equal(second.revision,4);

   await hit('#sim-reset');
   const traceReset=record.resetTrace=await watch.evaluate(m=>m.afterReset());
   const reset=await capture('reset');
   equalFields(reset,zero,['time','position','index','progress','volume','heights','texts','focus']);
   assert.deepEqual([reset.revision,reset.kind,reset.path,reset.operation,reset.paused,reset.hit,
    reset.ack,reset.recent,reset.level,reset.contact,reset.contactBox],[5,'ready',0,0,false,null,
    null,null,'normal','',null]);
   for(const f of [traceReset.immediate,...traceReset.samples]){
    equalFields(f,reset,[...cut,'same','frame','last','lastDraw','revision','recent','path','operation','speed']);
   }
   const again=await end('again');
   equalFields(again,stop,[...cut,'focus','view','samples','playBox','timeline','safetyBox']);
   assert.equal(again.revision,reset.revision+2);
   const actions=record.actions=await watch.evaluate(m=>m.actions());
   assert.deepEqual(actions,{clicks:trace.clicks,resets:[{trusted:true,paused:true,playing:false,time:second.time}],
    requests:[[true,1000],[true,1000]]});
   console.log(mode,record.states.map(s=>[s.state,s.revision,s.time]),trace.ticks);
  }finally{await watch.dispose()}
 }}).catch(e=>{console.error(e);process.exitCode=1});
