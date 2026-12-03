import assert from 'node:assert/strict';
import {initToolLibrary,TOOL_LIBRARY_KEY,TOOL_DEFAULTS_KEY,serializeToolLibrary,readToolLibrary} from './dist/tool-library.js';

// Drive the real library event handlers with in-memory storage and a small DOM.
// Application errors must stay beside the initiating control; no panel changes
// or edits are synthesized by this harness when the application rejects a tool.
function harness(){
 const nodes=new Map(),listeners=new Map(),data=new Map(),applications=[];let opens=0,applicationFailure=null,storageFailure=false;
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
 const storage={getItem(key){if(storageFailure)throw Error('Armazenamento indisponível');return data.get(key)??null;},setItem(key,value){data.set(key,value);}};
 globalThis.document={createElement:element,getElementById:id=>nodes.get(id)??null};
 globalThis.window={localStorage:storage,addEventListener:(type,fn)=>listeners.set(type,fn)};
 globalThis.Option=class{constructor(text,value){this.textContent=text;this.value=value;}};
 const ui=initToolLibrary({getCurrent:()=>first,openLibrary(){opens++;},applyTool(tool){if(applicationFailure)throw Error(applicationFailure);applications.push(tool);}});
 const choose=id=>{nodes.get('operation-library-select').value=id;nodes.get('operation-library-select').onchange();};
 return {nodes,data,storage,first,ui,applications,choose,get opens(){return opens;},set failure(value){applicationFailure=value;},set storageFailure(value){storageFailure=value;}};
}

{
 const h=harness(),n=h.nodes,notice=n.get('operation-library-message');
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
 const h=harness(),n=h.nodes;
 for(const [key,value] of [['feed',1800],['plunge',300],['reach',40],['rpm',15000]])assert.equal(n.get('library-'+key).value,String(value));
 n.get('library-tool').value='tapered-ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'18000');
 n.get('library-tool').value='ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'15000');
 n.get('library-rpm').value='12345';n.get('library-tool').value='tapered-ball';n.get('library-tool').onchange();assert.equal(n.get('library-rpm').value,'12345','an explicitly typed speed is not replaced');
 const cone=h.ui.getDefaultForOperation('parallel');assert.equal(cone.tool,'tapered-ball');assert.equal(cone.feed,1800);assert.equal(cone.rpm,18000);assert.equal(readToolLibrary(h.storage).length,1,'fallback selection does not recreate deleted library tools');
 h.storageFailure=true;assert.deepEqual(h.ui.getDefaultForOperation('parallel'),cone);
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

console.log('Tool library UI: inline operation failures, explicit-only library navigation, clearing, isolated copies and optional reach editing OK.');
