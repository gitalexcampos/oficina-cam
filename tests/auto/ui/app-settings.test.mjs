import assert from 'node:assert/strict';
import {APP_SETTINGS_MAX_BYTES,APP_SETTINGS_TRANSACTION_KEY,captureAppSettings,serializeAppSettings,parseAppSettings,appSettingsCounts,appSettingsSnapshot,importAppSettings,recoverAppSettingsImport} from '../../../src/app/app-settings.js';
import {TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,TOOL_CUTTING_DEFAULTS_KEY,defaultLibraryTools,serializeToolLibrary,readToolLibrary,seedDefaultTools,migrateToolCuttingDefaults} from '../../../src/tools/tool-library.js';
import {MACHINE_LIBRARY_KEY,MACHINE_DEFAULTS_KEY,serializeMachineLibrary,readMachineLibrary,seedDefaultMachines} from '../../../src/machines/machine-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {PRESET_LIBRARY_KEY,PRESET_T3_DEFAULTS_KEY,defaultPresetForTool,serializePresetLibrary,readPresetLibrary,syncToolPresets} from '../../../src/tools/preset-library.js';
import {LANGUAGE_STORAGE_KEY} from '../../../src/i18n/i18n.js';
import {STARTUP_HIDDEN_KEY} from '../../../src/ui/ui-preferences.js';

function memory(entries=[]){const data=new Map(entries);return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};}
for(const savedLanguage of [null,'','xx']){
 const defaults=memory(savedLanguage===null?[]:[[LANGUAGE_STORAGE_KEY,savedLanguage]]),before=Array.from(defaults.data);
 const exported=parseAppSettings(serializeAppSettings(captureAppSettings(defaults)));
 assert.equal(exported.preferences.language,'en','settings export uses the same English fallback as the interface');
 assert.deepEqual(Array.from(defaults.data),before,'exporting defaults does not write or replace a language preference');
}
for(const language of ['pt','en','es','de','it','fr','ru','tr'])assert.equal(captureAppSettings(memory([[LANGUAGE_STORAGE_KEY,language]])).preferences.language,language,'settings export preserves an explicit saved language');
const tools=defaultLibraryTools().map((tool,i)=>({...tool,id:'portable-tool-'+i,feed:1923+i}));
tools.push({...tools[0],id:'custom-6mm',name:'Custom six',diameter:6,toolNumber:17});
const machines=[{...defaultMachineProfile(),id:'router-01',name:'Router oficina',maxFeed:4200,axes:{z:{maxFeed:1900,acceleration:75}}}];
const presets=tools.flatMap(tool=>['softwood','plywood','hardwood','aluminum','graphite'].map(material=>defaultPresetForTool(tool,material)));
const edited=presets.find(item=>item.toolId===tools[2].id&&item.material==='graphite');
edited.operations.parallel.feed=2111;edited.operations.parallel.plunge=177;edited.operations.parallel.rpm=17777;
presets.push({...structuredClone(presets[0]),id:'custom-material',material:'custom-resin',name:'Resina medida',operations:{...structuredClone(presets[0].operations),parallel:{...presets[0].operations.parallel,stepPercent:12,feed:1456}}});
presets.push({...structuredClone(presets[0]),id:'orphan-preset',toolId:'archived-cutter'});
const source=memory([[TOOL_LIBRARY_KEY,serializeToolLibrary(tools)],[MACHINE_LIBRARY_KEY,serializeMachineLibrary(machines)],[PRESET_LIBRARY_KEY,serializePresetLibrary(presets)],[LANGUAGE_STORAGE_KEY,'es'],[STARTUP_HIDDEN_KEY,'true'],['project-recovery','private STL project'],['source-path','C:/private/model.stl']]);
const captured=captureAppSettings(source),raw=serializeAppSettings(captured),decoded=parseAppSettings('\uFEFF'+raw);
assert.deepEqual(decoded,captured);assert.deepEqual(decoded.tools.map(tool=>tool.id),tools.map(tool=>tool.id));assert.equal(decoded.presets.find(item=>item.id===edited.id).operations.parallel.feed,2111);
assert.equal(decoded.presets.find(item=>item.id==='custom-material').operations.parallel.stepPercent,12);
assert.deepEqual(appSettingsCounts(decoded),{tools:4,machines:1,presets:22,unlinkedPresets:1});
assert.deepEqual(decoded.preferences,{language:'es',showStartup:false});assert.ok(!raw.includes('private'));assert.ok(!raw.includes('source-path'));assert.ok(!raw.includes('project-recovery'));
const beforeSource=Array.from(source.data);decoded.tools[0].feed=1;assert.deepEqual(Array.from(source.data),beforeSource,'export/normalization never edits the source');

