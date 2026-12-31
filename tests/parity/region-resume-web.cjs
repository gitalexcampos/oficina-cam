// Replay a single acknowledged shank contact. Only the linear feeds and
// the original rAF timestamps enter the player. A separate negative test
// of the Rust harness runs only after the last paired capture.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');

module.exports=async({page,mode,tablet,read,write,route,press,focus,park,metrics,settle,save,reset,cycle})=>{
 const source=cycle?'region-resume-reset':'region-resume';
 const raw=readFileSync(join(__dirname,'../../artifacts/131',source,'reference/report.json'));
 assert.equal(createHash('sha256').update(raw).digest('hex'),
  cycle?'233defd6600513ab41525947068b3293de901bfdcc8c0aa2bf9b77c1d7a47eca':'5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773');
 const run=JSON.parse(raw).runs.find(r=>r.mode===mode&&r.op==='parallel');
 assert.ok(run.passed&&!run.errors.length&&run.hasTouch===tablet);
 const {states,trace,setup}=run;
 assert.deepEqual(states.map(s=>s.state),cycle?['stop','second-stop','reset','again']:['stop','second-stop']);
 assert.equal(trace.reason,'second-stop');
 assert.equal(setup.motion.findIndex(s=>s.arc),31);
 const numbers=ext=>read(mode+ext).toString('utf8').trim().split(/\s+/).map(Number);
 const feeds=numbers('.feeds'),ticks=numbers('.ticks');
 assert.ok(feeds.length===28*16&&feeds.every(Number.isFinite));
 for(let i=0;i<28;i++){
  const s=setup.motion[i+3],p=s.profile;
  assert.ok(s.kind==='cut'&&!s.arc);
  assert.deepEqual(feeds.slice(i*16,i*16+16),[...s.a,...s.b,s.start,s.end,p.length,p.entrySpeed,
   p.exitSpeed,p.peakSpeed,p.acceleration,p.accelerationTime,p.cruiseTime,p.accelerationDistance]);
 }
 assert.deepEqual(ticks,trace.ticks);
 assert.ok(ticks.length===2&&ticks[1]>ticks[0]&&ticks[0]>0);
 await page.evaluate(feeds=>{
  const p=window.detailProbe;
  p.control_clock(true);
  p.prepare_resume(new Float64Array(feeds));
 },feeds);
 await settle();

 const speed=()=>page.evaluate(()=>window.detailProbe.panel()[14]);
 for(let i=0;i<40&&await speed()!==3;i++)await press('Shift+Tab');
 assert.equal(await speed(),3);
 await press('Home');
 assert.equal(await page.evaluate(()=>window.detailProbe.playback_metrics()[16]),1);
 await focus('progress');
 await press('End');
 const first=await save('stop',1,0);

 const lines=[];
 async function capture(s,tick){
  const {v,box,words}=await page.evaluate(()=>{
   const p=window.detailProbe;
   return {v:Array.from(p.playback_metrics()),box:Array.from(p.play_boxes().slice(0,4)),words:p.play_labels()};
  });
  assert.equal(v.length,17);
  assert.ok(box.length===4&&box.every(Number.isFinite)&&box[2]>0&&box[3]>0);
  assert.ok(!/[\r\n]/.test(words)&&words.split('\t').length===9);
  if(tick){
   assert.deepEqual(v,tick.v,'redraw changed the sampled state');
   assert.equal(tick.labels,words+'\n');
  }
  assert.deepEqual(v,[s.target,s.last,s.time,+s.playing,+s.paused,3,s.index,...s.position,
   s.revision,s.volume,s.progress,+s.hit.collision,s.hit.fraction,s.hit.gap,s.speed]);
  lines.push([...v,...box].join(' ')+'\t'+words);
  return box;
 }

 const [x,y,w,h]=await capture(states[0]);
 const {width,height}=page.viewportSize();
 assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height);
 if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
 else await page.mouse.click(x+w/2,y+h/2);
 await park();
 await settle();
 await capture(trace.start);

 for(const [i,t] of ticks.entries()){
  const tick=await page.evaluate(t=>{
   const p=window.detailProbe;
   const before=p.playback_metrics();
   if(before[3]!==1||before[4]!==0)throw Error('Cannot sample through a pause');
   const [data,labels]=p.sample_ticks(new Float64Array([t]));
   if(data.length!==18+2*data[17])throw Error('Expected one frame with sparse height updates');
   return {v:Array.from(data.slice(0,17)),labels};
  },t);
  await settle();
  await capture(trace.frames[i],tick);
 }

 const end=await metrics();
 assert.deepEqual([end[37],end[41],end[88],end[89]],[4,1,1,0]);
 await save('second-stop',1,0);
 assert.equal(lines.length,4);
 write(mode+'.'+route+'.resume',lines.join('\n')+'\n');
 if(process.env.OFICINA_LIVE_RESUME==='guard'){
  // Isolated Rust diagnostic. Never issue this request in the main reference.
  if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await park();
  await settle();
  assert.equal(await page.evaluate(()=>window.detailProbe.playback_refusal()),'unverified continuation');
  assert.deepEqual(await metrics(),end);
  const digest=await page.evaluate(async()=>{
   const bits=await crypto.subtle.digest('SHA-256',window.detailProbe.heights());
   return Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,'0')).join('');
  });
  assert.equal(digest,states[1].heights);
  await reset();
  const zero=await metrics();
  const late=await page.evaluate(t=>{
   const p=window.detailProbe;
   if(p.playback_refusal())throw Error('reset did not clear refusal');
   const [data,labels]=p.sample_ticks(new Float64Array([t]));
   return [data.length,labels,p.playback_refusal(),p.heights().every(z=>z===0)];
  },ticks[1]+250);
  assert.deepEqual(late,[0,'','inactive clock',true]);
  await settle();
  assert.deepEqual(await metrics(),zero);
  await reset();
  assert.equal(await page.evaluate(()=>window.detailProbe.playback_refusal()),'');
  write(mode+'.'+route+'.guard.json',JSON.stringify({digest,late})+'\n');
  console.log(mode,route,'extra continuation and delayed sample refused');
 }
 if(!cycle)return;
 await reset();
 const zero=await save('reset',1,0,0);
 assert.deepEqual(zero.v.slice(36,42),[3,5,0,0,0,0]);
 assert.equal(zero.v[44],-1);
 assert.equal(zero.digest,states[2].heights);
 const stable=await page.evaluate(async()=>{
  const p=window.detailProbe;
  const sample=()=>[...p.playback_metrics(),p.heights().every(v=>v===0),p.playback_refusal()];
  const frames=[sample()];
  for(let i=0;i<4;i++){
   await new Promise(done=>requestAnimationFrame(done));
   frames.push(sample());
  }
  await new Promise(done=>setTimeout(done,250));
  return [...frames,sample()];
 });
 const cleared=[0,0,0,0,0,0,0,...states[2].position,5,0,0,-1,-1,-1,1,true,''];
 for(const frame of stable)assert.deepEqual(frame,cleared);
 assert.deepEqual(await metrics(),zero.v);
 await focus('progress');
 await press('End');
 const again=await save('again',1,0);
 assert.equal(again.digest,first.digest);
 assert.deepEqual(again.v.slice(0,37),first.v.slice(0,37));
 assert.deepEqual(again.v.slice(38),first.v.slice(38));
 write(mode+'.'+route+'.idle.json',JSON.stringify(stable)+'\n');
};
