'use strict';
// Read observations from the real DOM. No reference readout, position,
// contact time, or post-cut slice is supplied to the renderer as input.
const assert=require('node:assert/strict');
module.exports=function compareControls(r,meta){
 const rows=r.states.map(s=>{
  const c=key=>s.controls['sim-'+key];
  return [String(s.revision),c('progress').value,c('percent').text,c('time').text,c('position').text,
   c('volume').text,c('state').text,c('play').text,c('alert-title').text,c('alert-hit').text,
   c('contact').hidden?'':c('contact').text].join('\t');
 });
 assert.deepEqual(meta.readouts.split('\n'),rows);
 if(r.route==='parallel'){
  assert.deepEqual(r.states.map(s=>s.state),['pause','reset','repeat']);
  assert.equal(meta.reset,r.states[1].heights);
  assert.equal(meta.heights,r.states[2].heights);
  assert.equal(r.states[0].heights,r.states[2].heights);
  assert.deepEqual(r.states[0].position,r.states[2].position);
 }else{
  assert.deepEqual(r.states.map(s=>s.state),['ready']);
 }
 const observed=r.states[0].controls['sim-contact'].rect??[];
 assert.equal(meta.banner.length,observed.length);
 const delta=observed.map((v,i)=>meta.banner[i]-v);
 return {rows:rows.length,observed,delta};
};
