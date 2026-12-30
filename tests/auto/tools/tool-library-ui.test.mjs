import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {I18N_TR} from '../../../src/i18n/i18n-tr.js';
import {I18N_PL} from '../../../src/i18n/i18n-pl.js';
import {I18N_ZH_TW} from '../../../src/i18n/i18n-zh-tw.js';
import {INTERFACE_LANGUAGES,translateText,setLanguage} from '../../../src/i18n/i18n.js';
import {I18N_DOVETAIL} from '../../../src/i18n/dovetail.js';
import {initToolLibrary,defaultLibraryTools,TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,serializeToolLibrary,readToolLibrary} from '../../../src/tools/tool-library.js';
import {syncToolPresets,readPresetLibrary,presetProposal,serializePresetLibrary,parsePresetLibrary} from '../../../src/tools/preset-library.js';

// Drive the real library event handlers with in-memory storage and a small DOM.
// Application errors must stay beside the initiating control; no panel changes
// or edits are synthesized by this harness when the application rejects a tool.
// Real file handler and rendering path. Untrusted labels must remain text in the option.
{
 const h=harness();
 const input=h.nodes.get('library-import');
 const name='<img src=x onerror="alert(1)">';
 const row={
  description:name,type:'flat end mill',unit:'millimeters',
  geometry:{DC:4,LCF:10,LB:18,SFDM:4,NOF:2,HAND:true},
  'start-values':{'*':{n:12000,v_f:1000,v_f_plunge:200}},'post-process':{number:1}
 };
 const file=new Blob([JSON.stringify({data:[row]})]);
 await input.onchange({target:{files:[file]}});
 const item=h.nodes.get('library-list').children.find(option=>option.textContent.includes(name));
 assert.ok(item);
 assert.equal(item.innerHTML??'','');
 assert.equal(h.nodes.get('library-message').dataset.kind,'success');
 assert.equal(readToolLibrary(h.storage).filter(t=>t.name===name).length,1);
}

function harness({observe=false,initialStorageFailure=false,onCommitted,onRefreshed,getOperation,getDrillKind,allowFlatDrilling,allowDovetail,allowSpecialMill}={}){
 const nodes=new Map(),listeners=new Map(),data=new Map(),applications=[],events=[],notifications=[],refreshNotifications=[];let opens=0,edits=0,applicationFailure=null,storageFailure=initialStorageFailure,writeFailure=false,observerFailure=null;
 function element(tag='div'){
  const e={tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},value:'',textContent:'',hidden:false,disabled:false,
   setAttribute(name,value){this.attributes[name]=String(value);},getAttribute(name){return this.attributes[name]??null;},
   append(...items){this.children.push(...items);},prepend(...items){this.children.unshift(...items);},replaceChildren(...items){this.children=items;},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},closest(){return section;},
   click(){if(!this.disabled)this.onclick?.();},focus(){},
   get innerHTML(){return this.html??'';},set innerHTML(html){this.html=html;for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const node=element(match[1]);node.id=match[3];for(const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g))node.setAttribute(attr[1],attr[2]);node.hidden=/\bhidden(?:\s|$)/.test(match[2]);node.disabled=/\bdisabled(?:\s|$)/.test(match[2]);node.value=node.getAttribute('value')??'';nodes.set(node.id,node);}}
  };return e;
 }
 const section=element('section');nodes.set('tool',element('select'));
 const first={id:'ball',name:'Esférica Ø4',toolNumber:1,tool:'ball',diameter:4,flute:15,reach:25,feed:800,plunge:150,rpm:12000,notes:''};
 data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([first]));data.set(TOOL_DEFAULTS_KEY,'1');
 const storage={getItem(key){if(storageFailure)throw Error('Armazenamento indisponível');return data.get(key)??null;},setItem(key,value){if(writeFailure)throw Error('Gravação indisponível');data.set(key,value);}};
 globalThis.document={createElement:element,getElementById:id=>nodes.get(id)??null};
 globalThis.window={localStorage:storage,addEventListener:(type,fn)=>listeners.set(type,fn)};
 globalThis.Option=class{constructor(text,value){this.textContent=text;this.value=value;}};
 const ui=initToolLibrary({getOperation,getDrillKind,allowFlatDrilling,allowDovetail,allowSpecialMill,getCurrent:()=>first,onEdited(){edits++;},openLibrary(){opens++;},applyTool(tool,event){if(applicationFailure)throw Error(applicationFailure);applications.push(tool);events.push(event);},onRefreshed(){refreshNotifications.push(readToolLibrary(storage));onRefreshed?.(storage);},...(observe||onCommitted?{onChanged(tools){notifications.push({tools,committed:readToolLibrary(storage)});if(observerFailure)throw Error(observerFailure);onCommitted?.(tools,storage);}}:{})});
 const choose=id=>{nodes.get('operation-library-select').value=id;nodes.get('operation-library-select').onchange();};
 return {nodes,data,storage,first,ui,section,applications,events,choose,notifications,refreshNotifications,listeners,get opens(){return opens;},get edits(){return edits;},set failure(value){applicationFailure=value;},set storageFailure(value){storageFailure=value;},set writeFailure(value){writeFailure=value;},set observerFailure(value){observerFailure=value;}};
}

{
 const h=harness(),n=h.nodes,notice=n.get('operation-library-message');
 const picker=h.section.children[0];assert.match(picker.className,/operation-library-compact/);assert.doesNotMatch(picker.innerHTML,/class="hint"|Aplicar copia/,'operation picker has no permanent explanation');assert.match(picker.innerHTML,/Escolher da biblioteca/);
 assert.equal(notice.hidden,true);assert.equal(notice.getAttribute('role'),'status');assert.equal(notice.getAttribute('aria-live'),'polite');
 assert.equal(n.get('operation-library-select').getAttribute('aria-describedby'),notice.id);
 assert.equal(n.get('operation-library-use').getAttribute('aria-describedby'),notice.id);
 h.choose('ball');h.failure='Esta operação exige fresa de topo reto.';const before=h.data.get(TOOL_LIBRARY_KEY);
 n.get('operation-library-use').click();assert.equal(h.opens,0);assert.equal(h.applications.length,0);assert.equal(h.data.get(TOOL_LIBRARY_KEY),before);
 assert.equal(notice.hidden,false);assert.equal(notice.dataset.kind,'error');assert.match(notice.textContent,/topo reto/);assert.equal(n.get('library-message').textContent,'');
 h.choose('');assert.equal(notice.hidden,true);assert.equal(notice.textContent,'');assert.equal(n.get('operation-library-use').disabled,true);
 h.choose('ball');h.failure=null;n.get('operation-library-use').click();assert.equal(notice.hidden,true);assert.equal(h.opens,0);assert.equal(h.applications[0].reach,40);
 h.applications[0].reach=30;assert.equal(readToolLibrary(h.storage)[0].reach,40,'operation receives a copy, not the stored tool');assert.equal(h.first.reach,25,'previous operation snapshot remains unchanged by the library migration');
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([]));n.get('operation-library-use').click();assert.match(notice.textContent,/não está mais na biblioteca/);assert.equal(h.opens,0);
 h.storageFailure=true;n.get('operation-library-use').click();assert.match(notice.textContent,/Armazenamento indisponível/);assert.equal(h.opens,0);
 h.ui.clearOperationMessage();assert.equal(notice.hidden,true);assert.equal(notice.textContent,'');
 n.get('operation-library-open').click();assert.equal(h.opens,1,'only the explicit management action opens the library');
}

