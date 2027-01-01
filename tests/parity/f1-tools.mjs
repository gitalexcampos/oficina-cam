// @ts-check
// Differential protocol. Expected results come from fe9df17 modules and the sealed portable client.
import './f1-tools-data.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {isDeepStrictEqual} from 'node:util';
import {resolve,join} from 'node:path';
import {fusionTool,reference} from './f1-tools-entry.mjs';
import * as T from '../../src/tools/tool-library.js';
import * as P from '../../src/tools/preset-library.js';
import {getOperationPreset,getOperationPresetMaterials,projectToolKey} from '../../src/tools/operation-presets.js';
import {fusionImportMessage} from '../../src/tools/fusion-library-text.js';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const hash=buf=>createHash('sha256').update(buf).digest('hex');
const sha='fe9df17bdc9875d3366f924650b79fb10d4da0c5';
execFileSync('git',['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
const events=[];
const expected=[];
const data=new Map();
const storage={
 getItem:k=>data.get(k)??null,
 setItem:(k,v)=>data.set(k,v),
 removeItem:k=>data.delete(k)
};
const tools=()=>T.readToolLibrary(storage);
const presets=()=>P.readPresetLibrary(storage);
function add(event,result=null){
 events.push(structuredClone(event));
 expected.push(structuredClone(result));
}
function sync(){
 P.syncToolPresets(storage,tools());
 add({command:'sync'});
}
function reset(){
 data.clear();
 add({command:'reset'});
}
function reopen(){
 const records=presets();
 const markers=JSON.parse(storage.getItem(P.PRESET_T3_DEFAULTS_KEY)??'[]');
 add({command:'reopen'},[JSON.parse(T.serializeToolLibrary(tools())),JSON.parse(P.serializePresetLibrary(records)),markers]);
}
function save(input,original){
 const record=T.saveLibraryTool(storage,input,original);
 // A fresh UUID is supplied by the host. Normalize just that value before comparing persisted content.
 if(!original){
  const normalized=tools().map(t=>t.id===record.id?{...t,id:'fixture-copy'}:t);
  storage.setItem(T.TOOL_LIBRARY_KEY,T.serializeToolLibrary(normalized));
  record.id='fixture-copy';
 }
 add({command:'save',original:original??undefined,params:input,id:record.id},record);
 return record;
}
function edit(params){
 const prior=params.id;
 const saved=P.savePreset(storage,params,prior);
 add({command:'edit',params,prior},saved);
 return saved;
}
function remove(params){
 T.deleteLibraryTool(storage,params);
 add({command:'delete',params});
}
function check(event,fn){
 try{add(event,fn());}catch(error){add(event,{error:error.message});}
}
function proposal(id,params){
 const p=getOperationPreset(id,params,storage);
 add({command:'proposal',id,params},p.blocked?{error:p.blocked}:p);
}
function languages(params){
 for(const id of ['pt','en','es','de','it','fr','tr','ru','pl','zh-TW'])add({command:'message',id,params},fusionImportMessage(id,params));
}
async function upload(raw,failure=''){
 const event={command:'import',raw,failure:failure||undefined};
 let attempts=0;
 const sink=()=>{
  attempts++;
  if(failure==='restore'||attempts===1)throw Error('flush');
 };
 try{
  const report=await T.importToolFile(storage,new Blob([raw]),failure?sink:undefined);
  add(event,report);
  return report;
 }catch(e){
  add(event,{error:e.message});
  return null;
 }
}
const files=rows=>JSON.stringify({data:rows});
function factory(){
 T.seedDefaultTools(storage);
 T.migrateToolCuttingDefaults(storage);
 P.syncToolPresets(storage,tools());
 add({command:'factory'});
}
function defaults(){
 const records=tools();
 const ops=['face','rough','adaptive3d','adaptive2d','contours2d','profile2d','parallel','vcarve','trace','photo',
  'thread','tap','chamfer','bore','screwSeat','zContour','scallop'];
 const run=(id,subtype=undefined)=>check({command:'default',id,subtype},()=>{
  const tool=T.defaultToolForOperation(records,id,subtype);
  // A temporary unregistered cutter has id:undefined in the DOM. JSON has no undefined value.
  if(tool.id===undefined)delete tool.id;
  return tool;
 });
 for(const op of ops)run(op);
 for(const subtype of ['twist','center','reamer','countersink','boring','bad'])run('drill',subtype);
 run('screwSeat','countersink');
 for(const params of records)add({command:'identity',params},JSON.parse(projectToolKey(params)));
}
function matrix(){
 defaults();
 factory();
 defaults();
 reopen();
 const chosen=tools();
 const anchors=presets();
 for(const params of chosen){
  check({command:'tool',params},()=>T.validateLibraryTool(params));
  const profiles=anchors.filter(v=>v.toolId===params.id);
  for(const record of profiles){
   for(const operation of Object.keys(record.operations)){
    const p={...params,libraryToolId:params.id,operation,faceMultiPass:true,adaptiveFineStep:50,drillCycle:'peck'};
    proposal(record.material,p);
   }
  }
  if(profiles.length){
   const p={...params,libraryToolId:params.id,operation:Object.keys(profiles[0].operations)[0]};
   add({command:'materials',params:p},getOperationPresetMaterials(p,storage));
   proposal(profiles[0].material,{...p,diameter:params.diameter+0.001});
  }
 }
 for(const patch of [{name:''},{toolNumber:0},{flutes:13},{diameter:0},{flute:-1},{feed:'1'},{plunge:0},{rpm:null},
  {reach:5},{holderLength:2100},{notes:'x'.repeat(501)},{tool:'unknown'},{tool:'bull',cornerRadius:2},{tool:'vbit',vAngle:180}]){
  const params={...chosen[0],...patch};
  check({command:'tool',params},()=>T.validateLibraryTool(params));
 }
 for(const patch of [{unknown:true},{material:'steel'},{operations:{}},{stepPercent:81},{feed:0},{rpm:24001},{operations:null}]){
  const params={...anchors[0],...patch};
  check({command:'preset',params},()=>P.validatePreset(params));
 }
 const old=chosen[0];
 const edited=save({...old,diameter:6.2},old);
 check({command:'save',params:old,original:old},()=>T.saveLibraryTool(storage,old,old));
 check({command:'delete',params:old},()=>T.deleteLibraryTool(storage,old));
 sync();
 const p={...edited,libraryToolId:edited.id,operation:'face'};
 proposal('softwood',p);
 const updated=presets().find(x=>x.toolId===old.id&&x.material==='softwood');
 updated.referenceCutter=P.presetReferenceCutter(edited);
 updated.operations.face.feed=471;
 edit(updated);
 proposal('softwood',p);
 proposal('softwood',{...p,operation:'parallel'});
 const copied=save({...edited,toolNumber:45,name:'Copy'},null);
 sync();
 proposal('softwood',{...p,libraryToolId:''});
 remove(copied);
 proposal('softwood',{...p,libraryToolId:''});
 reopen();
 return {tools:chosen.length,presets:anchors.length};
}

function migration(){
 reset();
 const flags=()=>Object.fromEntries([...data].filter(([key])=>key.startsWith('oficina-cam.default-')||key===T.TOOL_CUTTING_DEFAULTS_KEY));
 const migrate=()=>check({command:'migrate',params:flags()},()=>T.migrateToolCuttingDefaults(storage));
 const seed=()=>check({command:'seed',params:flags()},()=>T.seedDefaultTools(storage));
 const [first,second]=T.defaultLibraryTools();
 const legacy={...first};
 delete legacy.shankDiameter;
 const edited={...second,diameter:5,name:'Custom'};
 delete edited.shankDiameter;
 const custom={...first,id:'custom',toolNumber:8,diameter:2.5};
 return upload(T.serializeToolLibrary([legacy,edited,custom])).then(()=>{
  data.set(T.TOOL_DEFAULTS_KEY,'1');
  seed();
  migrate();
  const original=tools().find(t=>t.id===custom.id);
  save({...original,feed:755},original);
  remove(tools().find(t=>t.id===first.id));
  seed();
  migrate();
  data.delete(T.TOOL_CUTTING_DEFAULTS_KEY);
  const now=tools().find(t=>t.id===custom.id);
  save({...now,flute:42,reach:45},now);
  migrate();
  reopen();
 });
}
async function fusion(){
 reset();
 const rows=['flat end mill','ball end mill','bull nose end mill','chamfer mill','tapered mill','tapered mill','drill']
  .map((type,i)=>fusionTool(i+1,type,i===3||i===6?25.4:1));
 rows[2].geometry.RE=0.8;
 Object.assign(rows[3].geometry,{TA:30,'tip-diameter':0.01});
 Object.assign(rows[4].geometry,{TA:5,RE:3.175});
 Object.assign(rows[5].geometry,{TA:4,RE:0});
 rows[6].geometry.SIG=118;
 const unnamed={...fusionTool(8),guid:'bad',description:'Métrica Ø6'};
 const duplicate={...fusionTool(9),guid:rows[0].guid};
 rows.push(unnamed,duplicate,{...unnamed,guid:'?'});
 const imported=await upload('\uFEFF'+files(rows));
 assert.equal(imported.tools.length,9);
 languages(imported);
 const first=imported.tools[0];
 save({...first,name:'Edited'},first);
 const repeated=await upload(files(rows));
 assert(repeated.skipped.some(v=>v.reason==='conflict'));
 remove(imported.tools[1]);
 const retained=await upload(files([rows[1]]));
 assert.equal(retained.presets.length,0);
 sync();
 reopen();
 const invalid=[];
 for(const key of ['type','unit','description','geometry','start-values']){
  const t=fusionTool();
  delete t[key];
  invalid.push(t);
 }
 for(const patch of [{DC:-1},{LB:1},{NOF:13},{HAND:false},{LCF:0},{SFDM:0},{DC:3000}]){
  const t=fusionTool();
  Object.assign(t.geometry,patch);
  invalid.push(t);
 }
 invalid.push({...fusionTool(11,'tapered mill'),geometry:{...fusionTool().geometry,RE:1,TA:4}});
 const valid=fusionTool(12);
 const s=valid['start-values'].presets[0];
 valid['start-values'].presets=[{...s,n:1,v_f:1},{...s,name:''},{...s,stepover:6},{...s,'use-stepdown':false},{...s,v_f:3001},s];
 const report=await upload(files([...invalid,valid]));
 assert.equal(report.skipped.length,invalid.length+5);
 languages(report);
 for(const reason of ['json','format','size','toolLimit','presetLimit','storage','restore'])languages(reason);
 for(const raw of ['{','{}','[]','{"data":[{}]}'])await upload(raw);
 for(const error of ['storage','restore'])await upload(files([fusionTool(24)]),error);
 reopen();
 const backup=T.serializeToolLibrary(tools());
 reset();
 await upload(backup);
 await upload(backup);
 await upload(T.serializeToolLibrary([{...tools()[0],name:'Collision'}]));
 const [record]=imported.presets;
 for(const version of [1,2,3,4]){
  const copy=structuredClone(record);
  if(version===1)delete copy.operations;
  if(version===2)delete copy.operations.profile2d;
  const raw=JSON.stringify({version,format:'oficina-cam-tool-material-presets',presets:[copy]});
  check({command:'backup',raw},()=>P.importPresetLibrary(storage,raw));
 }
 reopen();
}
async function entry(snapshot){
 reset();
 factory();
 const report=await upload(snapshot.raw);
 assert.deepEqual(report.tools[0],snapshot.tool);
 const preset=report.presets[0];
 preset.operations.face.feed=733;
 const edited=edit(preset);
 assert.deepEqual(edited,snapshot.edited);
 const common={operation:'face',tool:'flat',taperAngle:5};
 const shown=snapshot.tool;
 add({command:'copy',params:{...common,...snapshot.initial},shown,id:shown.id},{...common,...snapshot.copy});
 proposal(edited.material,{...common,...snapshot.copy});
 add({command:'apply',params:{...common,...snapshot.copy},id:edited.material},{...common,...snapshot.applied});
 proposal(edited.material,{...common,...snapshot.changed});
 reopen();
}
function compare(target,replies){
 assert.equal(replies.length,expected.length);
 for(let i=0;i<expected.length;i++){
  if(isDeepStrictEqual(replies[i],expected[i]))continue;
  let a=replies[i],b=expected[i];
  while(a&&b&&typeof a==='object'&&typeof b==='object'){
   const key=[...new Set([...Object.keys(a),...Object.keys(b)])].find(k=>!isDeepStrictEqual(a[k],b[k]));
   if(key===undefined)break;
   console.error(target,i,events[i].command,key);
   a=a[key];
   b=b[key];
  }
  assert.deepEqual(a,b,target+' '+i+' '+events[i].command);
 }
}
const dir=resolve(process.env.CARGO_TARGET_DIR??'artifacts/131/f1-tools-target');
const browser=await chromium.launch({executablePath:process.env.CAM_BROWSER,headless:true});
try{
 const totals=matrix();
 await migration();
 await fusion();
 const snapshot=await reference(browser);
 await entry(snapshot);
 const raw=JSON.stringify(events);
 const bin=join(dir,'debug',process.platform==='win32'?'f1-tools-probe.exe':'f1-tools-probe');
 const replies=JSON.parse(execFileSync(bin,[],{input:raw,maxBuffer:40*1024*1024,encoding:'utf8'}));
 compare('native',replies);
 const page=await browser.newPage({offline:true});
 const wasm=fs.readFileSync(join(dir,'web/f1_tools_bg.wasm'));
 const js=fs.readFileSync(join(dir,'web/f1_tools.js'));
 const output=await page.evaluate(async({raw,script,bytes})=>{
  const module=await import('data:text/javascript;base64,'+script);
  await module.default({module_or_path:Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))});
  return module.replay(raw);
 },{raw,script:js.toString('base64'),bytes:wasm.toString('base64')});
 compare('wasm',JSON.parse(output));
 const results={sha,bundle:snapshot.hash,browser:browser.version(),...totals,events:events.length,
  messages:events.filter(e=>e.command==='message').length,refusals:expected.filter(x=>x?.error).length,
  native:hash(fs.readFileSync(bin)),wasm:hash(wasm),input:hash(raw),expected:hash(JSON.stringify(expected)),
  copy:snapshot.copy,applied:snapshot.applied,changed:snapshot.changed};
 console.log(results);
 if(process.argv[2]){
  assert.match(process.argv[2],/^[a-zA-Z0-9_-]+$/);
  const path=resolve('artifacts/131/f1-tools');
  fs.mkdirSync(path,{recursive:true});
  fs.writeFileSync(join(path,process.argv[2]+'.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'});
 }
}finally{await browser.close();}
