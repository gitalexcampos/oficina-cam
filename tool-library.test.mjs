import assert from 'node:assert/strict';
import {TOOL_LIBRARY_KEY,validateLibraryTool,readToolLibrary,saveLibraryTool,deleteLibraryTool,importToolLibrary,serializeToolLibrary,parseToolLibrary} from './dist/tool-library.js';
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
