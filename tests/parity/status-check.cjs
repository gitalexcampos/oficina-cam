// Original JS controls the text, state and unrounded time. Rendering comparisons
// use the executed portable page separately. No Rust-generated expected data.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {renderMachiningEstimate}=require('../../src/cam/time-estimate.js');

function verifyBar(mode,scenario,stage,ref,actual){
 const payload=JSON.parse(fs.readFileSync(join('artifacts/131/face-command/reference',mode+'-draft.json')));
 assert.equal(payload.sha,ref.data.sha);
 const node={};
 const ready=scenario==='ready';
 const after=stage==='after';
 const entries=after&&scenario!=='invalid'?[{id:1,result:ready?payload.appResult:null}]:[];
 const {estimate}=payload.worker.reply;
 const summary=renderMachiningEstimate(node,entries,{
  machine:payload.worker.request.context.machine,
  motionPost:estimate.post,
  draftResult:ready&&!after?payload.appResult:null
 });
 const seconds=ready?(after?summary.duration:summary.draft.duration):null;
 if(ready)assert.equal(seconds,estimate.duration);
 assert.deepEqual(actual,{message:ref.data.message,total:node.textContent,seconds});
 assert.equal(node.hidden,!actual.total);
}

function readBar(file){
 const [message,total,value]=fs.readFileSync(file,'utf8').split('\n');
 return {message,total,seconds:value===''?null:Number(value)};
}
module.exports={verifyBar,readBar};
