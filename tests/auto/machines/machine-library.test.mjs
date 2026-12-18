import assert from 'node:assert/strict';
import {defaultMachineProfile,defaultProjectMachine,validateMachineProfile,machineProfileKey} from '../../../src/machines/machine-profile.js';
import {MACHINE_LIBRARY_KEY,MACHINE_DEFAULTS_KEY,readMachineLibrary,seedDefaultMachines,saveLibraryMachine,deleteLibraryMachine,parseMachineLibrary,serializeMachineLibrary,importMachineLibrary} from '../../../src/machines/machine-library.js';
import {createDesktopBridge} from '../../../src/desktop/desktop.js';
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))};};
const defaults=defaultMachineProfile();assert.deepEqual(defaults,{name:'CNC 3 eixos',maxFeed:3000,acceleration:150,rapidFeed:3000,junctionDeviation:.02,toolChangeSeconds:0});
const profile=validateMachineProfile({name:' Router principal ',maxFeed:6000,axes:{z:{acceleration:80},x:{maxFeed:5000}}});
assert.equal(profile.name,'Router principal');assert.equal(profile.acceleration,150);assert.deepEqual(profile.axes,{x:{maxFeed:5000},z:{acceleration:80}});
const input={...profile,axes:{z:{acceleration:75}}},normalized=validateMachineProfile(input);normalized.axes.z.acceleration=100;assert.equal(input.axes.z.acceleration,75,'validation returns an independent snapshot');
assert.equal(machineProfileKey(defaults),machineProfileKey({...defaults,id:'renamed',name:'Outro nome',axes:{x:{maxFeed:3000},z:{acceleration:150}}}),'identity and redundant explicit inheritance do not invalidate timing');
for(const field of ['maxFeed','acceleration','rapidFeed','junctionDeviation','toolChangeSeconds']){
 assert.notEqual(machineProfileKey(defaults),machineProfileKey({...defaults,[field]:defaults[field]+1}),field+' participates in timing identity');
 for(const value of [null,'',true,'3000',NaN,Infinity,-1,[],{}])assert.throws(()=>validateMachineProfile({...defaults,[field]:value}),undefined,'explicit invalid '+field+' must never silently default');
}
for(const field of ['maxFeed','acceleration','rapidFeed'])assert.throws(()=>validateMachineProfile({...defaults,[field]:0}));
assert.equal(validateMachineProfile({...defaults,junctionDeviation:0}).junctionDeviation,0);assert.equal(validateMachineProfile({...defaults,toolChangeSeconds:0}).toolChangeSeconds,0);
for(const axis of ['x','y','z'])for(const field of ['maxFeed','acceleration']){
 assert.notEqual(machineProfileKey(defaults),machineProfileKey({...defaults,axes:{[axis]:{[field]:defaults[field]/2}}}));
 for(const value of [0,-1,null,undefined,'',NaN,Infinity])assert.throws(()=>validateMachineProfile({...defaults,axes:{[axis]:{[field]:value}}}));
}
for(const bad of [null,[],false,4,new Date()])assert.throws(()=>validateMachineProfile(bad));
for(const bad of [{name:''},{name:'x'.repeat(81)},{name:'A\nB'},{id:'<script>'},{maxFeed:1000001},{acceleration:100001},{rapidFeed:1000001},{junctionDeviation:101},{toolChangeSeconds:86401},{axes:null},{axes:[]},{axes:{a:{maxFeed:20}}},{axes:{x:null}},{axes:{x:{rpm:1}}}])assert.throws(()=>validateMachineProfile({...defaults,...bad}));
assert.deepEqual(validateMachineProfile({axes:{x:{},y:{}}}),defaults);assert.deepEqual(validateMachineProfile(),defaults);