// Starting from the library, a rejection is shown there and does not navigate.
{
 const h=harness(),n=h.nodes;n.get('library-list').value='ball';n.get('library-list').onchange();
 h.failure='Esta operação exige fresa de topo reto.';n.get('library-use').click();
 assert.equal(h.opens,0);assert.equal(h.applications.length,0);assert.equal(n.get('library-message').dataset.kind,'error');assert.match(n.get('library-message').textContent,/topo reto/);
 assert.equal(n.get('operation-library-message').hidden,true);
}

// Reach is optional when adding/editing tools, and clearing it removes an old
// value rather than reusing it silently in subsequent projects.
{
 const h=harness(),n=h.nodes;assert.equal(n.get('library-reach').value,'40');assert.equal(n.get('library-reach').getAttribute('placeholder'),'Não informado');
 n.get('library-name').value='Topo reto';n.get('library-reach').value='24';n.get('library-form').onsubmit({preventDefault(){}});
 let saved=readToolLibrary(h.storage).find(t=>t.name==='Topo reto');assert.equal(saved.reach,24);assert.equal(saved.flute,15);
 n.get('library-reach').value='';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 saved=readToolLibrary(h.storage).find(t=>t.name==='Topo reto');assert.equal(Object.hasOwn(saved,'reach'),false);
 n.get('library-reach').value='10';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 assert.equal(n.get('library-message').dataset.kind,'error');assert.match(n.get('library-message').textContent,/menor que o corte útil/);assert.equal(Object.hasOwn(readToolLibrary(h.storage).find(t=>t.name==='Topo reto'),'reach'),false);
}

// New forms use the requested defaults; an unavailable local-storage backend
// cannot prevent creation of an operation with an independent fallback cutter.
{
 const h=harness(),n=h.nodes;assert.equal(n.get('library-shankDiameter').value,'');
 for(const key of ['holderDiameter','holderLength'])assert.equal(n.has('library-'+key),false,'holder dimensions belong to the machine');
 n.get('library-name').value='Montagem medida';n.get('library-shankDiameter').value='4';
 n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 const saved=readToolLibrary(h.storage).find(t=>t.name==='Montagem medida');assert.ok(saved);assert.equal(saved.shankDiameter,4);assert.equal(saved.holderDiameter,undefined);assert.equal(saved.holderLength,undefined);
 n.get('library-list').value=saved.id;n.get('library-list').onchange();assert.equal(n.get('library-shankDiameter').value,'4');
 n.get('library-shankDiameter').value='';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});assert.equal(readToolLibrary(h.storage).find(t=>t.id===saved.id).shankDiameter,undefined);
 n.get('library-shankDiameter').value='0';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});assert.equal(n.get('library-message').dataset.kind,'error');assert.equal(readToolLibrary(h.storage).find(t=>t.id===saved.id).shankDiameter,undefined);
}

// Hidden fields in old backups remain recoverable; editing a tool never
// creates new holder settings or discards the older migration information.
{
 const h=harness(),n=h.nodes,legacy={...readToolLibrary(h.storage)[0],holderDiameter:20,holderLength:30};
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([legacy]));h.ui.refresh();n.get('library-list').value=legacy.id;n.get('library-list').onchange();
 n.get('library-name').value='Legacy holder metadata';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 const saved=readToolLibrary(h.storage).find(t=>t.id===legacy.id);assert.equal(saved.holderDiameter,20);assert.equal(saved.holderLength,30);
}
{
 const h=harness(),n=h.nodes;
 for(const [key,value] of [['feed',1800],['plunge',300],['reach',40],['rpm',15000]])assert.equal(n.get('library-'+key).value,String(value));
 n.get('library-tool').value='tapered-ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'18000');
 n.get('library-tool').value='ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'15000');
 n.get('library-rpm').value='12345';n.get('library-tool').value='tapered-ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'12345','an explicitly typed speed is not replaced');
 const beforeDefaults=readToolLibrary(h.storage);
 const ball=h.ui.getDefaultForOperation('parallel');assert.equal(ball.id,'ball');assert.equal(ball.tool,'ball');assert.equal(ball.diameter,4);assert.equal(ball.flute,15);assert.equal(ball.feed,1800);assert.equal(ball.rpm,15000);assert.equal(h.ui.getDefaultForOperation('drill').diameter,5);assert.deepEqual(readToolLibrary(h.storage),beforeDefaults,'default selection does not recreate deleted library tools');
 h.storageFailure=true;assert.deepEqual(h.ui.getDefaultForOperation('parallel'),ball);
}

// The editable edge count survives saving, reopening, copying and applying.
// Invalid input is rejected in-place without changing an existing record.
{
 const h=harness(),n=h.nodes,count=n.get('library-flutes');
 assert.equal(count.value,'2');assert.equal(count.getAttribute('min'),'1');assert.equal(count.getAttribute('max'),'12');assert.equal(count.getAttribute('step'),'1');
 assert.equal(count.getAttribute('aria-describedby'),'library-flutes-hint');
 n.get('library-list').value='ball';n.get('library-list').onchange();assert.equal(count.value,'2','legacy record has a two-edge default');
 count.value='3';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 assert.equal(readToolLibrary(h.storage)[0].flutes,3);
 h.choose('ball');n.get('operation-library-use').click();assert.equal(h.applications.at(-1).flutes,3);
 h.applications.at(-1).flutes=4;assert.equal(readToolLibrary(h.storage)[0].flutes,3,'applied tool is a separate copy');
 count.value='1.5';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 assert.equal(n.get('library-message').dataset.kind,'error');assert.match(n.get('library-message').textContent,/Número de cortes/);assert.equal(readToolLibrary(h.storage)[0].flutes,3);
 n.get('library-list').value='ball';n.get('library-list').onchange();assert.equal(count.value,'3');
 n.get('library-new').click();assert.equal(count.value,'2');
 h.first.flutes=4;n.get('library-from-operation').click();assert.equal(count.value,'4');
 delete h.first.flutes;n.get('library-from-operation').click();assert.equal(count.value,'2');
}

