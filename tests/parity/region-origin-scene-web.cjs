// Same egui origin component and live stock as the native probe. Mouse
// and tablet inputs come through the canvas, never through a setter.
'use strict';
const assert=require('node:assert/strict');

module.exports=async({page,mode,tablet,write,route,press,focus,park,metrics,settle})=>{
 const read=()=>page.evaluate(()=>Array.from(window.detailProbe.origin_metrics()));
 const hash=(side=288)=>page.evaluate(async side=>{
  const heights=window.detailProbe.heights();
  if(!(heights instanceof Float64Array)||heights.length!==side*side)throw Error('unexpected material');
  const bits=await crypto.subtle.digest('SHA-256',heights);
  return Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('');
 },side);
 const click=async([x,y,w,h],next)=>{
  assert.ok(x>=0&&y>=0&&w>0&&h>0);
  if(next===2)await page.evaluate(()=>{
   const frames=window.originFrames=[];
   const sample=()=>{
    const row=window.detailProbe.origin_metrics();
    frames.push([row[0],row.length]);
    if(row[0]!==2&&frames.length<180)requestAnimationFrame(sample);
   };
   sample();
  });
  if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await page.waitForFunction(n=>window.detailProbe.origin_metrics()[0]===n,next);
  await settle();
  if(next===2){
   const frames=await page.evaluate(()=>window.originFrames);
   assert.deepEqual(frames[0],[1,6]);
   assert.deepEqual(frames.at(-1),[2,tablet?97:93]);
   for(const [s,n] of frames.slice(0,-1))assert.ok((s===1&&n===6)||(s===0&&n===1));
   console.log(mode,'picker frame widths',frames.map(r=>r[1]).join(','));
  }
 };
 const flow=process.env.OFICINA_LIVE_PICKER;
 const manualPanel=flow==='editor-empty-input'||flow==='editor-empty'||flow==='editor-legend'||flow==='reopen'||flow==='editor-zero'||flow==='exit'||flow==='machine-finish'||flow==='machine'||flow==='finish-resume'||flow==='classic-inspector'||flow==='classic-tree';
 const inspector=['inspector','holder','light','material','finish','view','end','finish-resume','classic-inspector','classic-tree','machine','machine-finish','exit','editor-zero','reopen','editor-legend','editor-empty','editor-empty-input'].includes(flow);
 const surface=inspector||['surface','motion','dismiss','touch','paused-touch','dock','tree'].includes(flow);
 const continuation=!manualPanel&&(flow==='resume'||surface)
  ?await require('./region-origin-resume-web.cjs')({page,mode,tablet,hash,settle,write,route}):null;
 if(manualPanel)await require('./region-tablet-finish-resume-web.cjs').prepare({page,mode,settle});
 if(inspector)await require('./region-tablet-panel-web.cjs').loadMotion(page,mode,route,write,flow);
 const speed=()=>page.evaluate(()=>window.detailProbe.panel()[14]);
 for(let i=0;i<40&&await speed()!==3;i++)await press('Shift+Tab');
 assert.equal(await speed(),3);
 await press('Home');
 assert.equal(await page.evaluate(()=>window.detailProbe.play_boxes()[13]),1);
 await focus('progress');
 await press('End');
 const before=await metrics();
 assert.deepEqual(before.slice(84,90),[1,0,288,288,1,0]);
 const initial=await hash();
 if(continuation&&!surface){
  await click((await read()).slice(2),2);
  return continuation(initial);
 }
 if(flow==='tree'||inspector)return require('./region-tablet-panel-web.cjs')({page,mode,tablet,write,route,hash,settle,initial,flow});
 if(flow==='dock')return require('./region-tablet-dock-web.cjs')({page,mode,tablet,write,route,hash,settle,initial});
 if(flow==='paused-touch')return require('./region-origin-touch-web.cjs')({page,read,hash,settle,write,route,mode,tablet,initial,paused:true});
 if(surface){
  await click((await read()).slice(2),2);
  if(flow==='touch')return require('./region-origin-touch-web.cjs')({page,read,hash,settle,write,route,mode,tablet,initial});
  return require('./region-origin-surface-web.cjs')({page,read,hash,settle,write,route,mode,tablet,initial,flow});
 }
 if(process.env.OFICINA_LIVE_PICKER==='side'){
  await click((await read()).slice(2),2);
  return require('./region-origin-side-web.cjs')({page,read,hash,settle,write,route,mode,tablet,initial,metrics,before,click});
 }
 if(process.env.OFICINA_LIVE_PICKER==='timeline'){
  await click((await read()).slice(2),2);
  return require('./region-origin-timeline-web.cjs')({page,hash,settle,write,route,mode,tablet});
 }
 if(process.env.OFICINA_LIVE_PICKER==='cube'){
  return require('./region-origin-cube-web.cjs')({
   page,hash,settle,metrics,write,route,before,initial,mode,tablet
  });
 }
 if(process.env.OFICINA_LIVE_PICKER==='views'){
  return require('./region-origin-view-web.cjs')({
   page,read,hash,settle,metrics,write,route,before,initial,mode,tablet
  });
 }
 const first=await read();
 assert.equal(first[0],1);
 await click(first.slice(2),2);
 const active=await read();
 await page.mouse.move(active[6]/2,active[7]/2);
 await settle();
 const picked=await read();
 assert.equal(picked.length,tablet?97:93);
 assert.deepEqual(picked.slice(0,2),[2,1]);
 assert.equal(await hash(),initial);
 const values=[...picked.slice(6,9),...first.slice(2,6),...picked.slice(2,6),...picked.slice(9)];
 const image=await page.screenshot();
 assert.deepEqual(await read(),picked);
 await click(picked.slice(2,6),1);
 await park();
 await settle();
 assert.deepEqual((await metrics()).slice(37,42),before.slice(37,42));
 assert.deepEqual((await read()).slice(0,2),[1,1]);
 assert.equal(await hash(),initial);
 await click(first.slice(2),2);
 if(tablet){
  await click(picked.slice(-4),1);
  await park();
  await settle();
  assert.deepEqual((await read()).slice(0,2),[1,0]);
  assert.deepEqual((await metrics()).slice(37,42),before.slice(37,42));
  assert.equal(await hash(),initial);
  await click(first.slice(2),2);
 }
 const start=13+13*4;
 const handle=(await read()).slice(start,start+4);
 assert.deepEqual(handle,picked.slice(start,start+4));
 if(process.env.OFICINA_LIVE_PICKER==='gesture'){
  assert.equal(mode,'portrait');
  await require('./region-origin-gesture-web.cjs')({
   page,read,hash,settle,metrics,write,route,before,initial,handle
  });
 }
 await click(handle,3);
 assert.deepEqual(await read(),[3,36,36,-14.53082010059234]);
 const name=mode+'-origin.'+route;
 write(name+'.txt',values.join(' ')+'\n');
 write(name+'.sha256',initial);
 write(name+'.png',image);
 console.log(mode,route,'pause/pick/cancel/reopen/choose',initial.slice(0,12));
};
