// Compare the isolated egui probe against the frozen add button, full screens and project bytes.
// --measure records pixel differences without accepting them. All other checks remain strict.
'use strict';
const fs = require('node:fs');
const {join,dirname,resolve} = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const root = resolve(__dirname,'../../artifacts/131');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hash = bytes=>createHash('sha256').update(bytes).digest('hex');
const reports = {
 'add-reference':'e26d16d179f22c9349ed0d82a40d803e2a4ec11cccbc3c67031a36be6db43b89',
 'add-pending-reference':'2f6b2c8f2caf7eac438dd792d10aa87e13f4c58570d16f673c40ddfc9a108ecb'
};
const documents = {
 ready:{bytes:114182,hash:'6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d'},
 pending:{bytes:114261,hash:'9d187af76e91f78e7203599c04a0335df586d2580d0ec866cc22b24e24a289d3'},
 invalid:{bytes:113036,hash:'ff28ba9e2f0c36d19aa23c048bd76c5fa04926edb55c3b5c142ad79c33591f0b'}
};
function verified(file,digest){
 const bytes = fs.readFileSync(file);
 assert.equal(hash(bytes),digest,'Reference digest changed: '+file);
 return bytes;
}
function references(mode,scenario){
 const ready = scenario==='ready';
 const source = ready?'add-reference':'add-pending-reference';
 const variant = ready?undefined:scenario==='pending'?'valid':'division';
 const base = join(root,source,'measured');
 const report = JSON.parse(verified(join(base,'report.json'),reports[source]));
 assert.equal(report.sha,sha);
 const run = report.runs.find(r=>r.variant===mode && r.scenario===variant);
 assert.ok(run?.passed);
 const get = stage=>{
  const meta = run.records.find(r=>r.stage===stage);
  const name = [mode,variant,stage].filter(Boolean).join('-');
  const data = JSON.parse(verified(join(base,name+'.json'),meta.digest));
  assert.equal(data.sha,sha);assert.equal(data.dpr,1);
  assert.equal(data.png,meta.png);assert.equal(data.stage,stage);
  return {data,name,image:verified(join(base,name+'.png'),meta.png)};
 };
 const before = get(ready?'after':'before'),after = get(ready?'added':'after');
 assert.equal(before.data.button.disabled,false);
 assert.ok(before.data.button.hitCenter);
 assert.equal(before.data.button.id,'save-operation');
 assert.deepEqual(after.data.rows,scenario==='invalid'?[]:[scenario]);
 const expected = documents[scenario];
 if(ready){
  // The existing F3 'committed' oracle is the same built-in fixture after calculation and addition.
  const bytes = verified(join(root,'project-oracle/sample',mode+'-committed.ofcam'),expected.hash);
  assert.equal(bytes.length,expected.bytes);
 }else{
  assert.equal(after.data.document.hash,expected.hash);
  assert.equal(after.data.document.bytes,expected.bytes);
  if(scenario==='invalid')assert.equal(before.data.document.hash,expected.hash);
 }
 return {before,after,expected,source};
}

// Pixel-center membership describes the button independently of the whole-frame count.
// With a closed inspector, the after rectangle may have zero area. No pixel is excluded.
function compare(expected,actual,rect){
 const a = PNG.sync.read(expected),b = PNG.sync.read(actual);
 assert.deepEqual([b.width,b.height],[a.width,a.height]);
 const [x,y,w,h] = rect;
 let changed=0,buttonChanged=0,buttonPixels=0,peak=0,total=0;
 const channels = [0,0,0,0],bounds=[a.width,a.height,-1,-1];
 for(let i=0;i<a.data.length;i+=4){
  const u=(i>>2)%a.width,v=Math.floor((i>>2)/a.width);
  const inside=u+.5>=x && u+.5<x+w && v+.5>=y && v+.5<y+h;
  if(inside)buttonPixels++;
  let different=false;
  for(let c=0;c<4;c++){
   const delta=Math.abs(a.data[i+c]-b.data[i+c]);
   if(delta){channels[c]++;different=true;total+=delta;peak=Math.max(peak,delta);}
  }
  if(!different)continue;
  changed++;if(inside)buttonChanged++;
  bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v);
  bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v);
 }
 return {pixels:a.width*a.height,changed,channels,peak,mae:total/a.data.length,
  boundsInclusive:changed?bounds:null,buttonPixels,buttonChanged};
}

async function checkAdd({page,mode,scenario,click,outputDir,backend,previewHash,
 measure=process.argv.includes('--measure'),status=process.argv.includes('--status')}){
 assert.ok(['classic','landscape','portrait'].includes(mode));
 assert.ok(Object.hasOwn(documents,scenario));
 assert.match(backend,/^[A-Za-z0-9_-]+$/);
 const {before,after,expected,source}=references(mode,scenario);
 const rect=before.data.button.box;
 const capture=async(stage,ref)=>{
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const file=['add',backend,mode,scenario,stage].join('-')+'.png';
  const image=await page.screenshot({path:join(outputDir,file)});
  let bar;
  if(status){
   bar=await page.evaluate(()=>{
    const c=window.command131;
    return {message:c.statusText(),total:c.statusTotal(),seconds:c.statusSeconds()??null};
   });
   require('./status-check.cjs').verifyBar(mode,scenario,stage,ref,bar);
  }
  return {file,hash:hash(image),reference:ref.name,referenceHash:ref.data.png,bar,
   diff:compare(ref.image,image,ref.data.button.box)};
 };
 const initial=await page.evaluate(()=>window.command131.addState());
 assert.equal(initial,'');
 assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]),[...before.data.viewport,1]);
 const first=await capture('before',before);
 await click(rect);
 await page.waitForFunction(()=>window.command131.addState()!=='',null,{timeout:5500});
 const last=await capture('after',after);
 // Keep the document in page memory. Only its length and SHA-256 enter the report.
 const {state,message,document}=await page.evaluate(async()=>{
  const cmd=window.command131,state=cmd.addState(),message=cmd.addMessage();
  const bytes=cmd.documentBytes();
  if(!(bytes instanceof Uint8Array))throw Error('documentBytes() did not return a Uint8Array');
  const digest=await crypto.subtle.digest('SHA-256',new Uint8Array(bytes));
  return {state,message,document:{bytes:bytes.byteLength,
   hash:Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')}};
 });
 assert.equal(state,scenario);
 assert.equal(message,after.data.message);
 assert.deepEqual(document,expected);
 const selection=await page.evaluate(()=>Array.from(window.command131.operationSelection()));
 assert.deepEqual(selection,[after.data.state.selectedOperationId??0,after.data.state.nextOperationId,Number(after.data.entry?.selected===true)]);
 const retained=Buffer.from(await page.evaluate(()=>Array.from(window.command131.operationPreview())));
 if(scenario==='ready')assert.equal(hash(retained),previewHash);
 else assert.equal(retained.length,0);
 assert.equal(await page.evaluate(()=>window.command131.output().length),0);
 const visualMatch=first.diff.changed===0 && last.diff.changed===0;
 const record={mode,backend,scenario,source,rect,initial,state,message,document,measure,
  selection,retained:hash(retained),visualMatch,before:first,after:last};
 if(!measure)assert.ok(visualMatch,JSON.stringify(record));
 return record;
}
module.exports={checkAdd,references,compare};