// Preset observers receive the committed library, including stable IDs. UI
// previews, validation failures and failed writes never announce a change.
{
 const h=harness({observe:true}),n=h.nodes;assert.equal(h.notifications.length,1,'initial successful migration/read notifies once');
 assert.deepEqual(h.notifications[0].tools,h.notifications[0].committed);assert.equal(h.notifications[0].tools[0].id,'ball');
 h.notifications[0].tools[0].feed=1;assert.equal(readToolLibrary(h.storage)[0].feed,1800,'observer receives a detached snapshot');
 h.choose('ball');n.get('operation-library-use').click();assert.equal(h.applications.at(-1).id,'ball','applying a tool retains its library link');assert.equal(h.notifications.length,1,'applying does not alter the library');
 n.get('library-name').value='Ferramenta vinculada';n.get('library-form').onsubmit({preventDefault(){}});assert.equal(h.notifications.length,2);
 const saved=h.notifications.at(-1).tools.find(tool=>tool.name==='Ferramenta vinculada');assert.ok(saved.id);assert.deepEqual(h.notifications.at(-1).tools.toSorted((a,b)=>a.toolNumber-b.toolNumber),h.notifications.at(-1).committed.toSorted((a,b)=>a.toolNumber-b.toolNumber));
 n.get('library-flutes').value='0';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});assert.equal(h.notifications.length,2);
 n.get('library-flutes').value='2';h.writeFailure=true;const before=h.data.get(TOOL_LIBRARY_KEY);n.get('library-form').onsubmit({preventDefault(){}});assert.equal(h.notifications.length,2);assert.equal(h.data.get(TOOL_LIBRARY_KEY),before);h.writeFailure=false;
 n.get('library-list').value=saved.id;n.get('library-list').onchange();n.get('library-delete').click();n.get('library-delete-no').click();assert.equal(h.notifications.length,2);
 n.get('library-delete').click();n.get('library-delete-yes').click();assert.equal(h.notifications.length,3);assert.equal(h.notifications.at(-1).tools.some(tool=>tool.id===saved.id),false);assert.deepEqual(h.notifications.at(-1).tools.toSorted((a,b)=>a.toolNumber-b.toolNumber),h.notifications.at(-1).committed.toSorted((a,b)=>a.toolNumber-b.toolNumber));
 const incoming={...h.first,id:'imported-88',toolNumber:88,name:'Importada'};const importFile=raw=>({target:{files:[{size:raw.length,text:async()=>raw}],value:'file.json'}});
 await n.get('library-import').onchange(importFile(serializeToolLibrary([incoming])));assert.equal(h.notifications.length,4);assert.ok(h.notifications.at(-1).tools.some(tool=>tool.id==='imported-88'));assert.deepEqual(h.notifications.at(-1).tools.toSorted((a,b)=>a.toolNumber-b.toolNumber),h.notifications.at(-1).committed.toSorted((a,b)=>a.toolNumber-b.toolNumber));
 await n.get('library-import').onchange(importFile(serializeToolLibrary([{...incoming,name:'Conflito'}])));assert.equal(h.notifications.length,4,'conflicting import never announces an update');
 const external=readToolLibrary(h.storage).map(tool=>tool.id==='ball'?{...tool,flutes:3}:tool);h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary(external));h.listeners.get('storage')({key:TOOL_LIBRARY_KEY});assert.equal(h.notifications.length,4,'external reads are not local mutations and must not reseed presets');assert.equal(h.refreshNotifications.length,1);assert.equal(h.refreshNotifications[0].find(tool=>tool.id==='ball').flutes,3);
 h.storageFailure=true;h.listeners.get('storage')({key:TOOL_LIBRARY_KEY});assert.equal(h.notifications.length,4,'failed external reads do not propagate stale data');assert.equal(h.refreshNotifications.length,1);
}
{
 const h=harness({observe:true,initialStorageFailure:true});assert.equal(h.notifications.length,0,'an unreadable initial library is not reported as an empty committed library');
}
{
 const h=harness({observe:true}),n=h.nodes;assert.equal(h.edits,0,'loading the default library is not a user edit');
 h.observerFailure='Falha ao sincronizar';n.get('library-name').value='Já gravada';n.get('library-form').onsubmit({preventDefault(){}});assert.equal(h.edits,1);
 assert.ok(readToolLibrary(h.storage).some(tool=>tool.name==='Já gravada'),'a downstream preset failure does not undo a committed tool');assert.equal(h.notifications.length,2);
 assert.match(n.get('library-message').textContent,/Biblioteca atualizada.*presets.*Falha ao sincronizar/);assert.doesNotMatch(n.get('library-message').textContent,/cadastros existentes foram preservados/);
}
// Exercise the callback actually wired by app.js. Refresh stubs deliberately
// do not synchronize presets, so a missing immediate-save hook cannot pass.
{
 const source=fs.readFileSync('src/app/app.js','utf8'),body=source.match(/const toolLibrary=initToolLibrary\(\{[\s\S]*?onChanged:tools=>\{([\s\S]*?)\},\s*\r?\n\s*onRefreshed:/)?.[1];
 assert.ok(body,'application must wire committed tool changes to preset synchronization');
 let managerRefreshes=0,operationRefreshes=0;
 const context={toolReachUI:null,window:{localStorage:null},syncToolPresets,presetLibraryUI:{refresh(){managerRefreshes++;}},materialPresetsUI:{refresh(){operationRefreshes++;}}};
 context.appStorage=()=>context.window.localStorage;
 const callback=vm.runInNewContext('(tools=>{'+body+'})',context);
 const h=harness({onCommitted(tools,storage){context.window.localStorage=storage;callback(tools);}}),n=h.nodes;
 const initialPresets=readPresetLibrary(h.storage);
 const inchPresets=initialPresets.filter(record=>record.toolId.startsWith('default-inch-'));
 assert.equal(initialPresets.length-inchPresets.length,71);
 assert.equal(inchPresets.length,7*5);
 assert.equal(new Set(inchPresets.map(record=>record.toolId)).size,7);
 const taps=initialPresets.filter(record=>record.referenceCutter.tool==='tap');
 assert.equal(taps.length,12);
 assert.ok(taps.every(record=>record.needsReview&&record.operations.tap.rpm===null));
 const chamfers=initialPresets.filter(record=>record.operations.chamfer);
 assert.equal(chamfers.length,20);assert.ok(chamfers.every(record=>record.needsReview));
 const threading=initialPresets.filter(record=>record.referenceCutter.tool==='threadMill');
 assert.equal(threading.length,10);assert.ok(threading.every(record=>record.needsReview));
 assert.equal(initialPresets.filter(record=>record.referenceCutter.tool==='drill'&&!record.needsReview).length,24);assert.equal(managerRefreshes,1);assert.equal(operationRefreshes,1);
 n.get('library-name').value='Nova ferramenta com presets';n.get('library-form').onsubmit({preventDefault(){}});
 const created=readToolLibrary(h.storage).find(tool=>tool.name==='Nova ferramenta com presets');assert.ok(created);
 let linked=readPresetLibrary(h.storage).filter(record=>record.toolId===created.id);
 assert.equal(linked.length,5,'saving a cutter creates its five recipes before opening the preset manager');
 assert.deepEqual(new Set(linked.map(record=>record.material)),new Set(['softwood','plywood','hardwood','aluminum','graphite']));
 assert.ok(linked.every(record=>record.depthPercent===150&&record.stepPercent===25));
 assert.equal(managerRefreshes,2);assert.equal(operationRefreshes,2);assert.equal(h.applications.length,0);
 const before=linked.map(record=>[record.id,record.feed,record.rpm,record.plunge]);
 n.get('library-diameter').value='5';n.get('library-form').oninput();n.get('library-form').onsubmit({preventDefault(){}});
 linked=readPresetLibrary(h.storage).filter(record=>record.toolId===created.id);
 assert.ok(linked.every(record=>record.needsReview));assert.deepEqual(linked.map(record=>[record.id,record.feed,record.rpm,record.plunge]),before,'editing cutter geometry flags recipes without replacing their saved rates');
 assert.equal(h.applications.length,0);
}
// The editable chip-load field is derived from each opened tool and participates
// in explicit form edits only. It is not a second persisted source of truth.
{
 const h=harness(),n=h.nodes,form=n.get('library-form'),tooth=n.get('library-feedPerTooth');
 const input=(key,value)=>{const node=n.get('library-'+key);node.value=value;form.oninput({target:node});};
 assert.equal(tooth.value,'0.06');assert.equal(tooth.getAttribute('step'),'any');
 n.get('library-list').value='ball';n.get('library-list').onchange();assert.equal(tooth.value,'0.06');
 const libraryBefore=h.data.get(TOOL_LIBRARY_KEY),sourceBefore=structuredClone(h.first);
 input('feedPerTooth','0.05');assert.equal(n.get('library-feed').value,'1500');assert.equal(n.get('library-rpm').value,'15000');assert.equal(n.get('library-flutes').value,'2');
 input('rpm','20000');assert.equal(n.get('library-feed').value,'2000');assert.equal(tooth.value,'0.05');
 input('flutes','3');assert.equal(n.get('library-feed').value,'3000');assert.equal(tooth.value,'0.05');
 input('feed','2400');assert.equal(tooth.value,'0.04');assert.equal(n.get('library-rpm').value,'20000');assert.equal(n.get('library-flutes').value,'3');
 input('plunge','222');assert.equal(tooth.value,'0.04');assert.equal(n.get('library-feed').value,'2400');
 assert.equal(n.get('library-use').disabled,true);assert.equal(h.data.get(TOOL_LIBRARY_KEY),libraryBefore);assert.deepEqual(h.first,sourceBefore);assert.equal(h.applications.length,0);
 form.onsubmit({preventDefault(){}});const saved=readToolLibrary(h.storage)[0];
 assert.deepEqual([saved.feed,saved.rpm,saved.flutes,saved.plunge],[2400,20000,3,222]);assert.equal(Object.hasOwn(saved,'feedPerTooth'),false);assert.equal(Object.hasOwn(saved,'tooth'),false);assert.equal(tooth.value,'0.04');
 assert.doesNotMatch(h.data.get(TOOL_LIBRARY_KEY),/feedPerTooth|"tooth"/);assert.deepEqual(h.first,sourceBefore);
 n.get('library-new').click();assert.equal(tooth.value,'0.06');n.get('library-list').value='ball';n.get('library-list').onchange();assert.equal(tooth.value,'0.04','reopening derives the saved relation');
 n.get('library-use').click();assert.equal(h.applications.at(-1).feed,2400);assert.equal(h.applications.at(-1).flutes,3);assert.equal(Object.hasOwn(h.applications.at(-1),'feedPerTooth'),false);
 const committed=h.data.get(TOOL_LIBRARY_KEY);input('feedPerTooth','0');assert.equal(tooth.value,'0');assert.equal(n.get('library-feed').value,'');form.onsubmit({preventDefault(){}});assert.equal(h.data.get(TOOL_LIBRARY_KEY),committed,'invalid tooth input cannot save stale feed');
 input('feedPerTooth','0.045');assert.equal(n.get('library-feed').value,'2700');input('rpm','');assert.equal(n.get('library-feed').value,'');assert.equal(tooth.value,'0.045');input('rpm','18000');assert.equal(n.get('library-feed').value,'2430');
 input('flutes','1.5');assert.equal(n.get('library-feed').value,'');assert.equal(n.get('library-flutes').value,'1.5');input('flutes','2');assert.equal(n.get('library-feed').value,'1620');assert.equal(tooth.value,'0.045');
 n.get('library-from-operation').click();assert.ok(Math.abs(Number(tooth.value)-800/(12000*2))<1e-13);assert.equal(n.get('library-feed').value,'800','copying an operation never recalculates its saved feed');assert.equal(h.data.get(TOOL_LIBRARY_KEY),committed);
}
console.log('Tool library UI: inline failures, isolated copies, edge/reach editing, stable IDs and committed-only preset change notifications OK.');
console.log('PASS: library tooth-feed editing, coupled RPM/edge changes, invalid-input recovery and unchanged snapshot/backup persistence.');

// Real library events couple Vc to RPM/feed, while geometry edits leave the
// existing spindle/feed settings unchanged and only update the reference.
{
 const h=harness(),n=h.nodes,form=n.get('library-form'),vc=n.get('library-cuttingSpeed'),tooth=n.get('library-feedPerTooth');
 const input=(key,value)=>{const node=n.get('library-'+key);node.value=value;form.oninput({target:node});};
 const approx=(actual,expected)=>assert.ok(Math.abs(Number(actual)-expected)<=Math.max(1,Math.abs(expected))*1e-11);
 approx(vc.value,60*Math.PI);assert.equal(vc.getAttribute('step'),'any');
 n.get('library-list').value='ball';n.get('library-list').onchange();const before=h.data.get(TOOL_LIBRARY_KEY);
 input('cuttingSpeed',String(72*Math.PI));assert.equal(n.get('library-rpm').value,'18000');assert.equal(n.get('library-feed').value,'2160');assert.equal(tooth.value,'0.06');assert.equal(vc.value,String(72*Math.PI));
 input('diameter','8');assert.equal(n.get('library-rpm').value,'18000');assert.equal(n.get('library-feed').value,'2160');approx(vc.value,144*Math.PI);
 input('rpm','15000');assert.equal(n.get('library-feed').value,'1800');approx(vc.value,120*Math.PI);
 assert.equal(h.data.get(TOOL_LIBRARY_KEY),before);assert.equal(h.applications.length,0);assert.equal(n.get('library-use').disabled,true);
 form.onsubmit({preventDefault(){}});const saved=readToolLibrary(h.storage)[0];assert.equal(saved.diameter,8);assert.equal(saved.rpm,15000);assert.equal(saved.feed,1800);
 assert.doesNotMatch(h.data.get(TOOL_LIBRARY_KEY),/cuttingSpeed|"vc"|feedPerTooth/);
 n.get('library-new').click();approx(vc.value,60*Math.PI);n.get('library-list').value='ball';n.get('library-list').onchange();approx(vc.value,120*Math.PI);assert.equal(tooth.value,'0.06');
 const committed=h.data.get(TOOL_LIBRARY_KEY);input('cuttingSpeed','0');assert.equal(vc.value,'0');assert.equal(n.get('library-rpm').value,'');assert.equal(n.get('library-feed').value,'');assert.equal(tooth.value,'0.06');
 form.onsubmit({preventDefault(){}});assert.equal(h.data.get(TOOL_LIBRARY_KEY),committed,'invalid Vc cannot save the preceding RPM/feed');
 input('cuttingSpeed',String(144*Math.PI));assert.equal(n.get('library-rpm').value,'18000');assert.equal(n.get('library-feed').value,'2160');
 input('diameter','');assert.equal(vc.value,'');assert.equal(n.get('library-rpm').value,'18000');input('diameter','4');approx(vc.value,72*Math.PI);
 input('rpm','');assert.equal(vc.value,'');assert.equal(n.get('library-feed').value,'');input('rpm','15000');approx(vc.value,60*Math.PI);assert.equal(n.get('library-feed').value,'1800');
 n.get('library-from-operation').click();assert.equal(n.get('library-rpm').value,'12000');assert.equal(n.get('library-feed').value,'800');approx(vc.value,48*Math.PI);assert.equal(h.data.get(TOOL_LIBRARY_KEY),committed);
 h.first.tool='tapered-ball';h.first.diameter=1;h.first.taperAngle=4.18;h.first.flute=20;n.get('library-from-operation').click();approx(vc.value,12*Math.PI,'tapered tool uses its configured tip diameter');
}
console.log('PASS: library Vc editing, inverse RPM/feed updates, diameter reference, invalid-input recovery and derived-only persistence.');

{
 let operation='trace',xyz=true;
 const h=harness({getOperation:()=>operation,allowDovetail:()=>xyz,onCommitted:syncToolPresetsForTest});
 function syncToolPresetsForTest(tools,storage){syncToolPresets(storage,tools);}
 const n=h.nodes,input=key=>n.get('library-'+key),canvas=input('v-profile'),form=input('form'),lines=[];
 canvas.getContext=()=>({clearRect(){lines.length=0;},beginPath(){},lineTo(x,y){lines.push([x,y]);},closePath(){},stroke(){},fill(){}});
 for(const key of ['diameter','flute','dovetailAngle','neckDiameter','neckLength','shankDiameter','reach']){
  Object.defineProperty(input(key),'valueAsNumber',{get(){return this.value===''?NaN:Number(this.value);}});
 }
 input('tool').value='dovetail';input('tool').onchange();
 for(const key of ['reach','shankDiameter','neckDiameter','neckLength','dovetailAngle'])assert.equal(input(key).required,true);
 for(const key of ['feed','plunge','rpm','diameter'])assert.equal(input(key).value,'','no inherited setup for '+key);
 const cutter={name:'Test dovetail',toolNumber:75,diameter:12,flute:6,dovetailAngle:14,neckDiameter:6,neckLength:0,shankDiameter:8,reach:25,flutes:2,rpm:13000,feed:500,plunge:120};
 for(const [key,value] of Object.entries(cutter))if(key!=='rpm')input(key).value=String(value);
 form.oninput({target:input('feed')});
 input('rpm').value=String(cutter.rpm);form.oninput({target:input('rpm')});
 assert.equal(input('feed').value,String(cutter.feed));assert.ok(Number(input('feedPerTooth').value)>0);
 form.oninput();
 assert.equal(canvas.hidden,false);assert.ok(lines.length>=8);
 assert.ok(lines[0][0]<lines[1][0],'shank end of the cutting head is narrower than the tip');
 form.onsubmit({preventDefault(){}});
 assert.equal(input('message').dataset.kind,'success');
 const saved=readToolLibrary(h.storage).find(t=>t.name===cutter.name);
 assert.equal(saved.tool,'dovetail');
 for(const key of Object.keys(cutter))assert.equal(saved[key],cutter[key]);
 assert.equal(readPresetLibrary(h.storage).some(record=>record.toolId===saved.id),false);
 const listed=()=>{h.ui.refreshPicker();return n.get('operation-library-select').children.some(o=>o.value===saved.id);};
 assert.ok(listed());h.choose(saved.id);n.get('operation-library-use').click();
 assert.deepEqual(h.applications[0],saved);
 xyz=false;assert.equal(listed(),false,'rotary trace');
 operation='profile2d';assert.equal(listed(),false,'rotary 2D Contour');
 xyz=true;assert.ok(listed(),'3-axis 2D Contour lines');
 for(operation of ['vcarve','parallel','drill','face','scallop','contours2d','adaptive2d'])assert.equal(listed(),false,operation);
 input('neckDiameter').value='11';form.oninput();form.onsubmit({preventDefault(){}});
 assert.equal(input('message').dataset.kind,'error');
 assert.deepEqual(readToolLibrary(h.storage).find(t=>t.id===saved.id),saved);
 input('new').click();assert.equal(input('neckLength').disabled,true);
 assert.equal(input('reach').required,false);
}
console.log('PASS: dovetail profile, explicit measurements, saved geometry, Trace and 2D Contour picker and preset exclusion.');

for(const type of ['t-slot','keyhole']){
 let operation='trace',xyz=true;
 const h=harness({getOperation:()=>operation,allowDovetail:()=>xyz});
 const input=key=>h.nodes.get('library-'+key),form=input('form'),lines=[];
 input('v-profile').getContext=()=>({clearRect(){lines.length=0;},beginPath(){},lineTo(x,y){lines.push([x,y]);},closePath(){},stroke(){},fill(){}});
 for(const key of ['diameter','flute','dovetailAngle','neckDiameter','neckLength','shankDiameter','reach']){
  Object.defineProperty(input(key),'valueAsNumber',{get(){return this.value===''?NaN:Number(this.value);}});
 }
 input('tool').value=type;input('tool').onchange();
 for(const key of ['diameter','flute','reach','shankDiameter','neckDiameter','neckLength','rpm','feed','plunge','flutes'])assert.equal(input(key).value,'');
 assert.ok(input('dovetailAngle').disabled);
 assert.equal(input('neckCutting').checked,false);assert.equal(input('keyholePlunge').disabled,true);
 assert.equal(input('keyholePlunge-field').hidden,type!=='keyhole');
 const fields={name:'Test '+type,toolNumber:85,diameter:12,flute:3,neckDiameter:4,neckLength:7,shankDiameter:8,reach:20,flutes:2,rpm:9000,feed:500,plunge:100};
 for(const [key,value] of Object.entries(fields))input(key).value=String(value);
 input('neckCutting').checked=true;form.oninput();
 assert.equal(input('keyholePlunge').disabled,type!=='keyhole');
 if(type==='keyhole')input('keyholePlunge').checked=true;
 assert.equal(lines.length,12);assert.equal(lines[0][0],lines[1][0]);assert.ok(lines[1][0]<lines[2][0]);
 form.onsubmit({preventDefault(){}});
 const saved=readToolLibrary(h.storage).find(t=>t.tool===type&&t.name===fields.name);
 assert.equal(saved.neckCutting,true);assert.equal(saved.keyholePlunge,type==='keyhole'?true:undefined);
 const listed=()=>{h.ui.refreshPicker();return h.nodes.get('operation-library-select').children.some(o=>o.value===saved.id);};
 assert.ok(listed());h.choose(saved.id);h.nodes.get('operation-library-use').click();assert.deepEqual(h.applications[0],saved);
 operation='profile2d';assert.ok(listed());xyz=false;assert.equal(listed(),false);
 xyz=true;for(operation of ['drill','parallel','vcarve','contours2d','face','scallop','adaptive2d'])assert.equal(listed(),false);
 input('new').click();assert.equal(input('neckCutting').checked,false);assert.equal(input('keyholePlunge').checked,false);
 input('list').value=saved.id;input('list').onchange();
 assert.equal(input('neckCutting').checked,true);assert.equal(input('keyholePlunge').checked,type==='keyhole');
 input('neckCutting').checked=false;form.oninput();
 assert.equal(input('keyholePlunge').checked,false);assert.equal(input('keyholePlunge').disabled,true);
 input('tool').value=type==='keyhole'?'t-slot':'keyhole';input('tool').onchange();
 assert.equal(input('neckDiameter').value,'');assert.equal(input('flute').value,'');
}
console.log('PASS: T-slot and Keyhole shape, cutting permissions, operation filtering and library edits.');

for(const [pt,translations] of Object.entries(I18N_DOVETAIL)){
 for(const lang of INTERFACE_LANGUAGES){
  const expected=lang==='pt'?pt:lang==='tr'?I18N_TR[pt]:lang==='pl'?I18N_PL[pt]:lang==='zh-TW'?I18N_ZH_TW[pt]:translations[lang];
  assert.ok(expected?.trim(),lang+' missing for '+pt);
  assert.equal(translateText(pt,lang),expected);
  assert.ok(translateText('Não foi possível calcular: '+pt,lang).endsWith(expected));
 }
}
console.log('PASS: dovetail labels and diagnostics in all interface languages.');

for(const [kind,geometry,readout] of [
 ['bull',{cornerRadius:1},'10.000'],
 ['roundover',{cornerRadius:3},'6.000'],
 ['barrel',{cornerRadius:2,barrelRadius:30,tipDiameter:4},'12.392'],
 ['tapered-flat',{taperAngle:45},'18.000'],
 ['face-mill',{leadAngle:45,bodyDiameter:14,bodyLength:7},'18.000'],
]){
 let operation='face',allowed=true;
 const h=harness({getOperation:()=>operation,allowSpecialMill:()=>allowed});
 const input=key=>h.nodes.get('library-'+key),form=input('form'),lines=[];
 input('v-profile').getContext=()=>({clearRect(){lines.length=0;},beginPath(){},lineTo(x,y){lines.push([x,y]);},closePath(){},stroke(){},fill(){}});
 input('tool').value=kind;input('tool').onchange();
 for(const key of ['diameter','flute','feed','rpm','flutes',...Object.keys(geometry)])
  assert.equal(input(key).value,'','no inherited geometry or feeds for '+kind);
 for(const key of ['cornerRadius','barrelRadius','tipDiameter','taperAngle','bodyDiameter','bodyLength','leadAngle']){
  const shown=Object.hasOwn(geometry,key);
  assert.equal(input(key).required,shown);assert.equal(input(key).disabled,!shown);
 }
 for(const key of ['reach','shankDiameter'])assert.equal(input(key).required,kind==='face-mill');
 const fields={name:'Test '+kind,toolNumber:78,diameter:12,flute:kind==='barrel'?18:3,shankDiameter:8,reach:20,...geometry,flutes:3,feed:450,plunge:100,rpm:9000};
 for(const [key,value] of Object.entries(fields)){
  input(key).value=String(value);
  form.oninput({target:input(key)});
 }
 assert.equal(input('v-profile').hidden,false);
 assert.equal(input('special-readout').hidden,false);
 assert.equal(input('special-value').textContent,readout);
 assert.ok(lines.length>=8&&lines.flat().every(Number.isFinite));
 assert.equal(Number(input('feedPerTooth').value).toFixed(3),'0.017');
 form.onsubmit({preventDefault(){}});
 assert.equal(input('message').dataset.kind,'success',input('message').textContent);
 const sameKind=readToolLibrary(h.storage).filter(t=>t.tool===kind);
 assert.equal(sameKind.length,2,'the manual tool coexists with its reference');
 const saved=sameKind.find(t=>t.toolNumber===fields.toolNumber);
 for(const [key,value] of Object.entries(fields))assert.equal(saved[key],value);
 const listed=()=>{h.ui.refreshPicker();return h.nodes.get('operation-library-select').children.some(o=>o.value===saved.id);};
 if(kind==='barrel'){
  assert.equal(input('barrel-hint').hidden,false);
  assert.equal(input('tip-label').textContent,'Diâmetro plano da ponta · mm');
  assert.equal(input('special-diameter-label').textContent,'Altura do diâmetro máximo · mm');
  for(const op of ['profile2d','trace','face','contours2d','adaptive3d','scallop']){operation=op;assert.equal(listed(),false);}
  for(const op of ['parallel','zContour']){operation=op;assert.ok(listed());}
 }
 if(kind==='roundover'){
  assert.equal(input('roundover-hint').hidden,false);
  assert.equal(input('cornerRadius-label').textContent,'Raio de arredondamento · mm');
  assert.equal(input('special-diameter-label').textContent,'Diâmetro da ponta · mm');
  assert.equal(listed(),false);
  for(const op of ['profile2d','trace']){operation=op;assert.ok(listed());}
 }
 assert.ok(listed());h.choose(saved.id);h.nodes.get('operation-library-use').click();assert.deepEqual(h.applications,[saved]);
 allowed=false;assert.equal(listed(),false);
 input('use').click();assert.equal(input('message').dataset.kind,'error');assert.deepEqual(h.applications,[saved]);
 allowed=true;operation='adaptive2d';assert.equal(listed(),false);
 operation='parallel';assert.equal(listed(),kind!=='face-mill'&&kind!=='roundover');
 input('new').click();
 assert.ok(input('special-readout').hidden&&input('v-profile').hidden);
 input('list').value=saved.id;input('list').onchange();
 for(const [key,value] of Object.entries(geometry))assert.equal(input(key).value,String(value));
 assert.equal(input('special-value').textContent,readout);
 input('list').value=sameKind.find(t=>t.id!==saved.id).id;input('list').onchange();
 assert.equal(input('special-readout').hidden,false);
 assert.equal(input('taper-summary').hidden,false);
 assert.match(input('taper-summary').textContent,/simulação/);
}
console.log('PASS: special milling profiles, manual registration, dimensions, preview, filtered picker and setup restrictions.');

{
 let operation='thread';
 const h=harness({getOperation:()=>operation});
 const input=key=>h.nodes.get('library-'+key),form=input('form'),lines=[];
 input('v-profile').getContext=()=>({clearRect(){lines.length=0;},beginPath(){},lineTo(x,y){lines.push([x,y]);},closePath(){},fill(){},stroke(){}});
 for(const key of ['diameter','flute','threadAngle','threadTeeth','threadPitchMin','threadPitchMax','neckDiameter','neckLength','shankDiameter','reach']){
  Object.defineProperty(input(key),'valueAsNumber',{get(){return this.value===''?NaN:Number(this.value);}});
 }
 input('tool').value='threadMill';input('tool').onchange();
 for(const key of ['threadAngle','threadTeeth','threadPitchMin','threadPitchMax','neckDiameter','neckLength','shankDiameter','reach']){
  assert.equal(input(key).disabled,false);
  assert.equal(input(key).required,true);
  assert.ok(Number(input(key).value)>0);
 }
 assert.ok(lines.length>=10&&lines.flat().every(Number.isFinite));
 input('name').value='M8 TEST';input('toolNumber').value='42';input('threadTeeth').value='3';
 form.oninput({target:input('threadTeeth')});
 form.onsubmit({preventDefault(){}});
 assert.equal(readToolLibrary(h.storage).filter(t=>t.tool==='threadMill').length,2);
 assert.ok(!readToolLibrary(h.storage).some(t=>t.toolNumber===42));
 input('threadPitchMin').value='1.25';input('flute').value='3.7';
 form.oninput({target:input('flute')});form.onsubmit({preventDefault(){}});
 const tool=readToolLibrary(h.storage).find(t=>t.tool==='threadMill'&&t.toolNumber===42);
 assert.equal(tool.threadTeeth,3);
 const listed=()=>{h.ui.refreshPicker();return h.nodes.get('operation-library-select').children.some(o=>o.value===tool.id);};
 assert.ok(listed());h.choose(tool.id);h.nodes.get('operation-library-use').click();
 assert.deepEqual(h.applications[0],tool);
 for(operation of ['bore','trace','profile2d','drill','face','parallel','scallop'])assert.equal(listed(),false);
 input('new').click();assert.equal(input('threadTeeth').disabled,true);
 input('list').value=tool.id;input('list').onchange();
 assert.equal(input('threadTeeth').value,'3');
}
console.log('PASS: thread mill preview, invalid pitch, persistence and dedicated operation picker.');
{
 let mounted=true,operation='chamfer';
 const h=harness({getOperation:()=>operation,allowSpecialMill:()=>mounted});
 const picker=h.nodes.get('operation-library-select'),use=h.nodes.get('operation-library-use');
 function visible(){
  h.ui.refreshPicker();return readToolLibrary(h.storage).filter(tool=>picker.children.some(o=>o.value===tool.id));
 }
 const vbits=visible().filter(t=>t.tool==='vbit');
 assert.equal(vbits.length,3);
 assert.deepEqual(visible().map(t=>t.tool),['vbit','vbit','vbit','tapered-flat']);
 const tapered=visible().at(-1);
 h.choose(tapered.id);use.click();assert.deepEqual(h.applications[0],tapered);
 mounted=false;assert.deepEqual(visible(),vbits);
 h.choose(vbits[2].id);use.click();assert.deepEqual(h.applications[1],vbits[2]);
 operation='thread';assert.ok(visible().every(t=>t.tool==='threadMill'));
}
console.log('PASS: chamfer library selection, V-bits, mounted tapered flat and operation isolation.');

{
 let allow=false;
 const h=harness({getOperation:()=> 'drill',allowFlatDrilling:()=>allow});
 const mill={...defaultLibraryTools()[0],id:'corn-teeth',name:'Corn teeth',toolNumber:88,feed:1070,plunge:85};
 const drill=h.ui.getDefaultForOperation('drill');
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([mill,h.first,drill]));
 const options=()=>h.nodes.get('operation-library-select').children.map(o=>o.value).filter(Boolean);
 h.ui.refresh();assert.deepEqual(options(),[drill.id]);
 allow=true;h.ui.refreshPicker();assert.deepEqual(options(),[drill.id,mill.id]);
 assert.equal(h.ui.getDefaultForOperation('drill').tool,'drill');
 h.choose(mill.id);h.nodes.get('operation-library-use').click();
 assert.equal(h.applications.length,1);assert.equal(h.applications[0].toolNumber,88);
 allow=false;h.nodes.get('operation-library-use').click();
 assert.equal(h.applications.length,1,'a stale choice cannot apply after the cycle or setup changes');
 assert.equal(h.nodes.get('operation-library-message').dataset.kind,'error');
 h.ui.refreshPicker();assert.equal(h.nodes.get('operation-library-select').value,'');
 assert.equal(h.nodes.get('operation-library-use').disabled,true);
 assert.equal(readToolLibrary(h.storage).find(t=>t.id===mill.id).feed,1070);
 Object.assign(h.first,mill,{feed:85});
 h.nodes.get('library-from-operation').click();
 assert.equal(h.nodes.get('library-plunge').value,'85');
 assert.equal(h.nodes.get('library-feed').value,'','copying a drilling snapshot must not invent a lateral feed');
 delete h.first.plunge;h.nodes.get('library-from-operation').click();
 assert.equal(h.nodes.get('library-plunge').value,'','a missing axial rate must not inherit an example');
}

{
 let operation='drill',allowed=true;
 const h=harness({getOperation:()=>operation,allowFlatDrilling:()=>allowed}),n=h.nodes;
 const flat={...defaultLibraryTools()[0],id:'manual-flat',toolNumber:88,feed:1200,plunge:70};
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([flat]));
 const tool=n.get('tool'),pick=n.get('operation-plunge-note'),manager=n.get('library-plunge-note');
 const manual={dataset:{},hidden:true},mode={value:'multiple'};
 n.set('tool-plunge-note',manual);n.set('profilePassMode',mode);
 tool.value='drill';h.ui.refresh();
 assert.ok(pick.hidden&&manager.hidden&&manual.hidden);
 h.choose(flat.id);
 assert.equal(pick.hidden,false);assert.match(pick.textContent,/operador.*corte ao centro.*mergulho axial.*fixar a peça.*avanço de furação/);
 assert.ok(manual.hidden&&manager.hidden);
 assert.match(n.get('operation-library-use').getAttribute('aria-describedby'),/operation-plunge-note/);
 n.get('library-list').value=flat.id;n.get('library-list').onchange();
 assert.equal(manager.hidden,false);assert.equal(manager.textContent,pick.textContent);
 h.ui.refreshPicker();assert.deepEqual(h.applications,[],'browsing either list or refreshing is never a choice');
 for(const id of ['operation-library-use','library-use']){
  const button=n.get(id);
  for(const isTrusted of [false,true]){
   const event={type:'click',isTrusted,currentTarget:button};
   button.onclick(event);
   assert.equal(h.events.at(-1),event,'preserve the real event including untrusted status for the host');
   assert.equal(h.applications.at(-1).plunge,70);assert.equal(h.applications.at(-1).feed,1200);
   assert.equal(Object.hasOwn(h.applications.at(-1),'isTrusted'),false);
  }
 }
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([{...flat,plunge:210}]));
 for(const id of ['operation-library-use','library-use'])n.get(id).onclick({type:'click',isTrusted:true});
 assert.match(n.get('operation-library-message').textContent,/cadastro mudou/);
 assert.match(n.get('library-message').textContent,/cadastro mudou/);
 assert.equal(h.applications.length,4,'a tool changed since display cannot be chosen by ID alone');
 tool.value='flat';h.choose('');h.ui.updatePlungeNotice();
 assert.equal(manual.hidden,false);assert.equal(manual.textContent,pick.textContent);
 allowed=false;h.ui.refreshPicker();assert.ok(pick.hidden&&manager.hidden&&manual.hidden);
 operation='profile2d';h.ui.updatePlungeNotice();assert.ok(pick.hidden&&manager.hidden&&manual.hidden);
 mode.value='vertical';h.ui.updatePlungeNotice();
 for(const note of [pick,manager,manual]){
  assert.equal(note.hidden,false);assert.match(note.textContent,/operador.*corte ao centro.*mergulho axial.*peça e o miolo.*avanço de mergulho/);
 }
 operation='parallel';h.ui.updatePlungeNotice();
 assert.ok(pick.hidden&&manager.hidden&&manual.hidden);
 assert.equal(h.applications.length,4,'changing views and restoring controls cannot reapply a tool');
}
console.log('PASS: axial notices follow the tool, picker, operation and setup. Both apply buttons preserve the original click event.');