const storage=memory();assert.deepEqual(readMachineLibrary(storage),[]);
const seeded=seedDefaultMachines(storage),factory={...defaultProjectMachine(),id:'default-machine-xyza'};
assert.deepEqual(seeded,[factory]);assert.equal(storage.getItem(MACHINE_DEFAULTS_KEY),'1');
assert.equal(factory.name,'CNC XYZ + A');
const bareAxis={maxFeed:720,acceleration:90,minAngle:-360,maxAngle:360,side:'x-',continuous:true};
const oldAxis={...bareAxis,safetyMargin:1,autoAvoid:true};
const {exampleHardware,chuck,jaws,tailstock,...motion}=factory.rotaryA;
assert.deepEqual(motion,oldAxis);assert.equal(exampleHardware,true);
assert.ok(factory.holderDiameter>0&&factory.holderLength>0&&chuck?.diameter>0&&tailstock?.diameter>0);
assert.equal(jaws.count,4);
assert.equal(machineProfileKey(factory),machineProfileKey(defaults),'the A preset keeps XYZ timing');
assert.deepEqual(seedDefaultMachines(storage),[factory]);
const legacy={...defaults,id:'default-machine-3axis'},other={...defaults,id:'router',name:'Router'};
const oldLibrary=records=>{
 const store=memory();store.setItem(MACHINE_LIBRARY_KEY,serializeMachineLibrary(records));store.setItem(MACHINE_DEFAULTS_KEY,'1');return store;
};
// Simulate an existing installation, including its local seed marker. Backups
// contain the machine records without this marker, and must remain authoritative.
const previousXYZA=records=>{
 const store=oldLibrary(records);store.setItem('oficina-cam.default-machine-xyza.v1','1');return store;
};
const barePreset={...defaults,id:factory.id,name:factory.name,rotaryA:bareAxis};
const oldPreset={...barePreset,rotaryA:oldAxis};
for(const previous of [barePreset,oldPreset]){
 const backup=serializeMachineLibrary([other,previous,legacy]);
 const store=previousXYZA([other,previous,legacy]),snapshot=readMachineLibrary(store)[1];
 assert.deepEqual(seedDefaultMachines(store),[other,factory,legacy],'only the exact old preset is upgraded in place');
 assert.deepEqual(readMachineLibrary(store),[other,factory,legacy]);
 assert.deepEqual(snapshot,previous,'existing project snapshots keep their original dimensions');
 assert.deepEqual(parseMachineLibrary(backup),[other,previous,legacy]);
 assert.throws(()=>saveLibraryMachine(store,{...previous,name:'Stale'},snapshot),/outra aba/);
 deleteLibraryMachine(store,factory);
 assert.deepEqual(seedDefaultMachines(store),[other,legacy],'a deleted registration stays deleted');
 assert.deepEqual(importMachineLibrary(store,backup),{added:1,skipped:2});
 assert.deepEqual(seedDefaultMachines(store),[other,legacy,previous],'a restored backup is not upgraded a second time');
 const imported=oldLibrary([previous]);
 assert.deepEqual(seedDefaultMachines(imported),[previous],'settings restored before startup are not a local XYZA seed');
 assert.deepEqual(seedDefaultMachines(imported),[previous]);
}
for(const profile of [
 null,{...oldPreset,name:'Meu torno'},{...oldPreset,id:'user-copy'},
 {...oldPreset,holderDiameter:null,holderLength:null},{...oldPreset,holderDiameter:32,holderLength:48},
 {...oldPreset,maxFeed:4200},{...oldPreset,axes:{x:{maxFeed:3000}}},
 {...oldPreset,rotaryA:{...oldAxis,chuck,jaws:{...jaws,count:3},tailstock}},
 ...[{autoAvoid:false},{safetyMargin:2},{side:'x+'},{maxFeed:360},{chuck:{diameter:60,length:50}},
     {tailstock:{diameter:35,length:40,tipDiameter:8,tipLength:12}}].map(change=>({...oldPreset,rotaryA:{...oldAxis,...change}}))
]){
 const records=profile?[legacy,profile,other]:[legacy,other],store=previousXYZA(records),raw=store.getItem(MACHINE_LIBRARY_KEY);
 assert.deepEqual(seedDefaultMachines(store),records);
 assert.equal(store.getItem(MACHINE_LIBRARY_KEY),raw,'preserve customized, renamed, deleted and copied records without rewriting the library');
}
{
 const store=previousXYZA([barePreset]),before=store.getItem(MACHINE_LIBRARY_KEY);
 const interrupted={getItem:store.getItem,setItem(key,value){if(key===MACHINE_LIBRARY_KEY)throw Error('Quota');store.setItem(key,value);}};
 assert.throws(()=>seedDefaultMachines(interrupted),/Quota/);
 assert.equal(store.getItem(MACHINE_LIBRARY_KEY),before);
 assert.deepEqual(seedDefaultMachines(store),[factory],'a failed write leaves the hardware migration retryable');
}
const migrated=oldLibrary([other,legacy]);
assert.deepEqual(seedDefaultMachines(migrated),[other,legacy,factory],'legacy profiles retain their identity, order and XYZ settings');
assert.deepEqual(seedDefaultMachines(migrated),[other,legacy,factory]);
deleteLibraryMachine(migrated,factory);
assert.deepEqual(seedDefaultMachines(migrated),[other,legacy],'an intact XYZ preset must not recreate a deleted XYZA preset');
for(const records of [
 [],[other],[{...legacy,name:'Personalizada'}],[{...legacy,maxFeed:2500}],
 [{...legacy,holderDiameter:null,holderLength:null}],[{...legacy,axes:{z:{maxFeed:2000}}}],
 [{...legacy,rotaryA:factory.rotaryA}],[{...legacy,id:'imported'}],
 [legacy,{...other,name:'cnc xyz + a'}],[legacy,{...other,id:factory.id}],
 [legacy,...Array.from({length:99},(_,i)=>({...other,id:'r'+i,name:'Router '+i}))]
]){
 const store=oldLibrary(records),raw=store.getItem(MACHINE_LIBRARY_KEY);
 assert.deepEqual(seedDefaultMachines(store),records);
 assert.equal(store.getItem(MACHINE_LIBRARY_KEY),raw,'edited, deleted, colliding and full libraries are not rewritten');
}
const foreign=memory();importMachineLibrary(foreign,serializeMachineLibrary([legacy]));
assert.deepEqual(seedDefaultMachines(foreign),[legacy],'a library imported before startup is not a factory seed');
const first=saveLibraryMachine(storage,{...defaults,name:'Router 2',axes:{z:{maxFeed:1800,acceleration:50}}}),snapshot=structuredClone(first),saved=saveLibraryMachine(storage,{...first,maxFeed:5000},first);
assert.equal(snapshot.maxFeed,3000,'library edits do not alter a previously applied project snapshot');assert.equal(first.maxFeed,3000);assert.equal(saved.maxFeed,5000);
assert.throws(()=>saveLibraryMachine(storage,{...snapshot,maxFeed:4000},snapshot),/outra aba/);assert.throws(()=>deleteLibraryMachine(storage,snapshot),/outra aba/);
assert.throws(()=>saveLibraryMachine(storage,{...defaults,name:' ROUTER 2 '}),/nome/);assert.equal(readMachineLibrary(storage).length,2);
const exportRaw=serializeMachineLibrary(readMachineLibrary(storage)),imported=memory();assert.deepEqual(importMachineLibrary(imported,exportRaw),{added:2,skipped:0});assert.deepEqual(readMachineLibrary(imported),readMachineLibrary(storage));assert.deepEqual(importMachineLibrary(imported,exportRaw),{added:0,skipped:2});
const before=imported.getItem(MACHINE_LIBRARY_KEY),conflict=serializeMachineLibrary([{...defaults,id:'new',name:'Primeira da importação'},{...saved,acceleration:20}]);assert.throws(()=>importMachineLibrary(imported,conflict),/Nenhuma máquina/);assert.equal(imported.getItem(MACHINE_LIBRARY_KEY),before,'late conflict must not partially import prior entries');
const reusedId=serializeMachineLibrary([{...saved,name:'Outra com mesmo ID'}]);importMachineLibrary(imported,reusedId);assert.equal(new Set(readMachineLibrary(imported).map(item=>item.id)).size,3,'a colliding foreign ID receives a new local identity');
deleteLibraryMachine(storage,saved);deleteLibraryMachine(storage,seeded[0]);assert.deepEqual(seedDefaultMachines(storage),[],'seeding never recreates intentionally deleted defaults');
const custom=memory(),customDefault=saveLibraryMachine(custom,{...defaults,maxFeed:4200});seedDefaultMachines(custom);assert.deepEqual(readMachineLibrary(custom),[customDefault],'first seed preserves an existing named registration');
for(const raw of ['{',JSON.stringify({format:'other',version:1,machines:[]}),JSON.stringify({format:'oficina-cam-machine-library',version:2,machines:[]}),JSON.stringify({format:'oficina-cam-machine-library',version:1,machines:[{...saved,acceleration:null}]})])assert.throws(()=>parseMachineLibrary(raw));
assert.throws(()=>serializeMachineLibrary([saved,saved]),/repetidos/);assert.throws(()=>serializeMachineLibrary([{...saved,id:'no-spaces please'}]));
const broken=memory();broken.setItem(MACHINE_LIBRARY_KEY,'corrupt');assert.throws(()=>seedDefaultMachines(broken),/JSON/);assert.equal(broken.getItem(MACHINE_LIBRARY_KEY),'corrupt');assert.equal(broken.getItem(MACHINE_DEFAULTS_KEY),null);
const quota={getItem:key=>imported.getItem(key),setItem:()=>{throw Error('QuotaExceededError');}};assert.throws(()=>saveLibraryMachine(quota,{...defaults,name:'Não salva'}),/Quota/);assert.equal(imported.getItem(MACHINE_LIBRARY_KEY),serializeMachineLibrary(readMachineLibrary(imported)));
assert.throws(()=>readMachineLibrary({getItem:()=>{throw Error('SecurityError');}}),/Security/);
const retry=memory();let failMarker=true;const interrupted={getItem:key=>retry.getItem(key),setItem(key,value){if(key===MACHINE_DEFAULTS_KEY&&failMarker)throw Error('marker failed');retry.setItem(key,value);}};
assert.throws(()=>seedDefaultMachines(interrupted),/marker/);failMarker=false;assert.equal(seedDefaultMachines(interrupted).length,1,'retrying the marker write cannot duplicate the default machine');
const full=memory();importMachineLibrary(full,serializeMachineLibrary(Array.from({length:100},(_,i)=>({...defaults,id:'machine-'+i,name:'Máquina '+i}))));assert.throws(()=>saveLibraryMachine(full,{...defaults,name:'Acima do limite'}),/100/);assert.equal(readMachineLibrary(full).length,100);

// The same pure CRUD persists through the native appStorage bridge, without
// depending on a browser DOM or writing a real native configuration file.
let nativeSettings={};const host={__TAURI__:{core:{async invoke(command,args){if(command==='read_app_data')return structuredClone(nativeSettings);if(command==='write_app_data'){nativeSettings=structuredClone(args.value);return;}throw Error(command);}},event:{async listen(){return ()=>{};}}}};
const native=createDesktopBridge(host);await native.initialize();seedDefaultMachines(native.storage);const nativeMachine=saveLibraryMachine(native.storage,{...defaults,name:'Nativa',acceleration:220});await native.flush();
const reopened=createDesktopBridge(host);await reopened.initialize();assert.deepEqual(readMachineLibrary(reopened.storage).find(item=>item.id===nativeMachine.id),nativeMachine,'native app-data reload preserves custom machines');
console.log('PASS: machine profile validation, sparse axis inheritance, kinematic cache keys, persistent CRUD, stale-tab protection, atomic backups, seed/deletion rules, limits and native storage reload.');
