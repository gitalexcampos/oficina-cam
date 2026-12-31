// Re-enter the same first stop through the accessible range. Do not press
// a key while the monitor is paused, or click through the tablet footer.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,hash,settle,write,route,mode,tablet})=>{
 const read=()=>page.evaluate(()=>Array.from(window.detailProbe.origin_timeline()));
 async function save(state){
  await settle();
  const row=await read();
  assert.equal(row.length,63);
  assert.equal(row[62],1);
  assert.equal(row[55],0);
  const words=await page.evaluate(()=>window.detailProbe.labels());
  const heights=await hash();
  const stem=mode+'-picker-'+state+'.'+route;
  write(stem+'.txt',row.join(' ')+'\n'+words+'\n');
  if(state!=='progress-focus')write(stem+'.sha256',heights);
  if(state==='again'||state==='reset')write(stem+'.png',await page.screenshot());
  assert.deepEqual(await read(),row);
  console.log(mode,state,row[36],row[37],row[39],row[60]);
  return {row,heights};
 }
 const start=await save('pick');
 assert.equal(start.row[54],1);
 const [x,y,w,h]=start.row.slice(12,16);
 if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
 else await page.mouse.click(x+w/2,y+h/2);
 const reset=await save('reset');
 assert.deepEqual(reset.row.slice(36,42),[3,4,0,0,0,0]);
 for(const [control,focus] of [[3,0],[4,2],[6,4]]){
  assert.equal((await read())[54],0);
  await page.keyboard.press('Tab');
  await settle();
  const v=await read();
  assert.deepEqual([v[58],v[36]],[control,focus]);
  assert.deepEqual(v.slice(37,42),reset.row.slice(37,42));
  assert.equal(await hash(),reset.heights);
 }
 const focused=await save('progress-focus');
 assert.equal(focused.row[54],0);
 assert.equal(focused.heights,reset.heights);
 await page.keyboard.press('End');
 const again=await save('again');
 assert.equal(again.row[54],1);
 assert.equal(again.row[37],reset.row[37]+2);
 assert.equal(again.row[60],start.row[60]+1);
 assert.equal(again.heights,start.heights);
 if(tablet){
  const [x,y,w,h]=again.row.slice(28,32);
  await page.touchscreen.tap(x+w/2,y+h/2);
  const {row:v}=await save('covered');
  assert.deepEqual(v.slice(37,58),again.row.slice(37,58));
  assert.deepEqual(v.slice(60),again.row.slice(60));
  assert.equal(await hash(),again.heights);
  console.log('covered range did not seek');
 }
};