// Transfer to a second computer replaces only the approved library/settings keys.
const dest=memory([['project-recovery','keep project'],['source-path','keep link'],[TOOL_LIBRARY_KEY,serializeToolLibrary(defaultLibraryTools())],[LANGUAGE_STORAGE_KEY,'en']]);
const importResult=importAppSettings(dest,raw,{expectedSnapshot:appSettingsSnapshot(dest)});
assert.deepEqual(importResult.data,captured);assert.deepEqual(captureAppSettings(dest),captured);
assert.equal(dest.getItem('project-recovery'),'keep project');assert.equal(dest.getItem('source-path'),'keep link');assert.equal(dest.getItem(APP_SETTINGS_TRANSACTION_KEY),null);
assert.deepEqual(readToolLibrary(dest),captured.tools);assert.deepEqual(readMachineLibrary(dest),captured.machines);
for(const key of [TOOL_DEFAULTS_KEY,TOOL_CUTTING_DEFAULTS_KEY,MACHINE_DEFAULTS_KEY])assert.equal(dest.getItem(key),'1');
assert.deepEqual(JSON.parse(dest.getItem(PRESET_T3_DEFAULTS_KEY)),[tools[2].id]);
seedDefaultTools(dest);migrateToolCuttingDefaults(dest);seedDefaultMachines(dest);syncToolPresets(dest,readToolLibrary(dest));
assert.deepEqual(captureAppSettings(dest),captured,'later default migrations preserve imported custom IDs, rates, recipes and deleted defaults');
const empty={format:'oficina-cam-settings',version:1,tools:[],machines:[],presets:[],preferences:{language:'pt',showStartup:true}};
// A deliberate blank in a restored backup remains unknown, even on a factory tool.
{
 const restored=memory();
 const oldMill={...defaultLibraryTools()[0],shankDiameter:undefined};
 const oldBackup=captureAppSettings(memory([[TOOL_LIBRARY_KEY,serializeToolLibrary([oldMill])]]));
 importAppSettings(restored,serializeAppSettings(oldBackup));
 seedDefaultTools(restored);
 assert.deepEqual(readToolLibrary(restored),oldBackup.tools);
}
const emptyDest=memory();importAppSettings(emptyDest,serializeAppSettings(empty));seedDefaultTools(emptyDest);migrateToolCuttingDefaults(emptyDest);seedDefaultMachines(emptyDest);syncToolPresets(emptyDest,[]);
assert.deepEqual(captureAppSettings(emptyDest),empty,'intentional empty libraries must not silently reseed on next startup');

// Validate every section and finite values before writing anything. Preset
// orphans are intentional, but duplicate identifiers/references are rejected.
const invalids=['{','[]','null',JSON.stringify({...captured,version:2}),JSON.stringify({...captured,sourcePath:'private'}),JSON.stringify({...captured,preferences:{language:'xx',showStartup:true}}),JSON.stringify({...captured,preferences:{language:'en',showStartup:'false'}})];
for(const patch of [data=>data.tools.push(data.tools[0]),data=>data.tools[0].diameter=0,data=>data.machines[0].axes.z.acceleration=-1,data=>data.machines.push(data.machines[0]),data=>data.presets[0].operations.parallel.feed=0,data=>delete data.presets[0].operations.parallel,data=>data.presets.push(data.presets[0]),data=>data.presets[0].toolId='../private',data=>data.preferences.extra=true]){const bad=structuredClone(captured);patch(bad);invalids.push(JSON.stringify(bad));}
for(const invalid of invalids){const before=Array.from(dest.data);assert.throws(()=>importAppSettings(dest,invalid));assert.deepEqual(Array.from(dest.data),before);}
assert.throws(()=>parseAppSettings(' '.repeat(APP_SETTINGS_MAX_BYTES+1)),/24 MB/);
assert.throws(()=>parseAppSettings('é'.repeat(APP_SETTINGS_MAX_BYTES/2+1)),/24 MB/,'limit uses UTF-8 bytes rather than JavaScript character count');
const snapshot=appSettingsSnapshot(dest);dest.setItem(LANGUAGE_STORAGE_KEY,'pt');const staleBefore=Array.from(dest.data);
assert.throws(()=>importAppSettings(dest,raw,{expectedSnapshot:snapshot}),/mudaram/);assert.deepEqual(Array.from(dest.data),staleBefore);

