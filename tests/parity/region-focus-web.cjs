// Real browser inputs on the shared egui canvas. A Tab stop cannot
// activate a preset. A click on Fit must activate even at unit zoom.
'use strict';
const assert=require('node:assert/strict');

module.exports=async({page,mode,tablet,write,route,press,park,settle,save})=>{
 const read=()=>page.evaluate(()=>{
  const p=window.detailProbe;
  return [...p.camera().slice(0,16),...p.view_focus()];
 });
 await settle();
 const initial=await read(),boxes=initial.slice(0,16);
 assert.deepEqual(initial.slice(16),[0,0,0]);
 for(const [state,input] of [
  ['iso',0],['tab-top','Tab'],['top','Enter'],['tab-side','Tab'],
  ['side','Space'],['back','Shift+Tab'],['fit',3]
 ]){
  if(typeof input==='string')await press(input);
  else{
   const [x,y,w,h]=boxes.slice(4*input);
   assert.ok(x>=0&&y>=0&&w>0&&h>0);
   if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
   else await page.mouse.click(x+w/2,y+h/2);
  }
  await park();
  await settle();
  const current=await read();
  assert.deepEqual(current.slice(0,16),boxes);
  await save(state,1,0,0);
  assert.deepEqual(await read(),current,'view focus changed during capture');
  write(mode+'-'+state+'.'+route+'.view',current.join(' ')+'\n');
 }
};
