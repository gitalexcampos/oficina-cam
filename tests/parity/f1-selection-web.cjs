// @ts-check
// Reopen the just-downloaded copy in another clean WASM instance, then repeat FRT-09 through the canvas.
'use strict';
const assert = require('node:assert/strict');
module.exports=async function selection({page,start,touch,route,tape,press,download,mode,settle,put,backend}){
 await page.reload();
 await page.evaluate(start,{touch,absent:route==='absent'});
 await page.waitForFunction(wanted=>window.command131.state().split('|')[0]===wanted &&
  window.command131.open_phase()==='clean',backend);
 await settle(page);
 let chooser;
 const lines=[];
 for(const action of tape){
  if(action.state==='cancelled') continue;
  if(action.state==='chooser'){
   [chooser]=await Promise.all([page.waitForEvent('filechooser'),press(action)]);
   assert.equal(await chooser.element().getAttribute('id'),'project-file');
  }else if(action.state==='opened'){
   await chooser.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:download});
   await page.waitForFunction(()=>window.command131.open_phase()==='opened');
  }else if(action.state==='scrolled'){
   await page.mouse.move(...action.center);
   await page.mouse.wheel(0,action.dy);
   await page.waitForFunction(()=>window.command131.open_metrics()[20]===1);
  }else{
   await press(action);
   if(['done','returned'].includes(action.state)){
    await page.waitForFunction(state=>window.command131.open_phase()===state,action.state);
   }
  }
  await settle(page);
  const stages=action.state==='scrolled'?['pending','exclude','include','without']:
   action.state==='returned'?['computed','ready','hide','show']:[];
  for(const [i,stage] of stages.entries()){
   if(i){
    const m=await page.evaluate(()=>Array.from(window.command131.open_metrics()));
    await press({type:touch?'tap':'click',center:[m[44]+(touch?17:13.5),m[45]+(touch?22:18.5)]});
    await settle(page);
   }
   const row=await page.evaluate(()=>{
    const p=window.command131;
    const labels=p.open_labels().split('\t');
    return {line:[p.open_selection(),labels[4],labels[10]].join('|'),
     document:Array.from(p.open_bytes()),preview:Array.from(p.open_preview())};
   });
   lines.push(stage+'|'+row.line);
   put(mode+'-'+stage+'.selection.web.ofcam',Buffer.from(row.document));
   put(mode+'-'+stage+'.selection.web.preview',Buffer.from(row.preview));
  }
 }
 await page.evaluate(()=>window.command131.stop());
 put(mode+'.selection.web.txt',lines.join('\n')+'\n');
};
