import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,TOOL_DRILL_DEFAULT_KEY,TOOL_CUTTING_DEFAULTS_KEY,TOOL_VBIT_DEFAULTS_KEY,TOOL_UNDERCUT_DEFAULTS_KEY,TOOL_SPECIAL_MILLS_KEY,TOOL_ROUNDOVER_DEFAULTS_KEY,TOOL_BARREL_DEFAULTS_KEY,TOOL_THREAD_DEFAULTS_KEY,TOOL_TAP_DEFAULTS_KEY,TOOL_IMPERIAL_DEFAULTS_KEY,defaultImperialTools,defaultTaps,defaultThreadMills,defaultBarrelTools,defaultRoundoverTools,defaultSpecialMills,defaultUndercutTools,defaultVBits,defaultLibraryTools,seedDefaultTools,migrateToolCuttingDefaults,defaultToolForOperation,readToolLibrary,saveLibraryTool,deleteLibraryTool,validateLibraryTool,serializeToolLibrary,importToolLibrary} from '../../../src/tools/tool-library.js';
import {validateTaper,cutterProfile} from '../../../src/tools/cutter.js';

const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};};
const fresh=memory();assert.deepEqual(readToolLibrary(fresh),[]);
const presets=seedDefaultTools(fresh);
assert.deepEqual(presets.map(t=>[t.tool,t.diameter,t.flute]),[['flat',4,15],['ball',4,12],['tapered-ball',1,20],['drill',5,52],['drill',3,33],['drill',6,57],['drill',8,75],['vbit',3.175,2.663],['vbit',3.175,5.738],['vbit',3.175,1.537],['dovetail',12.7,12.7],['t-slot',14.2875,3.175],['keyhole',9.5,4.5],['bull',6,18],['tapered-flat',1.524,7.9248],['face-mill',38.1,1],['roundover',6.35,6.35],['barrel',10,21],['threadMill',4.5,1.2],['threadMill',5.95,3.75],['tap',6,12],['tap',6,12],['flat',1.5875,6.35],['flat',3.175,12.7],['flat',6.35,19.05],['flat',9.525,25.4],['flat',12.7,31.75],['ball',3.175,12.7],['ball',6.35,19.05]]);
assert.deepEqual(presets.map(t=>t.toolNumber),[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]);
assert.deepEqual(presets.map(t=>t.flutes),[2,2,2,2,2,2,2,1,1,1,2,2,2,3,3,4,2,4,4,3,3,3,2,2,2,2,2,2,2]);
assert.deepEqual(presets.slice(0,3).map(t=>[t.feed,t.plunge,t.reach,t.rpm]),[[1800,300,40,15000],[1800,300,40,15000],[1800,300,40,18000]]);
assert.deepEqual(presets.slice(0,3).map(tool=>tool.shankDiameter),[4,4,4]);
assert.ok(presets.every(tool=>tool.shankDiameter>0),'all factory cutters include a shank diameter');
{
 const store=memory();
 const old=defaultLibraryTools().map(tool=>({...tool,shankDiameter:undefined}));
 old[0].toolNumber=76;
 const project=structuredClone(old);
 store.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(old));
 store.setItem(TOOL_DEFAULTS_KEY,'1');
 const upgraded=seedDefaultTools(store);
 assert.deepEqual(upgraded.slice(0,3).map(t=>[t.toolNumber,t.shankDiameter]),[[76,4],[2,4],[3,4]]);
 assert.deepEqual(old,project);
 const cleared=saveLibraryTool(store,{...upgraded[0],shankDiameter:null},upgraded[0]);
 assert.equal(seedDefaultTools(store).find(t=>t.id===cleared.id).shankDiameter,undefined);
}
{
 const store=memory();
 const [flat,ball,cone]=defaultLibraryTools();
 const custom=[
  {...flat,shankDiameter:6},
  {...ball,shankDiameter:undefined,feed:1234},
  {...cone,shankDiameter:undefined,taperAngle:3},
  {...flat,id:'my-flat',toolNumber:79,shankDiameter:undefined}
 ];
 store.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(custom));
 store.setItem(TOOL_DEFAULTS_KEY,'1');
 const prior=readToolLibrary(store);
 assert.deepEqual(seedDefaultTools(store).slice(0,4),prior);
}
const cone=presets[2];assert.equal(cone.taperAngle,4.18);validateTaper(cone);
assert.match(cone.notes,/4,18/);
const firstRaw=fresh.getItem(TOOL_LIBRARY_KEY);seedDefaultTools(fresh);assert.equal(fresh.getItem(TOOL_LIBRARY_KEY),firstRaw);
const changed=saveLibraryTool(fresh,{...presets[0],name:'Minha fresa',flute:14},presets[0]);
deleteLibraryTool(fresh,presets[1]);const editedRaw=fresh.getItem(TOOL_LIBRARY_KEY);
seedDefaultTools(fresh);assert.equal(fresh.getItem(TOOL_LIBRARY_KEY),editedRaw,'reload must preserve edits and removals');
assert.equal(readToolLibrary(fresh).find(t=>t.id===changed.id).flute,14);

