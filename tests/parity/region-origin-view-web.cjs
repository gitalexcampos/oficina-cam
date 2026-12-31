// Enter from the same paused stop and activate real commands by their egui bounds.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,read,hash,settle,metrics,write,route,before,initial,mode,tablet})=>{
 const view=()=>page.evaluate(()=>Array.from(window.detailProbe.origin_view()));
 const lines=[];
 for(const [state,index,count] of [
  ['top-before',1,1],['pick',null,1],['top',1,2],['side',2,3],['fit',3,4],['iso',0,5],['cancel',null,5],
  ['top-again',1,6],['reopen',null,6],['top-active',1,7],['close-top',null,7],['reopen-top',null,7]
 ]){
  const [x,y,w,h]=index===null?(await read()).slice(2,6):(await view()).slice(index*4,index*4+4);
  assert.ok(x>0&&y>0&&w>0&&h>0);
  if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
  else await page.mouse.click(x+w/2,y+h/2);
  const active=!['top-before','cancel','top-again','close-top'].includes(state);
  await page.waitForFunction(([n,active])=>{
   const row=window.detailProbe.origin_view();
   return row[24]===n&&row[28]===+active&&window.detailProbe.origin_metrics()[0]===(active?2:1);
  },[count,active]);
  await settle();
  const row=await view();
  assert.equal(row.length,active?101:29);
  assert.deepEqual(row.slice(24,27),[count,4+count,7]);
  if(state==='close-top')assert.equal(row[17],Math.PI/2);
  if(state==='reopen'||state==='reopen-top')assert.deepEqual(row.slice(16,19),[-.65,.8,0]);
  assert.equal(await hash(),initial);
  const m=await metrics();
  for(const [l,r] of [[37,49],[84,90],[96,98]])assert.deepEqual(m.slice(l,r),before.slice(l,r));
  if(['pick','top','side','iso'].includes(state))write(mode+'-views-'+state+'.'+route+'.png',await page.screenshot());
  lines.push(state+' '+row.join(' '));
  console.log(mode,route,state,'edits',count,'revision',row[25]);
 }
 write(mode+'-views.'+route+'.txt',lines.join('\n')+'\n');
 write(mode+'-views.'+route+'.sha256',initial);
};
