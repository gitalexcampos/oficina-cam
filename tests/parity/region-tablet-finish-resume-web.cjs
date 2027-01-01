// Continue once through the real canvas and replay only the recorded host clock.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle}) => {
 assert.ok(tablet);
 const stem = mode+'-finish-resume';
 const commands = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split(/\r?\n/u);
 assert.ok(commands.length>=4, 'inspect, start and at least two real ticks');
 const rows = [];
 let lastTick = 0, pauseTime;
 const capture = () => page.evaluate(()=>{
  const p = window.detailProbe;
  return {row:Array.from(p.finish_resume_metrics()), labels:p.play_labels(), refusal:p.playback_refusal()};
 });
 for (const [i, line] of commands.entries()) {
  const [state, kind, x, y, ...extra] = line.trim().split(/\s+/u);
  assert.deepEqual(extra, []);
  let frame;
  if (i<2) {
   assert.equal(state, ['inspect','start'][i]);
   assert.equal(kind, 'tap');
   assert.ok(Number.isFinite(+x)&&Number.isFinite(+y), line);
   await page.touchscreen.tap(+x,+y);
  } else {
   assert.equal(state, 'tick');
   assert.equal(kind, 'tick');
   assert.equal(y, undefined);
   const now = Number(x);
   assert.ok(Number.isFinite(now)&&now>lastTick, line);
   lastTick = now;
   frame = await page.evaluate(now=>{
    const p = window.detailProbe;
    if(!p.playing())throw Error('clock stopped before a recorded tick');
    const [values, labels] = p.sample_ticks(new Float64Array([now]));
    return [Array.from(values.slice(0,17)), labels];
   },now);
  }
  await settle();
  const published = await capture();
  const {row,labels,refusal} = published;
  assert.equal(refusal,'',i+' playback refusal');
  assert.equal(row.length,27,i+' publication');
  assert.ok(row.every(Number.isFinite),i+' nonfinite metrics');
  assert.deepEqual(row.slice(25,27),[576,576],i+' finish grid');
  assert.equal(row[16],1,i+' speed');
  if(frame) {
   assert.deepEqual(frame[0],row.slice(0,17),i+' painted publication');
   assert.equal(frame[1],labels+'\n',i+' painted labels');
  }
  const name = stem+'-'+i+'.'+route;
  write(name+'.sha256',await hash(576));
  if(i===0)pauseTime=row[2];
  if(i===0||i+1===commands.length) {
   assert.deepEqual(row.slice(3,5),[0,1],i+' safety stop');
   assert.deepEqual([row[13],row[17]],[1,0],i+' contact without acknowledgment');
   if(i!==0)assert.ok(row[2]>pauseTime,'no advancement before second stop');
   write(name+'.png',await page.screenshot());
   assert.deepEqual(await capture(),published,i+' unchanged after capture');
  } else assert.deepEqual(row.slice(3,5),[1,0],i+' expected active playback');
  rows.push(row.join(' ')+'|'+labels);
  console.log(mode,route,'finish-resume',i,'time',row[2],'playing',row[3],'stock',row[10]);
 }
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};

module.exports.prepare = async ({page,mode,settle}) => {
 const feeds = fs.readFileSync(join(dir,mode+'.feeds'),'utf8').trim().split(/\s+/u).map(Number);
 assert.ok(feeds.length===448&&feeds.every(Number.isFinite),'28 checked resume feeds');
 await page.evaluate(feeds=>{
  window.detailProbe.control_clock(true);
  window.detailProbe.prepare_resume(new Float64Array(feeds));
 },feeds);
 await settle();
};
