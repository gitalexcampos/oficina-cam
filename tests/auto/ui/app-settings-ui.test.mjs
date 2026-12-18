import assert from 'node:assert/strict';
import {initAppSettingsUI} from '../../../src/app/app-settings-ui.js';
import {captureAppSettings,serializeAppSettings} from '../../../src/app/app-settings.js';
import {defaultLibraryTools,TOOL_LIBRARY_KEY} from '../../../src/tools/tool-library.js';
import {defaultMachineProfile} from '../../../src/machines/machine-profile.js';
import {defaultPresetForTool} from '../../../src/tools/preset-library.js';
import {LANGUAGE_STORAGE_KEY,translateText} from '../../../src/i18n/i18n.js';

function memory(entries=[]){const data=new Map(entries);return {data,getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};}
function documentStub(){return {createElement(){return {nodes:new Map(),set innerHTML(html){this.html=html;for(const [tag,id] of html.matchAll(/<[^>]+id="([^"]+)"[^>]*>/g))this.nodes.set(id,{hidden:/\bhidden\b/.test(tag),disabled:false,value:'',dataset:{},textContent:'',click(){this.clicked=true;}});},get innerHTML(){return this.html;},querySelector(selector){const node=this.nodes.get(selector.slice(1));assert.ok(node,'unknown selector '+selector);return node;}};}};}
const tools=defaultLibraryTools(),data={format:'oficina-cam-settings',version:1,tools,machines:[{...defaultMachineProfile(),id:'default-machine-3axis'}],presets:[defaultPresetForTool(tools[0],'hardwood'),{...defaultPresetForTool(tools[1],'graphite'),id:'orphan',toolId:'old-tool'}],preferences:{language:'en',showStartup:false}},raw=serializeAppSettings(data),file=value=>({size:new TextEncoder().encode(value).byteLength,text:async()=>value});
const storage=memory([['current-project','project snapshot'],[LANGUAGE_STORAGE_KEY,'pt']]),before=Array.from(storage.data),callbacks=[],downloads=[];let externalBusy=false,allowImport=true;
const ui=initAppSettingsUI({storage:()=>storage,onImported:value=>callbacks.push(value),isBusy:()=>externalBusy,canImport:()=>allowImport,download:async(...args)=>{downloads.push(args);return true;},doc:documentStub()});
const node=id=>ui.element.querySelector('#app-settings-'+id);
assert.equal(node('preview').hidden,true);assert.equal(node('apply').disabled,true);assert.equal(ui.hasPendingImport(),false);
await node('import').onclick();assert.equal(node('file').clicked,true,'browser opens only the settings JSON input');
await ui.importFile(file(raw));assert.equal(node('preview').hidden,false);assert.equal(node('apply').disabled,false);assert.equal(ui.hasPendingImport(),true);
assert.match(node('counts').textContent,/3 fresa.*1 máquina.*2 preset/);assert.equal(node('unlinked').hidden,false);assert.match(node('unlinked').textContent,/1/);
assert.deepEqual(Array.from(storage.data),before,'preview never replaces storage');assert.deepEqual(callbacks,[]);
ui.cancel();assert.equal(ui.hasPendingImport(),false);assert.equal(node('preview').hidden,true);assert.deepEqual(Array.from(storage.data),before);
await ui.importFile(file(raw));await node('apply').onclick();assert.equal(ui.hasPendingImport(),false);assert.equal(node('preview').hidden,true);
assert.equal(callbacks.length,1);assert.deepEqual(callbacks[0],JSON.parse(raw));assert.equal(storage.getItem('current-project'),'project snapshot');assert.deepEqual(captureAppSettings(storage),JSON.parse(raw));assert.match(node('message').textContent,/importadas/);
await node('apply').onclick();assert.equal(callbacks.length,1,'completed import cannot be applied twice');
await node('export').onclick();assert.equal(downloads.length,1);assert.deepEqual(JSON.parse(downloads[0][0]),JSON.parse(raw));assert.equal(downloads[0][1],'oficina-cam-configuracoes.json');assert.deepEqual(downloads[0][2],{type:'application/json',kind:'tools'});

// Dirty library drafts, calculation/file work and concurrent saved edits all
// block replacement. They never apply a library tool or machine to a project.
allowImport='Salve a ferramenta primeiro.';await ui.importFile(file(raw));assert.match(node('message').textContent,/Salve a ferramenta/);assert.equal(ui.hasPendingImport(),false);assert.equal(callbacks.length,1);
allowImport=true;externalBusy=true;ui.refresh();assert.equal(node('import').disabled,true);assert.equal(node('export').disabled,true);await ui.importFile(file(raw));assert.match(node('message').textContent,/Conclua/);assert.equal(callbacks.length,1);
externalBusy=false;await ui.importFile(file(raw));externalBusy=true;await node('apply').onclick();assert.equal(callbacks.length,1);assert.equal(ui.hasPendingImport(),true);externalBusy=false;
storage.setItem(LANGUAGE_STORAGE_KEY,'es');const beforeStale=Array.from(storage.data);await node('apply').onclick();assert.match(node('message').textContent,/mudaram/);assert.deepEqual(Array.from(storage.data),beforeStale);assert.equal(callbacks.length,1);ui.cancel();
for(const value of ['{',JSON.stringify({...data,version:999}),JSON.stringify({...data,tools:[{...tools[0],diameter:0}]})]){await ui.importFile(file(value));assert.equal(ui.hasPendingImport(),false);assert.equal(node('preview').hidden,true);assert.equal(node('message').dataset.kind,'error');assert.deepEqual(Array.from(storage.data),beforeStale);}

// A second import/cancel action while File.text is pending cannot clear the
// busy guard or replace the first confirmed file.
let release;const pendingRead=ui.importFile({size:raw.length,text:()=>new Promise(resolve=>{release=resolve;})});
assert.equal(node('import').disabled,true);assert.equal(ui.hasPendingImport(),true);ui.cancel();await ui.importFile(file('{'));assert.equal(node('import').disabled,true);release(raw);await pendingRead;
assert.equal(node('preview').hidden,false);assert.equal(node('apply').disabled,false);assert.match(node('message').textContent,/validado/);ui.cancel();
await ui.importFile({size:25*1024*1024,text:()=>{throw Error('oversized file must not be read');}});assert.match(node('message').textContent,/24 MB/);assert.equal(ui.hasPendingImport(),false);
await node('file').onchange({target:{files:[file(raw)],value:'name'}});assert.equal(node('preview').hidden,false);ui.cancel();

// Persistence success must not be misreported as rollback if a later UI
// refresh fails. The imported data remains available for the next startup.
const callbackStorage=memory(),brokenUI=initAppSettingsUI({storage:callbackStorage,onImported:()=>{throw Error('view unavailable');},doc:documentStub()});
await brokenUI.importFile(file(raw));await brokenUI.element.querySelector('#app-settings-apply').onclick();assert.deepEqual(captureAppSettings(callbackStorage),JSON.parse(raw));assert.match(brokenUI.element.querySelector('#app-settings-message').textContent,/importadas, mas/);assert.equal(brokenUI.hasPendingImport(),false);
const canceled=initAppSettingsUI({storage,download:async()=>false,doc:documentStub()});await canceled.element.querySelector('#app-settings-export').onclick();assert.equal(canceled.element.querySelector('#app-settings-message').textContent,'','canceling a save dialog must not report a successful export');
const quotaStorage={getItem:()=>null,setItem:()=>{throw Error('quota');},removeItem:()=>{}};let quotaCallback=0;
const quotaUI=initAppSettingsUI({storage:quotaStorage,onImported:()=>{quotaCallback++;},doc:documentStub()});await quotaUI.importFile(file(raw));await quotaUI.element.querySelector('#app-settings-apply').onclick();assert.equal(quotaCallback,0);assert.match(quotaUI.element.querySelector('#app-settings-message').textContent,/preservadas/);assert.equal(quotaUI.hasPendingImport(),true);
assert.equal(storage.getItem(TOOL_LIBRARY_KEY)!==null,true);
assert.equal(translateText('3 fresa(s) · 1 máquina(s) · 2 preset(s).','en'),'3 tool(s) · 1 machine(s) · 2 preset(s).');
assert.equal(translateText('3 fresa(s) · 1 máquina(s) · 2 preset(s).','es'),'3 fresa(s) · 1 máquina(s) · 2 ajuste(s) predefinido(s).');
assert.equal(translateText('Configurações do aplicativo','en'),'Application settings');
assert.equal(translateText('Aplicar importação','es'),'Aplicar importación');
assert.equal(translateText('Há um backup disponível em Configurações → Recuperar cópia local.','en'),'A backup is available in Settings → Recover local copy.');
console.log('PASS: settings preview/confirmation/cancel, file export, guarded drafts, stale edits, async file reads, errors, callback isolation and project preservation.');
