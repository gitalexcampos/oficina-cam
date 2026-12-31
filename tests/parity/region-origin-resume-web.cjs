// One click on the real play control. Do not inject positions, pauses,
// hashes or a desired number of simulation steps into the WASM instance.
'use strict';
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');

module.exports=async({page,mode,tablet,hash,settle,write,route})=>{
 const input=ext=>fs.readFileSync(join(process.env.OFICINA_REGION_FIELDS,mode+'.'+ext),'utf8').trim().split(/\s+/).map(Number);
 const feeds=input('feeds'),ticks=input('ticks');
 assert.ok(feeds.length===448&&feeds.every(Number.isFinite));
 assert.ok(ticks.length>=2&&ticks.every((v,i)=>Number.isFinite(v)&&v>(ticks[i-1]??0)));
 await page.evaluate(feeds=>{
  window.detailProbe.control_clock(true);
  window.detailProbe.prepare_resume(new Float64Array(feeds));
 },feeds);
 await settle();
 const lines=[];
 const stem=mode+'-continuation';
 async function capture(i,frame){
  await settle();
  const [row,labels,error]=await page.evaluate(()=>{
   const p=window.detailProbe;
   return [Array.from(p.origin_resume()),p.play_labels(),p.playback_refusal()];
  });
  assert.equal(error,'');
  assert.equal(row.length,36);
  assert.deepEqual(row.slice(32,35),[4,7,1]);
  assert.equal(row[13],1);
  assert.equal(row[4]+row[35],1);
  assert.equal(row[3],row[35]);
  if(frame){
   assert.deepEqual(frame[0],row.slice(0,17));
   assert.equal(frame[1],labels+'\n');
  }
  const heights=await hash();
  const name=stem+'-'+i+'.'+route;
  lines.push(row.join(' ')+'\t'+labels);
  write(name+'.sha256',heights);
  if(row[4]===1)write(name+'.png',await page.screenshot());
  console.log(mode,route,i,'target',row[0],'time',row[2],'stock',row[10],'focus',row[25]);
  return {row,heights};
 }
 return async initial=>{
  const pick=await capture(0);
  assert.equal(pick.heights,initial);
  assert.deepEqual(pick.row.slice(2,5),[7.489671661366022,0,1]);
  const [x,y,w,h]=pick.row.slice(17,21);
  assert.ok(w>0&&h>0);
  if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  await page.waitForFunction(()=>window.detailProbe.playing());
  const start=await capture(1);
  assert.equal(start.heights,initial);
  assert.deepEqual(start.row.slice(0,3),pick.row.slice(0,3));
  assert.deepEqual(start.row.slice(5,17),pick.row.slice(5,17));
  const yielded=!!process.env.OFICINA_ORIGIN_REBUILD;
  if(yielded)write(stem+'.'+route+'.yield','');
  for(const [j,now] of ticks.entries()){
   const frame=await page.evaluate(([now,wait])=>{
    const p=window.detailProbe;
    const [values,labels]=wait?p.sample_cursor_yield(now):p.sample_ticks(new Float64Array([now]));
    return [Array.from(values.slice(0,17)),labels];
   },[now,yielded&&j===1]);
   const {row,heights}=await capture(j+2,frame);
   if(j===0){
    assert.deepEqual(row.slice(2,17),start.row.slice(2,17));
    assert.equal(heights,initial);
   }
   if(yielded&&j===1){
    assert.equal(heights,initial);
    assert.deepEqual(row.slice(2,17),start.row.slice(2,17));
    assert.ok(row[0]>row[2]&&frame[1].includes('Atualizando material… · Corte em avanço'));
   }
   if(row[4]===1){
    assert.equal(row[0],row[2]);
    assert.equal(row[1],0);
    assert.ok(row[2]>pick.row[2]&&row[2]<pick.row[2]+.1);
    write(stem+'.'+route+'.txt',lines.join('\n')+'\n');
    return;
   }
  }
  assert.fail('no second stop within the recorded frames');
 };
};