{
 let kind='center';
 const h=harness({getOperation:()=> 'drill',getDrillKind:()=>kind});
 const field=id=>h.nodes.get('library-'+id),visible=()=>{
  h.ui.refreshPicker();
  return readToolLibrary(h.storage).filter(tool=>h.nodes.get('operation-library-select').children.some(o=>o.value===tool.id));
 };
 const legacy=readToolLibrary(h.storage).filter(tool=>tool.tool==='drill'),saved=[];
 assert.ok(legacy.length>0&&legacy.every(tool=>!Object.hasOwn(tool,'drillKind')));
 for(kind of ['center','reamer','countersink','boring']){
  assert.deepEqual(visible(),[]);
  if(kind==='boring')assert.throws(()=>h.ui.getDefaultForOperation('drill',kind),/Mandrilamento/);
  else {
   const example=h.ui.getDefaultForOperation('drill',kind);
   assert.equal(example.drillKind,kind);assert.equal(example.feed,undefined);assert.equal(example.rpm,undefined);
   assert.equal(example.id,undefined);assert.ok(!readToolLibrary(h.storage).some(t=>t.toolNumber===example.toolNumber));
  }
  field('new').click();field('name').value='T '+kind;field('tool').value='drill';field('tool').onchange();
  assert.equal(field('drill-kind-field').hidden,false);
  field('drillKind').value=kind;field('drillKind').onchange();
  assert.equal(field('feed').value,'');assert.equal(field('rpm').value,'');
  assert.equal(field('drill-pilot-length-field').hidden,kind!=='center');
  assert.equal(field('drill-pilot-angle-field').hidden,kind!=='center');
  assert.equal(field('drill-angle-field').hidden,kind==='boring');
  assert.equal(field('boring-hint').hidden,kind!=='boring');
  assert.equal(field('feedPerTooth').required,false,'an optional drill feed cannot require a derived chip load');
  if(kind==='boring')for(const [id,v] of Object.entries({diameter:16,flutes:1,flute:20}))field(id).value=String(v);
  const submit=()=>field('form').onsubmit({preventDefault(){}});
  if(kind==='center'){
   field('drillPilotLength').value='0.01';submit();assert.equal(field('message').dataset.kind,'error');
   field('drillPilotLength').value='2.5';field('drillTipDiameter').value='0';
   field('form').oninput({target:field('drillTipDiameter')});assert.equal(field('drillPilotLength').disabled,true);
   field('drillTipDiameter').value='2';field('form').oninput({target:field('drillTipDiameter')});
  }
  submit();
  const tool=readToolLibrary(h.storage).find(t=>t.drillKind===kind);
  assert.ok(tool,field('message').textContent);saved.push(tool);
  assert.equal(tool.feed,undefined);assert.equal(tool.rpm,undefined);
  if(kind==='boring'){
   assert.equal(field('use').disabled,true);assert.equal(tool.drillAngle,undefined);assert.deepEqual(visible(),[]);
  }else{
   assert.deepEqual(visible(),[tool]);assert.deepEqual(h.ui.getDefaultForOperation('drill',kind),tool);
   h.choose(tool.id);h.nodes.get('operation-library-use').click();assert.deepEqual(h.applications.at(-1),tool);
  }
 }
 kind='twist';assert.deepEqual(visible(),legacy);
 const tools=readToolLibrary(h.storage),records=syncToolPresets(h.storage,tools);
 const backup=parsePresetLibrary(serializePresetLibrary(records));
 assert.deepEqual(backup,records);
 for(const tool of saved){
  const profiles=backup.filter(p=>p.toolId===tool.id);
  assert.equal(profiles.length,tool.drillKind==='boring'?0:6);
  for(const p of profiles){
   assert.ok(p.needsReview&&p.feed===null&&p.rpm===null);
   assert.equal(p.referenceCutter.drillKind,tool.drillKind);
  }
 }
 const center=saved[0],centerPreset=backup.find(p=>p.toolId===center.id);
 Object.assign(centerPreset,{feed:100,rpm:3000,needsReview:false});Object.assign(centerPreset.operations.drill,{feed:100,rpm:3000});
 const params={...center,operation:'drill',drillCycle:'center'};
 assert.deepEqual(presetProposal(centerPreset,params,{tools}).changes,{feed:100,rpm:3000});
 assert.ok(presetProposal(centerPreset,{...params,drillPilotLength:2.6},{tools}).blocked);
 const twistPreset=backup.find(p=>p.toolId===legacy[0].id);
 assert.equal(presetProposal(twistPreset,{...legacy[0],operation:'drill',drillCycle:'chipBreak'},{tools}).changes.drillPeck,twistPreset.operations.drill.drillPeck);
}
console.log('PASS: drill subtype registration, geometry, legacy filtering, unregistered examples and backup/preset isolation.');

