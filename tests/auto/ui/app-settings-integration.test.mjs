import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {initToolLibrary,TOOL_LIBRARY_KEY,readToolLibrary,defaultLibraryTools} from '../../../src/tools/tool-library.js';
import {initPresetLibraryUI} from '../../../src/tools/preset-library-ui.js';
import {initMachineLibraryUI} from '../../../src/machines/machine-library-ui.js';
import {PRESET_LIBRARY_KEY,defaultPresetForTool,readPresetLibrary} from '../../../src/tools/preset-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {initAppSettingsUI} from '../../../src/app/app-settings-ui.js';
import {captureAppSettings,serializeAppSettings,importAppSettings,recoverAppSettingsImport,APP_SETTINGS_TRANSACTION_KEY} from '../../../src/app/app-settings.js';

const source=fs.readFileSync('src/app/app.js','utf8');
function memory(){const values=new Map();return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};}
function dom(storage){
 const nodes=new Map(),listeners=new Map();let section;
 function element(tag='div'){
  const node={tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},textContent:'',hidden:false,disabled:false,parentElement:null,
   setAttribute(key,value){this.attributes[key]=String(value);if(key==='id')this.id=value;},getAttribute(key){return this.attributes[key]??null;},
   append(...items){for(const child of items){this.children.push(child);if(child&&typeof child==='object')child.parentElement=this;}},prepend(...items){for(const child of items)if(child&&typeof child==='object')child.parentElement=this;this.children.unshift(...items);},replaceChildren(...items){this.children=[];this.append(...items);},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},closest(){return section;},click(){if(!this.disabled)return this.onclick?.();},focus(){},
   set innerHTML(html){this.html=html;this.children=[];const stack=[this];for(const [,closing,name,attrs] of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){if(closing){if(stack.length>1)stack.pop();continue;}const child=element(name);for(const [,key,value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g))child.setAttribute(key,value);child.hidden=/\bhidden(?:\s|$)/.test(attrs);child.disabled=/\bdisabled(?:\s|$)/.test(attrs);child.value=child.getAttribute('value')??'';stack.at(-1).append(child);if(!['input','br','hr','img','meta','link'].includes(name))stack.push(child);}},get innerHTML(){return this.html??'';}
  };Object.defineProperty(node,'id',{get(){return this.attributes.id;},set(value){this.attributes.id=value;nodes.set(value,this);}});Object.defineProperty(node,'value',{get(){return this.currentValue??'';},set(value){this.currentValue=String(value);}});return node;
 }
 section=element('section');const tool=element('select');tool.id='tool';section.append(tool);
 const document={createElement:element,getElementById:id=>nodes.get(id)??null,body:element('body')};
 globalThis.document=document;globalThis.window={localStorage:storage,addEventListener(type,handler){if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(handler);}};
 globalThis.Option=class{constructor(text,value){this.textContent=text;this.value=value;}};
 return {nodes,document,storageEvent(key){for(const listener of listeners.get('storage')??[])listener({key});}};
}
const storage=memory(),tools=defaultLibraryTools(),machine={...defaultMachineProfile(),id:'machine-import-test'},firstPreset=defaultPresetForTool(tools[0],'hardwood');
const original={format:'oficina-cam-settings',version:1,tools,machines:[machine],presets:[firstPreset],preferences:{language:'pt',showStartup:true}};
importAppSettings(storage,serializeAppSettings(original));const h=dom(storage),node=id=>h.nodes.get(id),project={name:'Projeto preservado',operation:{...tools[0],operation:'parallel',libraryToolId:tools[0].id,step:.1,allowance:0},machine:structuredClone(machine),entries:[{name:'Acabamento pronto',result:{moves:[{x:1,y:2,z:3}]}}]},projectBefore=structuredClone(project);
let toolApplications=0,machineApplications=0,presetApplications=0,materialRefreshes=0,reachRefreshes=0,languageUpdates=0,startupUpdates=0;
const context={projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,rotationPending:false,appStorage:()=>storage,
 materialPresetsUI:{refresh(){materialRefreshes++;readPresetLibrary(storage);}},toolReachUI:{refresh(){reachRefreshes++;readToolLibrary(storage);}},
 setLanguage(language,options){assert.equal(language,'es');assert.equal(options.persist,false);languageUpdates++;},refreshLanguagePreferences(){startupUpdates++;},
 applyLibraryTool(){throw Error('settings import must not apply a library tool');},applyProjectMachine(){throw Error('settings import must not apply a library machine');},entries:project.entries,selectedMachine:project.machine
};
const externalBody=source.match(/onRefreshed:\(\)=>\{([^\n]*)\}/)?.[1];assert.ok(externalBody);
const externalRefresh=vm.runInNewContext('(()=>{'+externalBody+'})',context);
context.toolLibrary=initToolLibrary({getCurrent:()=>project.operation,applyTool(){toolApplications++;},openLibrary(){},onRefreshed:externalRefresh});
context.presetLibraryUI=initPresetLibraryUI({storage,getCurrent:()=>project.operation,onApply(){presetApplications++;},onChanged:()=>context.materialPresetsUI.refresh()});
context.machineLibraryUI=initMachineLibraryUI({storage,getCurrent:()=>project.machine,onApply(){machineApplications++;}});
node('library-list').value=tools[0].id;node('library-list').onchange();node('preset-library-tool').value=tools[0].id;node('preset-library-tool').onchange();node('preset-library-list').value=firstPreset.id;node('preset-library-list').onchange();
const settingsOptions=source.match(/const settingsBackupUI=initAppSettingsUI\((\{[\s\S]*?\n\})\);/)?.[1];assert.ok(settingsOptions);
const refreshSettings=source.match(/function refreshImportedAppSettings\(data\)\{[\s\S]*?\n\}/)?.[0];assert.ok(refreshSettings);
context.refreshImportedAppSettings=vm.runInNewContext('('+refreshSettings+')',context);
const callbacks=vm.runInNewContext('('+settingsOptions+')',context),ui=initAppSettingsUI({...callbacks,storage,doc:h.document});
const incoming=structuredClone(original);incoming.tools[0].feed=2200;incoming.machines[0].acceleration=350;incoming.presets[0].operations.parallel.feed=2333;incoming.preferences={language:'es',showStartup:false};const raw=serializeAppSettings(incoming);
const file={size:raw.length,text:async()=>raw};await ui.importFile(file);assert.equal(node('app-settings-preview').hidden,false);await node('app-settings-apply').onclick();
assert.equal(node('app-settings-message').dataset.kind,'success',node('app-settings-message').textContent);
assert.deepEqual(captureAppSettings(storage),incoming,'real app callback must preserve imported library contents without regenerating missing presets');
assert.equal(node('library-feed').value,'2200','a clean tool editor reflects an imported record with the same ID');assert.equal(node('preset-library-feed').value,'2333','a clean preset editor reflects the imported operation recipe');
assert.equal(node('library-list').value,tools[0].id);assert.equal(node('preset-library-list').value,firstPreset.id);assert.equal(node('preset-library-tool').value,tools[0].id);
assert.equal(context.toolLibrary.hasUnsavedChanges(),false);assert.equal(context.presetLibraryUI.hasUnsavedChanges(),false);
assert.deepEqual(project,projectBefore);assert.equal(toolApplications+presetApplications+machineApplications,0);assert.equal(languageUpdates,1);assert.equal(startupUpdates,1);assert.ok(materialRefreshes>0&&reachRefreshes>0);
assert.equal(node('machine-acceleration').value,'150','machine form still describes the project until an imported machine is explicitly chosen');

