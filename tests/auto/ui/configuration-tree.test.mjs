import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initConfigurationTree} from '../../../src/ui/configuration-tree.js';

function fixture(onReadImport){
 const doc={activeElement:null,addEventListener(){},defaultView:{innerWidth:1024,innerHeight:720,addEventListener(){}}};
 const all=[],calls=[];
 const create=(tag,id)=>{
  const element={tag,id,children:[],dataset:{},attributes:{},classList:{toggle(){}},style:{},hidden:false,isConnected:true,
   get firstElementChild(){return this.children[0]??null;},
   get nextElementSibling(){const siblings=this.parent.children;return siblings[siblings.indexOf(this)+1]??null;},
   insertBefore(item,cursor){
    if(item===cursor)return;item.remove();item.parent=this;
    this.children.splice(cursor?this.children.indexOf(cursor):this.children.length,0,item);
   },
   replaceChildren(...items){this.children=[];this.append(...items);},
   append(...children){for(const item of children)this.insertBefore(item,null);},
   prepend(...children){for(const item of children.reverse())this.insertBefore(item,this.firstElementChild);},
   remove(){if(this.parent){const siblings=this.parent.children;siblings.splice(siblings.indexOf(this),1);this.parent=null;}},
   contains(el){return el===this||this.children.some(child=>child.contains(el));},
   setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];},
   getBoundingClientRect(){return {left:20,bottom:40};},offsetHeight:210,offsetWidth:180,
   focus(){doc.activeElement=this;},select(){},showModal(){this.open=true;},close(){this.open=false;},
   querySelectorAll(selector){assert.equal(selector,'button:not(:disabled)');return this.children.filter(child=>child.tag==='button'&&!child.disabled);},
   querySelector(selector){return this.querySelectorAll(selector)[0];}
  };
  all.push(element);return element;
 };
 doc.createElement=create;doc.body=create('body');doc.getElementById=id=>all.find(node=>node.id===id);
 doc.querySelector=selector=>{assert.equal(selector,'dialog[open]');return all.find(node=>node.open);};
 const root=create('li','configuration-tree'),list=create('div','configuration-list'),content=create('div','configuration-content');
 doc.body.append(root);root.append(list);list.append(content);
 let language='en';
 const tree=initConfigurationTree({doc,getLanguage:()=>language,onReadImport,onAction:(...args)=>calls.push(args)});
 const byId=key=>doc.getElementById('configuration-'+key),row=id=>list.children.find(node=>node.dataset.configurationId===id);
 const menu=byId('menu'),dialog=byId('dialog'),event=key=>({key,preventDefault(){},stopPropagation(){}});
 const action=key=>menu.children.find(child=>child.dataset.action===key);
 const submit=()=>dialog.children[0].onsubmit(event());
 return {doc,calls,list,content,menu,dialog,row,byId,action,submit,event,render:tree.render,change:lang=>{language=lang;tree.render();}};
}
const items=[{id:'a',name:'Base',count:1},{id:'b',name:'<Part>',count:3,stale:true}];
const state={items,activeId:'a'};

test('external recipes stay under their own row and a missing package cannot launch an action',()=>{
 const f=fixture(),calculation={packageId:'org.example.review',version:'1.0.0',operation:'grooves',algorithm:'1.2.3'};
 const rows=[{...items[0],externalOperation:{calculation}},items[1]];
 f.render({items:rows,activeId:'a'});
 const review=f.doc.getElementById('external-review');
 assert.deepEqual(f.list.children,[f.row('a'),review,f.content,f.row('b')]);
 assert.match(review.textContent,/org.example.review 1.0.0/);
 review.onclick({isTrusted:true});
 const feedback=f.list.parent.children[1];
 assert.equal(feedback.hidden,false);
 assert.match(feedback.textContent,/org.example.review.*Install/);
 assert.deepEqual(f.calls,[]);
 f.render({items:rows,activeId:'b'});
 assert.deepEqual(f.list.children,[f.row('a'),review,f.row('b'),f.content]);
 assert.equal(review.disabled,true);
 f.render({items:[rows[1]],activeId:'b'});
 assert.deepEqual(f.list.children,[f.row('b'),f.content]);
});

