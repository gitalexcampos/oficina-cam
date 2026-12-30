import {setLanguage} from '../../../src/i18n/i18n.js';
import assert from 'node:assert/strict';
import {initPresetLibraryUI} from '../../../src/tools/preset-library-ui.js';
import {PRESET_LIBRARY_KEY,readPresetLibrary,serializePresetLibrary,savePreset} from '../../../src/tools/preset-library.js';
import {TOOL_LIBRARY_KEY,defaultLibraryTools,serializeToolLibrary,readToolLibrary,saveLibraryTool} from '../../../src/tools/tool-library.js';

function harness({mounted=false,empty=false,coneNumber=3}={}){
 const nodes=new Map(),applications=[],changes=[],downloads=[],blobs=[],listeners=new Map(),values=new Map();let failWrite=false,busy=false,applyFailure=null;
 const storage={getItem:key=>values.get(key)??null,setItem(key,value){if(failWrite)throw Error('Sem espaço para salvar.');values.set(key,value);},removeItem:key=>values.delete(key)};
 const tools=empty?[]:defaultLibraryTools().map((tool,i)=>({...tool,id:'tool-'+i,...(i===2?{toolNumber:coneNumber}:{})}));storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary(tools));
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
  edit(key,value){node(key).value=String(value);node('form').oninput({target:node(key)});},submit(){node('form').onsubmit({preventDefault(){}});},select,
  get records(){return readPresetLibrary(storage);},set busy(value){busy=value;},set failWrite(value){failWrite=value;},set applyFailure(value){applyFailure=value;},
  storageEvent(key=PRESET_LIBRARY_KEY){listeners.get('storage')?.({key});},
  async import(raw){const input=node('import');input.value='file';await input.onchange({target:{files:[{size:raw.length,text:async()=>raw}],value:input.value}});}
 };
}

const operationIds=['face','rough','adaptive3d','contours2d','parallel'];
const fields=['stepPercent','depthPercent','feed','plunge','rpm'];
const profile=(record,operation='adaptive3d')=>record.operations[operation];
const savedRecord=(h,id)=>h.records.find(item=>item.id===id);

// T3 shows usable values for every material/profile instead of blank rates.
// Selection is still preview-only; applying copies the active strategy only.
{
 const h=harness(),third=h.tools[2];Object.assign(h.current,third,{libraryToolId:third.id,operation:'parallel'});h.ui.refresh();
 for(const material of ['softwood','plywood','hardwood','aluminum','graphite']){
  const selected=h.choose(third.id,material);assert.equal(selected.needsReview,false);
  for(const operation of operationIds){h.select('operation',operation);for(const [key,value] of Object.entries({feed:1800,plunge:333,rpm:18000}))assert.equal(h.node(key).value,String(value));}
 }
 assert.equal(h.applications.length,0);h.node('use').click();assert.equal(h.applications.length,1);assert.equal(h.current.feed,1800);assert.equal(h.current.plunge,333);assert.equal(h.current.rpm,18000);assert.equal(h.current.step,.25);
 assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot,'preset rates do not rewrite the tool registration');
 const fresh=harness();fresh.select('tool',fresh.tools[2].id);fresh.node('new').click();fresh.edit('name','Material novo T3');fresh.submit();
 const custom=fresh.records.find(record=>record.material.startsWith('custom-'));assert.ok(custom);for(const settings of Object.values(custom.operations))assert.deepEqual(settings,{stepPercent:25,depthPercent:150,feed:1800,plunge:333,rpm:18000});
}