const existing=memory(),old=saveLibraryTool(existing,{...presets[0],name:'Fresa já cadastrada',diameter:6,toolNumber:1});
const merged=seedDefaultTools(existing);assert.deepEqual(merged.find(t=>t.id===old.id),old);
assert.equal(new Set(merged.map(t=>t.toolNumber)).size,30);assert.equal(merged.find(t=>t.id===presets[0].id).toolNumber,2);
const equivalent=memory(),matching=saveLibraryTool(equivalent,{...presets[0],name:'Reta do usuário',toolNumber:27});
assert.equal(seedDefaultTools(equivalent).length,29);assert.deepEqual(readToolLibrary(equivalent).find(t=>t.id===matching.id),matching);

const retry=memory();let failMarker=true;
const interrupted={getItem:retry.getItem,setItem:(key,value)=>{if(key===TOOL_DEFAULTS_KEY&&failMarker)throw Error('Marker quota');retry.setItem(key,value);}};
assert.throws(()=>seedDefaultTools(interrupted),/Marker quota/);assert.equal(readToolLibrary(retry).length,29);
failMarker=false;assert.equal(seedDefaultTools(interrupted).length,29,'retry after a marker failure must not duplicate tools');
const denied=memory();assert.throws(()=>seedDefaultTools({getItem:denied.getItem,setItem:()=>{throw Error('Quota');}}),/Quota/);
assert.equal(denied.getItem(TOOL_LIBRARY_KEY),null);assert.equal(denied.getItem(TOOL_DEFAULTS_KEY),null);
const corrupt=memory();corrupt.setItem(TOOL_LIBRARY_KEY,'invalid');assert.throws(()=>seedDefaultTools(corrupt),/JSON/);
assert.equal(corrupt.getItem(TOOL_LIBRARY_KEY),'invalid');assert.equal(corrupt.getItem(TOOL_DEFAULTS_KEY),null);

const restored=memory();importToolLibrary(restored,serializeToolLibrary(presets));assert.deepEqual(readToolLibrary(restored),presets);
assert.equal(readToolLibrary(restored)[2].taperAngle,4.18);
for(const taperAngle of [null,0,NaN,46])assert.throws(()=>validateLibraryTool({...cone,taperAngle}));
const copy=defaultLibraryTools();copy[0].diameter=99;assert.equal(defaultLibraryTools()[0].diameter,4);
const html=fs.readFileSync('src/index.html','utf8');
assert.match(html,/<option value="ball" selected>/);assert.match(html,/id="diameter" type="number" value="4"/);assert.match(html,/id="flute" type="number" value="12"/);
for(const [id,value] of [['feed',1800],['plunge',300],['rpm',15000],['reach',40]])assert.match(html,new RegExp('id="'+id+'" type="number" value="'+value+'"'));
console.log('PASS: requested defaults and cone angle, non-destructive persistent seeding, occupied T numbers, edits/deletions, retry/quota/corrupt storage and backup round trip.');

