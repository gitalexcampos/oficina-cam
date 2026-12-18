import {translateText} from '../../../src/i18n/i18n.js';
import {MODEL_MAX_BYTES,modelFileFormat} from '../../../src/importers/model-import.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {normalize,parseSTL,rotateModel} from '../../../src/cam/engine.js';
import * as persistence from '../../../src/projects/project-persistence.js';
import {serializeProject as encodePortableProject,parseProject as decodePortableProject} from '../../../src/projects/project.js';

// Execute the app's file/session handlers with controlled I/O. The geometry is
// synthetic; these regressions never read or write a user's project files.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);
 assert.ok(match,'app function exists: '+name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){
  const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}
 }
 throw Error('Cannot isolate '+name);
}
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const namedError=(name,message=name)=>Object.assign(new Error(message),{name});
const plain=value=>JSON.parse(JSON.stringify(value));
function element(id=''){
 return {id,value:'',disabled:false,hidden:false,textContent:'',checked:false,children:[],attributes:{},dataset:{},style:{},listeners:{},clicks:0,
  addEventListener(type,callback){this.listeners[type]=callback;},dispatch(type,event={target:this}){return this.listeners[type]?.(event);},
  classList:{toggle(){},add(){},remove(){}},setAttribute(name,value){this.attributes[name]=String(value);},getAttribute(name){return this.attributes[name];},removeAttribute(name){delete this.attributes[name];},
  replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},after(){},
  click(){this.clicks++;if(!this.disabled)return this.onclick?.();},focus(){},scrollIntoView(){},parentElement:{classList:{toggle(){}}}
 };
}
const original=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
function stlFile(name='model.stl',triangles=original.triangles,lastModified=10){
 const text='solid test\n'+triangles.map(t=>'facet normal 0 0 1\nouter loop\n'+[0,3,6].map(i=>'vertex '+t.slice(i,i+3).join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid test';
 const bytes=new TextEncoder().encode(text).buffer;
 return {name,lastModified,size:bytes.byteLength,arrayBuffer:async()=>bytes,text:async()=>text};
}
function harness(names){
 const nodes=new Map(),messages=[],calls=[],writes=[],recoveries=[],timers=new Map();let now=0,nextTimer=0;
 const c={
  ...persistence,crypto:webcrypto,TextEncoder,Uint8Array,ArrayBuffer,structuredClone,Map,Set,WeakMap,Math,Number,Array,Object,JSON,Error,Promise,console,MODEL_MAX_BYTES,modelFileFormat,parseSTL,normalize,rotateModel,
  entries:[{id:1,name:'Original',parameters:{feed:800},result:{paths:[{x:1,y:1,z:0}]}}],editingId:1,editingDirty:true,draftPending:false,selectedOperationId:1,result:{paths:[]},worker:null,cavityWorker:null,
  projectSource:null,linkedSTLHandle:null,projectDirty:true,projectRestoring:false,projectIOBusy:false,projectIOVersion:0,recalculationRun:null,recalculationProgress:null,
  projectFileHandle:null,projectAutosaveEnabled:false,projectRevision:0,projectSessionVersion:0,projectAutosave:null,projectWriteTail:Promise.resolve(),projectRecovery:null,projectSaveMessage:'',
  originalModel:structuredClone(original),model:structuredClone(original),appliedRotation:[0,0,0],rotationPending:false,version:0,
  $(id){if(!nodes.has(id))nodes.set(id,element(id));return nodes.get(id);},
  document:{createElement:()=>element(),querySelectorAll:()=>[],addEventListener(){},visibilityState:'visible'},
  window:{confirm:()=>true,addEventListener(){}},
  camWorkspace:{open(...args){calls.push(['open',...args]);},close(){},sync(){}},
  status(message,kind='info'){messages.push({message,kind});},
  projectMessage(message,kind='info'){messages.push({message,kind});},
  updateProjectUI(){},renderProgram(){calls.push(['render']);},draw(){},updateModelLabels(){},
  markProjectChanged(){if(!c.projectRestoring){c.projectDirty=true;c.projectRevision++;}},
  clearTimeout(id){timers.delete(id);},setTimeout(callback,ms=0){const id=++nextTimer;timers.set(id,{at:now+ms,callback});return id;},
  Date:class extends Date{static now(){return now;}},
  canPickSTL:()=>true,showSTLPicker:async()=>{calls.push(['stlPicker']);return {file:stlFile(),handle:{kind:'file',name:'model.stl'}};},
  readLinkedSTL:handle=>handle.getFile(),rememberSTLHandle:async()=>true,recallSTLHandle:async()=>null,
  canPickProjectOpen:()=>true,canPickProjectSave:()=>true,
  writeProjectHandle:async(handle,raw,options)=>{writes.push({handle,raw,options});},
  saveProjectRecovery:async record=>{recoveries.push(record);return record;},readProjectRecovery:async()=>null,
  serializeProject:state=>JSON.stringify(state),parseProject:raw=>JSON.parse(raw),PROJECT_MAX_BYTES:40*1024*1024,
  captureProjectState(){return {name:c.$('project-name').value,source:c.projectSource,originalModel:c.originalModel,rotation:c.appliedRotation,draft:{name:c.$('operation-name').value,parameters:{feed:Number(c.$('feed').value)}},operations:c.entries.map(({id,name,parameters})=>({id,name,parameters}))};},
  applyProjectState(data,rotated){calls.push(['applyProject',data.name]);c.$('project-name').value=data.name;c.projectSource=data.source??null;c.linkedSTLHandle=null;c.originalModel=data.originalModel;c.model=rotated;c.entries=data.operations;c.$('operation-name').value=data.draft.name;c.$('feed').value=String(data.draft.parameters.feed);c.projectDirty=false;c.version++;},
  replaceProjectModel(model,name,metadata,handle){calls.push(['replaceModel',model,name]);c.model=model;c.projectSource=metadata;c.linkedSTLHandle=handle;c.entries=c.entries.map(entry=>({...entry,result:null}));c.projectDirty=true;return 0;},
  setModel(model,name){calls.push(['setModel',model,name]);c.originalModel=model;c.model=model;},
 };
 c.$('project-name').value='Projeto A';c.$('operation-name').value='Rascunho não salvo';c.$('feed').value='999';
 if(names.includes('loadSTLFile'))names=[...new Set([...names,'stlFingerprint','sameSTLGeometry'])];
 Object.assign(c,{translateText,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null});vm.createContext(c);vm.runInContext([...names,'currentModelName'].map(appFunction).join('\n'),c);
 async function tick(ms){const until=now+ms;for(;;){const due=[...timers].filter(([,timer])=>timer.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;timers.delete(due[0]);now=due[1].at;due[1].callback();await flush();}now=until;await flush();}
 function enableAutosave(){c.projectAutosave=persistence.createProjectAutosave({save:token=>c.autosaveProject(token),setTimer:c.setTimeout,clearTimer:c.clearTimeout,now:()=>now});return c.projectAutosave;}
 return {c,nodes,messages,calls,writes,recoveries,timers,tick,enableAutosave};
}

// A regular import displays the picker without reading an old source handle.
{
 const h=harness(['loadSTLFile','requestSTL']),c=h.c;
 c.entries=[];
 c.linkedSTLHandle={kind:'file',getFile:async()=>{throw Error('Import must not read the old handle');}};
 await c.requestSTL(false);
 assert.equal(h.calls.filter(call=>call[0]==='stlPicker').length,1);
 assert.equal(h.messages.at(-1).kind,'success');
}

// Clicking the model panel's file input must use the linked picker too. A
// conventional input only returns an immutable File and cannot be reread later.
{
 const h=harness(['loadSTLFile','requestSTL','requestSTLInput']),c=h.c,file=stlFile();c.entries=[];
 const links=new Map();let reads=0,picks=0,prevented=0;
 const handle={kind:'file',name:file.name,getFile:async()=>{reads++;return file;}};
 c.showSTLPicker=()=>{picks++;return Promise.resolve({file,handle});};
 c.rememberSTLHandle=async(key,value)=>{links.set(key,value);return true;};
 c.recallSTLHandle=async key=>links.get(key)??null;
 assert.match(source,/\$\('file'\)\.onclick=requestSTLInput/);
 c.$('file').onclick=c.requestSTLInput;
 const pending=c.$('file').onclick({isTrusted:true,preventDefault(){prevented++;}});
 assert.equal(picks,1,'the linked picker starts within the original click activation');
 assert.equal(prevented,1,'the ordinary input chooser is suppressed when a linked picker is available');
 await pending;assert.equal(c.linkedSTLHandle,handle);assert.equal(links.get(c.projectSource.key),handle);
 await c.requestSTL(true);assert.equal(reads,1);assert.equal(picks,1);
 c.linkedSTLHandle=null;await c.requestSTL(true);
 assert.equal(reads,2,'a remembered source handle is reread after reopening the project');
 assert.equal(c.linkedSTLHandle,handle);assert.equal(picks,1,'unchanged rereads do not open another chooser');
}
{
 const h=harness(['loadSTLFile','requestSTL','requestSTLInput']),c=h.c;c.entries=[];let prevented=0;
 c.canPickSTL=()=>false;
 assert.equal(c.requestSTLInput({isTrusted:true,preventDefault(){prevented++;}}),undefined);
 assert.equal(prevented,0,'unsupported browsers keep the normal file input');
 assert.equal(h.calls.some(call=>call[0]==='stlPicker'),false);
 c.canPickSTL=()=>true;c.$('file').onclick=c.requestSTLInput;
 let picks=0;c.showSTLPicker=async()=>{picks++;throw namedError('SecurityError');};
 await c.requestSTLInput({isTrusted:true,preventDefault(){prevented++;}});
 assert.equal(picks,1);assert.equal(c.$('file').clicks,1,'failed native picker falls back once, without recursively intercepting its programmatic click');
 c.showSTLPicker=async()=>{throw namedError('AbortError');};c.$('file').clicks=0;
 await c.requestSTLInput({isTrusted:true,preventDefault(){}});
 assert.equal(c.$('file').clicks,0,'canceling the linked picker never opens a second chooser');
}

// Checking the linked model is a read operation when its content is unchanged:
// retain ready paths, the in-progress operation edit, and the user's selection.
{
 const h=harness(['loadSTLFile','requestSTL']),c=h.c,file=stlFile(),handle={kind:'file',name:file.name,getFile:async()=>file};
 await c.loadSTLFile(file,handle,false);
 const model=c.model,entries=c.entries,path=c.entries[0].result;
 c.$('feed').value='1234';c.projectDirty=false;c.editingDirty=true;
 h.calls.length=0;
 await c.requestSTL(true);
 assert.equal(c.model,model,'unchanged refresh preserves model identity');
 assert.equal(c.entries,entries,'unchanged refresh preserves saved operations');
 assert.equal(c.entries[0].result,path,'unchanged refresh preserves calculated paths');
 assert.equal(c.$('feed').value,'1234');assert.equal(c.editingDirty,true);assert.equal(c.projectDirty,false);
 assert.equal(h.calls.some(call=>call[0]==='stlPicker'||call[0]==='replaceModel'),false);
 assert.match(h.messages.at(-1).message,/sem altera|não (?:foi |houve |teve )?altera|nenhuma altera/i);
}

// A timestamp alone is insufficient: an STL can be overwritten in place while
// retaining its byte count and modification time. Actual geometry must update.
{
 const h=harness(['loadSTLFile','requestSTL']),c=h.c,file=stlFile();let linkedFile=file;
 const handle={kind:'file',name:file.name,getFile:async()=>linkedFile};
 await c.loadSTLFile(file,handle,false);
 linkedFile=stlFile(file.name,original.triangles.map(t=>t.map((v,i)=>i%3===2?v*1.25:v)),file.lastModified);
 assert.equal(linkedFile.size,file.size,'same-size replacement fixture');
 await c.requestSTL(true);
 assert.equal(h.calls.filter(call=>call[0]==='replaceModel').length,1);
 assert.equal(c.entries[0].result,null,'changed model invalidates old paths');
 assert.equal(c.$('feed').value,'999','refresh retains draft parameters');
 assert.equal(c.editingDirty,true);assert.equal(c.linkedSTLHandle,handle);
}

// A missing link/file may ask for a replacement; a corrupt linked STL or an
// unexpected read failure must report the problem without choosing another.
for(const failure of [null,namedError('NotFoundError')]){
 const h=harness(['loadSTLFile','requestSTL']),c=h.c;
 if(failure)c.linkedSTLHandle={kind:'file',getFile:async()=>{throw failure;}};
 await c.requestSTL(true);
 assert.equal(h.calls.filter(call=>call[0]==='stlPicker').length,1,'missing source requests a replacement');
}
for(const failure of [namedError('NotReadableError','Drive temporariamente ocupado'),namedError('UnknownError','Erro inesperado'),namedError('NotAllowedError','Leitura não autorizada'),namedError('SecurityError','Permissão indisponível')]){
 const h=harness(['loadSTLFile','requestSTL']),c=h.c,old=c.model;
 const handle={kind:'file',getFile:async()=>{throw failure;}};c.linkedSTLHandle=handle;
 await c.requestSTL(true);
 assert.equal(c.model,old);assert.equal(c.linkedSTLHandle,handle,'a temporary error does not erase the source link');
 assert.equal(h.calls.some(call=>call[0]==='stlPicker'),false,'unexpected read error never silently opens a different file');
 assert.equal(h.messages.at(-1).kind,'error');
}
{
 const h=harness(['loadSTLFile','requestSTL']),c=h.c,old=c.model;
 c.linkedSTLHandle={kind:'file',getFile:async()=>({name:'corrupt.stl',size:2,lastModified:1,arrayBuffer:async()=>new ArrayBuffer(2)})};
 await c.requestSTL(true);
 assert.equal(c.model,old);assert.equal(h.calls.some(call=>call[0]==='stlPicker'),false);
 assert.equal(c.entries[0].result.paths.length,1);assert.match(h.messages.at(-1).message,/STL inválido/);
}

// Results of a slow disk/permission read cannot replace a different model or
// project that became current while the operation was waiting.
for(const changed of ['version','projectIOVersion']){
 const h=harness(['loadSTLFile','requestSTL']),c=h.c,read=deferred(),file=stlFile(),old=c.model;
 c.linkedSTLHandle={kind:'file',getFile:()=>read.promise};
 const pending=c.requestSTL(true);c[changed]++;read.resolve(file);await pending;
 assert.equal(c.model,old);assert.equal(h.calls.some(call=>call[0]==='replaceModel'),false);
 assert.match(h.messages.at(-1).message,/mudou/);
}

const persistenceHandlers=['markProjectChanged','projectSaveStatus','projectDocumentName','queueProjectWrite','showProjectRecovery','persistProjectSnapshot','projectSnapshot','savedProjectMessage','autosaveProject','saveProjectFile','resetProjectPersistence','openProjectFile','requestProjectOpen','recoverProject'];
function projectFile(name='Projeto B',source=null){
 const data={name,source,originalModel:original,rotation:[0,0,0],draft:{name:'Rascunho de '+name,parameters:{feed:600}},operations:[]},raw=JSON.stringify(data);
 return {name:name+'.ofcam',size:raw.length,text:async()=>raw};
}

// Opening a real portable document must not depend on the originating PC's
// STL, permissions or optional handle database, even when that DB never replies.
for(const sourceState of ['missing','denied','changed','cache-error','cache-pending']){
 const h=harness(persistenceHandlers),c=h.c,lookup=deferred();let lookups=0,sourceReads=0,sourcePrompts=0,settled=false;
 const parameters={operation:'parallel',tool:'flat',diameter:4,flute:15,flutes:2,feed:600,step:.5,areaMode:'faces',areaFaces:[0]};
 const state={name:'Projeto portátil',modelName:'STL incorporado.stl',originalModel:original,rotation:[20,-10,30],setup:{marginX:1,marginY:2,top:0,bottomMargin:0},source:{key:'outro-pc-stl',name:'original-removido.stl',size:1024,lastModified:1},draft:{name:'Acabamento',toolNumber:1,parameters},operations:[{id:7,name:'Região salva',toolNumber:1,parameters}],tools:[]};
 const raw=encodePortableProject(state),file={name:'Transferido.ofcam',size:new TextEncoder().encode(raw).byteLength,text:async()=>raw},projectHandle={kind:'file',name:file.name};
 const sourceHandle={kind:'file',name:state.source.name,queryPermission:async()=>{sourcePrompts++;return 'denied';},getFile:async()=>{sourceReads++;if(sourceState==='denied')throw namedError('NotAllowedError');return stlFile('changed.stl',[[0,0,0,2,0,1,2,2,1]],99);}};
 c.parseProject=decodePortableProject;c.linkedSTLHandle=sourceHandle;
 c.recallSTLHandle=async()=>{lookups++;if(sourceState==='cache-error')throw namedError('SecurityError');if(sourceState==='cache-pending')return lookup.promise;return sourceState==='missing'?null:sourceHandle;};
 c.readLinkedSTL=async()=>{sourceReads++;throw Error('Opening a project must use its embedded model.');};
 const task=c.openProjectFile(file,projectHandle).then(()=>{settled=true;});await flush();
 assert.equal(settled,true,sourceState+': external source cache cannot delay project opening');await task;
 assert.equal(lookups,0,sourceState+': source links are looked up only on explicit STL refresh');assert.equal(sourceReads,0);assert.equal(sourcePrompts,0);
 assert.equal(c.projectIOBusy,false);assert.equal(c.projectFileHandle,projectHandle,'the .ofcam save destination remains linked');assert.equal(c.linkedSTLHandle,null,'an unrelated prior STL handle is discarded');
 assert.deepEqual(plain(c.originalModel),original);assert.deepEqual(plain(c.model),rotateModel(original,state.rotation));assert.deepEqual(plain(c.entries),decodePortableProject(raw).operations);
 assert.deepEqual(plain(c.projectSource),state.source,'source metadata remains available for a later explicit refresh');
 assert.equal(c.$('project-name').value,state.name);assert.equal(c.$('feed').value,'600');assert.equal(c.projectDirty,false);assert.equal(c.projectAutosaveEnabled,true);assert.equal(h.messages.at(-1).kind,'success');
 assert.equal(h.calls.some(call=>call[0]==='stlPicker'),false);assert.equal(c.$('stl-update-file').clicks,0);assert.equal(c.$('file').clicks,0);
}

// The first save activates autosave. Rapid edits coalesce into one snapshot,
// including the unfinished operation and linked STL, without per-key writes.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();
 const handle={kind:'file',name:'Projeto A.ofcam'},sourceHandle={kind:'file',name:'model.stl'};
 c.showProjectSavePicker=async()=>handle;c.linkedSTLHandle=sourceHandle;c.projectSource={key:'source-A',name:'model.stl'};
 c.markProjectChanged();await h.tick(10000);assert.equal(h.writes.length,0,'autosave is inactive before first save');
 await c.saveProjectFile();assert.equal(h.writes.length,1);assert.equal(c.projectFileHandle,handle);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectDirty,false);
 c.$('feed').value='1001';c.markProjectChanged();await h.tick(2000);c.$('feed').value='1002';c.markProjectChanged();await h.tick(3999);assert.equal(h.writes.length,1);
 await h.tick(1);assert.equal(h.writes.length,2);assert.equal(JSON.parse(h.writes[1].raw).draft.parameters.feed,1002);
 assert.equal(JSON.parse(h.writes[1].raw).draft.name,'Rascunho não salvo');assert.equal(h.recoveries.at(-1).sourceHandle,sourceHandle);assert.equal(c.projectDirty,false);
 assert.deepEqual(plain(JSON.parse(h.writes[1].raw).source),{key:'source-A',name:'model.stl'});
}

// A native filename is independent of the portable project title. Save As
// suggests the title, and saving again reuses its handle without another picker.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();let picks=0;
 const first={kind:'file',name:'Nome escolhido.ofcam'},second={kind:'file',name:'Outro nome.ofcam'};
 const suggestions=[];c.showProjectSavePicker=async name=>{picks++;suggestions.push(name);return picks===1?first:second;};
 await c.saveProjectFile();assert.equal(picks,1);assert.equal(c.$('project-name').value,'Projeto A');assert.equal(h.writes[0].handle,first);assert.equal(JSON.parse(h.writes[0].raw).name,'Projeto A');assert.equal(h.recoveries[0].name,first.name);
 c.$('feed').value=1200;c.markProjectChanged();await c.saveProjectFile();assert.equal(picks,1);assert.equal(h.writes.at(-1).handle,first);
 await c.saveProjectFile({saveAs:true});assert.equal(picks,2);assert.equal(c.$('project-name').value,'Projeto A');assert.equal(c.projectFileHandle,second);assert.equal(JSON.parse(h.writes.at(-1).raw).name,'Projeto A');assert.deepEqual(suggestions,['Projeto A.ofcam','Projeto A.ofcam']);
}

