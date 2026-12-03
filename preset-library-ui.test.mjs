import assert from 'node:assert/strict';
import {initPresetLibraryUI} from './dist/preset-library-ui.js';
import {PRESET_LIBRARY_KEY,readPresetLibrary,serializePresetLibrary,savePreset} from './dist/preset-library.js';
import {TOOL_LIBRARY_KEY,defaultLibraryTools,serializeToolLibrary,readToolLibrary,saveLibraryTool} from './dist/tool-library.js';

function harness({mounted=false,empty=false}={}){
 const nodes=new Map(),applications=[],changes=[],downloads=[],blobs=[],listeners=new Map(),values=new Map();let failWrite=false,busy=false,applyFailure=null;
 const storage={getItem:key=>values.get(key)??null,setItem(key,value){if(failWrite)throw Error('Sem espaço para salvar.');values.set(key,value);},removeItem:key=>values.delete(key)};
 const tools=empty?[]:defaultLibraryTools().map((tool,i)=>({...tool,id:'tool-'+i}));storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(tools));
 const current={...tools[0],operation:'adaptive3d',libraryToolId:tools[0]?.id,depth:2,adaptiveLoad:.8,adaptiveFineStep:.5,adaptiveHelixDiameter:3,adaptiveRampAngle:2,step:.1,safe:10,allowance:.2};
 const saved=[structuredClone(current)],toolSnapshot=storage.getItem(TOOL_LIBRARY_KEY);
 function element(tag='div'){
  const node={tagName:tag.toUpperCase(),children:[],attributes:{},dataset:{},value:'',textContent:'',hidden:false,disabled:false,parentElement:null,
   setAttribute(key,value){this.attributes[key]=String(value);if(key==='id')this.id=value;},getAttribute(key){return this.attributes[key]??null;},
   append(...items){for(const child of items){this.children.push(child);if(child&&typeof child==='object')child.parentElement=this;}},prepend(...items){for(const child of items){if(child&&typeof child==='object')child.parentElement=this;}this.children.unshift(...items);},replaceChildren(...items){this.children=[];this.append(...items);},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},click(){if(this.disabled)return;if(this.tagName==='A')downloads.push({href:this.href,name:this.download});this.onclick?.();},
   set innerHTML(html){
    this.children=[];const stack=[this];for(const match of html.matchAll(/<(\/?)([a-z][\w-]*)\b([^>]*)>/gi)){
     const [,closing,tagName,attributes]=match;if(closing){if(stack.length>1)stack.pop();continue;}
     const child=element(tagName);for(const attr of attributes.matchAll(/([\w-]+)="([^"]*)"/g))child.setAttribute(attr[1],attr[2]);child.hidden=/\bhidden(?:\s|$)/.test(attributes);child.disabled=/\bdisabled(?:\s|$)/.test(attributes);child.value=child.getAttribute('value')??'';stack.at(-1).append(child);if(!['input','br','hr','img','meta','link'].includes(tagName))stack.push(child);
    }
   }
  };Object.defineProperty(node,'id',{get(){return this.attributes.id;},set(value){this.attributes.id=value;nodes.set(value,this);}});return node;
 }
 if(mounted){const root=element('section');root.id='preset-library';}
 globalThis.document={createElement:element,getElementById:id=>nodes.get(id)??null};
 globalThis.window={localStorage:storage,addEventListener(type,handler){listeners.set(type,handler);}};
 globalThis.URL.createObjectURL=blob=>{blobs.push(blob);return 'blob:preset-'+blobs.length;};globalThis.URL.revokeObjectURL=()=>{};
 const ui=initPresetLibraryUI({storage,getCurrent:()=>current,isBusy:()=>busy,onApply(change,record){if(applyFailure)throw Error(applyFailure);applications.push({change,record});Object.assign(current,change);},onChanged(records){changes.push(records);}});
 const node=id=>nodes.get('preset-library-'+id),select=(id,value)=>{node(id).value=value;node(id).onchange();};
 return {ui,node,nodes,storage,current,saved,toolSnapshot,tools,applications,changes,downloads,blobs,values,
  choose(toolId=tools[0]?.id,material='hardwood'){select('tool',toolId);const record=readPresetLibrary(storage).find(item=>item.toolId===toolId&&item.material===material);select('list',record.id);return record;},
  edit(key,value){node(key).value=String(value);node('form').oninput();},submit(){node('form').onsubmit({preventDefault(){}});},select,
  get records(){return readPresetLibrary(storage);},set busy(value){busy=value;},set failWrite(value){failWrite=value;},set applyFailure(value){applyFailure=value;},
  storageEvent(key=PRESET_LIBRARY_KEY){listeners.get('storage')?.({key});},
  async import(raw){const input=node('import');input.value='file';await input.onchange({target:{files:[{size:raw.length,text:async()=>raw}],value:input.value}});}
 };
}