// Every material starts with six independent profiles. The editor keeps its
// operation draft separate from both the library and actual CAM operation.
{
 const h=harness(),before=structuredClone(h.current);assert.equal(h.records.length,15);assert.equal(h.node('tool').children.length,4);assert.equal(h.node('form').hidden,true);assert.equal(h.node('use').disabled,true);assert.equal(h.node('new').disabled,true);
 for(const id of ['diameter','flutes','flute','reach','taperAngle','notes','cutter','preview','step-hint','depth-hint'])assert.equal(h.nodes.has('preset-library-'+id),false,'no extra text/geometry editor: '+id);
 const selected=h.choose();assert.equal(h.node('operation').children.length,6);assert.equal(h.node('operation').value,'adaptive3d');assert.equal(h.node('stepPercent').value,'25');assert.equal(h.node('depthPercent').value,'150');assert.equal(h.node('new').disabled,false);assert.equal(h.node('compatibility').hidden,true);
 assert.equal(h.applications.length,0);assert.deepEqual(h.current,before);
 h.edit('feed',2222);h.edit('stepPercent',30);h.select('operation','parallel');assert.equal(h.node('confirm').hidden,true);assert.equal(h.node('feed').value,String(selected.feed));assert.equal(h.node('use').disabled,true);
 h.edit('rpm',17000);h.edit('feed',1600);h.edit('stepPercent',5);h.edit('depthPercent',90);h.edit('plunge',110);h.select('operation','adaptive3d');assert.equal(h.node('feed').value,'2222');assert.equal(h.node('stepPercent').value,'30');assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(savedRecord(h,selected.id),selected);
 h.submit();assert.equal(h.node('message').dataset.kind,'success');const saved=savedRecord(h,selected.id);assert.equal(profile(saved).feed,2222);assert.equal(profile(saved,'parallel').feed,1600);assert.equal(profile(saved,'parallel').stepPercent,5);assert.equal(saved.feed,selected.feed,'legacy baseline is not edited');for(const id of ['face','rough','contours2d','profile2d'])assert.deepEqual(profile(saved,id),profile(selected,id));assert.equal(saved.notes,selected.notes);assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.applications.length,0);assert.deepEqual(h.current,before);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);
 // Editor is showing Parallel, but Apply uses the actual current Adaptive 3D.
 h.select('operation','parallel');h.node('use').click();assert.equal(h.current.feed,2222);assert.equal(h.current.adaptiveLoad,1.2);assert.equal(h.current.depth,6);assert.equal(h.current.safe,10);assert.equal(h.current.allowance,.2);assert.deepEqual(h.saved,[before]);
 h.current.operation='parallel';h.ui.refresh();h.node('use').click();assert.equal(h.current.feed,1600);assert.equal(h.current.step,.2);assert.equal(h.current.plunge,110);assert.equal(h.current.rpm,17000);assert.equal(h.current.depth,6,'finishing does not change axial height');assert.equal(h.applications.length,2);
 const stable=structuredClone(h.records);h.ui.openForCurrent();h.ui.refresh();assert.deepEqual(h.records,stable);
}

// The first entered profile seeds a custom material's remaining operations.
// Once another operation is edited, later seed edits cannot overwrite it.
{
 const h=harness(),original=h.choose(),before=structuredClone(h.records);h.node('new').click();assert.equal(h.node('form').hidden,false);assert.equal(h.node('name').value,'');assert.equal(h.node('restore').hidden,true);assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(h.records,before);
 h.edit('name','Madeira teste');for(const [key,value] of Object.entries({stepPercent:20,depthPercent:110,rpm:19000,feed:2100,plunge:210}))h.edit(key,value);
 h.select('operation','parallel');for(const [key,value] of Object.entries({stepPercent:20,depthPercent:110,rpm:19000,feed:2100,plunge:210}))assert.equal(h.node(key).value,String(value));h.edit('feed',1700);h.edit('stepPercent',8);h.select('operation','adaptive3d');h.edit('feed',2300);h.submit();assert.equal(h.node('message').dataset.kind,'success',h.node('message').textContent);
 const custom=h.records.find(record=>record.material.startsWith('custom-'));assert.ok(custom);assert.equal(custom.name,'Madeira teste');assert.equal(h.records.length,16);assert.equal(h.node('list').children.at(-1).textContent,'Madeira teste');assert.equal(custom.feed,2300);for(const operation of operationIds){assert.ok(fields.every(key=>Number.isFinite(profile(custom,operation)[key])));assert.equal(profile(custom,operation).feed,operation==='parallel'?1700:2300);assert.equal(profile(custom,operation).stepPercent,operation==='parallel'?8:20);}
 assert.deepEqual(savedRecord(h,original.id),original);assert.equal(h.applications.length,0);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);h.node('use').click();assert.equal(h.current.feed,2300);
 h.ui.edit(custom.id);h.select('operation','face');h.edit('feed',1900);h.submit();const revised=savedRecord(h,custom.id);assert.equal(profile(revised,'face').feed,1900);assert.equal(profile(revised,'rough').feed,2300);assert.equal(profile(revised,'parallel').feed,1700);assert.equal(revised.feed,2300);
 h.node('export').click();const backup=JSON.parse(await h.blobs.at(-1).text());assert.equal(backup.version,3);assert.deepEqual(backup.presets.find(item=>item.id===custom.id).operations,revised.operations);
 // Discarding an uncommitted material must not insert it into the library.
 const count=h.records.length;h.node('new').click();h.edit('name','Não salvar');h.node('reload').click();h.node('confirm-no').click();assert.equal(h.node('name').value,'Não salvar');h.node('reload').click();h.node('confirm-yes').click();assert.equal(h.records.length,count);assert.equal(h.node('form').hidden,true);
}