// Opening a project enables autosave immediately. A write permission request
// belongs to the opening gesture, and is never repeated by background saves.
for(const granted of [true,false]){
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();let permission='prompt',prompts=0,picks=0,diskWrites=0;
 const file=projectFile('Nome do arquivo'),handle={kind:'file',name:file.name,getFile:async()=>file,queryPermission:async()=>permission,requestPermission:async()=>{prompts++;return permission=granted?'granted':'denied';},createWritable:async()=>({write:async()=>{diskWrites++;},close:async()=>{}})};
 c.showProjectOpenPicker=()=>persistence.showProjectOpenPicker({showOpenFilePicker:async()=>{picks++;return [handle];}});c.writeProjectHandle=persistence.writeProjectHandle;
 const result=await c.requestProjectOpen();assert.equal(result.ok,true);assert.equal(c.projectAutosaveEnabled,true);assert.equal(prompts,1);assert.equal(picks,1);assert.equal(diskWrites,0);assert.equal(c.$('project-name').value,'Nome do arquivo');
 c.$('feed').value=1400;c.markProjectChanged();await h.tick(4000);assert.equal(diskWrites,granted?1:0);assert.equal(h.recoveries.length,1);assert.equal(JSON.parse(h.recoveries[0].raw).draft.parameters.feed,1400);assert.equal(prompts,1);assert.equal(picks,1);assert.equal(c.projectDirty,false);
 if(granted)assert.match(c.projectSaveMessage,/Salvo automaticamente.*no arquivo/);else{assert.match(c.projectSaveMessage,/arquivo não foi atualizado/);assert.equal(c.$('project-autosave-status').dataset.kind,'warning');}
 c.$('feed').value=1500;c.markProjectChanged();await h.tick(4000);assert.equal(prompts,1);assert.equal(h.recoveries.length,2);assert.equal(diskWrites,granted?2:0);
}

