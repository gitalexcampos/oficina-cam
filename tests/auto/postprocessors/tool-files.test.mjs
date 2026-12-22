import test from 'node:test';
import assert from 'node:assert/strict';
import {ncTextChunks,resolveOrigin} from '../../../src/cam/engine.js';
import {getPostProcessor,postProcessors} from '../../../src/postprocessors/post-processors.js';
import {createProgram,programGcodeLines,toolFilePrograms,usesToolFiles} from '../../../src/postprocessors/program.js';
import {prepareToolFiles,toolFileError,toolFileText} from '../../../src/postprocessors/tool-files.js';
import {setupOffsetLines} from '../../../src/postprocessors/setup-program.js';

const modelSize=[64,48,20];
function entry(id,toolNumber,fields={}){
 const p={operation:'parallel',tool:'flat',diameter:6,flute:30,feed:1450,plunge:456,rpm:14900,safe:id+4,depth:3,top:0,
  originRef:'stock',originAxis:'x+',originZ:'stock-top',direction:'x',resolution:.1,...fields};
 return {name:'../Fresa Nº '+id,id,toolNumber,result:{p,modelSize,origin:resolveOrigin(modelSize,p),paths:[[[id,4,-1],[id+1,5,-1]]]}};
}
const ddcs=getPostProcessor('ddcs41');
const entries=[entry(1,1),entry(2,1,{feed:600}),entry(3,2,{tool:'ball',diameter:4}),entry(4,1)];
const program=createProgram(entries);
const lines=(r,post)=>programGcodeLines(r,{postProcessor:post.id,language:'en'});
const nc=(r,post)=>[...ncTextChunks(lines(r,post))].join('');
const ready=(groups,post,preview=false)=>prepareToolFiles(groups,post,'en',preview,r=>({lines:lines(r,post)}),()=>{});

test('XYZ groups preserve order, tool assemblies, common clearance and the original program',async()=>{
 const before=structuredClone(program);
 const groups=toolFilePrograms(program,ddcs);
 assert.deepEqual(groups.map(g=>g.operations.map(e=>e.id)),[[1,2],[3],[4]]);
 assert.deepEqual(groups.flatMap(g=>g.paths),program.paths);
 assert.deepEqual(groups.map(g=>g.p.safe),[8,8,8]);
 const files=await ready(groups,ddcs),preview=await ready(groups,ddcs,true);
 for(const [i,file] of files.entries()){
  assert.match(file.name,/^0[123]-T[12]-[A-Za-z0-9_-]+\.nc$/);
  assert.equal(file.name,preview[i].name);
  const text=await file.blob.text();
  assert.equal(text,preview[i].text);
  assert.equal(text,nc(createProgram(groups[i].operations),ddcs));
  assert.equal(text.split('\n').filter(l=>l==='M30').length,1);
  assert.match(text,/G0 Z8\.000/);assert.match(text,/M30$/);
  assert.doesNotMatch(text,/^M0$|\bM6\b/m);
 }
 assert.deepEqual(program,before);
 assert.throws(()=>lines(program,ddcs).next(),/uma ferramenta por arquivo/);
 const changed=createProgram([entry(1,1),entry(2,1,{diameter:4}),entry(3,1,{diameter:4,shankDiameter:7})]);
 assert.equal(toolFilePrograms(changed,ddcs).length,3);
 assert.equal(toolFilePrograms(createProgram([entries[0],entries[3]]),ddcs),null);
 assert.equal(toolFilePrograms({...program,rotaryNC:{}},ddcs),null);
});