// Choosing a different operation before typing must seed from that first edit,
// not from the operation that happened to be active when the form opened.
{
 const h=harness();h.current.operation='parallel';h.choose();h.node('new').click();h.edit('name','Primeiro no desbaste');h.select('operation','adaptive3d');for(const [key,value] of Object.entries({stepPercent:18,depthPercent:120,rpm:17500,feed:2120,plunge:220}))h.edit(key,value);h.submit();const record=h.records.find(item=>item.material.startsWith('custom-'));assert.ok(record);for(const id of operationIds)assert.deepEqual(profile(record,id),{stepPercent:18,depthPercent:120,rpm:17500,feed:2120,plunge:220});
 const manual=harness({coneNumber:9});manual.current.operation='parallel';manual.choose(manual.tools[2].id,'aluminum');manual.select('operation','rough');manual.edit('feed',800);manual.edit('plunge',90);manual.edit('rpm',16000);manual.submit();const completed=manual.records.find(item=>item.toolId===manual.tools[2].id&&item.material==='aluminum');assert.equal(completed.needsReview,false);for(const id of operationIds)assert.equal(profile(completed,id).feed,800);
}

// Switching operation retains invalid drafts and creates no discard prompt.
// Leaving a material, its cutter, or the library still protects the full draft.
{
 const h=harness({mounted:true}),first=h.choose(),before=structuredClone(h.current);h.edit('feed','');h.select('operation','parallel');assert.equal(h.node('confirm').hidden,true);h.edit('stepPercent',6);h.select('operation','adaptive3d');assert.equal(h.node('feed').value,'');assert.equal(h.ui.beforeLeave(()=>assert.fail('must not leave')),false);h.node('confirm-no').click();assert.equal(h.node('feed').value,'');
 const second=h.records.find(item=>item.toolId===first.toolId&&item.material==='softwood');h.select('list',second.id);h.node('confirm-no').click();assert.equal(h.node('list').value,first.id);h.select('operation','parallel');assert.equal(h.node('stepPercent').value,'6');h.submit();assert.equal(h.node('message').dataset.kind,'error');assert.deepEqual(savedRecord(h,first.id),first,'invalid hidden operation cannot be saved');
 h.select('tool',h.tools[1].id);h.node('confirm-no').click();assert.equal(h.node('tool').value,first.toolId);let resumed=0;h.ui.beforeLeave(()=>resumed++);h.node('confirm-yes').click();assert.equal(resumed,1);assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.node('feed').value,String(first.feed));assert.deepEqual(h.current,before);
 h.edit('rpm',19000);h.select('list',second.id);h.node('confirm-yes').click();assert.equal(h.node('list').value,second.id);assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(h.applications.length,0);
}

// Typing while a material/cutter switch is awaiting confirmation cancels that
// switch and restores its visible selectors to the draft actually being edited.
{
 const h=harness(),first=h.choose(),second=h.records.find(item=>item.toolId===first.toolId&&item.material==='softwood');h.edit('feed',2050);h.select('list',second.id);assert.equal(h.node('confirm').hidden,false);h.edit('feed',2150);assert.equal(h.node('confirm').hidden,true);assert.equal(h.node('list').value,first.id);h.submit();assert.equal(profile(savedRecord(h,first.id)).feed,2150);assert.deepEqual(savedRecord(h,second.id),second);
 h.edit('rpm',19000);h.select('tool',h.tools[1].id);assert.equal(h.node('confirm').hidden,false);h.edit('rpm',19500);assert.equal(h.node('tool').value,first.toolId);assert.equal(h.node('list').value,first.id);h.submit();assert.equal(profile(savedRecord(h,first.id)).rpm,19500);assert.deepEqual(savedRecord(h,second.id),second);
 h.node('new').click();h.edit('name','Novo durante confirmação');h.select('tool',h.tools[1].id);h.edit('feed',2250);assert.equal(h.node('tool').value,first.toolId);assert.equal(h.node('list').value,'');h.submit();const created=h.records.find(item=>item.name==='Novo durante confirmação');assert.equal(created.toolId,first.toolId);for(const id of operationIds)assert.equal(profile(created,id).feed,2250);
}