// First-save cancellation leaves the name, destination and pending state intact.
for(const native of [true,false]){
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();const before=c.$('project-name').value;let downloads=0;
 c.canPickProjectSave=()=>native;c.showProjectSavePicker=async()=>{throw namedError('AbortError');};c.window.prompt=()=>null;c.downloadProject=()=>downloads++;
 const result=await c.saveProjectFile();assert.equal(result.cancelled,true);assert.equal(c.$('project-name').value,before);assert.equal(c.projectFileHandle,null);assert.equal(c.projectAutosaveEnabled,false);assert.equal(c.projectDirty,true);assert.equal(h.recoveries.length,0);assert.equal(downloads,0);
}

// The download prompt edits the document title, sanitizing only its filename.
// A canceled Save As leaves both the title and autosave destination intact.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();const downloads=[];let prompts=0;
 c.canPickProjectSave=()=>false;c.window.prompt=(label,value)=>{prompts++;assert.equal(label,'Nome do projeto');assert.equal(value,'Projeto A');return 'Projeto portátil: Cruz / São José';};c.downloadProject=(raw,name)=>downloads.push({raw,name});
 await c.saveProjectFile();assert.equal(prompts,1);assert.equal(downloads[0].name,'Projeto portátil- Cruz - São José.ofcam');assert.equal(c.$('project-name').value,'Projeto portátil: Cruz / São José');assert.equal(JSON.parse(downloads[0].raw).name,'Projeto portátil: Cruz / São José');
 await c.saveProjectFile();assert.equal(prompts,1);assert.equal(downloads.length,2);assert.equal(downloads[1].name,downloads[0].name);
 c.$('feed').value='1400';c.markProjectChanged();const revision=c.projectRevision,recovery=h.recoveries.at(-1);
 c.window.prompt=(label,value)=>{assert.equal(label,'Nome do projeto');assert.equal(value,'Projeto portátil: Cruz / São José');return null;};
 const cancelled=await c.saveProjectFile({saveAs:true});assert.equal(cancelled.cancelled,true);assert.equal(c.projectRevision,revision);assert.equal(c.projectDirty,true);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectDocumentName(),downloads[0].name);assert.equal(h.recoveries.at(-1),recovery);assert.equal(downloads.length,2);
 await h.tick(4000);assert.equal(JSON.parse(h.recoveries.at(-1).raw).name,'Projeto portátil: Cruz / São José');assert.equal(h.recoveries.at(-1).name,downloads[0].name);
 c.window.prompt=()=> 'Outro título: acabamento';await c.saveProjectFile({saveAs:true});assert.equal(c.$('project-name').value,'Outro título: acabamento');assert.equal(downloads.at(-1).name,'Outro título- acabamento.ofcam');assert.equal(JSON.parse(downloads.at(-1).raw).name,'Outro título: acabamento');
}