{
 const imperial=defaultImperialTools();
 assert.deepEqual(presets.slice(22),imperial);
 const storage=memory();seedDefaultTools(storage);
 const twin={...imperial[1],id:'my-inch',name:'My measured cutter',toolNumber:23,feed:102.1};
 const legacy=[...presets.slice(0,22),twin,{...twin,id:'tool-27',diameter:6,toolNumber:27}];
 storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(legacy));
 storage.setItem(TOOL_IMPERIAL_DEFAULTS_KEY,'0');
 const updated=seedDefaultTools(storage);
 assert.deepEqual(updated.slice(0,legacy.length),legacy);
 assert.deepEqual(updated.slice(legacy.length).map(t=>t.toolNumber),[30,25,26,31,28,29]);
 assert.ok(!updated.some(t=>t.id===imperial[1].id),'duplicate geometry is skipped');
 assert.deepEqual(migrateToolCuttingDefaults(fresh).filter(t=>t.id.startsWith('default-inch-')),imperial);
 const last=updated.at(-1);
 const edited=saveLibraryTool(storage,{...last,feed:100},last);
 deleteLibraryTool(storage,updated.at(-2));
 assert.deepEqual(seedDefaultTools(storage),[...updated.slice(0,-2),edited]);
 assert.equal(defaultToolForOperation(imperial,'face').diameter,4,'reference cutters never replace a missing metric default');
}
// Existing libraries receive the requested cutting settings once. Identity,
// geometry and independent project snapshots survive the migration untouched.
{
 const storage=memory(),legacy=defaultLibraryTools().map((t,i)=>({...t,name:'Meu cadastro '+i,toolNumber:12+i,feed:700+i,plunge:100+i,rpm:9000+i,reach:30}));
 legacy.push({...legacy[0],id:'custom-cutter',name:'Outra fresa',toolNumber:25,diameter:8,flute:28});
 storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(legacy));storage.setItem(TOOL_DEFAULTS_KEY,'1');storage.setItem('oficina-cam.tool-cutting-defaults.v1','1');
 const operation=structuredClone(legacy[2]),before=structuredClone(legacy),updated=migrateToolCuttingDefaults(storage);
 assert.deepEqual(updated.map(({feed,plunge,rpm,reach,...rest})=>rest),legacy.map(({feed,plunge,rpm,reach,...rest})=>rest));
 assert.deepEqual(updated.map(t=>[t.feed,t.plunge,t.reach,t.rpm]),[[1800,300,40,15000],[1800,300,40,15000],[1800,300,40,18000],[1800,300,40,15000]]);
 assert.deepEqual(operation,before[2]);assert.deepEqual(legacy,before,'migration cannot mutate existing project data');
 assert.equal(storage.getItem(TOOL_CUTTING_DEFAULTS_KEY),'1');
 const edited=saveLibraryTool(storage,{...updated[1],feed:1900,rpm:17500,reach:38},updated[1]);deleteLibraryTool(storage,updated[2]);
 seedDefaultTools(storage);const raw=storage.getItem(TOOL_LIBRARY_KEY);seedDefaultTools(storage);migrateToolCuttingDefaults(storage);
 assert.equal(storage.getItem(TOOL_LIBRARY_KEY),raw,'later edits and deletions must survive reload');
 assert.equal(readToolLibrary(storage).find(t=>t.id===edited.id).feed,1900);
 const chosen=defaultToolForOperation(readToolLibrary(storage),'parallel');assert.equal(chosen.id,edited.id);assert.equal(chosen.toolNumber,13);assert.equal(chosen.feed,1900);assert.equal(chosen.rpm,17500);
 chosen.flute=1;assert.equal(readToolLibrary(storage).find(t=>t.id===edited.id).flute,12);
}

