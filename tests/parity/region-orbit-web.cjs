// Interleaved playhead, cube, zoom and region. Use candidate hit boxes
// exclusively. No animation clock override, simulation injection or image mask.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,mode,tablet,focus,press,settle,park,metrics,save})=>{
 const click=async(x,y)=>{
  assert.equal((await metrics())[88],0);
  if(tablet)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await park();
  await settle();
 };
 const center=([x,y,w,h])=>click(x+w/2,y+h/2);
 await park();
 await page.mouse.wheel(0,-120);
 await page.waitForFunction(()=>window.detailProbe.live_metrics()[54]>1);
 const zoom=await save('enlarged',1,0,18);
 assert.equal(zoom.v[36],4,'wheel must preserve slider focus');
 await focus('region');
 await press('ArrowDown');
 const part=await save('i1',1,1,18);
 assert.equal(part.v[54],1);
 if(mode==='portrait'){
  await center(part.v.slice(4,8));
  for(let i=0;i<5;i++)await press('Shift+ArrowUp');
  assert.equal((await metrics())[1],part.v[1]-200);
 }
 const cube=await page.evaluate(()=>Array.from(window.detailProbe.cube()));
 // The isometric orientation has three visible faces. The last two
 // coefficients of the text matrix give the center of the right face.
 const face=30+2*31;
 assert.ok(cube[30]>=0&&cube[61]>=0&&cube[face]>=0);
 await click(cube[0]+cube[face+29]*cube[2]/176,cube[1]+cube[face+30]*cube[2]/176);
 const right=await save('right',1,1,18);
 assert.equal(part.digest,right.digest);
 assert.deepEqual(right.v.slice(49,52),[-Math.PI/2,0,0]);
 await focus('progress');
 await press('ArrowRight');
 await save('step',1,1,19);
 await focus('region');
 await press('ArrowUp');
 const whole=await save('whole',1,0,19);
 assert.deepEqual(whole.v.slice(49,52),right.v.slice(49,52));
 assert.equal(whole.v[54],zoom.v[54]);
 await center(whole.v.slice(71,75));
 const home=await save('home',1,0,19);
 assert.equal(whole.digest,home.digest);
 assert.deepEqual(home.v.slice(49,55),zoom.v.slice(49,55));
};
