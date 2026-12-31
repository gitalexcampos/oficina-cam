// The measured Project drawer cycle after adding a calculated XYZ face.
'use strict';
const {join}=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {compare}=require('./add-check.cjs');
const hash=b=>createHash('sha256').update(b).digest('hex');
const base=join(__dirname,'../../artifacts/131/dock-cycle/reference/repeat');
const stages=['opened','settled','reopened'];
function reference(mode){
 assert.ok(['landscape','portrait'].includes(mode));
 const bytes=fs.readFileSync(join(base,'report.json'));
 assert.equal(hash(bytes),'91aac1a3055ed52ad1380091f99a19f69f98abaaa1feb4f1a957c2493bc1a999');
 const report=JSON.parse(bytes);
 assert.equal(report.sha,'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 const run=report.runs.find(row=>row.variant===mode);
 assert.ok(run?.passed);
 const found={};
 for(const stage of stages){
  const r=run.records.find(e=>e.stage===stage);
  const image=fs.readFileSync(join(base,mode+'-'+stage+'.png'));
  assert.equal(hash(image),r.png);
  found[stage]={...r,image};
 }
 assert.equal(found.opened.png,found.reopened.png);
 return found;
}
async function exercise({page,mode,folder,route,click}){
 const ref=reference(mode),frames={};
 const visit=async stage=>{
  const phase=stage==='settled'?'closed':'idle';
  const expected=ref[stage].view;
  await page.waitForFunction(({phase,expected})=>{
   const c=window.command131;
   return c.savePhase()===phase&&expected.every((v,i)=>c.saveView()[i]===v);
  },{phase,expected},{timeout:5500});
  if(stage==='settled')await page.waitForTimeout(400);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const view=await page.evaluate(()=>{
   const c=window.command131;
   return {selection:Array.from(c.operationSelection()),rect:Array.from(c.saveView()),phase:c.savePhase(),state:c.addState()};
  });
  assert.deepEqual(view,{selection:[1,2,1],rect:expected,phase,state:'ready'});
  const path=Buffer.from(await page.evaluate(()=>Array.from(window.command131.operationPreview())));
  assert.ok(path.length);
  const file=[route,mode,stage].join('-')+'.png';
  const image=await page.screenshot({path:join(folder,file)});
  frames[stage]={view,file,image:hash(image),path:hash(path)};
 };
 await visit('opened');
 await click(ref.opened.collapse);
 await visit('settled');
 await click(ref.settled.project);
 await visit('reopened');
 assert.equal(frames.opened.path,frames.settled.path);
 assert.equal(frames.opened.path,frames.reopened.path);
 return frames;
}
if(require.main===module){
 const out=join(__dirname,'../../artifacts/131/save-dock');
 const runs=[];
 for(const mode of ['landscape','portrait']){
  const ref=reference(mode);
  for(const route of ['windows','auto','absent']){
   const load=stage=>fs.readFileSync(join(out,[route,mode,stage].join('-')+'.png'));
   const cycle=compare(load('opened'),load('reopened'),ref.opened.collapse).changed;
   for(const stage of stages){
    const f=ref[stage];
    const actual=load(stage);
    const diff=compare(f.image,actual,stage==='settled'?f.project:f.collapse);
    runs.push({route,mode,stage,cycle,actual:hash(actual),ref:f.png,diff});
    console.log(route,mode,stage,cycle,diff.changed,diff.buttonChanged);
   }
  }
 }
 const path=join(out,'cycle.json');
 const report=JSON.stringify(runs,null,2)+'\n';
 if(fs.existsSync(path))assert.equal(fs.readFileSync(path,'utf8'),report);
 else fs.writeFileSync(path,report,{flag:'wx'});
 assert.equal(runs.length,18);
 if(!process.argv.includes('--measure'))assert.ok(runs.every(r=>r.cycle===0&&r.diff.changed===0),'dock parity failed');
}
module.exports={reference,exercise};