// Restoring reference rates affects the chosen operation only and preserves its
// percentages. Invalid or failed writes leave the whole draft editable inline.
{
 const h=harness(),record=h.choose();h.edit('stepPercent',35);h.edit('depthPercent',125);h.edit('feed',1234);h.select('operation','parallel');h.edit('feed',1111);h.submit();const saved=structuredClone(h.records);h.select('operation','adaptive3d');h.node('restore').click();assert.equal(h.node('stepPercent').value,'35');assert.equal(h.node('depthPercent').value,'125');assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(h.records,saved);h.select('operation','parallel');assert.equal(h.node('feed').value,'1111');h.select('operation','adaptive3d');
 h.edit('feed',3001);h.submit();assert.equal(h.node('message').dataset.kind,'error');assert.deepEqual(h.records,saved);h.edit('feed',1800);h.edit('rpm',24001);h.submit();assert.deepEqual(h.records,saved);h.edit('rpm',18000);h.failWrite=true;h.submit();assert.match(h.node('message').textContent,/Sem espaço/);assert.equal(h.ui.hasUnsavedChanges(),true);assert.deepEqual(h.records,saved);h.failWrite=false;h.submit();assert.equal(h.ui.hasUnsavedChanges(),false);assert.equal(profile(savedRecord(h,record.id),'parallel').feed,1111);
}

// Fresh Apply validation, concurrent edits and storage refreshes do not discard
// local drafts. Notifications also refresh the host material picker.
{
 const h=harness(),record=h.choose();h.current.diameter=5;h.node('use').onclick();assert.equal(h.applications.length,0);assert.equal(h.node('message').dataset.kind,'error');h.current.diameter=4;h.ui.refresh();h.busy=true;h.ui.refresh();assert.equal(h.node('use').disabled,true);h.node('use').onclick();assert.match(h.node('message').textContent,/Aguarde/);h.busy=false;h.ui.refresh();h.applyFailure='Operação indisponível.';h.node('use').click();assert.match(h.node('message').textContent,/Operação indisponível/);h.applyFailure=null;
 const updated={...record,operations:{...record.operations,adaptive3d:{...profile(record),feed:1700}}};savePreset(h.storage,updated,record.id);const count=h.changes.length;h.storageEvent();assert.equal(h.changes.length,count+1);assert.equal(h.node('feed').value,String(profile(record).feed));assert.equal(h.node('use').disabled,true);h.submit();assert.match(h.node('message').textContent,/outra aba/);assert.equal(profile(savedRecord(h,record.id)).feed,1700);h.ui.edit(record.id);assert.equal(h.node('feed').value,'1700');
 h.edit('feed',1900);const custom={...record,id:'custom-storage-record',material:'custom-storage-material',name:'Outra aba'};savePreset(h.storage,custom);h.storageEvent();assert.equal(h.node('feed').value,'1900');assert.equal(h.ui.hasUnsavedChanges(),true);assert.equal(h.changes.at(-1).some(item=>item.material==='custom-storage-material'),true);
}

// Initially unsupported manual presets have blank profiles, not fabricated
// cutting rates. The first completed profile seeds all initially blank profiles
// and the incomplete legacy baseline, avoiding five duplicate entries.
{
 const h=harness({coneNumber:9}),record=h.choose(h.tools[2].id,'aluminum');assert.equal(record.needsReview,true);assert.equal(h.node('feed').value,'');assert.equal(h.node('review').hidden,false);assert.equal(h.node('use').disabled,true);
 h.edit('feed',900);h.edit('rpm',16000);h.edit('plunge',100);h.select('operation','parallel');assert.equal(h.node('feed').value,'900');h.edit('feed',700);h.select('operation','adaptive3d');h.edit('feed',1000);h.submit();assert.equal(h.node('message').dataset.kind,'success',h.node('message').textContent);
 const manual=savedRecord(h,record.id);assert.equal(manual.needsReview,false);assert.equal(manual.feed,1000);for(const operation of operationIds)assert.equal(profile(manual,operation).feed,operation==='parallel'?700:1000);assert.equal(h.node('review').hidden,true);assert.equal(manual.notes,record.notes);assert.equal(h.applications.length,0);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);
}

// Geometry review leaves independent profiles intact. Existing saved operations
// continue to use their own cutter snapshot until explicitly changed.
{
 const h=harness(),record=h.choose();h.edit('depthPercent',600);h.submit();const originalTool=readToolLibrary(h.storage)[0],updated=saveLibraryTool(h.storage,{...originalTool,diameter:6},originalTool);h.ui.refresh();assert.equal(h.node('use').disabled,true);const marked=savedRecord(h,record.id);assert.equal(marked.needsReview,true);assert.equal(marked.referenceCutter.diameter,4);
 h.ui.edit(record.id);assert.equal(h.node('review').hidden,false);h.submit();const reviewed=savedRecord(h,record.id);assert.equal(reviewed.needsReview,false);assert.equal(reviewed.referenceCutter.diameter,6);assert.equal(profile(reviewed).depthPercent,600);assert.equal(profile(reviewed,'parallel').depthPercent,150);assert.equal(h.current.diameter,4);assert.equal(h.node('use').disabled,true);Object.assign(h.current,updated,{libraryToolId:updated.id});h.ui.refresh();h.node('use').click();assert.equal(h.current.depth,15,'actual application still enforces flute depth');
}

