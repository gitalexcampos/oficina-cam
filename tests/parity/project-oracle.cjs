// F3 offline reference. Only the built-in XYZ model and the frozen project from F0.
'use strict';
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {join, resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const {isDeepStrictEqual} = require('node:util');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const app = resolve('portable-output/Oficina-CAM.html');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const bundle = digest(fs.readFileSync(app));
const action=process.argv[2]||'--verify';
assert.ok(['--capture','--verify','--candidate'].includes(action));
const label=process.argv[3]||'sample';
const candidateFile=process.argv[4];
if(action==='--candidate')assert.match(candidateFile||'',/^(classic|landscape|portrait)-(initial|before|typed|preview|committed|opened|recalculated)\.ofcam$/);
else assert.ok(!candidateFile);
assert.match(label, /^[A-Za-z0-9_-]+$/);
assert.equal(bundle, '39e525bd1a78416901a07609ec672aab43c4a3d38dc052c4bd66b210e4e03d49');
execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const output = resolve('artifacts/131/project-oracle', label);
if(action==='--capture'){
 assert.ok(!fs.existsSync(output),'Use a fresh label to preserve previous evidence');
 fs.mkdirSync(output,{recursive:true});
}
const modes = {classic:[1440,900],landscape:[1024,768],portrait:[768,1024]};

const hash='09bb77e1db5e9f105d70400233dad1e91a6ee7d1ec097e0e4c354d9d2d317dee';
const mesh='3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5';
const read=p=>fs.readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const path=(dir,file)=>resolve('artifacts/131',dir,file);
const sample=read(path('ref-classic','demo.ofcam'));
assert.equal(digest(sample),hash);
const doc=JSON.parse(sample);
const save=(name,raw)=>{
 assert.equal(action,'--capture');
 fs.writeFileSync(join(output,name),raw,{flag:'wx'});
 return digest(raw);
};
const ordered=v=>Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v;
function diff(a,b,k=''){
 if(isDeepStrictEqual(a,b))return [];
 if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
  return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(id=>diff(a[id],b[id],k+'/'+id));
 }
 return [k];
}
function references(){
 const rows=[];
 for(const host of ['ref','repeat'])for(const mode of Object.keys(modes)){
  const dir=host+'-'+mode;
  const info=json(path(dir,'report.json'));
  assert.equal(info.app,bundle);assert.deepEqual(info.errors,[]);
  assert.equal(info.project,hash);assert.equal(digest(read(path(dir,'demo.ofcam'))),hash);
  assert.deepEqual(info.before,info.after);assert.equal(info.format,doc.version);
  for(const side of ['before','after']){
   const params=json(path(dir,side+'-params.json')),paths=json(path(dir,side+'-path.json'));
   assert.equal(digest(JSON.stringify(ordered(params))),info[side].params);
   assert.equal(digest(JSON.stringify(paths)),info[side].paths);
   assert.deepEqual(params,doc.operations[0].parameters);assert.equal(paths.length,info[side].count);
  }
  const stages=['02-scene','03-tool','05-tab-3','06-preview','07-committed','09-reopened','10-recalculated'].map(id=>{
   const d=json(path(dir,id+'.json'));assert.equal(d.sha,sha);
   assert.equal(digest(fs.readFileSync(path(dir,id+'.png'))),info.shots[id]);
   return {id,rows:d.rows,diameter:d.fields.find(f=>f.id==='diameter').canonical,stats:d.stats};
  });
  assert.deepEqual(stages.map(p=>p.rows.join()),['','','','','ready','pending','ready']);
  assert.deepEqual(stages.map(p=>p.diameter),['4','4','6.5','6.5','6.5','6.5','6.5']);
  rows.push({dir,sha256:digest(read(path(dir,'report.json'))),stages,comparison:info.before});
 }
 for(const row of rows)assert.deepEqual(row.comparison,rows[0].comparison);
 return rows;
}
function roundTrip(api,raw){
 const encoded=api.serializeProject(api.parseProject(raw,{lazyConfigurations:true}));
 assert.equal(api.serializeProject(api.parseProject(raw)),encoded);
 assert.equal(api.serializeProject(api.parseProject(encoded)),encoded);
 return encoded;
}
function identity(api){
 const {PROJECT_VERSION,PROJECT_FORMAT,PROJECT_MAX_BYTES}=api;
 assert.deepEqual([PROJECT_VERSION,PROJECT_FORMAT,PROJECT_MAX_BYTES],[2,'oficina-cam-project',67108864]);
 assert.equal(digest(roundTrip(api,sample)),hash);
 const raw=Buffer.from(doc.model.data,'base64');
 assert.equal(digest(raw),mesh);assert.equal(raw.length,1152*9*8);
 const one=api.parseProject(sample),two=api.parseProject(sample);
 const op=one.operations[0],tool=one.tools[0];
 assert.deepEqual([one.name,one.modelName,one.postProcessor,one.source],['Controle131','Superfície de exemplo','mach3',null]);
 assert.deepEqual([op.id,op.name,op.toolNumber,op.selected,op.parameters.libraryToolId,op.parameters.diameter],
  [1,'Faceamento',1,true,'default-flat-4-15',6.5]);
 assert.deepEqual([tool.id,tool.toolNumber,tool.diameter,tool.shankDiameter],['project-tool-0',1,6.5,4]);
 assert.equal(Object.keys(op.parameters).length,50);assert.equal(Object.keys(one.draft.parameters).length,53);
 assert.ok(!('result' in op)&&!('paths' in op));
 // Mutate only the isolated first parse, never the reference.
 one.originalModel.triangles[0][0]+=1;op.parameters.diameter=4;tool.name='copy';one.draft.parameters.step=2;
 assert.equal(digest(api.serializeProject(two)),hash);
 return {hash,mesh,bytes:Buffer.byteLength(sample),meshBytes:raw.length,PROJECT_FORMAT,PROJECT_VERSION,PROJECT_MAX_BYTES};
}
function mutations(api){
 const rows=[];
 function test(id,raw,expected){
  let result,phase='parse';
  try{
   const state=api.parseProject(raw,{lazyConfigurations:true});
   phase='serialize';
   const encoded=api.serializeProject(state),round=JSON.parse(encoded);
   const altered=diff(JSON.parse(raw.replace(/^\uFEFF/,'')),round);
   result={id,status:altered.length?'normalized':'retained',altered,vsReference:diff(doc,round),sha256:digest(encoded)};
  }catch(e){result={id,status:'rejected',phase,error:e.message};}
  if(expected)assert.equal(result.status,expected,id);
  rows.push(result);
 }
 function change(id,fn,status){
  const copy=structuredClone(doc);fn(copy);test(id,JSON.stringify(copy),status);
 }
 function omit(obj,keys=[]){
  for(const [key,v] of Object.entries(obj)){
   const parts=keys.concat(key);
   change('omit/'+parts.join('/'),copy=>{
    const parent=keys.reduce((p,k)=>p[k],copy);delete parent[key];
   });
   if(Array.isArray(v)){
    if(key==='operations'||key==='tools')omit(v[0],parts.concat('0'));
   }else if(v&&typeof v==='object')omit(v,parts);
  }
 }
 omit(doc);
 test('json/truncated',sample.slice(0,-1),'rejected');
 test('json/bom','\uFEFF'+sample,'retained');
 const invalid={
  format:d=>d.format='other',future:d=>d.version=9999,fixturesVersion:d=>d.version=3,
  encoding:d=>d.model.encoding='unknown',truncatedMesh:d=>d.model.data=d.model.data.slice(4),
  count:d=>d.model.triangleCount--,size:d=>d.model.size[0]++,
  zeroId:d=>d.operations[0].id=0,duplicateId:d=>d.operations.push(d.operations[0]),
  unknownEdit:d=>d.draft.editingId=99,post:d=>d.postProcessor='unknown',unit:d=>d.units.display='ft',
  operation:d=>d.operations[0].parameters.operation='unknown',machine:d=>d.machine.maxFeed=0
 };
 for(const [id,fn] of Object.entries(invalid))change('invalid/'+id,fn,'rejected');
 for(const [id,fn] of Object.entries({
  version1:d=>d.version=1,unknownField:d=>d.extra=true,unknownParameter:d=>d.operations[0].parameters.extra=true
 }))change('normalize/'+id,fn,'normalized');
 for(const [id,fn] of Object.entries({
  toolNumber:d=>d.operations[0].toolNumber=2,libraryId:d=>d.operations[0].parameters.libraryToolId='other',
  duplicateTool:d=>d.tools.push(d.tools[0]),snapshotDiameter:d=>d.tools[0].diameter=4,
  zeroDiameter:d=>d.operations[0].parameters.diameter=0
 }))change('retained/'+id,fn,'retained');
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 return rows;
}