// Simulate storage events delivered to another open tab after the full batch.
// Reading imported IDs/recipes must never create missing default presets.
const importedBefore=Array.from(storage.values);h.storageEvent(TOOL_LIBRARY_KEY);h.storageEvent(PRESET_LIBRARY_KEY);h.storageEvent(null);
assert.deepEqual(Array.from(storage.values),importedBefore);assert.deepEqual(project,projectBefore);assert.equal(readPresetLibrary(storage).length,1);
assert.equal(toolApplications+presetApplications+machineApplications,0);
node('library-feed').value='2100';node('library-form').oninput({target:node('library-feed')});await ui.importFile(file);assert.equal(node('app-settings-preview').hidden,true);assert.match(node('app-settings-message').textContent,/Salve ou descarte/);assert.deepEqual(Array.from(storage.values),importedBefore);
node('library-list').value=tools[0].id;node('library-list').onchange();node('preset-library-feed').value='1999';node('preset-library-form').oninput({target:node('preset-library-feed')});await ui.importFile(file);assert.equal(node('app-settings-preview').hidden,true);assert.match(node('app-settings-message').textContent,/Salve ou descarte/);assert.deepEqual(Array.from(storage.values),importedBefore);

// Run the startup recovery block from app.js. Recovery must complete before
// initial library seeding, and an unrecoverable journal must stop startup.
const startupBlock=source.match(/try\{recoverAppSettingsImport\(appStorage\(\)\);\}catch\(error\)\{[\s\S]*?\n\}/)?.[0];assert.ok(startupBlock);assert.ok(source.indexOf(startupBlock)<source.indexOf('const toolLibrary=initToolLibrary'));
const recoveryStore=memory();importAppSettings(recoveryStore,serializeAppSettings(original));const recoveryBefore=Object.fromEntries(recoveryStore.values);let writes=0;
const interrupted={getItem:key=>recoveryStore.getItem(key),setItem(key,value){if(++writes>=4)throw Error('storage unavailable');recoveryStore.setItem(key,value);},removeItem(){throw Error('storage unavailable');}};
assert.throws(()=>importAppSettings(interrupted,raw),error=>error.settingsRecoveryPending);assert.ok(recoveryStore.getItem(APP_SETTINGS_TRANSACTION_KEY));let initialized=0;
const startupContext={recoverAppSettingsImport,appStorage:()=>recoveryStore,document:h.document,location:{reload(){}},initializeLibraries(){assert.deepEqual(Object.fromEntries(recoveryStore.values),recoveryBefore);initialized++;}};
assert.throws(()=>vm.runInNewContext(startupBlock+'\ninitializeLibraries();',{...startupContext,appStorage:()=>interrupted}),error=>error.settingsRecoveryPending===true);assert.equal(initialized,0,'a known partial rollback that still cannot write must block startup');
vm.runInNewContext(startupBlock+'\ninitializeLibraries();',startupContext);assert.equal(initialized,1);assert.equal(recoveryStore.getItem(APP_SETTINGS_TRANSACTION_KEY),null);
recoveryStore.setItem(APP_SETTINGS_TRANSACTION_KEY,'broken');assert.throws(()=>vm.runInNewContext(startupBlock+'\ninitializeLibraries();',startupContext),error=>error.settingsRecoveryPending===true&&/inválido/.test(error.message));assert.equal(initialized,1,'fatal recovery error prevents library migrations');
let fallbackInitializations=0;const storageWarnings=[],blockedContext={...startupContext,appStorage:()=>({getItem(){throw Error('Storage blocked');}}),console:{warn:(...args)=>storageWarnings.push(args)},initializeLibraries(){fallbackInitializations++;}};
vm.runInNewContext(startupBlock+'\ninitializeLibraries();',blockedContext);assert.equal(fallbackInitializations,1,'browser storage policy must not prevent in-memory CAM use');assert.equal(storageWarnings.length,1);assert.match(storageWarnings[0][1].message,/Storage blocked/);
blockedContext.appStorage=()=>{throw Error('Storage access denied');};vm.runInNewContext(startupBlock+'\ninitializeLibraries();',blockedContext);assert.equal(fallbackInitializations,2);assert.equal(storageWarnings.length,2);
console.log('PASS: actual app import callbacks, real library adapters, stable IDs and clean forms, project isolation, cross-tab reads without reseeding, dirty-draft guards and startup recovery ordering.');
