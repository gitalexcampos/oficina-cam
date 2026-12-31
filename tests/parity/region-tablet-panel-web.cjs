// Exercise the real canvas with the recorded CSS positions, wheel and keys.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle,initial,flow}) => {
 assert.ok(tablet);
 const inspection=flow==='inspector';
 const stem = mode + '-' + flow;
 const commands = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split('\n');
 assert.equal(commands.length,(mode === 'portrait' ? 13 : 14) - (inspection ? 3 : 0));
 const sample = () => page.evaluate(inspection => {
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected playback transition');
  return {values: Array.from(inspection ? p.inspector_metrics() : p.tree_metrics()),labels: p.labels()};
 },inspection);
 const rows=[];
 for(const [i, command] of commands.entries()) {
  const [name,...args]=command.split(' ');
  if(!i)assert.equal(name,'stop');
  else {
   const [kind,x,y,dy]=args;
   if (kind==='tap') await page.touchscreen.tap(+x,+y);
   else if (kind==='key') await page.keyboard.press(x);
   else {
    assert.equal(kind,'wheel');
    await page.mouse.move(+x,+y);
    await page.mouse.wheel(0,+dy);
   }
  }
  await settle();
  const next = await sample();
  const v = next.values;
  assert.equal(v.length,inspection ? 200 : 182,name);
  assert.deepEqual(v.slice(144,146),[1,0]);
  assert.equal(v[152],1);
  assert.equal(await hash(),initial);
  rows.push([name,v.join(' '),next.labels].join('|'));
  console.log(mode,route,name,v.slice(153,162));
  write(stem+'-'+name+'.'+route+'.png',await page.screenshot());
  assert.deepEqual(await sample(),next);
 }
 write(stem+'.'+route+'.sha256',initial);
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};


// No projection, colors, tool visibility or expected vertices in the input.
module.exports.loadMotion = async (page,mode,route,write) => {
 const data=fs.readFileSync(join(dir,mode+'-motion.bin')).toString('base64');
 const encoded=await page.evaluate(str=>{
  const bytes=Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
  const packed=window.detailProbe.display_motion(new Float64Array(bytes.buffer));
  let text='';
  for(let i=0;i<packed.length;i+=8192)text+=String.fromCharCode(...packed.subarray(i,i+8192));
  return btoa(text);
 },data);
 write(mode+'-inspector.'+route+'.packed',Buffer.from(encoded,'base64'));
};