// T1/T2 are the numbered defaults, including edited geometry and cutting data.
// When the requested number is missing, retain the existing compatible fallback.
{
 const match={...presets[1],id:'my-ball',toolNumber:81,feed:2200},other={...presets[1],id:'another-ball',toolNumber:82,diameter:6};
 assert.deepEqual(defaultToolForOperation([other,match],'parallel'),match);
 const customized={...other,diameter:4,flute:18,reach:36,flutes:3,feed:1750,rpm:14000};assert.deepEqual(defaultToolForOperation([cone,customized],'parallel'),customized);
 const editedPreset={...presets[1],diameter:6};assert.deepEqual(defaultToolForOperation([editedPreset,match],'parallel'),editedPreset);
 const sameIdCustomized={...presets[1],flute:14,feed:1630};assert.deepEqual(defaultToolForOperation([match,sameIdCustomized],'parallel'),sameIdCustomized,'preserve user edits on the matching default registration');
 const numbered={...other,id:'numbered-ball',toolNumber:2,feed:2450};assert.deepEqual(defaultToolForOperation([{...presets[1],toolNumber:8},numbered],'parallel'),numbered,'T2 takes precedence over the original default ID');
 const occupied=[{...presets[0],toolNumber:8},other];const before=structuredClone(occupied),fallback=defaultToolForOperation(occupied,'parallel');
 assert.equal(fallback.tool,'ball');assert.equal(fallback.diameter,4);assert.equal(fallback.flute,12);assert.equal(fallback.toolNumber,2);assert.equal(fallback.reach,40);assert.equal(fallback.rpm,15000);assert.equal(Object.hasOwn(fallback,'id'),false);assert.deepEqual(occupied,before);
 const unavailable=defaultToolForOperation([{...editedPreset,toolNumber:9}],'parallel');assert.equal(unavailable.diameter,4);assert.equal(Object.hasOwn(unavailable,'id'),false,'fallback cannot link Ø4 parameters to an edited Ø6 library record');
 for(const op of ['face','rough','adaptive3d','contours2d'])assert.equal(defaultToolForOperation(presets,op).id,presets[0].id);
 const empty=defaultToolForOperation([],'parallel');assert.deepEqual([empty.tool,empty.diameter,empty.flute,empty.flutes,empty.toolNumber,empty.feed,empty.plunge,empty.rpm],['ball',4,12,2,2,1800,300,15000]);
 const snapshot=structuredClone(cone),storageRaw=fresh.getItem(TOOL_LIBRARY_KEY);defaultToolForOperation(readToolLibrary(fresh),'parallel');assert.equal(fresh.getItem(TOOL_LIBRARY_KEY),storageRaw);assert.deepEqual(snapshot,cone,'selecting a new default cannot rewrite existing operation snapshots');
 const numberedFlat={...presets[0],id:'user-flat',diameter:6,feed:2100},renumberedDefault={...presets[0],toolNumber:7};
 for(const op of ['face','rough','adaptive3d','contours2d'])assert.deepEqual(defaultToolForOperation([renumberedDefault,numberedFlat],op),numberedFlat,'T1 takes precedence over the original default ID');
 assert.equal(Object.hasOwn(defaultToolForOperation([],'face'),'id'),false,'temporary defaults never select a nonexistent library record');
}

// Validate all changes before writing; retrying a marker failure is harmless.
{
 const storage=memory(),legacy=[{...presets[0],feed:500}];storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(legacy));
 const before=storage.getItem(TOOL_LIBRARY_KEY);
 assert.throws(()=>migrateToolCuttingDefaults({getItem:storage.getItem,setItem(){throw Error('Quota');}}),/Quota/);
 assert.equal(storage.getItem(TOOL_LIBRARY_KEY),before);assert.equal(storage.getItem(TOOL_CUTTING_DEFAULTS_KEY),null);
 let fail=true;const retry={getItem:storage.getItem,setItem:(key,value)=>{if(fail&&key===TOOL_CUTTING_DEFAULTS_KEY)throw Error('Marker quota');storage.setItem(key,value);}};
 assert.throws(()=>migrateToolCuttingDefaults(retry),/Marker quota/);const once=storage.getItem(TOOL_LIBRARY_KEY);fail=false;migrateToolCuttingDefaults(retry);assert.equal(storage.getItem(TOOL_LIBRARY_KEY),once);
 const invalid=memory();invalid.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([{...presets[0],flute:45,reach:50}]));const original=invalid.getItem(TOOL_LIBRARY_KEY);
 assert.throws(()=>migrateToolCuttingDefaults(invalid),/corte útil maior que 40/);assert.equal(invalid.getItem(TOOL_LIBRARY_KEY),original);assert.equal(invalid.getItem(TOOL_CUTTING_DEFAULTS_KEY),null);
}
console.log('PASS: requested cutting-default migration, preserved identities and project snapshots, current-library ball defaults, isolated copies, edits/deletions and atomic retry handling.');