// Editing the title uses the current destination until Save As. Opening a file
// renamed elsewhere and recovering it both retain the stored project title.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();const handle={kind:'file',name:'Arquivo independente.ofcam'};c.projectFileHandle=handle;c.projectAutosaveEnabled=true;
 c.$('project-name').value='Peça: edição final';c.markProjectChanged();await h.tick(4000);
 assert.equal(h.writes.at(-1).handle,handle);assert.equal(JSON.parse(h.writes.at(-1).raw).name,'Peça: edição final');
 const raw=h.writes.at(-1).raw,file={name:'Renomeado em outro PC.ofcam',size:raw.length,text:async()=>raw};
 await c.openProjectFile(file);assert.equal(c.$('project-name').value,'Peça: edição final');assert.equal(c.projectDocumentName(),file.name);assert.equal(c.projectAutosaveEnabled,true);
 c.$('feed').value='1700';c.markProjectChanged();await h.tick(4000);assert.equal(JSON.parse(h.recoveries.at(-1).raw).name,'Peça: edição final');assert.equal(h.recoveries.at(-1).name,file.name);
 c.$('project-name').value='Título temporário';await c.recoverProject();assert.equal(c.$('project-name').value,'Peça: edição final');
 let suggestion;c.showProjectSavePicker=async name=>{suggestion=name;return handle;};await c.saveProjectFile({saveAs:true});assert.equal(suggestion,'Peça- edição final.ofcam');assert.equal(c.$('project-name').value,'Peça: edição final');
}