test('Only one set of controls is mounted, with accessible states and stable rows',async()=>{
 const f=fixture();f.render(state);
 const a=f.row('a'),b=f.row('b'),select=a.children[0],other=b.children[0];
 assert.deepEqual(f.list.children,[a,f.content,b]);
 assert.equal(select.attributes['aria-current'],'true');
 assert.equal(other.children[1].textContent,'<Part>');
 assert.match(other.attributes['aria-label'],/Operations 3/);assert.equal(b.dataset.stale,'true');
 select.onclick();assert.equal(f.content.hidden,true);assert.equal(select.attributes['aria-expanded'],'false');
 a.onkeydown(f.event('ArrowDown'));assert.equal(f.doc.activeElement,other);
 other.onclick();await Promise.resolve();assert.deepEqual(f.calls.pop(),['activate','b',undefined]);
 f.render({...state,activeId:'b'});assert.deepEqual(f.list.children,[a,b,f.content]);assert.equal(f.content.hidden,false);
 f.render({items:[...items].reverse(),activeId:'b'});assert.deepEqual(f.list.children,[b,f.content,a]);
 f.render({...state,busy:true});assert.ok(f.byId('new').disabled&&select.disabled&&b.children[1].disabled);
 other.onclick();assert.equal(f.calls.length,0);
});
test('F2 rename and both duplication options validate names and preserve the source id',async()=>{
 const f=fixture();f.render(state);const a=f.row('a'),name=f.byId('name'),error=f.byId('error');
 a.onkeydown(f.event('F2'));assert.equal(f.dialog.open,true);assert.equal(name.value,'Base');
 for(const value of ['  ','a'.repeat(121),' <PART> ']){
  name.value=value;f.submit();assert.equal(error.hidden,false);assert.equal(f.calls.length,0);
 }
 name.value='  Plate  ';f.submit();await Promise.resolve();
 assert.equal(f.dialog.open,false);assert.deepEqual(f.calls.pop(),['rename','a','Plate']);
 for(const key of ['duplicate','emptyCopy']){
  a.oncontextmenu(f.event());assert.equal(f.action('up').disabled,true);f.action(key).onclick();
  assert.equal(name.value,'Base · copy');f.submit();await Promise.resolve();assert.deepEqual(f.calls.pop(),[key,'a','Base · copy']);
 }
 f.byId('new').onclick();assert.equal(name.value,'Setup 1');f.submit();await Promise.resolve();
 assert.deepEqual(f.calls.pop(),['new',null,'Setup 1']);
});
test('Delete confirmation opens on cancel, guards the last setup, and respects the maximum',async()=>{
 const f=fixture();f.render(state);const a=f.row('a');
 a.children[1].onclick(f.event());f.menu.onkeydown(f.event('End'));assert.equal(f.doc.activeElement,f.action('delete'));
 f.menu.onkeydown(f.event('Escape'));assert.equal(f.menu.hidden,true);assert.equal(f.doc.activeElement,a.children[1]);
 a.oncontextmenu(f.event());f.action('delete').onclick();assert.equal(f.doc.activeElement,f.byId('cancel'));
 assert.match(f.byId('warning').textContent,/Base/);f.dialog.oncancel(f.event());assert.deepEqual(f.calls,[]);
 a.oncontextmenu(f.event());f.action('delete').onclick();f.submit();await Promise.resolve();
 assert.deepEqual(f.calls.pop(),['delete','a',undefined]);
 f.render({...state,items:items.slice(0,1)});a.oncontextmenu(f.event());assert.equal(f.action('delete').disabled,true);
 f.menu.onkeydown(f.event('Escape'));
 f.render({...state,items:[...items,...Array.from({length:30},(_,i)=>({id:'c'+i,name:'c'+i}))]});
 assert.equal(f.byId('new').disabled,true);a.oncontextmenu(f.event());
 assert.ok(f.action('duplicate').disabled&&f.action('emptyCopy').disabled);
});
test('Refresh labels in eight languages, preserving user-defined names',()=>{
 const f=fixture();f.render(state);const a=f.row('a');
 for(const [lang,label] of Object.entries({pt:'Nova configuração',en:'New setup',es:'Nueva configuración',fr:'Nouveau montage',de:'Neue Aufspannung',it:'Nuovo piazzamento',ru:'Новый установ',tr:'Yeni kurulum'})){
  f.change(lang);assert.equal(f.byId('new').title,label);assert.equal(a.children[0].children[1].textContent,'Base');
  f.byId('new').onclick();assert.equal(f.byId('dialog-title').textContent,label);f.byId('cancel').onclick();
 }
});
test('Shared CAD is opt-in, unavailable without a CAD source and detachable with confirmation',async()=>{
 const f=fixture();f.render({...state,items:[{...items[0],canLink:true,linked:true},items[1]]});
 const a=f.row('a'),b=f.row('b'),open=()=>a.oncontextmenu(f.event());
 assert.match(a.children[0].attributes['aria-label'],/Shared CAD/);assert.equal(b.children[0].children[2].hidden,true);
 b.oncontextmenu(f.event());assert.equal(f.action('duplicateLinked'),undefined);assert.equal(f.action('unlink'),undefined);
 open();f.action('duplicateLinked').onclick();
 assert.equal(f.byId('name').value,'Base · copy');assert.match(f.byId('warning').textContent,/CAD/);
 f.submit();await Promise.resolve();assert.deepEqual(f.calls.pop(),['duplicateLinked','a','Base · copy']);
 open();f.action('unlink').onclick();assert.equal(f.doc.activeElement,f.byId('cancel'));
 assert.equal(f.byId('name').disabled,true);assert.match(f.byId('warning').textContent,/Base/);
 f.byId('cancel').onclick();assert.deepEqual(f.calls,[]);
 open();f.action('unlink').onclick();f.submit();await Promise.resolve();assert.deepEqual(f.calls.pop(),['unlink','a',undefined]);
});
test('Import identifies linked peers and warns when the selected SolidCraft copy will be paused',async()=>{
 const cadLinks=[{key:'part',group:'abc'}];
 const source={items:[{id:'1',name:'Front',count:2,cadLinks,state:{source:{solidcraft:{}}}},{id:'2',name:'Back',count:0,cadLinks}]};
 const f=fixture(async()=>source);f.render(state);
 const file=f.byId('import-file');file.files=[{name:'CAD.ofcam'}];await file.onchange();
 const first=f.byId('import-list').children[0],warning=f.byId('warning');
 assert.match(first.title,/Back/);assert.match(warning.textContent,/CAD links/);assert.match(warning.textContent,/SolidCraft/);
 const box=first.children[0];box.checked=false;box.onchange();assert.doesNotMatch(warning.textContent,/SolidCraft/);
});
test('Import preview selects only requested setups, clears detached inputs and supports cancellation',async()=>{
 const chosen={name:'A.ofcam'},source={items:[...items,{id:'c',name:'A',count:0}]};
 const f=fixture(async file=>{assert.equal(file,chosen);return source;});f.render(state);
 const file=f.byId('import-file'),list=f.byId('import-list'),all=f.byId('import-all'),button=f.byId('confirm');
 assert.equal(file.accept,'.ofcam');file.files=[chosen];await file.onchange();
 assert.equal(file.value,'');assert.equal(f.dialog.open,true);assert.equal(list.children.length,3);
 assert.equal(list.children[1].children[1].textContent,'<Part>');assert.equal(button.textContent,'Import (1)');
 all.checked=true;all.onchange();assert.equal(button.textContent,'Import (3)');
 f.dialog.oncancel(f.event());assert.equal(list.children.length,0);assert.equal(f.doc.activeElement,f.byId('import'));assert.deepEqual(f.calls,[]);
 await file.onchange();all.checked=false;all.onchange();assert.ok(button.disabled);f.submit();assert.deepEqual(f.calls,[]);
 for(const row of list.children.slice(1)){const box=row.children[0];box.checked=true;box.onchange();}
 assert.equal(all.indeterminate,true);assert.equal(button.textContent,'Import (2)');
 f.change('pt');assert.equal(button.textContent,'Importar (2)');assert.equal(list.children[1].children[2].textContent,'Operações 3');
 f.submit();await Promise.resolve();assert.equal(list.children.length,0);assert.deepEqual(f.calls.pop(),['import',null,null,{source,ids:['b','c']}]);
});
test('Import cannot exceed capacity or change destination during a read',async()=>{
 let resolve;
 const f=fixture(()=>new Promise(done=>{resolve=done;})),file=f.byId('import-file');
 const extra=Array.from({length:29},(_,i)=>({id:'s'+i,name:'s'+i}));file.files=[{name:'A.ofcam'}];
 f.render({...state,items:[...items,...extra]});let reading=file.onchange();assert.ok(f.byId('new').disabled);resolve({items});await reading;
 const all=f.byId('import-all');all.checked=true;all.onchange();assert.ok(f.byId('confirm').disabled);
 assert.match(f.byId('error').textContent,/32/);f.submit();assert.deepEqual(f.calls,[]);f.byId('cancel').onclick();
 reading=file.onchange();f.render({...state,activeId:'b'});resolve({items});await reading;
 assert.equal(f.dialog.open,false);assert.equal(f.byId('import-list').children.length,0);
 f.render({...state,items:[...items,...extra,{id:'last',name:'last'}]});assert.ok(f.byId('import').disabled);
});
test('Unreadable setup files leave the project unchanged, reset the picker and show a localized error',async()=>{
 const f=fixture(async()=>{throw Error('O projeto aceita até 32 configurações.');});
 f.render(state);const file=f.byId('import-file');file.files=[{name:'bad.ofcam'}];file.value='bad.ofcam';await file.onchange();
 assert.equal(file.value,'');assert.deepEqual(f.calls,[]);assert.ok(!f.dialog.open);assert.equal(f.byId('import').disabled,false);
 const message=f.byId('import').parent.parent.children[1];assert.equal(message.hidden,false);assert.match(message.textContent,/32 setups/);
});