{
 let operation='tap';
 const h=harness({getOperation:()=>operation}),f=key=>h.nodes.get('library-'+key);
 const visible=()=>{
  h.ui.refreshPicker();
  return readToolLibrary(h.storage).filter(tool=>h.nodes.get('operation-library-select').children.some(o=>o.value===tool.id));
 };
 const references=visible();
 assert.deepEqual(references.map(t=>[t.tapKind,t.pilotDiameter]),[['cut',5],['form',5.55]]);
 for(const ref of references){
  h.choose(ref.id);h.nodes.get('operation-library-use').click();assert.deepEqual(h.applications.at(-1),ref);
 }
 const example=h.ui.getDefaultForOperation('tap');
 assert.deepEqual(example,references[0]);assert.equal(example.rpm,undefined);assert.equal(example.threadPitch,1);
 f('new').click();f('tool').value='tap';f('tool').onchange();
 assert.equal(f('feed').readOnly,true);assert.equal(f('feedPerTooth').disabled,true);
 assert.equal(f('plunge').disabled,true);assert.equal(f('rpm').value,'');
 for(const key of ['threadPitch','tapLeadLength','pilotDiameter','threadHand','tapKind','reach','shankDiameter'])assert.equal(f(key).required,true,key);
 f('rpm').value='350';f('threadPitch').value='0.75';f('form').oninput({target:f('threadPitch')});
 assert.equal(f('feed').value,'262.5');
 f('flutes').value='4';f('form').oninput({target:f('flutes')});assert.equal(f('feed').value,'262.5');
 f('tapKind').value='form';f('tapKind').onchange();
 for(const key of ['pilotDiameter','tapLeadLength','rpm','feed'])assert.equal(f(key).value,'');
 f('name').value='TEST';f('threadHand').value='left';f('pilotDiameter').value='5.7';f('tapLeadLength').value='2';
 f('form').onsubmit({preventDefault(){}});
 const saved=visible().find(t=>t.name==='TEST');assert.ok(saved,f('message').textContent);
 assert.equal(saved.threadHand,'left');assert.equal(saved.tapKind,'form');assert.equal(saved.rpm,undefined);
 h.choose(saved.id);h.nodes.get('operation-library-use').click();assert.deepEqual(h.applications.at(-1),saved);
 assert.deepEqual(h.ui.getDefaultForOperation('tap'),saved);
 for(operation of ['drill','thread','bore','chamfer','screwSeat','face','parallel','trace','profile2d','adaptive3d']){
  assert.equal(visible().some(t=>t.tool==='tap'),false,operation);
 }
 f('new').click();assert.equal(f('feed').readOnly,false);assert.equal(f('feedPerTooth').disabled,false);
}
console.log('PASS: tap library examples, exact pitch feed, pilot reset, tool selection and isolation.');

