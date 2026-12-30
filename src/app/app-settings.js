import {CUSTOM_POST_KEY,CUSTOM_POST_DEFAULTS_KEY,CUSTOM_POST_DEFAULTS_REVISION,listProfiles,validatePostCollection} from '../postprocessors/custom-profiles.js';
import {TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,TOOL_DRILL_DEFAULT_KEY,TOOL_DRILL_SET_DEFAULT_KEY,TOOL_CUTTING_DEFAULTS_KEY,TOOL_VBIT_DEFAULTS_KEY,TOOL_UNDERCUT_DEFAULTS_KEY,TOOL_SPECIAL_MILLS_KEY,TOOL_ROUNDOVER_DEFAULTS_KEY,TOOL_BARREL_DEFAULTS_KEY,TOOL_THREAD_DEFAULTS_KEY,TOOL_TAP_DEFAULTS_KEY,TOOL_IMPERIAL_DEFAULTS_KEY,TOOL_SHANK_DEFAULTS_KEY,readToolLibrary,parseToolLibrary,serializeToolLibrary} from '../tools/tool-library.js';
import {MACHINE_LIBRARY_KEY,MACHINE_DEFAULTS_KEY,readMachineLibrary,parseMachineLibrary,serializeMachineLibrary} from '../machines/machine-library.js';
import {PRESET_LIBRARY_KEY,PRESET_T3_DEFAULTS_KEY,readPresetLibrary,parsePresetLibrary,serializePresetLibrary} from '../tools/preset-library.js';
import {LANGUAGE_STORAGE_KEY} from '../i18n/i18n.js';
import {INTERFACE_LANGUAGES,preferredLanguage} from '../i18n/browser-language.js';
import {DEFAULT_UNIT_KEY,STL_PROMPT_KEY} from '../ui/units.js';
import {STARTUP_HIDDEN_KEY} from '../ui/ui-preferences.js';