// Backups serialize only saved operation profiles. Conflicts are confirmed and
// imported atomically without replacing the in-progress editor or CAM state.
{
 const h=harness(),record=h.choose();h.edit('feed',1999);h.node('export').click();const exported=JSON.parse(await h.blobs[0].text());assert.equal(exported.presets.find(item=>item.id===record.id).operations.adaptive3d.feed,profile(record).feed);
 await h.import(serializePresetLibrary(h.records));assert.equal(h.node('feed').value,'1999');assert.equal(h.ui.hasUnsavedChanges(),true);assert.match(h.node('message').textContent,/ignorad/);
 const conflict=h.records.map(item=>item.id===record.id?{...item,operations:{...item.operations,adaptive3d:{...profile(item),feed:1888}}}:item),snapshot=h.storage.getItem(PRESET_LIBRARY_KEY);await h.import(serializePresetLibrary(conflict));assert.equal(h.node('confirm').hidden,false);assert.match(h.node('confirm-text').textContent,/Substituir 1 preset/);assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),snapshot);h.node('confirm-no').click();assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),snapshot);
 await h.import(serializePresetLibrary(conflict));h.node('confirm-yes').click();assert.equal(profile(savedRecord(h,record.id)).feed,1888);assert.equal(h.node('feed').value,'1999');assert.equal(h.ui.hasUnsavedChanges(),true);assert.match(h.node('message').textContent,/1 substituído/);assert.equal(h.applications.length,0);const restored=h.storage.getItem(PRESET_LIBRARY_KEY);await h.import('{bad json');assert.equal(h.node('message').dataset.kind,'error');assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),restored);
}

