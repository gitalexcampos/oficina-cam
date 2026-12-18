import assert from 'node:assert/strict';
import {TOOL_LIBRARY_KEY,validateLibraryTool,readToolLibrary,saveLibraryTool,deleteLibraryTool,importToolLibrary,serializeToolLibrary,parseToolLibrary} from '../../../src/tools/tool-library.js';
import {syncFeedPerTooth,syncCuttingParameters} from '../../../src/tools/feed-per-tooth.js';
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};};
const storage=memory(),flat={name:' Topo reto Ø6 ',toolNumber:1,tool:'flat',diameter:6,flute:25,feed:800,plunge:150,rpm:12000,notes:'Alumínio — conferir corte'},ball={...flat,name:'Esférica Ø4',toolNumber:2,tool:'ball',diameter:4};
assert.deepEqual(readToolLibrary(storage),[]);const first=saveLibraryTool(storage,flat),second=saveLibraryTool(storage,ball);assert.equal(first.name,'Topo reto Ø6');assert.notEqual(first.id,second.id);assert.deepEqual(readToolLibrary(storage),[first,second]);
const snapshot=structuredClone(first),operation={p:structuredClone(first)};
const changed=saveLibraryTool(storage,{...first,feed:900},first);assert.equal(readToolLibrary(storage)[0].feed,900);assert.equal(operation.p.feed,800,'library edits do not change previously copied operation parameters');
assert.throws(()=>saveLibraryTool(storage,{...first,feed:1000},snapshot),/outra aba/);assert.throws(()=>deleteLibraryTool(storage,snapshot),/outra aba/);
assert.throws(()=>saveLibraryTool(storage,{...second,toolNumber:1},second),/já está cadastrada/);assert.equal(readToolLibrary(storage).length,2);
// Backup round trip, idempotence and non-destructive merge.
const backup=serializeToolLibrary(readToolLibrary(storage)),destination=memory();assert.deepEqual(importToolLibrary(destination,backup),{added:2,skipped:0});assert.deepEqual(readToolLibrary(destination),readToolLibrary(storage));assert.deepEqual(importToolLibrary(destination,backup),{added:0,skipped:2});
const before=destination.getItem(TOOL_LIBRARY_KEY);
const conflict=serializeToolLibrary([{...second,id:'new-tool',toolNumber:3},{...changed,feed:1}]);assert.throws(()=>importToolLibrary(destination,conflict),/Nenhuma ferramenta/);assert.equal(destination.getItem(TOOL_LIBRARY_KEY),before,'a late import conflict must not partially add earlier tools');
const sameId=serializeToolLibrary([{...first,toolNumber:3}]);importToolLibrary(destination,sameId);assert.equal(new Set(readToolLibrary(destination).map(t=>t.id)).size,3);
deleteLibraryTool(storage,changed);assert.deepEqual(readToolLibrary(storage),[second]);assert.equal(operation.p.diameter,6);assert.throws(()=>saveLibraryTool(storage,first,changed),/outra aba/);
for(const input of [{name:''},{toolNumber:0},{toolNumber:1.5},{tool:'drill'},{diameter:0},{flute:Infinity},{feed:NaN},{rpm:'12000'},{plunge:-1},{notes:'x'.repeat(501)}])assert.throws(()=>validateLibraryTool({...flat,...input}));
// Cutting-edge count is separate from flute length. Old backups normalize to
// two edges; explicit invalid counts never become an assumed valid tool.
assert.equal(validateLibraryTool(flat).flutes,2);
const legacyRaw=serializeToolLibrary([{id:'legacy-cutter',...flat}]);
assert.equal(parseToolLibrary(legacyRaw)[0].flutes,2);
for(const flutes of [0,-1,1.5,13,Infinity,NaN,null,'',true,'2',[],{}])assert.throws(()=>validateLibraryTool({...flat,flutes}),/Número de cortes/);
for(const flutes of [1,2,3,12])assert.equal(validateLibraryTool({...flat,flutes}).flutes,flutes);
const countStorage=memory(),threeEdges=saveLibraryTool(countStorage,{...flat,flutes:3});
assert.equal(readToolLibrary(countStorage)[0].flutes,3);
assert.equal(parseToolLibrary(serializeToolLibrary(readToolLibrary(countStorage)))[0].flutes,3);
const copiedCount=structuredClone(threeEdges);
const fourEdges=saveLibraryTool(countStorage,{...threeEdges,flutes:4},threeEdges);
assert.equal(readToolLibrary(countStorage)[0].flutes,4);assert.equal(copiedCount.flutes,3);
assert.throws(()=>saveLibraryTool(countStorage,{...threeEdges,flutes:2},threeEdges),/outra aba/,'edge-count changes participate in stale-tab protection');
const countBefore=countStorage.getItem(TOOL_LIBRARY_KEY);
assert.throws(()=>importToolLibrary(countStorage,serializeToolLibrary([{...fourEdges,flutes:3}])),/outros dados/);
assert.equal(countStorage.getItem(TOOL_LIBRARY_KEY),countBefore,'import must not replace a tool with another edge count');
const legacyStorage=memory();legacyStorage.setItem(TOOL_LIBRARY_KEY,legacyRaw);
assert.deepEqual(importToolLibrary(legacyStorage,serializeToolLibrary([{id:'same-cutter',...flat,flutes:2}])),{added:0,skipped:1},'legacy and explicit two-edge tools compare equally');
// Cutting-edge length and measured free reach remain separate. Older library
// documents have no reach; an unknown measurement must never be invented.
for(const reach of [undefined,null,''])assert.equal(Object.hasOwn(validateLibraryTool({...flat,reach}),'reach'),false);
for(const reach of [0,-1,24,2001,Infinity,NaN,'30',[],{}])assert.throws(()=>validateLibraryTool({...flat,reach}),/comprimento livre/i);
const measured=validateLibraryTool({...flat,reach:30});assert.equal(measured.flute,25);assert.equal(measured.reach,30);
assert.equal(parseToolLibrary(serializeToolLibrary([{id:'measured',...measured}]))[0].reach,30);
assert.equal(validateLibraryTool({...flat,reach:25}).reach,25,'reach may equal cutting-edge length');
for(const raw of ['{',JSON.stringify({format:'other',version:1,tools:[]}),JSON.stringify({format:'oficina-cam-tool-library',version:2,tools:[]}),serializeToolLibrary([first,first]),serializeToolLibrary([{...first,id:'<script>'}]),serializeToolLibrary([{...first,diameter:null}])])assert.throws(()=>parseToolLibrary(raw));
// Storage access/quotas and corrupt data never silently become an empty library.
const quota={getItem:k=>destination.getItem(k),setItem:()=>{throw Error('QuotaExceededError');}};assert.throws(()=>saveLibraryTool(quota,{...flat,toolNumber:4}),/Quota/);assert.equal(destination.getItem(TOOL_LIBRARY_KEY),serializeToolLibrary(readToolLibrary(destination)));
const broken=memory();broken.setItem(TOOL_LIBRARY_KEY,'corrupt data');assert.throws(()=>saveLibraryTool(broken,flat),/JSON/);assert.equal(broken.getItem(TOOL_LIBRARY_KEY),'corrupt data');assert.throws(()=>readToolLibrary({getItem:()=>{throw Error('SecurityError');}}),/Security/);
const limit=memory();const many=Array.from({length:500},(_,i)=>({...first,id:'tool-'+i,toolNumber:i+1}));importToolLibrary(limit,serializeToolLibrary(many));assert.throws(()=>saveLibraryTool(limit,{...flat,toolNumber:501}),/500/);assert.equal(readToolLibrary(limit).length,500);
console.log('PASS: persistent tool CRUD, snapshot isolation, backup round trip, atomic conflict rejection, stale-tab protection, validation, limits and storage failures.');