async function capture(browser,mode){
 const [width,height]=modes[mode],touch=mode!=='classic',records=[],errors=[];
 let ctx,page;
 const click=async selector=>{
  const el=page.locator(selector).first();
  if(touch)await el.tap();else await el.click();
 };
 const tree=async()=>{if(touch&&!await page.locator('.project-tree').isVisible())await click('.touch-project');};
 async function start(){
  ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,locale:'pt-BR',deviceScaleFactor:1,offline:true});
  page=await ctx.newPage();page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
  await page.goto(pathToFileURL(app).href);
  await click('#startup-continue');
  await page.locator('#cam-boot').waitFor({state:'detached'});
 }
 async function record(stage){
  const {raw,...state}=await page.evaluate(()=>({
   raw:serializeProject(captureProjectState()),offline:!navigator.onLine,
   rows:[...document.querySelectorAll('.program-row')].map(el=>el.dataset.state),
   entries:entries.map(e=>({id:e.id,diameter:e.parameters.diameter,paths:e.result?.paths?.length??0})),
   stats:['passes','points'].map(k=>document.getElementById(k).textContent),
   focus:document.activeElement.id
  }));
  assert.ok(state.offline);assert.deepEqual(errors,[]);
  const file=mode+'-'+stage+'.ofcam';
  const hash=save(file,Buffer.from(raw));
  records.push({stage,file,hash,...state});
  console.log(mode,stage,hash.slice(0,12),state.rows);
 }
 try{
  await start();await record('initial');
  if(touch)await click('.touch-ops .touch-trigger');
  await click('#workbench-operations [data-cam-help="face"]');
  await click('#tab-tool');await record('before');
  await click('#diameter');
  const field=page.locator('#diameter');
  await field.press('Control+a');await page.keyboard.type('6,5');await field.press('Tab');
  await record('typed');await click('#generate');
  await page.waitForFunction(()=>document.getElementById('passes').textContent==='73');
  await record('preview');
  await click('#save-operation');await tree();
  await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='ready');
  await record('committed');
  await ctx.close();await start();await tree();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('#ribbon-project-open')]);
  assert.equal(await chooser.element().getAttribute('id'),'project-file');
  await chooser.setFiles({name:'Controle131.ofcam',mimeType:'application/json',buffer:Buffer.from(sample)});
  await page.locator('.program-row').first().waitFor({state:'attached'});
  await tree();await page.locator('#program-recalculate').waitFor();
  await record('opened');
  await click('#program-recalculate');
  await page.locator('#recalc-dialog[data-state=done]').waitFor();
  await click('#recalc-dialog-close');
  await page.waitForFunction(()=>document.querySelector('.program-row')?.dataset.state==='ready');
  await record('recalculated');
  return {mode,width,height,touch,records,errors};
 }finally{await ctx.close();}
}
const stageHashes={
 initial:'32546be90eb15f2703d0cc72b973523d5d37d00354c6029b66d4e33708ff7d17',
 before:'8019e9e329b7cd9b9e2f812f5446b579f692a78296b86984c749b10a4e469c08',
 typed:'83dcc6769bb8f789c69847adec5b35ad7ae1fc18a9423d810bc0483fe09fc103',
 preview:'83dcc6769bb8f789c69847adec5b35ad7ae1fc18a9423d810bc0483fe09fc103',
 committed:'6cfad79e2c04e04eb66695b41159829e3d8252dc93bd3675b7b42821d9d01a1d',
 opened:hash,recalculated:hash
};
function qualify(api,runs){
 assert.deepEqual(runs.map(r=>r.mode),Object.keys(modes));
 for(const run of runs){
  assert.deepEqual(run.errors,[]);
  const records=run.records;
  assert.deepEqual(records.map(r=>r.stage),['initial','before','typed','preview','committed','opened','recalculated']);
  assert.deepEqual(records.map(r=>r.rows.join()),['','','','','ready','pending','ready']);
  assert.deepEqual(records.map(r=>r.entries[0]?.paths),[undefined,undefined,undefined,undefined,1,0,1]);
  let previous={};
  for(const record of records){
   const name=run.mode+'-'+record.stage+'.ofcam';
   assert.equal(record.file,name);
   const raw=read(join(output,name)),state=JSON.parse(raw);
   assert.equal(record.hash,stageHashes[record.stage]);
   assert.equal(record.hash,digest(raw));assert.equal(digest(roundTrip(api,raw)),record.hash);
   assert.equal(digest(Buffer.from(state.model.data,'base64')),mesh);
   const vsSaved=diff(doc,state);
   record.changed=diff(previous,state);record.vsSaved=vsSaved;
   previous=state;
   if(action==='--candidate'&&name===candidateFile){
    const candidate=read(path('project-oracle/candidate',name));
    assert.deepEqual(diff(state,JSON.parse(candidate)),[],name);
    assert.equal(digest(roundTrip(api,candidate)),record.hash,name);
    assert.equal(digest(candidate),record.hash,name);
   }
  }
 }
}
(async()=>{
 const api=await import('../../src/projects/project.js');
 const originals=references(),input=identity(api),cases=mutations(api);
 const counts=Object.fromEntries(Object.entries(Object.groupBy(cases,r=>r.status)).map(([k,v])=>[k,v.length]));
 console.log('source',originals.length,'cases',cases.length,counts);
 const file='report.json';
 const report={sha,bundle,input,originals,cases,counts};
 if(action==='--capture'){
  const {chromium}=require('playwright-core');
  const browser=await chromium.launch({headless:true,executablePath:process.env.CAM_BROWSER});
  report.runs=[];report.browser=browser.version();
  try{for(const mode of Object.keys(modes))report.runs.push(await capture(browser,mode));}
  finally{await browser.close();}
  qualify(api,report.runs);
  save(file,JSON.stringify(report,null,2)+'\n');
 }else{
  if(label==='sample')assert.equal(digest(read(join(output,file))),'2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08');
  const prior=json(join(output,file));
  report.runs=structuredClone(prior.runs);report.browser=prior.browser;
  qualify(api,report.runs);assert.deepEqual(report,prior);
 }
 assert.equal(digest(read(path('ref-classic','demo.ofcam'))),hash);
 console.log(action,'OK',digest(read(join(output,file))));
})().catch(e=>{console.error(String(e.stack).slice(0,620));process.exitCode=1;});
