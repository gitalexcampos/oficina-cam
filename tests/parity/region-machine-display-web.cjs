// Inspect the actual XYZ canvas, stock and machine passes on each publication.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {dir} = require('./region-origin-surface-input.cjs');

module.exports = async ({page,mode,tablet,write,route,hash,settle,flow}) => {
 assert.equal(tablet,mode!=='classic');
 const [width,height]={classic:[1440,718],landscape:[1024,638],portrait:[768,894]}[mode];
 assert.deepEqual(page.viewportSize(),{width,height});
 const finish=flow==='machine-finish';
 const stem=mode+'-'+flow;
 const actions = fs.readFileSync(join(dir,stem+'.actions'),'utf8').trim().split(/\r?\n/u);
 assert.ok(actions.length>1,'missing machine actions');
 const initialStock = finish?null:await hash(288);
 const rows = [];
 let initial;
 const sample = () => page.evaluate(finish=>{
  const p = window.detailProbe;
  if(p.playing() || p.playback_refusal())throw Error('unexpected machine playback state');
  return {row:Array.from(p.machine_metrics()), labels:p.machine_labels(),draws:finish?Array.from(p.machine_draws()):[]};
 },finish);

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
   if(kind==='tap') {
    assert.equal(points.length,2,line);
    await page.touchscreen.tap(x,y);
   } else if(kind==='click') {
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
  assert.equal(row.length,214,state+' publication');
  assert.ok(row.every(Number.isFinite),state+' nonfinite metrics');
  if(finish){
   const pause=+(state!=='return-detailed'&&state!=='near-bottom');
   const side=state==='inspect-finish'||state==='quality-focus'?576:288;
   assert.deepEqual(row.slice(3,6),[0,pause,0],state+' play, pause and acknowledgment');
   assert.equal(row[10],pause,state+' collision');
   assert.deepEqual(row.slice(13,15),[side,side],state+' grid');
   const prefix=stem+'-'+state+'.'+route;
   write(prefix+'.sha256',await hash(side));
   const {draws}=published;
   assert.ok(draws.length%34===0 && draws.every(Number.isFinite));
   const bytes=Buffer.alloc(draws.length*8);
   draws.forEach((value,i)=>bytes.writeDoubleLE(value,i*8));
   write(prefix+'.draws',bytes);
  }else{
   assert.deepEqual(row.slice(3,6),[0,1,0],state+' play, pause and acknowledgment');
   assert.equal(row[10],1,state+' collision');
   assert.deepEqual(row.slice(13,15),[288,288],state+' grid');
   initial ??= row.slice(0,25);
   assert.deepEqual(row.slice(0,25),initial,state+' simulation');
  }
  if(state==='machine-on')for(const layer of ['frame','tool']) {
   const result=await page.evaluate(tool=>{
    const bytes=window.detailProbe.machine_vertices(tool);
    let text='';
    for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(text);
   },layer==='tool');
   write(stem+'.'+route+'.'+layer,Buffer.from(result,'base64'));
  }
  if(!finish)assert.equal(await hash(288),initialStock,state+' material bits');
  assert.equal(labels.split('\t').length,15,state+' readouts');

  rows.push([state,row.join(' '),labels].join('|'));
  console.log(mode,route,state,row.slice(170,176));
  write(stem+'-'+state+'.'+route+'.png',await page.screenshot());
  assert.deepEqual(await sample(),published,state+' unchanged after capture');
 }

 if(!finish)write(stem+'.'+route+'.sha256',initialStock);
 write(stem+'.'+route+'.txt',rows.join('\n')+'\n');
};