// Default profiles, including graphite, still apply directly. New cutters add
// defaults without overwriting the edited profiles of existing cutters.
{
 const h=harness(),record=h.choose(h.tools[0].id,'graphite');assert.equal(record.needsReview,false);assert.equal(h.node('feed').value,'1080');assert.equal(h.node('review').hidden,true);assert.equal(h.node('use').disabled,false);h.node('use').click();assert.equal(h.current.feed,1080);h.edit('depthPercent',50);h.edit('stepPercent',5);h.submit();h.node('use').click();assert.equal(h.current.adaptiveLoad,.2);assert.equal(h.current.depth,2);assert.equal(profile(savedRecord(h,record.id),'parallel').depthPercent,150);
 saveLibraryTool(h.storage,{...h.tools[0],toolNumber:9,name:'Fresa personalizada',diameter:6});h.ui.refresh();assert.equal(h.records.length,20);assert.equal(profile(savedRecord(h,record.id)).depthPercent,50);const empty=harness({empty:true});assert.equal(empty.records.length,0);assert.equal(empty.node('new').disabled,true);assert.equal(empty.node('use').disabled,true);
}
// Editable chip load and cutting speed belong to the selected profile. Saved
// feed/RPM remain authoritative, so old backups need no migration or rounding
// of persisted rates merely from opening, switching or applying a preset.
{
 const h=harness(),record=h.choose(),before=structuredClone(h.current),stored=h.storage.getItem(PRESET_LIBRARY_KEY);
 const near=(value,expected)=>assert.ok(Math.abs(Number(value)-expected)<=Math.max(1e-8,Math.abs(expected)*1e-10),`${value} ≈ ${expected}`);
 near(h.node('feedPerTooth').value,record.feed/(record.rpm*2));near(h.node('cuttingSpeed').value,Math.PI*4*record.rpm/1000);
 for(const operation of operationIds)h.select('operation',operation);
 assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),stored);assert.deepEqual(h.current,before);
 h.select('operation','adaptive3d');h.edit('feedPerTooth','0.05');near(h.node('feed').value,record.rpm*.1);assert.equal(h.node('feedPerTooth').value,'0.05');
 h.edit('cuttingSpeed','200');assert.equal(h.node('cuttingSpeed').value,'200');near(h.node('rpm').value,200000/(Math.PI*4));near(h.node('feed').value,20000/(Math.PI*4));assert.equal(h.node('feedPerTooth').value,'0.05');
 h.edit('rpm','18000');assert.equal(h.node('feed').value,'1800');near(h.node('cuttingSpeed').value,Math.PI*4*18);
 h.edit('feed','1440');assert.equal(h.node('feedPerTooth').value,'0.04');assert.equal(h.node('rpm').value,'18000');
 h.select('operation','parallel');near(h.node('feedPerTooth').value,profile(record,'parallel').feed/(profile(record,'parallel').rpm*2));
 h.edit('rpm','18000');h.edit('feedPerTooth','0.02');assert.equal(h.node('feed').value,'720');
 h.select('operation','adaptive3d');assert.equal(h.node('feedPerTooth').value,'0.04');near(h.node('cuttingSpeed').value,Math.PI*4*18);
 assert.deepEqual(savedRecord(h,record.id),record);assert.deepEqual(h.current,before);h.submit();
 const saved=savedRecord(h,record.id);assert.equal(profile(saved).feed,1440);assert.equal(profile(saved,'parallel').feed,720);
 for(const operation of operationIds){assert.equal(Object.hasOwn(profile(saved,operation),'feedPerTooth'),false);assert.equal(Object.hasOwn(profile(saved,operation),'cuttingSpeed'),false);}
 for(const operation of ['face','rough','contours2d'])assert.deepEqual(profile(saved,operation),profile(record,operation));
 h.node('use').click();assert.equal(h.current.feed,1440);assert.equal(h.current.rpm,18000);near(h.current.feed/(h.current.rpm*h.current.flutes),.04);near(Math.PI*h.current.diameter*h.current.rpm/1000,Number(h.node('cuttingSpeed').value));
 h.current.operation='parallel';h.ui.edit(record.id);assert.equal(h.node('feedPerTooth').value,'0.02');h.node('use').click();assert.equal(h.current.feed,720);assert.equal(h.current.rpm,18000);assert.deepEqual(h.saved,[before]);assert.equal(h.storage.getItem(TOOL_LIBRARY_KEY),h.toolSnapshot);
 h.node('export').click();const backup=JSON.parse(await h.blobs.at(-1).text());assert.deepEqual(backup.presets.find(item=>item.id===record.id),saved);
 // An invalid source cannot retain an old applicable feed or RPM. Following
 // valid input recovers without changing the user's source text mid-entry.
 const unchanged=h.storage.getItem(PRESET_LIBRARY_KEY);
 h.edit('feedPerTooth','0');assert.equal(h.node('feed').value,'');h.edit('rpm','19000');assert.equal(h.node('feed').value,'');h.submit();assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),unchanged);assert.equal(h.node('use').disabled,true);
 h.edit('feedPerTooth','0.05');assert.equal(h.node('feed').value,'1900');h.edit('cuttingSpeed','0');assert.equal(h.node('rpm').value,'');assert.equal(h.node('feed').value,'');assert.equal(h.node('feedPerTooth').value,'0.05');h.submit();assert.equal(h.storage.getItem(PRESET_LIBRARY_KEY),unchanged);
 h.edit('cuttingSpeed','100');near(h.node('rpm').value,100000/(Math.PI*4));near(h.node('feed').value,10000/(Math.PI*4));h.node('restore').click();near(h.node('feedPerTooth').value,profile(record,'parallel').feed/(profile(record,'parallel').rpm*2));near(h.node('cuttingSpeed').value,Math.PI*4*profile(record,'parallel').rpm/1000);
}

// The first derived-field edit seeds all profiles of a new material, including
// after a tool/material change. Incomplete manual presets can start with feed
// followed by Vc before a tooth reference exists.
{
 const h=harness();h.choose();h.node('new').click();h.edit('name','Material com fz e Vc');h.edit('feedPerTooth','0.03');h.edit('cuttingSpeed','200');h.submit();
 const custom=h.records.find(item=>item.name==='Material com fz e Vc');assert.ok(custom);
 for(const operation of operationIds){const settings=profile(custom,operation);assert.ok(Math.abs(settings.feed/(settings.rpm*2)-.03)<1e-10);assert.ok(Math.abs(Math.PI*4*settings.rpm/1000-200)<1e-7);}
 h.choose(h.tools[2].id,'graphite');assert.equal(h.node('feedPerTooth').value,'0.05');assert.ok(Math.abs(Number(h.node('cuttingSpeed').value)-Math.PI*18)<1e-8,'cone reference uses tip diameter');
 const manual=harness({coneNumber:9}),record=manual.choose(manual.tools[2].id,'aluminum');manual.edit('feed','900');assert.equal(manual.node('feedPerTooth').value,'');manual.edit('cuttingSpeed','60');assert.equal(manual.node('feed').value,'900');assert.equal(manual.node('cuttingSpeed').value,'60');manual.edit('plunge','100');manual.submit();
 const saved=savedRecord(manual,record.id);assert.equal(saved.needsReview,false);for(const operation of operationIds){const settings=profile(saved,operation);assert.equal(settings.feed,900);assert.ok(Math.abs(Math.PI*settings.rpm/1000-60)<1e-8);}
}
console.log('PASS: tool-linked preset editor, five materials per cutter, isolated save, per-operation profiles, custom material seeding, compact fields, current-operation apply, manual legacy initialization, guards, scoped restore, backups and concurrent changes.');