// An edit made while the disk is writing must remain pending, and the next
// serialized write must carry that newer draft instead of declaring it saved.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();c.projectAutosaveEnabled=true;c.projectFileHandle={kind:'file',name:'A.ofcam'};
 const firstWrite=deferred();let active=0,maximumActive=0;
 c.writeProjectHandle=async(handle,raw)=>{h.writes.push({handle,raw});active++;maximumActive=Math.max(active,maximumActive);if(h.writes.length===1)await firstWrite.promise;active--;};
 c.$('feed').value='1001';c.markProjectChanged();await h.tick(4000);assert.equal(h.writes.length,1);
 c.$('feed').value='1002';c.markProjectChanged();firstWrite.resolve();await flush();
 assert.equal(c.projectDirty,true,'older saved revision cannot clear newer dirty state');
 await h.tick(4000);assert.equal(h.writes.length,2);assert.equal(maximumActive,1);assert.equal(c.projectDirty,false);
 assert.deepEqual(h.writes.map(write=>JSON.parse(write.raw).draft.parameters.feed),[1001,1002]);
}

// Opening a different project while autosave is writing keeps each destination
// attached to its original snapshot. Old recovery must never overwrite new.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();
 const handleA={kind:'file',name:'A.ofcam'},handleB={kind:'file',name:'B.ofcam'},firstWrite=deferred();
 c.projectFileHandle=handleA;c.projectAutosaveEnabled=true;
 c.writeProjectHandle=async(handle,raw)=>{h.writes.push({handle,raw});if(handle===handleA)await firstWrite.promise;};
 c.markProjectChanged();await h.tick(4000);assert.equal(h.writes.length,1);
 await c.openProjectFile(projectFile('B'),handleB);assert.equal(c.projectFileHandle,handleB);assert.equal(c.$('project-name').value,'B');assert.equal(c.projectDirty,false);
 const newSave=c.saveProjectFile();await flush();assert.equal(h.writes.length,1,'new project save waits for old write to finish');
 firstWrite.resolve();await newSave;await flush();
 assert.deepEqual(h.writes.map(write=>[write.handle.name,JSON.parse(write.raw).name]),[['A.ofcam','Projeto A'],['B.ofcam','B']]);
 assert.equal(h.recoveries.length,1,'the stale session does not write a recovery record');assert.equal(JSON.parse(h.recoveries[0].raw).name,'B');
 assert.equal(c.projectFileHandle,handleB);assert.equal(c.projectDirty,false);
}