// Five presets are linked to each registered cutter, without an operation or
// duplicated editable geometry. Selecting, editing and saving never apply.
{
 const h=harness(),before=structuredClone(h.current);assert.equal(h.ui.element.id,'preset-library');assert.equal(h.records.length,15);assert.equal(h.node('tool').children.length,4);assert.equal(h.node('form').hidden,true);assert.equal(h.node('use').disabled,true);
 for(const id of ['operation','diameter','flutes','flute','reach','taperAngle','new','duplicate','delete'])assert.equal(h.nodes.has('preset-library-'+id),false,'no operation/geometry editor or variant creation: '+id);
 const selected=h.choose();assert.equal(h.node('list').children.length,6);assert.equal(h.node('stepPercent').value,'25');assert.equal(h.node('depthPercent').value,'150');assert.match(h.node('step-hint').textContent,/1 mm para Ø4 mm/);assert.match(h.node('depth-hint').textContent,/6 mm para Ø4 mm/);assert.match(h.node('cutter').textContent,/2 cortes/);assert.equal(h.node('use').disabled,false);
 assert.equal(h.applications.length,0);assert.deepEqual(h.current,before);h.edit('feed',2222);h.edit('stepPercent',30);assert.equal(h.ui.hasUnsavedChanges(),true);assert.equal(h.node('use').disabled,true);assert.equal(h.records.find(item=>item.id===selected.id).feed,selected.feed);
 h.submit();assert.equal(h.records.find(item=>item.id===selected.id).feed,2222);assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.applications.length,0);assert.deepEqual(h.current,before);assert.equal(h.changes.length,1);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);
 h.node('use').click();assert.equal(h.applications.length,1);assert.equal(h.current.feed,2222);assert.equal(h.current.adaptiveLoad,1.2);assert.equal(h.current.depth,6);assert.equal(h.current.safe,10);assert.equal(h.current.allowance,.2);assert.equal(h.current.diameter,4);assert.deepEqual(h.saved,[before]);assert.match(h.node('message').textContent,/somente nesta operação/);
 const revision=structuredClone(h.records);h.ui.openForCurrent();h.ui.refresh();assert.deepEqual(h.records,revision);assert.equal(h.applications.length,1);
}

// Editing guards apply only to the library form; cancel preserves unfinished
// input and the operation. Host navigation resumes after an explicit discard.
{
 const h=harness({mounted:true}),first=h.choose(),before=structuredClone(h.current);h.edit('feed','');assert.equal(h.ui.beforeLeave(()=>assert.fail('must not leave yet')),false);assert.equal(h.node('confirm').hidden,false);h.node('confirm-no').click();assert.equal(h.node('feed').value,'');assert.equal(h.ui.hasUnsavedChanges(),true);
 const second=h.records.find(item=>item.toolId===first.toolId&&item.material==='softwood');h.select('list',second.id);assert.equal(h.node('feed').value,'');h.node('confirm-no').click();assert.equal(h.node('list').value,first.id);assert.equal(h.node('feed').value,'');
 h.select('tool',h.tools[1].id);h.node('confirm-no').click();assert.equal(h.node('tool').value,first.toolId);assert.equal(h.node('list').value,first.id);
 let resumed=0;assert.equal(h.ui.beforeLeave(()=>resumed++),false);h.node('confirm-yes').click();assert.equal(resumed,1);assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.node('feed').value,String(first.feed));assert.equal(h.ui.beforeLeave(()=>resumed++),true);assert.equal(resumed,1);assert.deepEqual(h.current,before);
 h.edit('rpm',19000);h.select('list',second.id);h.node('confirm-yes').click();assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.node('list').value,second.id);assert.equal(h.applications.length,0);
}

