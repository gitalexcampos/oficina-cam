// Real egui input starts playback. Feed only the sequence of animation timestamps
// to the clock. Compare every state, including between the two visual checkpoints.
'use strict';
const assert=require('node:assert/strict');
async function exercise({page,r,route,put}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const settle=async()=>{
  await page.waitForTimeout(145);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
 };
 const press=async(kind)=>{
  const [x,y,w,h]=await page.evaluate(kind=>{
   const p=window.detailProbe;
   return Array.from(kind==='speed'?p.panel().slice(9,13):p.play_boxes().slice(kind==='play'?0:4,kind==='play'?4:8));
  },kind);
  assert.ok(w>0&&h>0);
  if(r.hasTouch)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await settle();
 };
 const choose=async speed=>{
  if(await page.evaluate(()=>window.detailProbe.play_boxes()[13])===speed)return;
  await press('speed');
  await page.keyboard.press('Home');
  for(let i=0;i<[1,10,50,200].indexOf(speed);i++)await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await settle();
  assert.equal(await page.evaluate(()=>window.detailProbe.play_boxes()[13]),speed);
 };
 const words=(name,v)=>put(name,Buffer.from(new Float64Array(v).buffer));
 const save=async(name,shot=true)=>{
  await settle();
  const m=await page.evaluate(async shot=>{
   const p=window.detailProbe;
   const heights=shot?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p.heights())),
    v=>v.toString(16).padStart(2,'0')).join(''):null;
   return {boxes:Array.from(p.play_boxes()),values:Array.from(p.playback_metrics()),text:p.play_labels(),heights};
  },shot);
  words(name+'.metrics',m.values);
  words(name+'.boxes',m.boxes);
  put(name+'.labels',m.text);
  if(shot){
   put(name+'.digest',m.heights);
   put(name+'.png',await page.screenshot());
  }
  return m.values;
 };
 await page.evaluate(()=>window.detailProbe.control_clock(true));
 if(r.manual)return require('./manual-check.cjs').exercise({page,r,route,put,save,press,choose,settle,words});
 for(const {id,frames,speed} of r.series){
  const name=route+'-'+id+'-';
  await choose(speed);
  await press('reset');
  await save(name+'reset');
  await press('play');
  await save(name+'start',false);
  const {data,labels}=await page.evaluate(timestamps=>{
   const [words,labels]=window.detailProbe.sample_ticks(new Float64Array(timestamps));
   return {data:Array.from(words),labels};
  },frames.slice(2).map(f=>f.now));
  words(name+'frames.metrics',data);
  put(name+'frames.labels',labels);
  const end=await save(name+'pause');
  assert.deepEqual(end.slice(3,5),[0,1]);
  console.log('Published',route,id,frames.length-2,backend);
 }
 await page.evaluate(()=>window.detailProbe.control_clock(false));
 await choose(200);
 await press('reset');
 await press('play');
 await page.waitForFunction(()=>window.detailProbe.playback_metrics()[4]===1,null,{timeout:20000});
 const end=await save(route+'-'+r.mode+'-live');
 assert.ok(!end[3]&&end[4]&&end[2]>7.47&&end[2]<7.48);
 await press('play');
 assert.deepEqual(await page.evaluate(()=>Array.from(window.detailProbe.playback_metrics())),end);
}
module.exports={exercise,measure:args=>require('./play-measure.cjs')(args)};
