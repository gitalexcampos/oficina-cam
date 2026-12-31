// The same nine taps as on the portable build, in CSS pixels of the
// workspace. Never inject the drawer, camera or result into the WebRunner.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle,initial}) => {
 assert.ok(tablet);
 const stem = mode + '-dock';
 const commands = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split('\n');
 assert.equal(commands.length,10);
 const sample = () => page.evaluate(() => {
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected playback transition');
  return {values: [...p.dock_metrics()],labels: p.labels()};
 });
 const rows=[];
 for(const [i, command] of commands.entries()) {
  const [name,...args]=command.split(' ');
  if(!i)assert.equal(name,'stop');
  else {
   assert.equal(args.length,2);
   const [x,y]=args.map(Number);
   await page.touchscreen.tap(x,y);
  }
  await settle();
  const next = await sample();
  const v = next.values;
  assert.equal(v.length,153,name);
  assert.deepEqual(v.slice(144,146),[1,0]);
  assert.equal(v[152],1);
  assert.equal(await hash(),initial);
  rows.push([name,v.join(' '),next.labels].join('|'));
  console.log(mode,route,name,v.slice(0,9));
  write(stem+'-'+name+'.'+route+'.png',await page.screenshot());
  assert.deepEqual(await sample(),next);
 }
 write(stem+'.'+route+'.sha256',initial);
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};
