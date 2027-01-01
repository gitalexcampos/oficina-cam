// @ts-check
// FRT-07/10/11 and V-MENU. Check the displayed operation, not a synthetic mutation.
'use strict';
const assert=require('node:assert/strict');
module.exports=async function variants({page,touch,click,press,sample,operation,field,bytes,match,target,edit,oracle,settle}){
 if(touch)await click('more1');
 else{
  const [x,y]=await target('row1');
  await page.mouse.click(x,y,{button:'right'});
 }
 await sample('menu',{menu:true},true);
 for(const key of ['End','ArrowUp','Home','ArrowDown'])await press(key);
 await press('Escape');
 await sample('menu-closed',{menu:false,focus:'row1'});
 await press('Shift+F10');
 await sample('keyboard-menu',{menu:true});
 await click('update');
 await sample('menu-recalc',{phase:'done',segments:293});
 await click('close');
 await click('edit1');
 await click('tool');
 await field('1/4 in');
 await sample('inch',{diameter:6.35,editing:1});
 await click('calculate');
 await match('edited',edit);
 await click('commit');
 await sample('updated',{rows:'1,ready,6.35,true,true'},true);
 const updated=JSON.parse((await bytes('project')).toString());
 assert.equal(updated.operations[0].parameters.diameter,6.35);
 await operation('face');
 await click('tool');
 if(touch){
  await click('collapse');
  await click('restore');
  await sample('restored',{phase:'tool',focus:'tool'});
 }
 await field('6,5');
 await click('commit');
 await sample('pending',{rows:'1,ready,6.35,true,false/2,pending,6.5,true,true'});
 await click('up2');
 await sample('reordered',{rows:'2,pending,6.5,true,true/1,ready,6.35,true,false'},true);
 for(const id of ['row2','edit2']){
  await click(id);
  await sample('pending-'+id,{phase:'editor',editing:2});
  assert.equal((await target('commit'))[4],0);
  await click('discard');
 }
 await click('remove1');
 await sample('removed',{segments:0});
 await click('recalc');
 await click('close');
 await settle();
 await match('pending',oracle);
 await sample('pending-recalculated',{segments:293,points:146});
};
