// Use actual mouse button transitions on the same WebRunner as the viewer.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,sceneWidth,height,focus,press,settle,save,advance})=>{
 const [x,y]=[Math.floor(sceneWidth/2),Math.floor(height/2)];
 const move=async(state,button,dx,dy)=>{
  await page.mouse.move(x,y);
  await page.mouse.down({button});
  await page.mouse.move(x+dx,y+dy,{steps:1});
  await page.mouse.up({button});
  await page.mouse.move(x,y);
  await settle();
  const row=await save(state,1,0,18);
  assert.equal(row.v[36],6,'view focus');
  assert.equal(row.digest,advance.digest);
  return row.v.slice(49,55);
 };
 const a=advance.v.slice(49,55);
 a[0]+=30*.006;a[1]+=12*.006;
 assert.deepEqual(await move('rotate','left',30,12),a);
 a[3]-=18;a[4]+=9;
 assert.deepEqual(await move('pan','right',-18,9),a);
 await focus('region');
 await press('ArrowDown');
 const part=await save('i1',1,1,18);
 assert.deepEqual(part.v.slice(49,55),[...a.slice(0,3),0,0,1]);
 await press('ArrowUp');
 const block=await save('whole',1,0,18);
 assert.deepEqual(block.v.slice(49,55),a);
 assert.equal(block.digest,advance.digest);
};