// Cancellation or failure cannot change the active save destination. If the
// browser copy succeeds but a disk write fails, it must explicitly say so.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();
 const handleA={kind:'file',name:'A.ofcam'},handleB={kind:'file',name:'B.ofcam'};c.projectFileHandle=handleA;c.projectAutosaveEnabled=true;
 c.showProjectSavePicker=async()=>{throw namedError('AbortError');};await c.saveProjectFile({saveAs:true});assert.equal(c.projectFileHandle,handleA);assert.equal(h.writes.length,0);
 c.showProjectSavePicker=async()=>handleB;c.writeProjectHandle=async()=>{throw namedError('NotAllowedError','Sem permissão');};
 await c.saveProjectFile({saveAs:true});assert.equal(c.projectFileHandle,handleA,'failed Save As retains previous destination');assert.equal(h.recoveries.length,1);
 assert.equal(h.recoveries[0].projectHandle,handleA,'recovery retains the existing destination when Save As fails');
 assert.equal(h.recoveries[0].name,'A.ofcam');assert.equal(JSON.parse(h.recoveries[0].raw).name,'Projeto A','failed Save As does not rename the recovered project to the uncommitted destination');assert.equal(c.$('project-name').value,'Projeto A');
 assert.match(c.projectSaveMessage,/arquivo não foi atualizado/);assert.equal(c.$('project-autosave-status').dataset.kind,'warning');
}

