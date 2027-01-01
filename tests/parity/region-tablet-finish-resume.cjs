// One trusted Continue after the actual Finish inspection in each tablet orientation.
// --probe stops BEFORE Continue. The final run never activates Play twice.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {endianness}=require('node:os');
const finishHash='376921e6275a56734a2a6191a33056905da78d054f0be3e6f292b2bf82ac34ed';
const resumeHash='5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773';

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
 const owner=sim,stock=sim.stock,monitor=sim.safety,parameters=sim.currentParameters;
 const heights=[],clickTypes=[];
 const el=k=>document.getElementById('sim-'+k),play=el('play');
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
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
   same:owner===sim&&stock===s&&parameters===sim.currentParameters&&monitor===m,
   project:{revision:projectRevision,edits:cameraEdits,dirty:projectDirty,version,offset:activeWorkOffset()},
   appearance:stockAppearance(),scroll:document.querySelector('.inspector-content').scrollTop,
   quality:el('quality').value,selected:el('region').value,region:s.region?.id??'',stockQuality:s.quality,
   nx:s.nx,ny:s.ny,speed:Number(el('speed').value),progress:Number(el('progress').value),
   focus:document.activeElement.id,ring:document.activeElement.matches(':focus-visible'),
   level:el('safety').dataset.level,alertTitle:el('alert-title').textContent,
   alertHit:el('alert-hit').textContent,contact:el('contact').hidden?'':el('contact').textContent,
   toolVisible:el('show-tool').checked,
   texts:['time','position','volume','state','play','percent'].map(k=>el(k).textContent)};
  // Freeze at the publication itself. Do the base64 transfer only once the clock has stopped.
  const data=s.heights.slice();
  row.buffer=heights.push(data)-1;
  pending.push(digest(data).then(value=>{row.heights=value}));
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
   safetyBox:box(el('safety')),playBox:box(play),inspectBox:box(el('inspect')),
   detail:el('detail').textContent,duration:sim.plan.duration,
   paths:await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)))};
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
  clickTypes.push(e.pointerType);
  clicks.push({trusted:e.isTrusted,paused:sim.safety.paused,playing:simPlaying,time:sim.time});
 }
 return {stable,done:()=>done,bytes(i){
  const values=heights[i];
  if(!(values instanceof Float64Array)||values.length!==576*576)throw Error('Unexpected stock buffer');
  const bytes=new Uint8Array(values.buffer,values.byteOffset,values.byteLength);
  let text='';
  for(let j=0;j<bytes.length;j+=8192)text+=String.fromCharCode(...bytes.subarray(j,j+8192));
  return btoa(text);
 },arm(){
  play.addEventListener('click',clicked,true);
  observer.observe(play,{attributes:true,attributeFilter:['data-playing']});
 },async finish(){
  observer.disconnect();
  play.removeEventListener('click',clicked,true);
  await Promise.all(pending);
  const [start,...ticks]=frames;
  return {clicks,clickTypes,start,frames:ticks,limit};
 }};
}

