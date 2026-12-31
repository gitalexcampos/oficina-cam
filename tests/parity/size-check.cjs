// Reference-only input for the two display hosts. The application receives
// the initial project and viewport, never the expected interaction result.
'use strict';
const fs=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {compare}=require('./add-check.cjs');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ref=resolve('artifacts/131/size-xyz/reference');
const manifest='02da46383afc649e86719c8062d2a94e57c0ff04148e63bd7919de8502d8ad9e';
const folder=resolve('artifacts/131/size-egui');
function source(mode){
 const raw=fs.readFileSync(join(ref,'report.json'));
 assert.equal(hash(raw),manifest);
 const report=JSON.parse(raw);
 assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 const item=report.runs.find(r=>r.mode===mode);
 assert.ok(item.passed&&!item.errors.length);
 const names=mode==='classic'?['open','group']:['start','open','group','closed','space','enter'];
 assert.deepEqual(item.states.map(s=>s.stage),names);
 return item.states.map(s=>{
  const image=fs.readFileSync(join(ref,s.file));
  assert.equal(hash(image),s.sha256);
  const {button,group,stage}=s;
  const expected=[...group.box,...(button?.box||[0,0,0,0]),Number(!!button?.focus),+group.focus,
   button?.expanded==null?-1:+(button.expanded==='true'),Number(!!button?.ring||group.ring)];
  const target=stage==='group'?group.box:stage==='open'||stage==='closed'?button?.box:null;
  return {stage,expected,image,target,sha256:s.sha256};
 });
}
function prepare(mode,dir){
 const states=source(mode);
 for(const s of states){
  const action=s.target?s.target.join(','):s.stage;
  const data=action+'\n'+s.expected.join(',')+'\n';
  const file=join(dir,mode+'-'+s.stage+'.size');
  if(fs.existsSync(file))assert.equal(fs.readFileSync(file,'utf8'),data);
  else fs.writeFileSync(file,data,{flag:'wx'});
 }
}
async function check({mode,route,page,click}){
 const rows=[];
 for(const {stage,target,expected} of source(mode)){
  if(target)await click(target);
  if(stage==='space')await page.keyboard.press('Space');
  if(stage==='enter')await page.keyboard.press('Enter');
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))));
  const data=await page.evaluate(()=>{
   const c=window.command131;
   return {state:c.state(),measures:Array.from(c.measures()),changes:Array.from(c.draftState()),output:c.output().length,added:c.addState()};
  });
  const name=[route,mode,stage].join('-')+'.png';
  const bytes=await page.screenshot({path:join(folder,name)});
  console.log(route,mode,stage,data.measures.slice(8));
  assert.ok(data.state.endsWith('|4|2|None|idle'));
  assert.deepEqual(data.changes,[0,0,0]);
  assert.deepEqual([data.output,data.added],[0,'']);
  assert.deepEqual(data.measures,expected);
  rows.push({stage,name,hash:hash(bytes),...data});
 }
 return rows;
}

function delta(){
 const raw=fs.readFileSync(join(folder,'report.json'));
 const r=JSON.parse(raw),results={manifest,web:hash(raw),frames:[]};
 for(const mode of ['classic','portrait','landscape']){
  const states=source(mode);
  for(const engine of ['windows','auto','absent'])for(const s of states){
   const name=[engine,mode,s.stage].join('-')+'.png';
   const bytes=fs.readFileSync(join(folder,name));
   if(engine!=='windows'){
    const run=r.runs.find(t=>t.mode===mode&&t.route===engine);
    assert.ok(run.passed);
    assert.equal(hash(bytes),run.sizes.find(t=>t.stage===s.stage).hash);
   }
   const row={name,hash:hash(bytes),source:s.sha256};
   for(const [index,field] of [[0,'group'],[4,'button']]){
    const rect=s.expected.slice(index,index+4);
    if(!rect[2])continue;
    const diff=compare(s.image,bytes,rect);
    row.changed=diff.changed;
    row[field]={rect,different:diff.buttonChanged,area:diff.buttonPixels};
   }
   results.frames.push(row);
  }
 }
 const content=JSON.stringify(results,null,2)+'\n';
 fs.writeFileSync(join(folder,'size-visual.json'),content,{flag:'wx'});
 for(const field of ['button','group']){
  const rows=results.frames.flatMap(r=>r[field]?[r[field].different]:[]);
  console.log(field,rows.length,Math.min(...rows),Math.max(...rows));
 }
 const mismatch=results.frames.filter(r=>r.changed>0).length;
 console.log('frames',results.frames.length,mismatch,hash(content));
 if(!process.argv.includes('--measure'))assert.equal(mismatch,0);
}
if(require.main===module){
 if(process.argv.includes('--prepare'))for(const m of ['classic','landscape','portrait'])prepare(m,folder);
 else delta();
}
module.exports={check,prepare};
