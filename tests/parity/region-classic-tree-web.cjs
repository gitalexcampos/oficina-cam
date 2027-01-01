// Replay the recorded classic workspace mouse and keys, regardless of Rust hit geometry.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle}) => {
 assert.equal(mode,'classic');
 assert.equal(tablet,false);
 assert.deepEqual(page.viewportSize(),{width:1440,height:718});
 const stem = 'classic-tree';
 const actions = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split(/\r?\n/u);
 assert.ok(actions.length>1,'missing classic tree actions');
 const initialStock = await hash(288);
 const rows = [];
 let initial;
 const sample = () => page.evaluate(()=>{
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected classic tree playback state');
  return {row:Array.from(p.classic_tree_metrics()), labels:p.classic_labels()};
 });

 for (const [i, line] of actions.entries()) {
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
  assert.equal(row.length,199,state+' publication');
  assert.ok(row.every(Number.isFinite),state+' nonfinite metrics');
  assert.deepEqual(row.slice(3,6),[0,1,0],state+' play, pause and acknowledgment');
  assert.equal(row[10],1,state+' collision');
  assert.deepEqual(row.slice(13,15),[288,288],state+' grid');
  initial ??= row.slice(0,38);
  const expected=initial.slice();
  expected[25]+=state==='unit-in'?1:state==='unit-mm'?2:0;
  assert.deepEqual(row.slice(0,38),expected,state+' simulation and project');
  assert.equal(await hash(288),initialStock,state+' material bits');
  assert.equal(labels.split('\t').length,13,state+' readouts');

  rows.push([state,row.join(' '),labels].join('|'));
  console.log(mode,route,state,row.slice(170,176));
  write(stem+'-'+state+'.'+route+'.png',await page.screenshot());
  assert.deepEqual(await sample(),published,state+' unchanged after capture');
 }

 write(stem+'.'+route+'.sha256',initialStock);
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};
