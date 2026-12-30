// @ts-check
import assert from 'node:assert/strict';
import test from 'node:test';
import {importToolFile,importToolLibrary,readToolLibrary,serializeToolLibrary} from '../../../src/tools/tool-library.js';
import {TOOL_LIBRARY_KEY,deleteLibraryTool,saveLibraryTool,seedDefaultTools} from '../../../src/tools/tool-library.js';
import {PRESET_LIBRARY_KEY,readPresetLibrary,syncToolPresets} from '../../../src/tools/preset-library.js';
import {fusionImportMessage} from '../../../src/tools/fusion-library-text.js';
import {chamferTool} from '../../../src/tools/chamfer-tool.js';
import {cutterProfile} from '../../../src/tools/cutter.js';

function memory(){
 const map = new Map();
 return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const guid = i => 'a30e33b0-34d1-46be-943e-'+String(i).padStart(12,'0');
const json = data => new Blob([JSON.stringify({version:26,data})]);
const read = (storage,...rows) => importToolFile(storage,json(rows));

function tool(i=1,type='flat end mill',scale=1){
 const preset = {
  name:'Softwood',v_f:635/scale,v_f_plunge:127/scale,n:12000,
  'use-stepover':true,'use-stepdown':true,stepdown:3.175/scale,stepover:1.5875/scale
 };
 return {
  description:'Cutter '+i, guid:guid(i), type, unit:scale===1?'millimeters':'inches',
  geometry:{DC:6.35/scale,HAND:true,NOF:3,LB:25.4/scale,LCF:12.7/scale,SFDM:6.35/scale},
  'post-process':{number:1}, 'start-values':{presets:[preset]}
 };
}
const parameters = row => row['start-values'].presets[0];

test('Fusion per-record units, presets, BOM, native backup and legacy cutting rates',async()=>{
 const a = memory();
 const b = memory();
 const metric = await read(a,tool());
 const imperial = await read(b,tool(1,'flat end mill',25.4));
 assert.deepEqual(imperial,metric);
 const {material,name,depthPercent,stepPercent,feed,rpm,plunge} = metric.presets[0];
 assert.match(material,/^custom-/);
 assert.deepEqual([name,depthPercent,stepPercent,feed,rpm,plunge],['Softwood',50,25,635,12000,127]);
 assert.equal(metric.tools[0].id,'fusion-'+guid(1));
 const legacy = tool(2);
 legacy['start-values']={'*':{n:5000,v_f:350,v_f_plunge:120}};
 const r = await importToolFile(a,new Blob(['\uFEFF',JSON.stringify({version:1,data:[legacy]})]));
 assert.equal(r.tools[0].feed,350);
 assert.equal(r.presets.length,0);
 const native = serializeToolLibrary(readToolLibrary(a));
 const dest = memory();
 assert.deepEqual(await importToolFile(dest,new Blob(['\uFEFF',native])),{added:2,skipped:0});
 assert.deepEqual(readToolLibrary(dest),readToolLibrary(a));
 assert.deepEqual(importToolLibrary(dest,native),{added:0,skipped:2});
 const prior = new Map(dest.map);
 const conflict = serializeToolLibrary([{...r.tools[0],name:'Conflict'}]);
 await assert.rejects(importToolFile(dest,new Blob([conflict])),/já existe/);
 assert.deepEqual(dest.map,prior);
});

test('Fusion profiles reflect real cutter conventions, including tip and angles',async()=>{
 const ball = tool(2,'ball end mill');
 const bull = tool(3,'bull nose end mill');
 bull.geometry.RE=0.8;
 const v = tool(4,'chamfer mill',25.4);
 Object.assign(v.geometry,{TA:30,'tip-diameter':0.01});
 const taper = tool(5,'tapered mill');
 Object.assign(taper.geometry,{TA:5,RE:3.175});
 const cone = tool(6,'tapered mill');
 Object.assign(cone.geometry,{TA:4,RE:0});
 const drill = tool(7,'drill',25.4);
 drill.geometry.SIG=118;
 delete parameters(drill).v_f;
 const r = await read(memory(),tool(),ball,bull,v,taper,cone,drill);
 assert.deepEqual(r.tools.map(t=>t.tool),['flat','ball','bull','vbit','tapered-ball','tapered-flat','drill']);
 const [flat,round,corner,chamfer,tip,straight,bit] = r.tools;
 assert.equal(cutterProfile(flat).radius,3.175);
 assert.equal(cutterProfile(round).radius,3.175);
 assert.equal(corner.cornerRadius,0.8);
 assert.equal(chamferTool(chamfer).angle,60);
 assert.equal(chamferTool(chamfer).tipRadius,0.127);
 assert.equal(tip.taperAngle,5);
 assert.equal(tip.diameter,6.35);
 assert.equal(chamferTool(straight).angle,8);
 assert.equal(chamferTool(straight).tipRadius,3.175);
 assert.equal(bit.drillAngle,118);
 assert.equal(bit.feed,127);
 assert.equal(r.presets.at(-1).feed,127);
 assert.equal(r.skipped[0].reason,'presetKind');
});

test('Fusion handles repeated T, changed records, missing and reused identities conservatively',async()=>{
 const db = memory();
 seedDefaultTools(db);
 const original = readToolLibrary(db);
 const first = tool();
 const second = {...tool(2),guid:first.guid};
 const third = {...tool(3),guid:'bad','post-process':{number:87}};
 const fourth = {...tool(4),guid:undefined};
 const rows = [first,second,third,fourth,{...fourth,guid:'?'}];
 const a = await read(db,...rows);
 assert.equal(a.renumbered,3);
 assert.equal(a.duplicates,1);
 assert.equal(a.tools[2].toolNumber,87);
 const all = readToolLibrary(db);
 assert.deepEqual(all.slice(0,original.length),original);
 assert.equal(new Set(all.map(t=>t.toolNumber)).size,all.length);
 for(const t of [a.tools[0],a.tools[3]])saveLibraryTool(db,{...t,name:'Edited '+t.name},t);
 const prior = new Map(db.map);
 const b = await read(db,...rows);
 assert.equal(b.duplicates,2);
 assert.equal(b.tools.length,0);
 assert.equal(b.skipped.length,3);
 assert.ok(b.skipped.every(x=>x.reason==='conflict'));
 assert.deepEqual(db.map,prior);
});

test('Fusion skips malformed records and inactive or out-of-range settings without clamping',async()=>{
 for(const key of ['unit','geometry','type','description','start-values']){
  const row=tool();
  delete row[key];
  const result=await read(memory(),row);
  assert.equal(result.tools.length,0,key);
  assert.equal(result.skipped.length,1);
 }
 const bad=[];
 for(const key of ['DC','LCF','LB','NOF','SFDM']){
  const t=tool();
  delete t.geometry[key];
  bad.push(t);
 }
 for(const key of ['v_f','v_f_plunge','n']){
  const t=tool();
  delete parameters(t)[key];
  bad.push(t);
 }
 const geometry = {...tool().geometry};
 bad.push({...tool(),unit:'cm'},{...tool(),description:'bad\u0001'},tool(4,'saw'),
  {...tool(),geometry:{...geometry,HAND:false}},{...tool(),geometry:{...geometry,LB:1}},
  {...tool(3,'tapered mill'),geometry:{...geometry,TA:5,RE:3.17}},
  {...tool(),geometry:{...geometry,DC:2100}},tool(5,'drill'),tool(6,'bull nose end mill'),tool(7,'chamfer mill'));
 const good=tool(9);
 const preset=parameters(good);
 good['start-values'].presets=[{...preset,v_f:1,n:1},preset,{...preset,stepover:6},{...preset,'use-stepdown':false},
  {...preset,'use-stepover':false},{...preset,v_f:3001},{...preset,n:24001}];
 const r=await read(memory(),...bad,good);
 assert.equal(r.tools.length,1);
 assert.equal(r.tools[0].feed,635);
 assert.equal(r.presets.length,1);
 assert.equal(r.skipped.length,bad.length+6);
 assert.equal(r.skipped.filter(s=>s.reason==='bounds').length,3);
 const unknown=tool();
 unknown.description='';
 Object.assign(unknown,{vendor:'Acme','product-id':'XYZ'});
 const name='X'.repeat(85);
 const named=await read(memory(),unknown,{...tool(2),description:name});
 assert.equal(named.tools[0].name,'Acme XYZ');
 assert.equal(named.tools[1].name.length,80);
 assert.equal(named.tools[1].notes,name);
});

test('Fusion file and aggregate limits leave prior libraries unchanged',async()=>{
 const db=memory();
 seedDefaultTools(db);
 syncToolPresets(db,readToolLibrary(db));
 const before=new Map(db.map);
 for(const raw of ['{','{}','[]','{"data":[{}]}'])await assert.rejects(importToolFile(db,new Blob([raw])),/json|format/);
 await assert.rejects(importToolFile(db,{size:11*1024*1024}),/size/);
 await assert.rejects(importToolFile(db,new Blob([' '.repeat(1024*1024),serializeToolLibrary([])])),/size/);
 const record=tool();
 await assert.rejects(read(db,...Array.from({length:501},(_,i)=>tool(i+1))),/toolLimit/);
 record['start-values'].presets=Array(2400).fill(parameters(record));
 await assert.rejects(read(db,record),/presetLimit/);
 assert.deepEqual(db.map,before);
 const big=new Blob([' '.repeat(1024*1024),await json([tool()]).text()]);
 assert.equal((await importToolFile(db,big)).tools.length,1);
});

test('Fusion rollback on browser quota or asynchronous desktop failure, including factory presets',async()=>{
 for(const full of [false,true]){
  const db=memory();
  if(full)await read(db,tool(5));
  const before=new Map(db.map);
  const write=db.setItem;
  db.setItem=(key,value)=>{
   if(key===PRESET_LIBRARY_KEY)throw new Error('QuotaExceededError');
   write(key,value);
  };
  await assert.rejects(read(db,tool(2)),/storage/);
  assert.deepEqual(db.map,before);
  db.setItem=write;
  let saves=0;
  const flush=async()=>{if(++saves===1)throw new Error('disk full');};
  await assert.rejects(importToolFile(db,json([tool(2)]),flush),/storage/);
  assert.equal(saves,2);
  assert.deepEqual(db.map,before);
 }
});

test('Fusion keeps retained presets after deletion and reimport, displays only trusted text in reports',async()=>{
 const db=memory();
 const unsafe={...tool(),description:'<img src=x onerror="alert(1)">'};
 const r=await read(db,unsafe);
 assert.equal(r.tools[0].name,unsafe.description);
 deleteLibraryTool(db,r.tools[0]);
 const next=await read(db,unsafe,tool(2));
 assert.equal(next.tools.length,2);
 assert.equal(next.presets.length,1);
 assert.equal(next.skipped[0].reason,'conflict');
 assert.equal(readPresetLibrary(db).filter(p=>p.id===r.presets[0].id).length,1);
 assert.ok(db.getItem(TOOL_LIBRARY_KEY));
 const languages=['pt','en','es','de','fr','it','tr','pl','ru','zh-TW'];
 const messages=languages.map(lang=>fusionImportMessage(lang,next));
 assert.equal(new Set(messages).size,languages.length);
 assert.ok(messages.every(msg=>msg.includes('1.1')&&!msg.includes('<img')&&!msg.includes('undefined')));
});

test('Fusion T3 preserves the imported cutting data when presets are synced again',async()=>{
 const db=memory();
 const row=tool();
 row['post-process'].number=3;
 const {tools,presets}=await read(db,row);
 syncToolPresets(db,tools);
 const saved=readPresetLibrary(db).find(item=>item.id===presets[0].id);
 assert.equal(tools[0].toolNumber,3);
 assert.deepEqual([saved.feed,saved.plunge,saved.rpm],[635,127,12000]);
 deleteLibraryTool(db,tools[0]);
 row['post-process'].number=1;
 await read(db,row);
 deleteLibraryTool(db,readToolLibrary(db)[0]);
 row['post-process'].number=3;
 db.removeItem('oficina-cam.t3-preset-rates.v1');
 await read(db,row);
 assert.equal(readPresetLibrary(db).find(item=>item.id===saved.id).feed,635);
});