// A failed preparation or any later write must not leave a partial transfer.
const base=memory([[TOOL_LIBRARY_KEY,serializeToolLibrary(defaultLibraryTools())],[LANGUAGE_STORAGE_KEY,'en'],['unrelated','unchanged']]);
for(let failAt=1;failAt<=JSON.parse(appSettingsSnapshot(base)).length+2;failAt++){
 const data=memory(Array.from(base.data));let writes=0;
 const failure={getItem:key=>data.getItem(key),setItem(key,value){if(++writes===failAt)throw Error('disk full');data.setItem(key,value);},removeItem(key){if(++writes===failAt)throw Error('disk full');data.removeItem(key);}};
 assert.throws(()=>importAppSettings(failure,raw));assert.deepEqual(Object.fromEntries(data.data),Object.fromEntries(base.data),'rollback after write '+failAt+' restores values and original absences');
}
const interrupted=memory(Array.from(base.data));let calls=0,offline=true;
const unavailable={getItem:key=>interrupted.getItem(key),setItem(key,value){if(offline&&++calls>=4)throw Error('disk offline');interrupted.setItem(key,value);},removeItem(key){if(offline)throw Error('disk offline');interrupted.removeItem(key);}};
assert.throws(()=>importAppSettings(unavailable,raw),error=>error.settingsRecoveryPending===true);
assert.ok(interrupted.getItem(APP_SETTINGS_TRANSACTION_KEY));assert.throws(()=>recoverAppSettingsImport(unavailable),error=>error.settingsRecoveryPending===true);
offline=false;assert.equal(recoverAppSettingsImport(unavailable),true);assert.equal(recoverAppSettingsImport(unavailable),false);
assert.deepEqual(Object.fromEntries(interrupted.data),Object.fromEntries(base.data),'startup recovery completes an interrupted rollback');
// Pending transactions from before the V-bit seed flag must still roll back.
for(const [version,count] of [[1,11],[2,12],[3,18],[4,19],[5,21],[6,23],[7,23]]){
 const before=JSON.parse(appSettingsSnapshot(base)).slice(0,count);
 const legacy=memory([[APP_SETTINGS_TRANSACTION_KEY,JSON.stringify({version,before})]]);
 assert.equal(recoverAppSettingsImport(legacy),true);
 assert.deepEqual(JSON.parse(appSettingsSnapshot(legacy)).slice(0,count),before);
}
for(const journal of ['invalid',JSON.stringify({version:1,before:[['unrelated','erase this']]})]){const corrupt=memory([['unrelated','keep'],[APP_SETTINGS_TRANSACTION_KEY,journal]]),before=Array.from(corrupt.data);assert.throws(()=>recoverAppSettingsImport(corrupt),error=>error.settingsRecoveryPending===true&&/inválido/.test(error.message));assert.deepEqual(Array.from(corrupt.data),before);}
assert.throws(()=>recoverAppSettingsImport({getItem(){throw Error('Storage blocked');}}),error=>!error.settingsRecoveryPending&&/blocked/.test(error.message),'unavailable storage is distinct from a known interrupted transaction');
const broken=memory([[TOOL_LIBRARY_KEY,'broken']]);assert.throws(()=>captureAppSettings(broken),/JSON/);assert.equal(broken.getItem(TOOL_LIBRARY_KEY),'broken');
console.log('PASS: portable settings roundtrip, exact tool/preset identity, all operation recipes, orphan retention, preference transfer, migration isolation, validation, stale confirmation, quota rollback and startup recovery.');