// The cutting relation has one dependent field: direct feed edits derive fz;
// RPM/edge/fz edits derive feed while preserving the displayed fz exactly.
{
 const fields=Object.fromEntries(Object.entries({feed:'1800',rpm:'15000',flutes:'2',tooth:''}).map(([key,value])=>[key,{value}]));
 const values=()=>Object.fromEntries(Object.entries(fields).map(([key,node])=>[key,node.value]));
 assert.equal(syncFeedPerTooth(fields),true);assert.deepEqual(values(),{feed:'1800',rpm:'15000',flutes:'2',tooth:'0.06'});
 fields.rpm.value='18000';syncFeedPerTooth(fields,'rpm');assert.equal(fields.feed.value,'2160');assert.equal(fields.tooth.value,'0.06');
 fields.flutes.value='3';syncFeedPerTooth(fields,'flutes');assert.equal(fields.feed.value,'3240');assert.equal(fields.tooth.value,'0.06');
 fields.tooth.value='0.0250';syncFeedPerTooth(fields,'tooth');assert.equal(fields.feed.value,'1350');assert.equal(fields.tooth.value,'0.0250','the edited source representation is not rewritten');
 fields.feed.value='2700';syncFeedPerTooth(fields,'feed');assert.equal(fields.tooth.value,'0.05');assert.equal(fields.rpm.value,'18000');assert.equal(fields.flutes.value,'3');
 const savedFeed=fields.feed.value;syncFeedPerTooth(fields);assert.equal(fields.feed.value,savedFeed,'opening a record derives fz without rounding saved feed');
 for(let i=0;i<50;i++){fields.rpm.value='20000';syncFeedPerTooth(fields,'rpm');fields.rpm.value='18000';syncFeedPerTooth(fields,'rpm');}
 assert.equal(fields.feed.value,'2700');assert.equal(fields.tooth.value,'0.05','repeated RPM edits cannot accumulate tooth drift');
 for(const [source,bad] of [['rpm',''],['rpm','0'],['rpm','Infinity'],['flutes','1.5'],['flutes','13'],['flutes','0'],['tooth',''],['tooth','0'],['tooth','-0.1'],['tooth','NaN']]){
  Object.assign(fields.feed,{value:'1800'});Object.assign(fields.rpm,{value:'15000'});Object.assign(fields.flutes,{value:'2'});Object.assign(fields.tooth,{value:'0.06'});
  fields[source].value=bad;assert.equal(syncFeedPerTooth(fields,source),false);assert.equal(fields.feed.value,'');assert.equal(fields[source].value,bad,'keep incomplete/invalid user input');
  fields[source].value=source==='rpm'?'15000':source==='flutes'?'2':'0.06';assert.equal(syncFeedPerTooth(fields,source),true);assert.equal(fields.feed.value,'1800','valid input resumes the relation');
 }
 for(const value of ['', '0', '-1', 'NaN', 'Infinity']){fields.feed.value=value;assert.equal(syncFeedPerTooth(fields,'feed'),false);assert.equal(fields.tooth.value,'');assert.equal(fields.feed.value,value);}
 fields.feed.value='1000';fields.rpm.value='16000';fields.flutes.value='3';syncFeedPerTooth(fields);assert.ok(Math.abs(Number(fields.tooth.value)-1000/48000)<1e-13);
 fields.rpm.value='12000';syncFeedPerTooth(fields,'rpm');assert.ok(Math.abs(Number(fields.feed.value)-750)<1e-8);
 fields.tooth.value='1e308';fields.rpm.value='1e308';assert.equal(syncFeedPerTooth(fields,'tooth'),false);assert.equal(fields.feed.value,'','overflow never emits Infinity');
 fields.feed.value='1e-308';assert.equal(syncFeedPerTooth(fields),false);assert.equal(fields.tooth.value,'','underflow never becomes zero chip load');
 const before=values();assert.throws(()=>syncFeedPerTooth(fields,'unknown'),/desconhecido/);assert.deepEqual(values(),before);
}
console.log('PASS: bidirectional tooth feed, preserved chip load on RPM/edge edits, invalid typing recovery, finite results, precision and no repeated-edit drift.');