{
 const h=harness(),drill=saveLibraryTool(h.storage,{name:'Broca para madeira',toolNumber:4,tool:'drill',diameter:5,drillAngle:118,flute:52});
 Object.assign(h.current,drill,{operation:'drill',libraryToolId:drill.id,drillCycle:'peck',reach:null});
 h.ui.openForCurrent(drill.id);assert.equal(h.node('tool').value,drill.id);
 const original=h.choose(drill.id,'softwood');
 assert.deepEqual(h.node('operation').children.map(option=>option.value),['drill']);
 for(const key of ['stepPercent','depthPercent','plunge'])assert.equal(h.node(key).parentElement.hidden,true);
 assert.equal(h.node('drillPeck').parentElement.hidden,false);
 assert.equal(h.node('use').disabled,true);
 h.edit('rpm',3500);h.edit('feed',350);h.edit('drillPeck',4);h.submit();
 assert.deepEqual(savedRecord(h,original.id).operations.drill,{feed:350,rpm:3500,drillPeck:4});
 h.node('use').click();assert.deepEqual(h.applications.at(-1).change,{feed:350,rpm:3500,drillPeck:4});
 h.current.drillCycle='simple';h.ui.refresh();h.node('use').click();
 assert.deepEqual(h.applications.at(-1).change,{feed:350,rpm:3500});
 h.node('new').click();h.edit('name','Madeira de teste');h.edit('feed',400);h.submit();
 assert.equal(h.records.find(record=>record.name==='Madeira de teste').operations.drill.feed,400);
 h.choose(h.tools[0].id);assert.equal(h.node('stepPercent').parentElement.hidden,false);assert.equal(h.node('stepPercent').required,true);assert.equal(h.node('drillPeck').parentElement.hidden,true);
}
console.log('PASS: drilling preset form, material selection, custom material, and explicit apply for both cycles.');

{
 const h=harness(),v=saveLibraryTool(h.storage,{name:'Chanfrar',toolNumber:8,tool:'vbit',diameter:6,tipDiameter:.2,vAngle:90,flute:3,feed:600,plunge:120,rpm:12000});
 // Like applyLibraryTool, clear the previous mill's shank when the V-bit doesn't specify one.
 Object.assign(h.current,v,{operation:'chamfer',libraryToolId:v.id,reach:null,shankDiameter:v.shankDiameter??null,chamferWidth:.7});
 h.ui.openForCurrent(v.id);
 const original=h.choose(v.id,'softwood');
 assert.deepEqual(h.node('operation').children.map(option=>option.value),['chamfer']);
 for(const key of ['stepPercent','depthPercent','drillPeck'])assert.equal(h.node(key).parentElement.hidden,true);
 assert.equal(h.node('plunge').parentElement.hidden,false);
 assert.equal(h.node('use').disabled,true);
 h.edit('feed',590);h.edit('plunge',90);h.submit();
 assert.deepEqual(savedRecord(h,original.id).operations.chamfer,{feed:590,rpm:12000,plunge:90});
 assert.equal(h.node('use').disabled,false);
 h.current.shankDiameter=4;
 h.ui.refresh();
 assert.equal(h.node('use').disabled,true,'a different shank must block a mismatched chamfer preset');
 h.current.shankDiameter=null;
 h.ui.refresh();
 h.node('use').click();assert.deepEqual(h.applications.at(-1).change,{feed:590,rpm:12000,plunge:90});
 assert.equal(h.current.chamferWidth,.7);
 h.node('new').click();h.edit('name','Material para chanfro');h.edit('feed',450);h.submit();
 assert.equal(h.records.find(record=>record.name==='Material para chanfro').operations.chamfer.feed,450);
 h.choose(h.tools[0].id);assert.equal(h.node('stepPercent').parentElement.hidden,false);
}
console.log('PASS: chamfer cutter material presets require review and never replace geometry.');