// Project read/picker races must be detected for edits that do not invalidate
// the CAM worker version, such as a draft name or view adjustment.
for(const phase of ['picker','read']){
 const h=harness(persistenceHandlers),c=h.c,pending=deferred();let task;
 if(phase==='picker'){c.showProjectOpenPicker=()=>pending.promise;task=c.requestProjectOpen();}
 else task=c.openProjectFile({...projectFile(),text:()=>pending.promise});
 c.$('operation-name').value='Edição durante a leitura';c.markProjectChanged();
 pending.resolve(phase==='picker'?{file:projectFile(),handle:{kind:'file'}}:await projectFile().text());await task;
 assert.equal(c.$('project-name').value,'Projeto A');assert.equal(c.$('operation-name').value,'Edição durante a leitura');assert.equal(c.projectDirty,true);
 assert.equal(h.calls.some(call=>call[0]==='applyProject'),false);assert.match(h.messages.at(-1).message,/mudou/);
}

// Browsers without native save handles download only on an explicit save;
// subsequent autosaves update the local recovery, without repeated downloads.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();const downloads=[];
 c.canPickProjectSave=()=>false;c.downloadProject=(raw,name)=>downloads.push({raw,name});
 await c.saveProjectFile();assert.equal(downloads.length,1);assert.equal(h.recoveries.length,1);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectFileHandle,null);
 c.$('feed').value='1111';c.markProjectChanged();await h.tick(4000);
 assert.equal(downloads.length,1);assert.equal(h.writes.length,0);assert.equal(h.recoveries.length,2);assert.equal(JSON.parse(h.recoveries[1].raw).draft.parameters.feed,1111);
 assert.match(c.projectSaveMessage,/Recuperação salva neste navegador/);assert.equal(c.projectDirty,false);
}