// Rate restoration is also a draft action; it keeps user percentages and
// does not write until Save. Invalid or failed writes remain editable inline.
{
 const h=harness();h.choose();h.edit('stepPercent',35);h.edit('depthPercent',125);h.edit('feed',1234);h.submit();const saved=structuredClone(h.records);h.node('restore').click();assert.equal(h.node('stepPercent').value,'35');assert.equal(h.node('depthPercent').value,'125');assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(h.records,saved);assert.equal(h.applications.length,0);
 h.edit('feed',3001);h.submit();assert.equal(h.node('message').dataset.kind,'error');assert.deepEqual(h.records,saved);h.edit('feed',1800);h.edit('rpm',24001);h.submit();assert.equal(h.node('message').dataset.kind,'error');assert.deepEqual(h.records,saved);
 h.edit('rpm',18000);h.failWrite=true;h.submit();assert.match(h.node('message').textContent,/Sem espaço/);assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(h.records,saved);h.failWrite=false;h.submit();assert.equal(h.ui.hasUnsavedChanges(),false);
}

// Fresh compatibility is checked on Apply, including geometry/tool changes
// after the displayed state. Busy and callback errors remain in this panel.
{
 const h=harness();h.choose();h.current.diameter=5;h.node('use').onclick();assert.equal(h.applications.length,0);assert.equal(h.node('message').dataset.kind,'error');h.current.diameter=4;h.ui.refresh();h.busy=true;h.ui.refresh();assert.equal(h.node('use').disabled,true);h.node('use').onclick();assert.equal(h.applications.length,0);assert.match(h.node('message').textContent,/Aguarde/);
 h.busy=false;h.ui.refresh();h.applyFailure='Operação indisponível.';h.node('use').click();assert.match(h.node('message').textContent,/Operação indisponível/);assert.equal(h.applications.length,0);h.applyFailure=null;
 const record=h.records.find(item=>item.id===h.node('list').value);savePreset(h.storage,{...record,feed:1700},record.id);h.storageEvent();assert.equal(h.node('feed').value,String(record.feed));assert.equal(h.node('use').disabled,true);h.submit();assert.match(h.node('message').textContent,/outra aba/);assert.equal(h.records.find(item=>item.id===record.id).feed,1700);h.ui.edit(record.id);assert.equal(h.node('feed').value,'1700');
}

// An unsupported factory reference remains visible but needs explicit manual
// data. The linked cutter reference stays read-only in this form.
{
 const h=harness(),record=h.choose(h.tools[2].id,'aluminum');assert.equal(record.needsReview,true);assert.equal(h.node('feed').value,'');assert.equal(h.node('review').hidden,false);assert.equal(h.node('use').disabled,true);assert.match(h.node('review').textContent,/salve/);
 h.edit('feed',900);h.edit('rpm',16000);h.edit('plunge',100);h.submit();const manual=h.records.find(item=>item.id===record.id);assert.equal(manual.needsReview,false);assert.equal(manual.feed,900);assert.equal(h.node('review').hidden,true);assert.equal(h.applications.length,0);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);
}

// Geometry changes require reviewing the saved numeric recipe against the
// updated registration, and applied depth limits are visible before Apply.
{
 const h=harness(),record=h.choose();h.edit('depthPercent',600);h.submit();assert.match(h.node('preview').children.map(child=>child.textContent).join('\n'),/Descida limitada de 24 para 15 mm/);assert.equal(h.current.depth,2);
 const originalTool=readToolLibrary(h.storage)[0],updated=saveLibraryTool(h.storage,{...originalTool,diameter:6},originalTool);h.ui.refresh();assert.equal(h.node('use').disabled,true);const marked=h.records.find(item=>item.id===record.id);assert.equal(marked.needsReview,true);assert.equal(marked.referenceCutter.diameter,4);
 h.ui.edit(record.id);assert.equal(h.node('review').hidden,false);assert.match(h.node('cutter').textContent,/Ø6/);assert.match(h.node('step-hint').textContent,/1,5 mm/);h.submit();const reviewed=h.records.find(item=>item.id===record.id);assert.equal(reviewed.needsReview,false);assert.equal(reviewed.referenceCutter.diameter,6);assert.equal(reviewed.depthPercent,600);assert.equal(h.current.diameter,4);assert.equal(h.node('use').disabled,true,'operation still owns its previous cutter snapshot');
 Object.assign(h.current,updated,{libraryToolId:updated.id});h.ui.refresh();assert.equal(h.node('use').disabled,false);assert.match(h.node('preview').children.map(child=>child.textContent).join('\n'),/Descida limitada de 36 para 15 mm/);assert.equal(h.applications.length,0);
}