export const APP_SETTINGS_MAX_BYTES=24*1024*1024;
export const APP_SETTINGS_TRANSACTION_KEY='oficina-cam.settings-import-rollback.v1';
const appSettingsFormat='oficina-cam-settings',appSettingsKeys=Object.freeze([TOOL_LIBRARY_KEY,MACHINE_LIBRARY_KEY,PRESET_LIBRARY_KEY,TOOL_DEFAULTS_KEY,TOOL_DRILL_DEFAULT_KEY,TOOL_DRILL_SET_DEFAULT_KEY,TOOL_CUTTING_DEFAULTS_KEY,MACHINE_DEFAULTS_KEY,PRESET_T3_DEFAULTS_KEY,LANGUAGE_STORAGE_KEY,STARTUP_HIDDEN_KEY,TOOL_VBIT_DEFAULTS_KEY,TOOL_UNDERCUT_DEFAULTS_KEY,TOOL_SPECIAL_MILLS_KEY,TOOL_ROUNDOVER_DEFAULTS_KEY,TOOL_BARREL_DEFAULTS_KEY,TOOL_THREAD_DEFAULTS_KEY,TOOL_TAP_DEFAULTS_KEY,CUSTOM_POST_KEY,CUSTOM_POST_DEFAULTS_KEY,DEFAULT_UNIT_KEY,STL_PROMPT_KEY,TOOL_IMPERIAL_DEFAULTS_KEY,TOOL_SHANK_DEFAULTS_KEY]);
function appSettingsObject(value,label){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error(label+': formato inválido.');return value;}
function appSettingsOnly(value,keys,label){for(const key of Object.keys(value))if(!keys.includes(key))throw Error(label+': campo não permitido '+key+'.');}
function appSettingsValidate(input){
 appSettingsObject(input,'Backup das configurações');appSettingsOnly(input,['format','version','tools','machines','presets','preferences','posts'],'Backup das configurações');
 if(input.format!==appSettingsFormat||input.version!==1)throw Error('Formato ou versão do backup das configurações não reconhecido.');
 if(!Array.isArray(input.tools)||!Array.isArray(input.machines)||!Array.isArray(input.presets))throw Error('O backup deve incluir fresas, máquinas e presets.');
 const tools=parseToolLibrary(serializeToolLibrary(input.tools)),machines=parseMachineLibrary(serializeMachineLibrary(input.machines)),presets=parsePresetLibrary(serializePresetLibrary(input.presets));
 const preferences=appSettingsObject(input.preferences,'Preferências');appSettingsOnly(preferences,['language','showStartup','defaultUnit','askStlUnit'],'Preferências');
 if(preferences.defaultUnit!==undefined&&!['mm','in'].includes(preferences.defaultUnit)||preferences.askStlUnit!==undefined&&typeof preferences.askStlUnit!=='boolean'||!INTERFACE_LANGUAGES.includes(preferences.language)||typeof preferences.showStartup!=='boolean')throw Error('Idioma ou preferência da janela inicial inválidos.');
 // Keep unmatched presets too: deleting a tool intentionally leaves its
 // recipes available for a future restoration. IDs are never remapped.
 return {format:appSettingsFormat,version:1,tools,machines,presets,...(input.posts===undefined?{}:{posts:validatePostCollection(input.posts)}),preferences:{...preferences}};
}
export function parseAppSettings(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>APP_SETTINGS_MAX_BYTES)throw Error('O backup das configurações deve ter até 24 MB.');
 let data;try{data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('O backup das configurações não é um JSON válido.');}
 return appSettingsValidate(data);
}
export function serializeAppSettings(data){const raw=JSON.stringify(appSettingsValidate(data),null,2);if(new TextEncoder().encode(raw).byteLength>APP_SETTINGS_MAX_BYTES)throw Error('O backup das configurações deve ter até 24 MB.');return raw;}
export function captureAppSettings(storage){
 recoverAppSettingsImport(storage);
 const language=preferredLanguage(storage.getItem(LANGUAGE_STORAGE_KEY));
 return appSettingsValidate({format:appSettingsFormat,version:1,tools:readToolLibrary(storage),machines:readMachineLibrary(storage),presets:readPresetLibrary(storage),...(storage.getItem(CUSTOM_POST_KEY)===null?{}:{posts:listProfiles(storage)}),preferences:{language,showStartup:storage.getItem(STARTUP_HIDDEN_KEY)!=='true',
  ...(storage.getItem(DEFAULT_UNIT_KEY)!==null?{defaultUnit:storage.getItem(DEFAULT_UNIT_KEY)==='in'?'in':'mm'}:{}),
  ...(storage.getItem(STL_PROMPT_KEY)!==null?{askStlUnit:storage.getItem(STL_PROMPT_KEY)==='true'}:{})}});
}
export function appSettingsCounts(data){const ids=new Set(data.tools.map(tool=>tool.id));return {tools:data.tools.length,machines:data.machines.length,presets:data.presets.length,unlinkedPresets:data.presets.filter(preset=>!ids.has(preset.toolId)).length};}
export function appSettingsSnapshot(storage){return JSON.stringify(appSettingsKeys.map(key=>[key,storage.getItem(key)]));}
function appSettingsRestore(storage,values){
 for(let i=values.length-1;i>=0;i--){const [key,value]=values[i];if(value===null)storage.removeItem(key);else storage.setItem(key,value);}
 storage.removeItem(APP_SETTINGS_TRANSACTION_KEY);
}
export function recoverAppSettingsImport(storage){
 const raw=storage.getItem(APP_SETTINGS_TRANSACTION_KEY);if(raw===null)return false;
 let journal;try{journal=JSON.parse(raw);}catch(error){throw Object.assign(Error('Registro de recuperação das configurações inválido. Nenhum cadastro foi alterado.'),{cause:error,settingsRecoveryPending:true});}
 // The journal is append-only. Validate historical snapshots against
 // their own key counts (v2 added V-bits, v3 added joint cutters).
 const count=journal?.version===1?11:journal?.version===2?12:journal?.version===3?18:journal?.version===4?19:journal?.version===5?21:journal?.version===6?23:journal?.version===7?23:journal?.version===8?appSettingsKeys.length:0;
 if(!count||!Array.isArray(journal.before)||journal.before.length!==count||journal.before.some((item,i)=>!Array.isArray(item)||item.length!==2||item[0]!==appSettingsKeys[i]||item[1]!==null&&typeof item[1]!=='string'))throw Object.assign(Error('Registro de recuperação das configurações inválido. Nenhum cadastro foi alterado.'),{settingsRecoveryPending:true});
 try{appSettingsRestore(storage,journal.before);}catch(error){throw Object.assign(Error('Não foi possível concluir a recuperação das configurações. Reabra o aplicativo quando o armazenamento estiver disponível.'),{cause:error,settingsRecoveryPending:true});}
 return true;
}
export function importAppSettings(storage,raw,{expectedSnapshot}={}){
 // Validate all sections before touching persistent state. The preview's raw
 // snapshot also stops a stale confirmation overwriting edits from another tab.
 const data=parseAppSettings(raw);recoverAppSettingsImport(storage);
 const snapshot=appSettingsSnapshot(storage);if(expectedSnapshot!==undefined&&snapshot!==expectedSnapshot)throw Error('As configurações mudaram desde a seleção do arquivo. Importe o arquivo novamente para revisar os dados atuais.');
 const before=JSON.parse(snapshot),values=[
  [TOOL_LIBRARY_KEY,serializeToolLibrary(data.tools)],
  [MACHINE_LIBRARY_KEY,serializeMachineLibrary(data.machines)],
  [PRESET_LIBRARY_KEY,serializePresetLibrary(data.presets)],
  // Imported edits/deletions are authoritative. Startup migrations must not
  // recreate deleted defaults or overwrite imported cutting/preset rates.
  [TOOL_DEFAULTS_KEY,'1'],[TOOL_DRILL_DEFAULT_KEY,'1'],[TOOL_DRILL_SET_DEFAULT_KEY,'1'],[TOOL_CUTTING_DEFAULTS_KEY,'1'],[MACHINE_DEFAULTS_KEY,'1'],
  [PRESET_T3_DEFAULTS_KEY,JSON.stringify(data.tools.filter(tool=>tool.toolNumber===3).map(tool=>tool.id))],
  [LANGUAGE_STORAGE_KEY,data.preferences.language],[STARTUP_HIDDEN_KEY,data.preferences.showStartup?'false':'true'],[TOOL_VBIT_DEFAULTS_KEY,'1'],[TOOL_UNDERCUT_DEFAULTS_KEY,'1'],[TOOL_SPECIAL_MILLS_KEY,'1'],[TOOL_ROUNDOVER_DEFAULTS_KEY,'1'],[TOOL_BARREL_DEFAULTS_KEY,'1'],[TOOL_THREAD_DEFAULTS_KEY,'1'],[TOOL_TAP_DEFAULTS_KEY,'1']
 ];
 // Older settings backups predate .ofpost and must not erase the library.
 values.push([CUSTOM_POST_KEY,data.posts?JSON.stringify(data.posts):storage.getItem(CUSTOM_POST_KEY)]);
 values.push([CUSTOM_POST_DEFAULTS_KEY,data.posts!==undefined?CUSTOM_POST_DEFAULTS_REVISION:storage.getItem(CUSTOM_POST_DEFAULTS_KEY)]);
 values.push([DEFAULT_UNIT_KEY,data.preferences.defaultUnit??storage.getItem(DEFAULT_UNIT_KEY)]);
 values.push([STL_PROMPT_KEY,data.preferences.askStlUnit===undefined?storage.getItem(STL_PROMPT_KEY):String(data.preferences.askStlUnit)]);
 values.push([TOOL_IMPERIAL_DEFAULTS_KEY,'1']);
 values.push([TOOL_SHANK_DEFAULTS_KEY,'1']);
 // localStorage has no multi-key transaction. Persist the old whitelist first;
 // failures roll it back, and a browser interruption can recover it at startup.
 // If there is insufficient room even for the journal, no setting is changed.
 try{storage.setItem(APP_SETTINGS_TRANSACTION_KEY,JSON.stringify({version:8,before}));}catch(error){throw Object.assign(Error('Não foi possível preparar a importação. As configurações atuais foram preservadas; confira o espaço disponível.'),{cause:error});}
 try{for(const [key,value] of values){if(value===null)storage.removeItem(key);else storage.setItem(key,value);}storage.removeItem(APP_SETTINGS_TRANSACTION_KEY);}
 catch(error){
  try{appSettingsRestore(storage,before);}catch(rollback){throw Object.assign(Error('A importação foi interrompida e a recuperação das configurações está pendente. Reabra o aplicativo quando o armazenamento estiver disponível.'),{cause:error,rollback,settingsRecoveryPending:true});}
  throw Object.assign(Error('Não foi possível importar. As configurações anteriores foram restauradas.'),{cause:error});
 }
 return {data,counts:appSettingsCounts(data)};
}