// A save is never reported as durable when both disk and local recovery fail.
// For a first save this must also leave automatic protection disabled.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();
 c.showProjectSavePicker=async()=>({kind:'file',name:'A.ofcam'});
 c.writeProjectHandle=async()=>{throw namedError('NotAllowedError','Sem permissão de escrita');};c.saveProjectRecovery=async()=>{throw namedError('QuotaExceededError','Sem espaço no navegador');};
 await c.saveProjectFile();assert.equal(c.projectDirty,true);assert.equal(c.projectAutosaveEnabled,false);assert.equal(c.projectFileHandle,null);assert.equal(c.projectIOBusy,false);
 assert.equal(c.$('project-autosave-status').dataset.kind,'error');assert.equal(h.messages.at(-1).kind,'error');assert.match(h.messages.at(-1).message,/Não foi possível salvar/);
}

// Recovery is explicitly chosen, preserves embedded model/draft/source handle,
// and becomes the new session rather than writing through a previous handle.
{
 const h=harness(persistenceHandlers),c=h.c;h.enableAutosave();const handle={kind:'file',name:'B.ofcam'},sourceHandle={kind:'file',name:'linked.stl'};
 c.projectRecovery={raw:await projectFile('Recuperado',{key:'source-B',name:'linked.stl'}).text(),name:'B.ofcam',savedAt:1,projectHandle:handle,sourceHandle};
 c.window.confirm=()=>false;await c.recoverProject();assert.equal(c.$('project-name').value,'Projeto A');assert.equal(c.projectSessionVersion,0);
 c.window.confirm=()=>true;await c.recoverProject();assert.equal(c.$('project-name').value,'Recuperado');assert.equal(c.projectFileHandle,handle);assert.equal(c.linkedSTLHandle,sourceHandle);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.$('operation-name').value,'Rascunho de Recuperado');
 c.$('feed').value='700';c.markProjectChanged();await h.tick(4000);assert.equal(h.writes.at(-1).handle,handle);assert.equal(JSON.parse(h.writes.at(-1).raw).draft.parameters.feed,700);
}

console.log('File session: unchanged/changed STL refresh, regular import, I/O races, debounced autosave, destination isolation and recovery OK.');
