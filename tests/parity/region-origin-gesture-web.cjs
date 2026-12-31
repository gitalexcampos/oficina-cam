// Replay the reference's real two-contact release and cancellation in
// the portrait canvas. Keep one new tap for the positive control in the caller.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const digest=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');

module.exports=async({page,read,hash,settle,metrics,write,route,before,initial,handle})=>{
 const raw=fs.readFileSync('artifacts/131/region-origin-gesture/reference/report.json');
 const reference=digest(raw);
 assert.equal(reference,'e29081e59d2a0074344446a511eef33121e7e21159861d46cbb4aa638dc45cb1');
 const ref=JSON.parse(raw);
 assert.equal(ref.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(ref.run.passed,true);
 for(const [file,key] of [['region-origin-gesture','script'],['assembly-reference','producer']]){
  assert.equal(digest(fs.readFileSync(require.resolve('./'+file+'.cjs'),'utf8').replaceAll('\r\n','\n')),ref[key]);
 }
 const [start,...states]=ref.run.states;
 assert.equal(start.stock[2],initial);
 const [x,y,w,h]=handle;
 // The cropped viewport starts at y=100 in portrait, DPR 1.
 const [a,b]=start.points.map(p=>({...p,y:p.y-100}));
 assert.deepEqual([a.x,a.y],[Math.round(x+w/2),Math.round(y+h/2)]);
 const client=await page.context().newCDPSession(page);
 const send=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
 const rows=[];
 await page.evaluate(()=>{
  window.touchLog=[];
  for(const type of ['touchstart','touchend','touchcancel']){
   document.addEventListener(type,e=>window.touchLog.push([e.type,e.isTrusted,
    Array.from(e.touches,t=>t.identifier),Array.from(e.changedTouches,t=>t.identifier)]),true);
  }
 });
 const compare=async i=>{
  await settle();
  const row=states[i];
  const events=await page.evaluate(()=>window.touchLog.splice(0));
  assert.deepEqual(events,row.events.filter(e=>e.kind.startsWith('touch')).map(e=>[e.kind,e.trusted,e.touches,e.changed]));
  assert.equal((await read())[0],2,row.state+' must not confirm the origin');
  const v=await metrics();
  assert.deepEqual(v.slice(37,55),before.slice(37,55));
  assert.deepEqual(v.slice(84,98),before.slice(84,98));
  assert.deepEqual([v[37],v[38],v[39]],row.stock.slice(0,2).concat(row.simulation[3]));
  assert.deepEqual(v.slice(45,49),[row.simulation[8],...row.simulation[9]]);
  assert.deepEqual(v.slice(96,98),row.collision.slice(3));
  assert.equal(await hash(),row.stock[2]);
  rows.push({state:row.state,events,stock:row.stock,paused:v[88],time:v[39],contact:v.slice(96,98)});
  console.log(route,row.state,'paused',v[39]);
 };
 try{
  await send('touchStart',a);
  await send('touchStart',b);
  await send('touchEnd',b);
  await compare(0);
  await send('touchEnd',a);
  await page.waitForTimeout(ref.settleMs);
  await compare(1);
  await send('touchStart',a);
  await send('touchCancel');
  await page.waitForTimeout(ref.settleMs);
  await compare(2);
 }finally{await client.detach()}
 write('portrait-gesture.'+route+'.json',JSON.stringify({reference,rows},null,2)+'\n');
};
