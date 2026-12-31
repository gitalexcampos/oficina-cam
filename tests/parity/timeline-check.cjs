// Compare all the measured geometry, focus and stock independently from pixels.
// No candidate command receives a reference coordinate, height or safety state.
'use strict';
const assert=require('node:assert/strict');
async function exercise({page,r,route,put,range}){
 const backend=await page.evaluate(()=>window.detailProbe.backend());
 assert.equal(backend,route==='gpu'?'BrowserWebGpu':'Gl');
 const key=route+'-'+r.mode+'-';
 const events=[];
 const frame=async state=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const shot=['pause','drag','reset','middle','back','dwell','hit'].includes(state);
  const data=await page.evaluate(async ({shot,range})=>{
   const p=window.detailProbe;
   const metrics=Array.from(range?p.range():p.snapshot());
   const digest=shot?await crypto.subtle.digest('SHA-256',p.heights()):null;
   const heights=digest?Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''):null;
   return {metrics,heights,labels:range?p.labels():null};
  },{shot,range});
  events.push({state,...data});
  if(shot&&!process.argv.includes('--touch-probe'))put(key+state+'.png',await page.screenshot());
 };
 const point=index=>{
  const [x,y,w,h]=events.at(-1).metrics.slice(index*4,index*4+4);
  return [Math.floor(x+w/2),Math.floor(y+h/2)];
 };
 const hit=async index=>r.hasTouch?page.touchscreen.tap(...point(index)):page.mouse.click(...point(index));
 await frame('pause');
 if(range){
  await hit(7);
  await frame('middle');
  await page.mouse.click(...point(7));
  await frame('mouse');
  if(process.argv.includes('--touch-probe')){
   console.log('Touch and click',events.map(e=>[e.state,e.metrics[36],e.metrics[44]]));
   assert.deepEqual(events.map(e=>e.metrics[36]),[0,0,4]);
   return;
  }
  for(const [key,state] of [['End','end'],['ArrowLeft','back'],['ArrowRight','partial'],['Home','zero'],
   ['ArrowRight','dwell'],['PageUp','forward'],['PageDown','start'],['End','hit']]){
   await page.keyboard.press(key);
   await frame(state);
  }
 }else{
 await hit(1);
 await page.keyboard.press('ArrowUp');
 await frame('up');
 await page.keyboard.press('Shift+ArrowLeft');
 await frame('left');
 await page.keyboard.press('Home');
 await frame('home');
 const [x,y]=point(1);
 await page.mouse.move(x,y);
 await page.mouse.down();
 await page.mouse.move(x+62,y-95,{steps:5});
 await page.mouse.up();
 await frame('drag');
 await hit(2);
 await frame('restore');
 await hit(3);
 await page.waitForFunction(()=>window.detailProbe.snapshot()[37]===4,null,{timeout:15000}).catch(()=>{});
 await frame('reset');
 }
 put(key+'events.json',JSON.stringify({backend,events}));
 console.log(key,backend,events.map(e=>[e.state,...e.metrics.slice(0,2),e.metrics[36],e.metrics[37]].join('/')).join(' '));
}
function measure({reference,sha,raw,hash,ref,get,put,backends,PNG,range}){
 const rows=[];
 for(const r of reference.runs)for(const b of ['windows',...backends]){
  const key=b+'-'+r.mode+'-';
  const web=b==='windows'?null:JSON.parse(get(key+'events.json'));
  if(web){
   assert.equal(web.backend,b==='gpu'?'BrowserWebGpu':'Gl');
   assert.deepEqual(web.events.map(e=>e.state),r.states.map(s=>s.state));
  }
  for(const [n,s] of r.states.entries()){
   const name=key+s.state;
   const metrics=web?web.events[n].metrics:Array.from(new Float64Array(Uint8Array.from(get(name+'.metrics')).buffer));
   // The Windows harness sends a mouse click on both passes. Compare its
   // first click with the corresponding real mouse observation, not a tap.
   const mouse=range&&!web&&r.hasTouch&&s.state==='middle';
   const focus=mouse?r.states.find(x=>x.state==='mouse').focus:s.focus;
   const active=['sim-end','sim-timeline-handle','sim-timeline-reset','sim-reset','sim-progress'].indexOf(focus);
   // sim-end lives outside the viewport. Initial focus in that inspector isn't certified here.
   assert.ok(active>=0);
   const expected=[...s.boxes.flat(),active,s.revision,s.removed,s.time,range?s.progress:s.paused?26:0,Number(s.paused),
    ...(s.saved?[s.saved.x,s.saved.y]:[-1,-1])];
   if(range)expected.push(s.step??-1,s.index,...s.position);
   assert.equal(metrics.length,expected.length);
   const differences=expected.flatMap((v,i)=>v===metrics[i]?[]:[[i,v,metrics[i]]]);
   const row={name,differences};
   if(range){
    const actual=(web?web.events[n].labels:get(name+'.labels').toString('utf8')).split('\t');
    const labels=[...s.text,s.tip];
    assert.equal(actual.length,labels.length);
    for(let k=0;k<labels.length;k++)if(actual[k]!==labels[k])differences.push(['label-'+k,labels[k],actual[k]]);
    row.input=mouse?'mouse instead of tap':s.state==='middle'&&r.hasTouch?'tap':s.state==='mouse'||s.state==='middle'?'mouse':s.state==='pause'?'initial':'keyboard';
   }
   if(differences.length)console.log(name,differences.slice(0,5));
   if(s.shot){
    const heights=web?web.events[n].heights:hash(get(name+'.heights'));
    row.heights=heights;
    row.sameStock=heights===s.heights;
    const source=ref(s.shot.file);
    const candidate=get(name+'.png');
    assert.equal(hash(source),s.shot.hash);
    const left=PNG.sync.read(source),right=PNG.sync.read(candidate);
    const {width,height}=left;
    assert.deepEqual([right.width,right.height],[width,height]);
    let different=0;
    for(let i=0;i<left.data.length;i+=4)if(left.data.readUInt32LE(i)!==right.data.readUInt32LE(i))different++;
    const pair=new PNG({width:width*2,height});
    PNG.bitblt(left,pair,0,0,width,height,0,0);
    PNG.bitblt(right,pair,0,0,width,height,width,0);
    const file='Oficina-CAM-131-'+(range?'Progresso-':'Painel-')+name+'.png';
    put(file,PNG.sync.write(pair));
    Object.assign(row,{file,different,width,height,source:s.shot.hash,candidate:hash(candidate)});
   }
   rows.push(row);
  }
 }
 put('comparison.json',JSON.stringify({sha,reference:hash(raw),rows},null,2)+'\n');
 assert.equal(rows.length,range?132:84);
 assert.equal(rows.filter(r=>r.sameStock).length,range?60:36);
 assert.ok(rows.every(r=>!r.differences.length),'differences in controls, focus, saved values or stock state');
 if(!process.argv.includes('--measure'))assert.ok(rows.every(r=>!r.file||!r.different),'visual differences');
 console.log('Timeline metrics passed',rows.length);
}
module.exports={measure,exercise};