{
 const storage=memory();
 const old=[{...presets[0],toolNumber:4,feed:725},presets[1],presets[2]];
 storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(old));storage.setItem(TOOL_DEFAULTS_KEY,'1');
 const seeded=seedDefaultTools(storage),drill=defaultToolForOperation(seeded,'drill');
 assert.deepEqual(seeded.slice(0,3),old);
 assert.deepEqual([drill.toolNumber,drill.drillAngle,drill.shankDiameter],[1,118,5]);
 assert.equal(drill.feed,undefined);assert.equal(drill.rpm,undefined);assert.equal(drill.reach,undefined);
 deleteLibraryTool(storage,drill);assert.deepEqual(seedDefaultTools(storage).slice(0,3),old);assert.equal(seedDefaultTools(storage).some(tool=>tool.id===drill.id),false);
 const existing=memory(),custom={...drill,id:'my-drill',name:'Minha broca',feed:250};
 existing.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([custom]));
 existing.setItem(TOOL_DEFAULTS_KEY,'1');assert.deepEqual(seedDefaultTools(existing).filter(tool=>tool.diameter===5),[custom]);
}
{
 const storage=memory(),stored=[presets[0],{...presets[3],name:'Minha Ø5',toolNumber:5}];
 storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(stored));
 storage.setItem(TOOL_DEFAULTS_KEY,'1');storage.setItem(TOOL_DRILL_DEFAULT_KEY,'1');
 const upgraded=seedDefaultTools(storage);
 assert.deepEqual(upgraded.slice(0,2),stored);
 assert.deepEqual(upgraded.slice(2,5).map(tool=>[tool.diameter,tool.flute,tool.toolNumber]),[[3,33,2],[6,57,6],[8,75,7]]);
 deleteLibraryTool(storage,upgraded[4]);assert.equal(seedDefaultTools(storage).some(tool=>tool.id===upgraded[4].id),false);
}
{
 const bits=defaultVBits();
 assert.deepEqual(presets.filter(t=>t.tool==='vbit'),bits);
 for(const b of bits){
  const {coneHeight}=cutterProfile(b);
  assert.equal(b.tipDiameter,.1);assert.equal(b.shankDiameter,3.175);
  assert.ok(coneHeight>=b.flute&&coneHeight-b.flute<.001);
  assert.equal(b.reach,undefined,'mounting is specific to the machine');
 }
 for(const operation of ['photo','trace','vcarve'])assert.deepEqual(defaultToolForOperation(presets,operation),bits[0]);
 const data=memory();
 seedDefaultTools(data);
 assert.deepEqual(migrateToolCuttingDefaults(data).filter(t=>t.tool==='vbit'),bits,'old defaults must not rewrite the V-bit rates');
 const edited=saveLibraryTool(data,{...bits[0],feed:377},bits[0]);
 deleteLibraryTool(data,bits[1]);
 assert.deepEqual(seedDefaultTools(data).filter(t=>t.tool==='vbit'),[edited,bits[2]]);
 assert.equal(data.getItem(TOOL_VBIT_DEFAULTS_KEY),'1');
 const upgrade=memory(),custom={...bits[0],id:'custom-v',name:'Minha V',tipDiameter:.2,feed:371};
 const old=[...presets.slice(0,7),custom,{...bits[1],id:'other-30',toolNumber:23,name:'V medida',feed:381}];
 upgrade.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(old));
 const migrated=seedDefaultTools(upgrade);
 assert.deepEqual(migrated.slice(0,old.length),old);
 assert.deepEqual(migrated.slice(old.length),[{...bits[0],toolNumber:30},bits[2],...defaultUndercutTools(),...defaultSpecialMills(),...defaultRoundoverTools(),...defaultBarrelTools(),...defaultThreadMills(),...defaultTaps(),{...defaultImperialTools()[0],toolNumber:31},...defaultImperialTools().slice(1)]);
 assert.equal(defaultToolForOperation(migrated,'photo').id,custom.id);
 assert.deepEqual(migrateToolCuttingDefaults(upgrade).slice(7),migrated.slice(7));
 const full=memory();
 const existing=Array.from({length:500},(_,i)=>({...presets[0],toolNumber:i+1,id:'existing-'+i}));
 full.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(existing));
 assert.deepEqual(seedDefaultTools(full),existing);
}
{
 const [single,multi]=defaultThreadMills();
 assert.deepEqual(presets.slice(18,20),[single,multi]);
 assert.deepEqual(defaultToolForOperation(presets,'thread'),single);
 assert.deepEqual(migrateToolCuttingDefaults(fresh).filter(t=>t.tool==='threadMill'),[single,multi]);
 assert.deepEqual([single,multi].map(t=>[t.threadTeeth,t.flutes,t.threadAngle,t.threadPitchMin,t.threadPitchMax,t.flute+t.neckLength,t.shankDiameter]),
  [[1,4,60,1,1.25,19,6],[3,3,60,1.25,1.25,25,6]]);
 for(const occupied of [1,2]){
  const data=memory();seedDefaultTools(data);
  const previous=[...presets.slice(0,18),...Array.from({length:occupied},(_,i)=>({...presets[0],id:'user-'+i,toolNumber:19+i}))];
  data.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
  data.setItem(TOOL_THREAD_DEFAULTS_KEY,'0');
  const migrated=seedDefaultTools(data);
  assert.deepEqual(migrated,[...previous,{...single,toolNumber:21},{...multi,toolNumber:occupied===1?20:22}]);
  assert.equal(data.getItem(TOOL_THREAD_DEFAULTS_KEY),'1');
  const edited=saveLibraryTool(data,{...migrated.at(-2),name:'Minha M6',feed:157},migrated.at(-2));
  deleteLibraryTool(data,migrated.at(-1));
  assert.deepEqual(seedDefaultTools(data),[...previous,edited]);
 }
 const matched=memory(),mine={...single,id:'custom-60',name:'P1',toolNumber:75,feed:123,reach:22};
 matched.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([mine]));
 assert.deepEqual(seedDefaultTools(matched).filter(t=>t.tool==='threadMill'),[mine,multi]);
}
{
 const [cut,form]=defaultTaps();
 assert.deepEqual(presets.slice(20,22),[cut,form]);
 assert.deepEqual(defaultToolForOperation(presets,'tap'),cut);
 assert.deepEqual([cut,form].map(t=>[t.tapKind,t.threadHand,t.threadPitch,t.pilotDiameter,t.shankDiameter,t.tapLeadLength,t.reach]),
  [['cut','right',1,5,6,2.5,25],['form','right',1,5.55,6.48,2.5,25]]);
 for(const tool of [cut,form])for(const key of ['rpm','feed','plunge'])assert.equal(tool[key],undefined);
 for(const occupied of [1,2]){
  const data=memory();seedDefaultTools(data);
  const previous=[...presets.slice(0,20),...Array.from({length:occupied},(_,i)=>({...presets[0],id:'existing-'+i,toolNumber:21+i}))];
  data.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
  data.setItem(TOOL_TAP_DEFAULTS_KEY,'0');
  const migrated=seedDefaultTools(data);
  assert.deepEqual(migrated,[...previous,{...cut,toolNumber:23},{...form,toolNumber:occupied===1?22:24}]);
  assert.equal(data.getItem(TOOL_TAP_DEFAULTS_KEY),'1');
  const changed=saveLibraryTool(data,{...migrated.at(-1),name:'M6 personalizado',pilotDiameter:5.54},migrated.at(-1));
  deleteLibraryTool(data,migrated.at(-2));
  assert.deepEqual(seedDefaultTools(data),[...previous,changed]);
 }
 for(const change of [{},{tapKind:'form'},{threadHand:'left'},{threadPitch:.75},{pilotDiameter:5.1},{tapLeadLength:3},{shankDiameter:7}]){
  const data=memory(),mine={...cut,id:'user-tap',toolNumber:57,name:'M6',...change};
  data.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([mine]));
  assert.deepEqual(seedDefaultTools(data).filter(t=>t.tool==='tap'),Object.keys(change).length?[mine,cut,form]:[mine,form]);
 }
}
{
 const [barrel]=defaultBarrelTools();
 assert.deepEqual(presets.slice(17,18),[barrel]);
 assert.deepEqual(migrateToolCuttingDefaults(fresh).find(t=>t.id===barrel.id),barrel);
 const storage=memory();
 seedDefaultTools(storage);
 const previous=[...presets.slice(0,17),{...presets[0],id:'mine',name:'T18',toolNumber:18}];
 storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
 storage.setItem(TOOL_BARREL_DEFAULTS_KEY,'0');
 const migrated=seedDefaultTools(storage);
 assert.deepEqual(migrated,[...previous,{...barrel,toolNumber:19}]);
 assert.equal(storage.getItem(TOOL_BARREL_DEFAULTS_KEY),'1');
 const edited=saveLibraryTool(storage,{...migrated.at(-1),barrelRadius:55},migrated.at(-1));
 assert.deepEqual(seedDefaultTools(storage),[...previous,edited]);
 deleteLibraryTool(storage,edited);
 assert.deepEqual(seedDefaultTools(storage),previous);
 for(const change of [{},{barrelRadius:52},{tipDiameter:5}]){
  const similar=memory(),mine={...barrel,id:'user-barrel',name:'A',toolNumber:40,feed:745,...change};
  similar.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([mine]));
  assert.deepEqual(seedDefaultTools(similar).filter(t=>t.tool==='barrel'),Object.keys(change).length?[mine,barrel]:[mine]);
 }
}
{
 const [round]=defaultRoundoverTools();
 assert.deepEqual(presets.slice(16,17),[round]);
 assert.equal(cutterProfile(round).flatRadius,0);
 assert.equal(round.shankDiameter,6.35);
 assert.equal(round.cornerRadius,3.175);
 assert.equal(round.rpm,18000);
 assert.equal(migrateToolCuttingDefaults(fresh).find(t=>t.id===round.id).feed,round.feed);
 const upgrade=memory();
 seedDefaultTools(upgrade);
 const previous=presets.slice(0,16).concat({...presets[0],id:'my-tool',toolNumber:17,feed:930});
 upgrade.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
 upgrade.setItem(TOOL_ROUNDOVER_DEFAULTS_KEY,'0');
 const next=seedDefaultTools(upgrade);
 assert.deepEqual(next,[...previous,{...round,toolNumber:18}]);
 assert.equal(upgrade.getItem(TOOL_ROUNDOVER_DEFAULTS_KEY),'1');
 const edited=saveLibraryTool(upgrade,{...next.at(-1),cornerRadius:3},next.at(-1));
 assert.deepEqual(seedDefaultTools(upgrade),[...previous,edited]);
 deleteLibraryTool(upgrade,edited);
 assert.deepEqual(seedDefaultTools(upgrade),previous);
 for(const r of [3.175,3]){
  const storage=memory(),mine={...round,id:'mine',cornerRadius:r,toolNumber:73,feed:400};
  storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([mine]));
  assert.deepEqual(seedDefaultTools(storage).filter(t=>t.tool==='roundover'),r===3.175?[mine]:[mine,round]);
 }
}
{
 const refs=defaultSpecialMills();
 assert.deepEqual(presets.slice(13,16),refs);
 assert.equal(cutterProfile(refs[0]).flatRadius,2.5);
 assert.equal(refs[1].taperAngle,3);
 assert.equal(refs[2].leadAngle,90);
 assert.deepEqual(migrateToolCuttingDefaults(fresh).filter(t=>refs.some(r=>r.id===t.id)),refs);
 const upgrade=memory();
 seedDefaultTools(upgrade);
 const previous=[...presets.slice(0,13),...refs.map((t,i)=>({...presets[0],id:'custom-'+i,toolNumber:t.toolNumber,feed:738+i}))];
 upgrade.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
 upgrade.setItem(TOOL_SPECIAL_MILLS_KEY,'0');
 const next=seedDefaultTools(upgrade);
 assert.deepEqual(next,[...previous,...refs.map((t,i)=>({...t,toolNumber:17+i}))]);
 assert.equal(upgrade.getItem(TOOL_SPECIAL_MILLS_KEY),'1');
 const edited=saveLibraryTool(upgrade,{...next[16],feed:900},next[16]);
 deleteLibraryTool(upgrade,next[17]);
 assert.deepEqual(seedDefaultTools(upgrade),[...previous,edited,next[18]]);
 const similar=memory(),custom=refs.map((t,i)=>({...t,id:'local-'+i,toolNumber:31+i,feed:328+i}));
 custom[1].taperAngle=4;custom[2].bodyDiameter=36;
 similar.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(custom));
 const added=seedDefaultTools(similar);
 assert.deepEqual(added.slice(0,3),custom);
 assert.deepEqual(added.filter(t=>refs.some(r=>r.id===t.id)),refs.slice(1));
 for(const op of ['profile2d','face','contours2d','adaptive3d'])assert.equal(defaultToolForOperation(next,op).toolNumber,1);
}
{
 const refs=defaultUndercutTools();
 assert.deepEqual(presets.slice(10,13),refs);
 const [tail,slot,keyhole]=refs;
 assert.equal(tail.dovetailAngle,14);
 assert.equal(slot.neckCutting,false);
 assert.equal(keyhole.neckCutting,false);
 assert.equal(keyhole.keyholePlunge,false);
 for(const tool of refs){
  assert.equal(cutterProfile(tool).radius,tool.diameter/2);
  assert.equal(tool.shankDiameter,6.35);
 }
 // Existing users may have all three numbers taken. Neither their IDs
 // nor their machining parameters may be replaced by the new examples.
 const upgrade=memory();
 seedDefaultTools(upgrade);
 const mine=refs.map((t,i)=>({...presets[0],id:'user-'+i,name:'Fresa '+i,toolNumber:t.toolNumber,feed:524+i}));
 const previous=[...presets.slice(0,10),...mine];
 upgrade.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previous));
 upgrade.setItem(TOOL_UNDERCUT_DEFAULTS_KEY,'0');
 const added=seedDefaultTools(upgrade);
 assert.deepEqual(added.slice(0,13),previous);
 assert.deepEqual(added.slice(13),refs.map((t,i)=>({...t,toolNumber:14+i})));
 assert.equal(upgrade.getItem(TOOL_UNDERCUT_DEFAULTS_KEY),'1');
 const changed=saveLibraryTool(upgrade,{...added[13],feed:555},added[13]);
 deleteLibraryTool(upgrade,added[14]);
 assert.deepEqual(seedDefaultTools(upgrade),[...previous,changed,added[15]]);
 const similar=memory();
 const previouslySaved=[{...tail,id:'mine-tail',feed:444,name:'Minha fresa'},
  {...slot,id:'mine-slot',neckDiameter:7},{...keyhole,id:'mine-hanger',neckCutting:true,keyholePlunge:true}];
 similar.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(previouslySaved));
 const list=seedDefaultTools(similar);
 assert.deepEqual(list.slice(0,3),previouslySaved);
 assert.ok(!list.some(t=>t.id===tail.id),'do not duplicate equivalent geometry');
 for(const t of [slot,keyhole])assert.ok(list.some(v=>v.id===t.id),'distinct neck geometry or permissions are not equivalent');
 assert.deepEqual(defaultToolForOperation(presets,'profile2d'),presets[0]);
}
console.log('PASS: three woodworking reference profiles, conservative permissions, migration and tool number conflicts.');
console.log('PASS: reference V-bits, geometry, precedence, conflict resolution, capacity and persistent edits.');
console.log('PASS: Ø5 wood drill seeded on upgrade, preserved tools, occupied T4, deletion and equivalent geometry.');
