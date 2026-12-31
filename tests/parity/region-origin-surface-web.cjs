// @ts-check
// One paused publication. Send the same event tape as the native harness.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {dir}=require('./region-origin-surface-input.cjs');

module.exports=async({page,read,hash,settle,write,route,mode,tablet,initial,flow})=>{
 const stem=mode+'-'+flow;
 const lines=fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split('\n');
 const data=[];
 const surface=()=>page.evaluate(()=>Array.from(window.detailProbe.origin_surface()));
 const hit=async([x,y,w,h],touch)=>{
  assert.ok(x>=0&&y>=0&&w>0&&h>0);
  if(touch)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
 };
 for(const action of lines){
  const [state,event,shot,...raw]=action.split(' ');
  const coords=raw.map(Number);
  switch(event){
   case 'side': {
    const view=await page.evaluate(()=>Array.from(window.detailProbe.origin_view()));
    await hit(view.slice(8,12),tablet);
    break;
   }
   case 'size':
   case 'mouse-size':
    assert.ok(tablet);
    await hit((await surface()).slice(13,17),event==='size');
    break;
   case 'left':
   case 'right':
    await page.mouse.move(coords[0],coords[1]);
    await page.mouse.down({button:event});
    for(let i=2;i<coords.length;i+=2)await page.mouse.move(coords[i],coords[i+1]);
    await page.mouse.up({button:event});
    break;
   case 'wheel':
    await page.mouse.move(coords[0],coords[1]);
    await settle();
    await page.mouse.wheel(0,coords[2]);
    break;
   case 'Escape':
    await page.keyboard.press(event);
    await page.waitForFunction(()=>window.detailProbe.origin_metrics()[0]===4);
    break;
   case 'Tab':
   case 'Shift+Tab':
   case 'Space':
   case 'Enter': {
    const v=await surface();
    assert.equal(v[22],+(event!=='Shift+Tab'),'size disclosure focus before '+event);
    assert.deepEqual(v.slice(36,38),[1,0]);
    await page.keyboard.press(event);
    break;
   }
   case 'sample': break;
   default: throw Error('unknown input '+event);
  }
  await settle();
  if(state==='-')continue;
  const returned=state==='escape'||state==='touch-close-after-escape';
  assert.equal((await read())[0],returned?4:2);
  const v=await surface();
  assert.equal(v.length,returned?29:110);
  if(returned)assert.deepEqual(v.slice(10,13),[0,0,0]);
  else{
   assert.deepEqual(v.slice(36,38),[1,0]);
   assert.equal(await hash(),initial);
   assert.ok(await page.evaluate(()=>{
    const p=window.detailProbe;
    return p.origin_continue_available()&&p.play_boxes()[2]>0&&!p.playing()&&!p.playback_refusal();
   }),'expected bounded Continue without acknowledgment');
  }
  const description=await page.evaluate(()=>window.detailProbe.origin_measures());
  data.push(state+'|'+v.join(' ')+'|'+description);
  console.log(mode,route,state,v.slice(6,8),v.slice(21,25));
  if(shot==='1'){
   write(stem+'-'+state+'.'+route+'.png',await page.screenshot());
   assert.deepEqual(await surface(),v);
  }
 }
 write(stem+'.'+route+'.sha256',initial);
 write(stem+'.'+route+'.txt',data.join('\n')+'\n');
};
