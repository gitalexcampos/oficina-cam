// Measured short click/tap paths. Probe the spin button as part of the
// existing input. Never infer parity from a correct final numeric value.
'use strict';
const fs=require('node:fs');
const {join,dirname,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {PNG}=require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const {compare}=require('./add-check.cjs');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=resolve(__dirname,'../../artifacts/131/numeric-arrows/reference');
const manifest='1ad5c96e6ae26cdd9a1f2cc1be0f1b1ab7753c865789858702b8dbf3a54d88b4';
const names=['tool','tab','up','down','flutes'];
function source(mode){
 const raw=fs.readFileSync(join(root,'report.json'));
 assert.equal(hash(raw),manifest);
 const report=JSON.parse(raw);
 assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 const item=report.runs.find(r=>r.mode===mode);
 assert.ok(item.passed&&!item.errors.length);
 assert.deepEqual(item.states.map(s=>s.stage),names);
 assert.deepEqual(item.states.map(s=>s.diameter.value),['4','4','4.1','4','4']);
 assert.deepEqual(item.states.map(s=>s.focus),['tab-tool','flutes','diameter','diameter','flutes']);
 assert.ok(item.states.at(-1).events.every(e=>e[2]));
 return Object.fromEntries(item.states.map(s=>{
  const image=fs.readFileSync(join(root,s.file));
  assert.equal(hash(image),s.sha256);
  const focus={flutes:'Some(1)',diameter:'Some(0)'}[s.focus]||'None';
  const state=[s.diameter.value,s.flutes.value,focus,'idle'].join('|');
  return [s.stage,{...s,image,state,changes:[s.projectRevision,+s.projectDirty,+!s.disabled]}];
 }));
}
function prepare(mode,folder){
 const frames=source(mode);
 for(const s of Object.values(frames)){
  const point=s.point?[...s.point,0,0]:s.stage==='flutes'?s.flutes.box:s.diameter.box;
  fs.writeFileSync(join(folder,mode+'-'+s.stage+'.arrow'),[s.state,s.changes.join(','),point.join(',')].join('\n'));
 }
}
async function check({mode,route,folder,page,click,wait}){
 const ref=source(mode),records=[];
 for(const stage of names){
  const s=ref[stage];
  if(stage==='tab'){
   await click(s.diameter.box);
   await wait('Some(0)|idle');
   await page.keyboard.press('Tab');
  }else if(s.point)await click([...s.point,0,0]);
  else if(stage==='flutes')await click(s.flutes.box);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const data=await page.evaluate(()=>{
   const c=window.command131;
   return {state:c.state(),changes:Array.from(c.draftState()),output:c.output().length,added:c.addState()};
  });
  const name=[route,mode,stage].join('-')+'.png';
  const bytes=await page.screenshot({path:join(folder,name)});
  console.log(route,mode,stage,data.state,data.changes.join(','));
  assert.ok(data.state.endsWith('|'+s.state),data.state+' expected '+s.state);
  assert.deepEqual(data.changes,s.changes);
  assert.deepEqual([data.output,data.added],[0,'']);
  records.push({stage,name,hash:hash(bytes),...data});
 }
 return records;
}

// Compare the visible outer edge of the dark spin background independently
// of the antialiased arrows inside it. Retain full-frame and field diffs.
function bounds(bytes,[x,y,w,h]){
 const {width,data}=PNG.sync.read(bytes);
 let box=null;
 for(let v=Math.floor(y+h/2)-13;v<=Math.floor(y+h/2)+13;v++){
  for(let u=Math.floor(x+w)-30;u<Math.floor(x+w)-4;u++){
   const i=(v*width+u)*4;
   if(data[i]!==44||data[i+1]!==44||data[i+2]!==44||data[i+3]!==255)continue;
   if(!box)box=[u,v,u,v];
   box=[Math.min(box[0],u),Math.min(box[1],v),Math.max(box[2],u),Math.max(box[3],v)];
  }
 }
 return box;
}
function compareAll(){
 const output=resolve('artifacts/131/arrow-touch');
 const read=name=>fs.readFileSync(join(output,name));
 const report=JSON.parse(read('report.json'));
 const results={manifest,web:hash(read('report.json')),frames:[]};
 for(const mode of ['classic','portrait','landscape']){
  const ref=source(mode);
  for(const engine of ['windows','auto','absent'])for(const stage of names){
   const s=ref[stage];
   const name=[engine,mode,stage].join('-')+'.png';
   const input=read(name);
   if(engine!=='windows'){
    const run=report.runs.find(r=>r.mode===mode&&r.route===engine);
    assert.ok(run.passed);
    assert.equal(hash(input),run.arrows.find(x=>x.stage===stage).hash);
   }
   const row={name,hash:hash(input),source:s.sha256};
   for(const field of ['diameter','flutes']){
    const rect=s[field].box,actual=bounds(input,rect),original=bounds(s.image,rect);
    const diff=compare(s.image,input,rect);
    row[field]={actual,original,equal:JSON.stringify(actual)===JSON.stringify(original),
     different:diff.buttonChanged,area:diff.buttonPixels};
    row.changed=diff.changed;
   }
   results.frames.push(row);
  }
 }
 const fields=results.frames.flatMap(r=>[r.diameter,r.flutes]);
 results.geometry=fields.filter(f=>f.equal).length;
 results.fieldDifferences=fields.filter(f=>f.different>0).length;
 results.mismatches=results.frames.filter(r=>r.changed>0).length;
 const bytes=JSON.stringify(results,null,2)+'\n';
 fs.writeFileSync(join(output,'arrow-visual.json'),bytes,{flag:'wx'});
 console.log(results.geometry,fields.length,results.fieldDifferences,results.mismatches,hash(bytes));
 if(!process.argv.includes('--measure'))assert.equal(results.mismatches,0);
}
if(require.main===module)compareAll();
module.exports={check,prepare};