function checkTrace(trace,stop,lastEnd){
 const {clicks,start,frames,limit}=trace;
 assert.deepEqual(trace.clickTypes,['touch']);
 assert.deepEqual(clicks,[{trusted:true,paused:true,playing:false,time:stop.time}]);
 assert.ok(start.playing&&!start.paused&&start.last===0&&frames.length>=2);
 for(const row of [start,...frames]){
  assert.deepEqual([row.same,row.nx,row.ny,row.speed,row.region,row.selected,row.quality,row.stockQuality],
   [true,576,576,1,'','','finish','finish']);
  assert.deepEqual(row.project,stop.project);
  assert.deepEqual(row.appearance,stop.appearance);
 }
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

function reference(dir,mode,name,expected,hash){
 const data=fs.readFileSync(join(dir,'..','..',name,'reference','report.json'));
 assert.equal(hash(data),expected);
 const report=JSON.parse(data);
 assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 const script=file=>hash(fs.readFileSync(join(__dirname,file),'utf8').replaceAll('\r\n','\n'));
 assert.equal(report.producer,script('assembly-reference.cjs'));
 assert.equal(report.script,script(name+'.cjs'));
 const prior=report.runs.find(r=>r.mode===mode&&r.op==='parallel');
 assert.ok(prior?.passed&&!prior.errors.length);
 return prior;
}

function profiles(data,control){
 for(const key of ['setup','segments','count'])assert.deepEqual(data[key],control[key],key);
 const {setup:{motion},segments}=data;
 assert.equal(motion.findIndex(s=>s.arc),31);
 for(let i=1;i<=30;i++){
  const s=motion[i],m=segments[i];
  assert.deepEqual([s.kind,s.arc,m.link,m.microLift,m.smoothLoop,m.operation,m.path],
   [i===1?'plunge':'cut',false,false,false,false,0,0]);
  assert.deepEqual([s.start,s.a],[motion[i-1].end,motion[i-1].b]);
  assert.ok(s.end>s.start&&s.profile.length>0);
 }
 const coverageEnd=motion[30].end,limit=motion[2].end+.3;
 assert.equal(coverageEnd,motion[31].start);
 assert.ok(limit+.1<coverageEnd);
 return {coverageEnd,limit};
}

require('./assembly-reference.cjs')({name:'region-tablet-finish-resume',file:__filename,ops:['parallel'],
 async check({page,by,mode,region,progress,record,hasTouch,probe,dir,hash}){
  if(!hasTouch){
   record.resume={applicable:false,reason:'tablet finish inspection'};
   return;
  }
  assert.equal(endianness(),'LE');
  const prior=reference(dir,mode,'region-tablet-finish',finishHash,hash);
  const resume=reference(dir,mode,'region-resume',resumeHash,hash);
  const initial=prior.states.find(s=>s.state==='stop');
  const finished=prior.states.find(s=>s.state==='inspect-finish');
  record.reference={finishHash,resumeHash};
  record.tape=[];
  page.on('console',event=>{
   if(event.type()==='error')record.errors.push('console: '+event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  const settled=()=>page.waitForFunction(()=>sim.safety.paused&&!simPlaying&&!simFrame&&simTarget===sim.time,
   null,{timeout:45000});
  await settled();
  const original=await page.evaluateHandle(()=>({sim,result,model,assembly}));
  const before=await page.evaluate(inputs);
  profiles(before,resume);
  async function target(id,expected){
   const live=await page.evaluate(async id=>{
    const el=document.getElementById(id);
    const {x,y,width,height}=el.getBoundingClientRect();
    const center=[x+width/2,y+height/2];
    const bits=await crypto.subtle.digest('SHA-256',sim.stock.heights);
    const valid=simActive&&simulationPanelOpen&&!simPlaying&&!simFrame&&sim.safety.paused&&
     !sim.safety.checkpoint().acknowledged&&!sim.stock.region&&!sim.stock.undercut&&!sim.displayStock&&
     !sim.indexed&&!sim.cylindrical&&!sim.stock.barrelBands&&!sim.stock.voids&&
     document.getElementById('assembly-mode').value==='fixed'&&document.getElementById('sim-speed').value==='1';
    return {center,valid,enabled:!el.disabled&&el.contains(document.elementFromPoint(...center)),time:sim.time,
     hash:Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('')};
   },id);
   assert.ok(live.enabled&&live.valid,id);
   assert.equal(live.time,expected.clock.time);
   assert.equal(live.hash,expected.stock.heights.hash);
   assert.deepEqual(live.center,expected.nodes[id==='sim-play'?'play':'inspect'].center);
   return live.center;
  }
  const inspect=await target('sim-inspect',initial);
  record.tape.push({state:'inspect-finish',type:'tap',control:'inspect',selector:'#sim-inspect',center:inspect});
  await page.touchscreen.tap(...inspect);
  await settled();
  const rebuilt=await original.evaluate(old=>old.sim!==sim&&old.sim.stock!==sim.stock&&old.sim.safety!==sim.safety&&
   old.result===result&&old.model===model&&old.assembly===assembly);
  await original.dispose();
  assert.ok(rebuilt,'expected a fresh monitor and stock on the same assembly');
  const proposed=await page.evaluate(inputs);
  const {coverageEnd,limit}=profiles(proposed,before);
  Object.assign(record,proposed,{coverageEnd});
  const center=await target('sim-play',finished);
  const watch=await page.evaluateHandle(observe,limit);
  try{
   async function capture(state){
    const row=await watch.evaluate(m=>m.stable());
    assert.ok(row.same&&row.speed===1&&row.paused&&!row.playing&&!row.frame&&!row.acknowledged);
    assert.ok(row.hit?.collision&&row.target===row.time&&row.contactBox&&row.playBox&&row.toolVisible);
    assert.deepEqual([row.nx,row.ny,row.region,row.quality,row.stockQuality],[576,576,'','finish','finish']);
    assert.match(row.texts[4],/Continuar simulação$/);
    assert.deepEqual({...row.project,paths:row.paths},finished.project);
    assert.deepEqual(row.appearance,finished.appearance);
    if(!probe){
     const file=mode+'-'+state+'.png';
     const png=await page.screenshot();
     fs.writeFileSync(join(dir,file),png,{flag:'wx'});
     row.shot={file,hash:hash(png)};
    }
    record.states.push({state,...row});
    return row;
   }
   const stop=await capture('stop');
   assert.deepEqual([stop.time,stop.revision,stop.position,stop.volume,stop.heights,stop.rect],
    [finished.clock.time,finished.stock.revision,finished.position,finished.stock.removed,finished.stock.heights.hash,
     finished.nodes.canvas.box]);
   assert.deepEqual([stop.hit.component,stop.hit.obstacle,stop.hit.collision,stop.hit.fraction,stop.hit.gap],finished.hit);
   assert.deepEqual(record.errors,[]);
   if(probe){
    console.log(mode,'preflight only',stop.time,coverageEnd,center);
    return;
   }
   record.tape.push({state:'resume',type:'tap',control:'play',selector:'#sim-play',center});
   await watch.evaluate(m=>m.arm());
   await page.touchscreen.tap(...center);
   await page.waitForFunction(m=>m.done(),watch,{timeout:15000});
   const trace=await watch.evaluate(m=>m.finish());
   record.trace=trace;
   checkTrace(trace,stop,coverageEnd);
   const last=trace.frames.at(-1);
   assert.ok(last.paused,'inconclusive: no further pause inside the verified window');
   {
    const next=await capture('second-stop');
    for(const k of ['time','target','position','index','hit','revision','volume','heights','texts']){
     assert.deepEqual(next[k],last[k],mode+' second-stop '+k);
    }
   }
   // A window without another stop is inconclusive. Never issue a second
   // click, and never pair an in-motion screenshot with a previous tick.
   const saved=new Map();
   for(const row of [...record.states,trace.start,...trace.frames]){
    if(!saved.has(row.heights)){
     const encoded=await watch.evaluate((m,i)=>m.bytes(i),row.buffer);
     const bytes=Buffer.from(encoded,'base64');
     assert.equal(bytes.length,576*576*8);
     assert.equal(hash(bytes),row.heights);
     const file=mode+'-heights-'+row.buffer+'.f64';
     fs.writeFileSync(join(dir,file),bytes,{flag:'wx'});
     saved.set(row.heights,file);
    }
    row.heightsFile=saved.get(row.heights);
    delete row.buffer;
   }
   console.log(mode,trace.reason,trace.ticks,stop.time,last.time,last.index,last.revision,last.hit);
  }catch(error){
   if(!probe)fs.writeFileSync(join(dir,mode+'-incomplete.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
   throw error;
  }finally{await watch.dispose()}
 }}).catch(error=>{console.error(error);process.exitCode=1});