test('native settings preserve M0, M6, Estlcam modes, file extensions and single-tool defaults',async()=>{
 for(const post of postProcessors){
  const mach=['mach3','mach4'].includes(post.id);
  assert.equal(usesToolFiles(post),!mach);
  if(mach)assert.equal(toolFilePrograms(program,post),null);
  if(post.manualPause)assert.equal(toolFilePrograms(program,post,{manualPause:true}),null);
  if(post.controllerTools)assert.equal(toolFilePrograms(program,post,{controllerTools:true}),null);
  if(post.id==='estlcam')for(const estlcamChange of ['v12','legacy'])assert.equal(toolFilePrograms(program,post,{estlcamChange}),null);
  const groups=toolFilePrograms(program,post,{separateTools:mach});
  assert.equal(groups.length,3);
  for(const file of await ready(groups,post)){
   assert(file.name.endsWith('.'+post.extension));
   assert.doesNotMatch(await file.blob.text(),/^T\d+ M6$/m);
  }
 }
 assert.equal((Array.from(programGcodeLines(program,{postProcessor:'ddcs41',manualPause:true}))).filter(l=>l==='M0').length,2);
 assert.equal((Array.from(lines(program,getPostProcessor('mach3')))).filter(l=>/ M6$/.test(l)).length,2);
 assert.equal(usesToolFiles({custom:true,supportsToolChanges:true}),false);
 assert.equal(usesToolFiles({custom:true,supportsToolChanges:false}),true);
});

test('every part gets its own work offset, full preflight and unmodified NC bytes',async()=>{
 const post=getPostProcessor('linuxcnc'),groups=toolFilePrograms(program,post);
 const files=await prepareToolFiles(groups,post,'en',false,r=>({lines:setupOffsetLines(lines(r,post),'G56','en',post.id)}),()=>{});
 for(const file of files){
  const text=await file.blob.text();assert.match(text,/\bG56\b/);assert.match(text,/M2$/);
 }
 const mixed='G0 X1\r\nM5\nM30';
 const copies=await prepareToolFiles(groups,post,'en',false,()=>({lines:[mixed]}),()=>{});
 for(const file of copies)assert.equal(await file.blob.text(),mixed);
 for(const preview of [true,false]){
  function* late(program){yield 'G1'.repeat(100000);if(program===groups.at(-1))throw Error('late error');}
  await assert.rejects(prepareToolFiles(groups,post,'en',preview,r=>({lines:late(r)}),()=>{}),/late error/);
  let stale=false;
  await assert.rejects(prepareToolFiles(groups,post,'en',preview,async r=>{stale=true;return {lines:lines(r,post)};},
   ()=>{if(stale)throw Error('selection changed');}),/selection changed/);
 }
});

test('a mismatched pilot in a previous tool file blocks the entire selection',()=>{
 const drilling={operation:'drill',tool:'drill',diameter:5,drillHoles:[{xy:[5,5]}]};
 const pilot=entry(1,1,drilling),bore=entry(2,2,{operation:'bore',pilotDiameter:4,axialAllowance:0,drillHoles:drilling.drillHoles});
 pilot.result.drilling={pointLength:1};
 for(const e of [pilot,bore])e.result.limits={bottom:-6};
 assert.throws(()=>toolFilePrograms(createProgram([pilot,bore]),ddcs),/pré-furo programado/);
});
test('all UI languages have tool batch feedback',()=>{
 for(const key of ['separate','files','clearance','folder','order','preview','limit','saved','batchInvalid','batchTooLarge','archiveLimit','batchWriteFailed']){
  for(const lang of ['pt','en','es','de','it','fr','ru','tr'])assert.ok(toolFileText(key,lang).length>2);
  assert.notEqual(toolFileText(key,'tr'),toolFileText(key,'en'));
 }
});

test('Turkish batch export translates desktop and ZIP failures without exposing internal codes',()=>{
 assert.equal(toolFileText('separate','tr'),'Takım başına bir dosya');
 assert.equal(toolFileText('preview','tr'),'Dosya önizlemesi');
 assert.equal(toolFileText('folder','tr'),'Klasör seç');
 assert.match(toolFileText('order','tr'),/takımı ve takım ucunun sıfırını/);
 for(const [code,meaning] of Object.entries({
  batchInvalid:/geçersiz/,batchTooLarge:/256 MiB sınırını/,batchWriteFailed:/klasör izinlerini/,
  NC_ARCHIVE_NAME:/geçersiz/,NC_ARCHIVE_DATA:/geçersiz/,NC_ARCHIVE_LIMIT:/ZIP boyut sınırı/
 }))assert.match(toolFileError({code},'tr'),meaning);
});
