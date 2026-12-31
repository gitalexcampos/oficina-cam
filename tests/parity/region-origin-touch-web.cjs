// @ts-check
// Send real Chromium touch contacts to eframe, including releases and
// cancellation. No projected point, camera or simulation output is supplied.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {dir}=require('./region-origin-surface-input.cjs');

module.exports=async({page,read,hash,settle,write,route,mode,tablet,initial})=>{
 assert.ok(tablet);
 const stem=mode+'-touch';
 const commands=fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split('\n');
 const values=()=>page.evaluate(()=>{
  const p=window.detailProbe;
  return [...p.origin_surface(),+p.origin_touch_rotating()];
 });
 const session=await page.context().newCDPSession(page);
 const active=new Set();
 const rows=[];
 try{
  for(const line of commands){
   const [name,shot,code,ms,...raw]=line.split(' ');
   const type=['','touchStart','touchMove','touchEnd','touchCancel'][+code];
   if(type){
    const points=[];
    assert.equal(raw.length%3,0);
    for(let i=0;i<raw.length;i+=3){
     const [id,x,y]=raw.slice(i,i+3).map(Number);
     points.push({id,x,y});
     if(type==='touchStart')active.add(id);
     if(type==='touchCancel'||type==='touchEnd')assert.ok(active.delete(id));
    }
    const touchPoints=active.size?points:[];
    await session.send('Input.dispatchTouchEvent',{type,touchPoints});
    // Match the main application's late compatibility click observation.
    if(+ms>0)await page.waitForTimeout(+ms);
    await settle();
   }
   assert.equal((await read())[0],2,name+' selection remains open');
   const v=await values();
   assert.equal(v.length,111);
   assert.deepEqual(v.slice(36,38),[1,0]);
   assert.equal(await hash(),initial);
   assert.ok(await page.evaluate(()=>{
    const p=window.detailProbe;
    return p.origin_continue_available()&&!p.playing()&&!p.playback_refusal();
   }));
   const description=await page.evaluate(()=>window.detailProbe.origin_measures());
   rows.push(name+'|'+v.join(' ')+'|'+description);
   console.log(mode,route,name,v.slice(0,8),v[29],v[110]);
   if(shot==='1'){
    write(stem+'-'+name+'.'+route+'.png',await page.screenshot());
    assert.deepEqual(await values(),v);
   }
  }
  assert.equal(active.size,0);
  write(stem+'.'+route+'.sha256',initial);
  write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
 }finally{
  await session.detach();
 }
};