// Backups contain saved values only. Imports preserve the in-progress form,
// reject conflicting data atomically and never mutate an operation.
{
 const h=harness(),record=h.choose();h.edit('feed',1999);h.node('export').click();assert.equal(h.downloads[0].name,'oficina-cam-presets.json');const exported=JSON.parse(await h.blobs[0].text());assert.equal(exported.presets.find(item=>item.id===record.id).feed,record.feed);
 await h.import(serializePresetLibrary(h.records));assert.equal(h.node('feed').value,'1999');assert.equal(h.ui.hasUnsavedChanges(),true);assert.match(h.node('message').textContent,/ignorad/);assert.equal(h.applications.length,0);
 const conflict=h.records.map(item=>item.id===record.id?{...item,feed:1888}:item),snapshot=h.storage.getItem(PRESET_LIBRARY_KEY);await h.import(serializePresetLibrary(conflict));assert.equal(h.node('confirm').hidden,false);assert.match(h.node('confirm-text').textContent,/Substituir 1 preset/);assert.equal(h.node('confirm-yes').textContent,'Substituir presets');assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),snapshot);assert.equal(h.node('feed').value,'1999');h.node('confirm-no').click();assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),snapshot);
 await h.import(serializePresetLibrary(conflict));h.node('confirm-yes').click();assert.equal(h.records.find(item=>item.id===record.id).feed,1888);assert.equal(h.node('feed').value,'1999');assert.equal(h.ui.hasUnsavedChanges(),true);assert.match(h.node('message').textContent,/1 substituído/);assert.equal(h.applications.length,0);const restored=h.storage.getItem(PRESET_LIBRARY_KEY);await h.import('{bad json');assert.equal(h.node('message').dataset.kind,'error');assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),restored);
}

// A new cutter adds its own five materials while edited values remain intact.
{
 const h=harness();h.choose();h.edit('feed',2111);h.submit();const existing=h.node('list').value;saveLibraryTool(h.storage,{...h.tools[0],toolNumber:9,name:'Fresa personalizada',diameter:6});h.ui.refresh();assert.equal(readToolLibrary(h.storage).length,4);assert.equal(h.records.length,20);assert.equal(h.records.find(item=>item.id===existing).feed,2111);assert.equal(h.applications.length,0);
 const empty=harness({empty:true});assert.equal(empty.records.length,0);assert.match(empty.node('cutter').textContent,/Cadastre uma fresa/);assert.equal(empty.node('use').disabled,true);
}
// A complete graphite reference can be applied without a redundant saved review.
{
 const h=harness(),before=structuredClone(h.current),record=h.choose(h.tools[0].id,'graphite');
 assert.equal(record.material,'graphite');assert.equal(record.needsReview,false);
 assert.equal(h.node('feed').value,'1080');assert.equal(h.node('rpm').value,'18000');
 assert.equal(h.node('review').hidden,true);assert.equal(h.node('use').disabled,false);
 assert.equal(h.applications.length,0);assert.deepEqual(h.current,before);
 h.node('use').click();assert.equal(h.current.feed,1080);assert.equal(h.current.adaptiveLoad,1);assert.equal(h.current.depth,6);assert.equal(h.applications.length,1);
 h.edit('depthPercent',50);h.edit('stepPercent',5);h.submit();
 assert.equal(h.records.find(item=>item.id===record.id).needsReview,false);
 assert.equal(h.node('use').disabled,false);assert.equal(h.applications.length,1);
 h.node('use').click();assert.equal(h.current.feed,1080);assert.equal(h.current.adaptiveLoad,.2);assert.equal(h.current.depth,2);
 assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);assert.deepEqual(h.saved,[before]);
}

console.log('PASS: tool-linked preset editor, five materials per cutter, isolated save, explicit compatible apply, percentage hints, draft guards, manual references, rate restore, backups, inline failures and geometry read-only.');