{
 const h=harness(),f=key=>h.nodes.get('library-'+key);
 const [flat,,taper]=defaultLibraryTools();
 h.data.set(TOOL_LIBRARY_KEY,serializeToolLibrary([flat,taper,{...flat,id:'user-tool',toolNumber:7}]));
 h.ui.refresh();
 const language=code=>setLanguage(code,{persist:false});
 const search=text=>{f('search').value=text;f('search').oninput();return f('list').children.map(item=>item.value);};
 const choose=id=>{f('list').value=id;f('list').onchange();};
 const edit=(key,value)=>{f(key).value=value;f('form').oninput({target:f(key)});};
 const save=()=>f('form').onsubmit({preventDefault(){}});
 const read=()=>readToolLibrary(h.storage).find(item=>item.id===taper.id);
 language('tr');
 assert.deepEqual(search('düz'),[flat.id]);
 assert.deepEqual(search('Topo reto'),[flat.id,'user-tool']);
 assert.deepEqual(search('KÜRESEL'),[taper.id]);
 choose(taper.id);
 assert.match(f('name').value,/Konik küresel/);
 assert.match(f('notes').value,/Tek taraf açısı/);
 edit('reach','45');
 language('en');
 assert.match(f('name').value,/Tapered/);
 assert.equal(f('reach').value,'45');
 assert.equal(f('list').children.length,0);
 language('tr');
 save();
 assert.equal(read().reach,45,f('message').textContent);
 assert.equal(read().name,taper.name);
 assert.equal(read().notes,taper.notes);
 search('');
 choose('user-tool');
 assert.equal(f('name').value,flat.name);
 choose(taper.id);
 edit('name','Minha fresa · Topo reto');
 edit('notes','Minha anotação · Madeira');
 language('pt');
 language('tr');
 save();
 assert.equal(read().name,'Minha fresa · Topo reto');
 assert.equal(read().notes,'Minha anotação · Madeira');
 assert.deepEqual(search('küresel'),[]);
 language('en');
}
console.log('PASS: Turkish factory tool captions, translated search and exact user data across edits and language switches.');