// Nominal cutting speed is a reference, not a second persisted RPM setting.
// Explicit Vc edits follow the inverse relation and retain the chosen chip load.
{
 const fields=Object.fromEntries(Object.entries({feed:'1800',rpm:'15000',flutes:'2',tooth:'',diameter:'4',vc:''}).map(([key,value])=>[key,{value}]));
 const approx=(actual,expected)=>assert.ok(Math.abs(Number(actual)-expected)<=Math.max(1,Math.abs(expected))*1e-11,`${actual} != ${expected}`);
 assert.equal(syncCuttingParameters(fields),true);approx(fields.vc.value,60*Math.PI);assert.equal(fields.tooth.value,'0.06');assert.equal(fields.feed.value,'1800');
 fields.vc.value=String(72*Math.PI);assert.equal(syncCuttingParameters(fields,'vc'),true);assert.equal(fields.rpm.value,'18000');assert.equal(fields.feed.value,'2160');assert.equal(fields.tooth.value,'0.06');assert.equal(fields.vc.value,String(72*Math.PI),'leave the edited reference text untouched');
 fields.diameter.value='8';syncCuttingParameters(fields,'diameter');approx(fields.vc.value,144*Math.PI);assert.equal(fields.rpm.value,'18000');assert.equal(fields.feed.value,'2160');assert.equal(fields.tooth.value,'0.06');
 fields.rpm.value='12500';syncCuttingParameters(fields,'rpm');approx(fields.vc.value,100*Math.PI);assert.equal(fields.feed.value,'1500');assert.equal(fields.tooth.value,'0.06');
 fields.feed.value='900';syncCuttingParameters(fields,'feed');assert.equal(fields.tooth.value,'0.036');approx(fields.vc.value,100*Math.PI);
 fields.flutes.value='3';syncCuttingParameters(fields,'flutes');assert.equal(fields.feed.value,'1350');approx(fields.vc.value,100*Math.PI);
 fields.tooth.value='0.04';syncCuttingParameters(fields,'tooth');assert.equal(fields.feed.value,'1500');approx(fields.vc.value,100*Math.PI);
 // Loading a saved tuple must not be influenced by the preceding draft's Vc.
 fields.feed.value='1234.56789';fields.rpm.value='17654.321';fields.flutes.value='2';fields.diameter.value='1';fields.vc.value='999999';syncCuttingParameters(fields);
 assert.equal(fields.feed.value,'1234.56789');assert.equal(fields.rpm.value,'17654.321');approx(fields.vc.value,17.654321*Math.PI);approx(fields.tooth.value,1234.56789/(17654.321*2));
 fields.tooth.value='0.04';fields.diameter.value='4';
 for(let i=0;i<50;i++){fields.vc.value='200';syncCuttingParameters(fields,'vc');fields.vc.value='150';syncCuttingParameters(fields,'vc');}
 approx(fields.rpm.value,150000/(4*Math.PI));approx(fields.feed.value,150000/(4*Math.PI)*2*.04);assert.equal(fields.tooth.value,'0.04');assert.equal(fields.vc.value,'150');
 for(const invalid of ['', '0', '-1', 'NaN', 'Infinity', '1e308']){
  fields.vc.value=invalid;assert.equal(syncCuttingParameters(fields,'vc'),false);assert.equal(fields.rpm.value,'');assert.equal(fields.feed.value,'');assert.equal(fields.tooth.value,'0.04');assert.equal(fields.vc.value,invalid);
  fields.vc.value=String(72*Math.PI);assert.equal(syncCuttingParameters(fields,'vc'),true);assert.equal(fields.rpm.value,'18000');assert.equal(fields.feed.value,'1440');
 }
 for(const invalid of ['', '0', '-1', 'NaN', 'Infinity']){
  fields.diameter.value=invalid;assert.equal(syncCuttingParameters(fields,'diameter'),false);assert.equal(fields.vc.value,'');assert.equal(fields.rpm.value,'18000');assert.equal(fields.feed.value,'1440');
  fields.diameter.value='4';assert.equal(syncCuttingParameters(fields,'diameter'),true);approx(fields.vc.value,72*Math.PI);
 }
 fields.rpm.value='';assert.equal(syncCuttingParameters(fields,'rpm'),false);assert.equal(fields.vc.value,'');assert.equal(fields.feed.value,'');assert.equal(fields.tooth.value,'0.04');
 fields.rpm.value='15000';assert.equal(syncCuttingParameters(fields,'rpm'),true);approx(fields.vc.value,60*Math.PI);assert.equal(fields.feed.value,'1200');
 fields.diameter.value='0';fields.vc.value='100';assert.equal(syncCuttingParameters(fields,'vc'),false);assert.equal(fields.rpm.value,'');assert.equal(fields.feed.value,'');assert.equal(fields.vc.value,'100');
 const before=structuredClone(fields);assert.throws(()=>syncCuttingParameters(fields,'unknown'),/desconhecido/);assert.deepEqual(fields,before);
}
console.log('PASS: nominal cutting-speed reference, inverse RPM/feed synchronization, chip-load preservation, load isolation, typing recovery and finite precision.');
