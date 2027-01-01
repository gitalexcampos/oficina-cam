// Real mouse, wheel and keyboard at coordinates of the classic reference crop.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle}) => {
 assert.equal(mode,'classic');
 assert.equal(tablet,false);
 const stem = 'classic-inspector';
 const commands = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split(/\r?\n/u);
 assert.equal(commands.length,19);
 const rows = [];
 const sample = () => page.evaluate(()=>{
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected classic inspector playback state');
  return {row:Array.from(p.classic_metrics()), labels:p.classic_labels()};
 });
 for (const [i, line] of commands.entries()) {
  const [state, kind, ...args] = line.trim().split(/\s+/u);
  if(i===0) {
   assert.equal(state,'stop');
   assert.equal(kind,undefined);
  } else if(kind==='key') {
   assert.equal(args.length,1,line);
   await page.keyboard.press(args[0]);
  } else {
   const points = args.map(Number);
   assert.ok(points.every(Number.isFinite),line);
   const [x,y,dy] = points;
   if(kind==='click') {
    assert.equal(points.length,2,line);
    await page.mouse.click(x,y);
   } else {
    assert.equal(kind,'wheel',line);
    assert.equal(points.length,3,line);
    await page.mouse.move(x,y);
    await page.mouse.wheel(0,dy);
   }
  }
  await settle();
  const published = await sample();
  const {row, labels} = published;
  assert.equal(row.length,170,state+' publication');
  assert.ok(row.every(Number.isFinite),state+' nonfinite metrics');
  const paused = ['return-detailed','near-bottom'].includes(state) ? 0 : 1;
  assert.deepEqual(row.slice(3,6),[0,paused,0],state+' play, pause and acknowledgment');
  assert.equal(row[10],paused,state+' collision or near miss');
  const side = ['inspect-finish','quality-focus'].includes(state) ? 576 : 288;
  assert.deepEqual(row.slice(13,15),[side,side],state+' grid');
  assert.equal(labels.split('\t').length,13,state+' readouts');
  const name = stem+'-'+state+'.'+route;
  write(name+'.sha256',await hash(side));
  write(name+'.png',await page.screenshot());
  assert.deepEqual(await sample(),published,state+' unchanged after capture');
  rows.push([state,row.join(' '),labels].join('|'));
  console.log(mode,route,state,'time',row[0],'paused',row[4],'grid',row[13]);
 }
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};
