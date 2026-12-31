// Use only recorded pointer input. Compare the resulting UI independently.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const fs=require('node:fs');

module.exports=async({page,hash,settle,metrics,write,route,before,initial,mode,tablet})=>{
 const clicks=fs.readFileSync(join(process.env.OFICINA_REGION_FIELDS,mode+'.cube-clicks'),'utf8').trim().split(/\r?\n/);
 assert.equal(clicks.length,tablet?6:4);
 const rows=[];
 for(const c of clicks){
  const [state,x,y]=c.split(' ');
  if(tablet)await page.touchscreen.tap(+x,+y);
  else await page.mouse.click(+x,+y);
  await settle();
  const row=await page.evaluate(()=>Array.from(window.detailProbe.origin_cube()));
  assert.equal(row.length,21);
  assert.deepEqual(row.slice(16,19),[4,0,7]);
  const current=await metrics();
  for(const [l,r] of [[37,49],[84,90],[96,98]])assert.deepEqual(current.slice(l,r),before.slice(l,r));
  assert.equal(await hash(),initial);
  rows.push(state+' '+row.join(' '));
  if(state==='upper'||state==='home')write(mode+'-cube-'+state+'.'+route+'.png',await page.screenshot());
  console.log(mode,route,state,row.slice(8,13),'toggle',row[20]);
 }
 write(mode+'-cube.'+route+'.txt',rows.join('\n')+'\n');
 write(mode+'-cube.'+route+'.sha256',initial);
};
