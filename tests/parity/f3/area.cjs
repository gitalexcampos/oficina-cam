// @ts-check
// P02, P03, V-TAB and the two-corner reference in operation-ui-benchmark-geometry.cjs.
'use strict';
const assert=require('node:assert/strict');
module.exports=async function area({mode,page,touch,click,press,sample,target,record,pointer,settle,events,width,write}){
 await click('settings');
 await click('layout');
 await click(touch?'layout-classic':'layout-tablet');
 await sample('forced',{tablet:!touch});
 await click('layout');
 await click('layout-auto');
 await sample('auto',{tablet:touch});
 await click('operations');
 for(const id of ['indexed','continuous','xyz']){
  await click('bench');
  await click(id);
  assert.equal((await target('face')).length,id==='xyz'?5:0,id);
 }
 await click('zlevel');
 await sample('area',{phase:'area'},true);
 const points=()=>page.evaluate(()=>Array.from(window.probe.area_targets()));
 const xy=async i=>{
  const [x,y]=(await points()).slice(i*2);
  events.push(['xy',i,x,y]);
  assert.ok(x>0 && y>0);
  await pointer(x,y);
  await settle();
 };
 const stages=record.area=[];
 const observe=async phase=>{
  const parts=(await page.evaluate(()=>window.probe.area_state())).split('|');
  stages.push(parts);
  assert.equal(parts[0],phase,parts.join('|'));
  return parts;
 };
 await xy(0);
 await observe('area');
 const [bx,by]=(await points()).slice(18);
 await xy(1);
 await observe('pick');
 await xy(2);
 const first=await observe('first');
 assert.equal(first[1],'view');
 await press('Escape');
 await observe('area');
 await xy(1);
 await xy(2);
 const [x,y]=(await points()).slice(6);
 if(mode==='portrait')assert.ok(Math.abs(x-bx)<145.5 && Math.abs(y-by)<22,'corner under restored panel');
 await xy(3);
 const region=await observe('region');
 assert.equal(region[1],'view');
 assert.equal(region[11],'false');
 for(const [i,v] of [18,18,54,54].entries())assert.ok(Math.abs(Number(region[i+2])-v)<0.15,region.join('|'));
 await sample('corners',{},true);
 await xy(4);
 await press('Control+a');
 await page.keyboard.type('20',{delay:40});
 await press('Tab');
 await xy(6);
 const warning=await observe('region');
 assert.equal(warning[10],'preclear');
 assert.equal(warning[8],'false');
 await xy(5);
 await observe('checked');
 await xy(6);
 const result=await observe('calculated');
 assert.equal(result[8],'true');
 assert.equal(result[10],'-');
 const path=await page.evaluate(()=>Array.from(new Uint8Array(window.probe.area_paths().buffer)));
 const data=Buffer.from(path);
 write('paths.bin',data);
 const expected=require('node:fs').readFileSync('artifacts/131/f3-xy-35189db51bd443e39073d9885518f3d4/'+width+'.paths.f64le');
 assert.ok(data.equals(expected),'XY '+result.join('|')+' bytes='+data.length);
 await sample('contour',{},true);
 await xy(8);
 await sample('return-from-area',{phase:'workspace',rows:''});
 if(touch){
  await click('shortcuts');
  await click('pin-face');
  await click('done-pins');
  assert.equal((await target('quick-face')).length,5);
  await click('shortcuts');
  await click('unpin-face');
  await click('done-pins');
  assert.equal((await target('quick-face')).length,0);
 }
};