{
 const h=harness(),drill=saveLibraryTool(h.storage,{name:'Helicoidal',toolNumber:20,tool:'drill',diameter:6,drillAngle:118,flute:20});
 Object.assign(h.current,drill,{operation:'drill',libraryToolId:drill.id,drillCycle:'peck',reach:null});
 h.ui.openForCurrent(drill.id);
 const initial=h.choose(drill.id,'softwood');
 h.edit('rpm',2400);h.edit('feed',300);h.edit('drillPeck',2);h.submit();
 const reamer=saveLibraryTool(h.storage,{...drill,drillKind:'reamer',name:'Alargador',drillAngle:90,drillTipDiameter:5.6},drill);
 const boring=saveLibraryTool(h.storage,{name:'Mandrilar',toolNumber:21,tool:'drill',drillKind:'boring',diameter:15,flute:18,flutes:1});
 Object.assign(h.current,reamer,{drillCycle:'ream'});
 h.ui.openForCurrent(reamer.id);
 assert.equal(h.node('tool').children.some(item=>item.value===boring.id),false);
 const changed=h.choose(reamer.id,'softwood');
 assert.equal(changed.id,initial.id);assert.equal(changed.needsReview,true);
 assert.equal(h.node('feed').value,'');assert.equal(h.node('rpm').value,'');
 assert.equal(h.node('drillPeck').parentElement.hidden,true);assert.equal(h.node('use').disabled,true);
 h.edit('feed',125);h.edit('rpm',1800);h.submit();
 assert.deepEqual(savedRecord(h,initial.id).operations.drill,{feed:125,rpm:1800,drillPeck:null});
 h.node('use').click();assert.deepEqual(h.applications.at(-1).change,{feed:125,rpm:1800});
 assert.equal(h.current.drillCycle,'ream');
}
console.log('PASS: drill subtype changes require new rates, hide peck and exclude boring tools.');

{
 const h=harness();
 const tap=saveLibraryTool(h.storage,{name:'M6 test',toolNumber:32,tool:'tap',tapKind:'cut',threadHand:'right',threadPitch:.75,
  pilotDiameter:5.25,tapLeadLength:2,diameter:6,flute:12,reach:25,shankDiameter:6,flutes:3,rpm:500});
 Object.assign(h.current,tap,{operation:'tap',libraryToolId:tap.id});
 h.ui.openForCurrent(tap.id);
 const original=h.choose(tap.id,'steel');
 assert.equal(h.node('feed').readOnly,true);assert.equal(h.node('rpm').value,'');
 for(const key of ['stepPercent','depthPercent','plunge','feedPerTooth','drillPeck'])assert.equal(h.node(key).parentElement.hidden,true,key);
 h.edit('rpm',350);assert.equal(h.node('feed').value,'262.5');h.submit();
 const record=savedRecord(h,original.id);
 assert.deepEqual(record.operations,{tap:{rpm:350}});assert.equal(record.needsReview,false);
 h.node('use').click();assert.deepEqual(h.applications.at(-1).change,{rpm:350});
 h.node('new').click();assert.equal(h.node('rpm').value,'');
 h.edit('name','Tap test material');h.edit('rpm',300);h.submit();
 assert.deepEqual(h.records.find(p=>p.name==='Tap test material').operations.tap,{rpm:300});
 h.choose(h.tools[0].id);assert.equal(h.node('feed').readOnly,false);assert.equal(h.node('feedPerTooth').parentElement.hidden,false);
}
console.log('PASS: tap presets keep only reviewed RPM and show synchronized feed.');

{
 const h=harness({empty:true}),tool=defaultLibraryTools()[0];
 h.storage.setItem(TOOL_LIBRARY_KEY,serializeToolLibrary([tool]));
 h.ui.refresh();
 setLanguage('tr',{persist:false});
 const original=h.choose(tool.id,'hardwood');
 assert.match(h.node('name').value,/^Sert ahşap · Düz uçlu/);
 h.edit('feed',1111);
 setLanguage('en',{persist:false});
 assert.match(h.node('name').value,/^Hardwood · Flat end mill/);
 assert.equal(h.node('feed').value,'1111');
 h.submit();
 assert.equal(savedRecord(h,original.id).name,original.name);
 assert.equal(profile(savedRecord(h,original.id)).feed,1111);
 h.edit('name','Madeira dura · teste');
 setLanguage('tr',{persist:false});
 assert.equal(h.node('name').value,'Madeira dura · teste');
 h.submit();
 assert.equal(savedRecord(h,original.id).name,'Madeira dura · teste');
 h.choose(tool.id,'hardwood');
 assert.equal(h.node('name').value,'Madeira dura · teste');
 setLanguage('en',{persist:false});
}
console.log('PASS: localized factory preset names remain view-only across saves, and custom names stay verbatim.');
