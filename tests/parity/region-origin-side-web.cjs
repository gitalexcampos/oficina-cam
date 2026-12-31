// Projected centres only. The resulting zero must come from a real click/tap.
'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,read,hash,settle,write,route,mode,tablet,initial,metrics,before,click})=>{
 const view=()=>page.evaluate(()=>Array.from(window.detailProbe.origin_view()));
 const [x,y,w,h]=(await view()).slice(8,12);
 if(tablet)await page.touchscreen.tap(x+w/2,y+h/2);
 else await page.mouse.click(x+w/2,y+h/2);
 await page.waitForFunction(()=>window.detailProbe.origin_view()[24]===1&&window.detailProbe.origin_metrics()[0]===2);
 await settle();
 const row=await view();
 assert.equal(row.length,101);
 // app.js:3168 uses -workAxisAngle(). X+ produces negative zero.
 assert.deepEqual(row.slice(16,22),[-0,0,0,0,0,1]);
 assert.deepEqual(row.slice(24,27),[1,5,7]);
 const m=await metrics();
 for(const [l,r] of [[37,49],[84,90],[96,98]])assert.deepEqual(m.slice(l,r),before.slice(l,r));
 const bounds=i=>row.slice(29+4*i,33+4*i);
 const center=i=>{
  const [x,y,w,h]=bounds(i);
  return [Math.round(x+w/2),Math.round(y+h/2)];
 };
 const at=mode==='portrait'?11:1;
 if(!tablet)await page.mouse.move(...center(at));
 await settle();
 const name=mode+'-side.'+route;
 write(name+'.png',await page.screenshot());
 // Use one hover per distinct projected pixel, including the covered ones.
 const hits=new Map();
 for(let i=0;i<18;i++){
  const point=center(i),key=point.join(',');
  if(!hits.has(key)){
   await page.mouse.move(...point);
   await settle();
   hits.set(key,(await read())[8]);
  }
  row.push(hits.get(key));
 }
 assert.equal(hits.size,6);
 assert.equal(await hash(),initial);
 const [cx,cy]=center(at);
 await click([cx-1,cy-1,2,2],3);
 const [state,...xyz]=await read();
 assert.equal(state,3);
 row.push(cx,cy,...xyz);
 write(name+'.txt',row.join(' ')+'\n');
 write(name+'.sha256',initial);
 console.log(mode,route,'side',cx,cy,'=>',xyz);
};
