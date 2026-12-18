import {translateText} from '../../../src/i18n/i18n.js';
import {defaultMachineProfile,validateMachineProfile} from '../../../src/machines/machine-profile.js';
import {getPostProcessor} from '../../../src/postprocessors/post-processors.js';
import assert from 'node:assert/strict';
import {validateFixtures} from '../../../src/safety/fixtures.js';
import fs from 'node:fs';
import vm from 'node:vm';
import {initStartupUI} from '../../../src/app/startup.js';
import {normalize,rotateModel} from '../../../src/cam/engine.js';
import {selectedCavities} from '../../../src/cam/3d/cavity.js';
import {cutterLabel} from '../../../src/tools/cutter.js';
import {updateSetupParameters} from '../../../src/projects/setup-update.js';
import {pickLocalFileInput} from '../../../src/projects/project-files.js';
import {defaultLibraryTools,validateLibraryTool} from '../../../src/tools/tool-library.js';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {writeProjectHandle,createProjectAutosave,projectSuggestedFilename,projectWritePermission} from '../../../src/projects/project-persistence.js';

// Real startup callbacks, project capture/save/recover/apply functions and
// portable encoding run together. Only browser DOM and file/storage I/O are
// doubled; no user file or persistent browser database is touched.
const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){const candidate=source.slice(start,end);try{new vm.Script(candidate);return candidate;}catch{}}
 throw Error('Cannot isolate '+name);
}
const startupStatement=source.match(/startupUI=initStartupUI\(\{[\s\S]*?\n\}\);/)?.[0];assert.ok(startupStatement,'the app wires the real startup callbacks');
const plain=value=>JSON.parse(JSON.stringify(value)),settle=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const abort=()=>Object.assign(Error('O usuário cancelou o seletor.'),{name:'AbortError'});
const model=normalize([[0,0,0,12,0,4,12,10,4],[0,0,0,12,10,4,0,10,0]]);
const base={operation:'parallel',libraryToolId:'',pathControl:'continuous',tool:'ball',diameter:4,flute:12,flutes:2,reach:40,taperAngle:4.18,step:.5,resolution:.5,feed:1800,plunge:300,rpm:15000,safe:12,depth:2,allowance:.2,marginX:1,marginY:2,top:0,bottomMargin:0,direction:'x',meshMode:'adaptive',meshTolerance:.01,originAxis:'x+',originRef:'stock',originPoint:4,originZ:'stock-top',originX:0,originY:0,originZValue:0,limitTopRef:'stock-top',limitTopOffset:0,limitBottomRef:'model-bottom',limitBottomOffset:0,areaMode:'stock',areaFaces:[],faceZ:0,faceExtension:1,facePattern:'zigzag',faceSelectionMode:'curved',faceAngle:20,contourPasses:5,contourHeight:'surface',adaptiveLoad:1.6,adaptiveFineStep:1,adaptiveHelixDiameter:2,adaptiveRampAngle:3};
const backupModel=normalize([[0,0,0,6,0,3.000765,6,8,3.000765],[0,0,0,6,8,3.000765,0,8,0]]);
const backupState={name:'Trabalho anterior',modelName:'Malha anterior.stl',originalModel:backupModel,rotation:[0,0,45],setup:{marginX:2,marginY:1,top:.5,bottomMargin:1,originRef:'stock',originPoint:8,originZ:'stock-top',originAxis:'y-'},source:{key:'previous-stl',name:'original-removido.stl',size:1024,lastModified:1},draft:{name:'Rascunho anterior',toolNumber:2,editingId:null,editingDirty:false,pending:true,parameters:{...base,feed:1100}},operations:[{id:4,name:'Desbaste anterior',toolNumber:1,selected:false,parameters:{...base,operation:'rough',tool:'flat',flute:15,flutes:3,feed:1350}},{id:7,name:'Acabamento anterior',toolNumber:2,selected:true,parameters:{...base,areaMode:'faces',areaFaces:[0],step:.1,feed:1450}}],tools:defaultLibraryTools()};
const backupRaw=serializeProject(backupState);
function diskHandle(name='Novo.ofcam'){
 let disk=null,staged=null;const calls=[];
 const handle={kind:'file',name,async getFile(){calls.push('read');throw Error('Saving a new project must not read an existing file.');},async queryPermission(){calls.push('permission');return 'granted';},async createWritable(){calls.push('create');return {async write(raw){calls.push('write');staged=raw;},async close(){calls.push('close');disk=staged;},async abort(){calls.push('abort');staged=null;}};}};
 return {handle,calls,get raw(){return disk;}};
}
function harness(){
 const nodes=new Map(),messages=[],calls=[],recoveries=[],downloads=[],timers=new Map(),listeners=new Map();let now=1000,timerId=0;
 const doc={activeElement:null};
 function element(tag='div'){
  const node={tagName:tag.toUpperCase(),id:'',children:[],parentElement:null,attributes:{},dataset:{},style:{},hidden:false,disabled:false,checked:false,inert:false,textContent:'',listeners:{},classList:{toggle(){},add(){},remove(){}},
   get value(){return this._value??'';},set value(value){this._value=String(value);},
   setAttribute(key,value){this.attributes[key]=String(value);},getAttribute(key){return this.attributes[key]??null;},removeAttribute(key){delete this.attributes[key];},
   append(...children){for(const child of children){child.parentElement=this;this.children.push(child);if(child.id)nodes.set(child.id,child);}},
   remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(child=>child!==this);this.parentElement=null;},
   querySelector(selector){return nodes.get(selector.replace(/^#/,''))??null;},focus(){doc.activeElement=this;},click(){if(!this.disabled)return this.onclick?.();},
   addEventListener(type,fn){this.listeners[type]=fn;},removeEventListener(type,fn){if(this.listeners[type]===fn)delete this.listeners[type];},
   get isConnected(){let n=this;while(n){if(n===doc.body)return true;n=n.parentElement;}return false;},
   set innerHTML(html){for(const match of html.matchAll(/<([a-z]+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){const child=element(match[1]);child.id=match[3];for(const attr of match[2].matchAll(/([\w-]+)="([^"]*)"/g))child.setAttribute(attr[1],attr[2]);child.hidden=/\bhidden(?:\s|$)/.test(match[2]);child.disabled=/\bdisabled(?:\s|$)/.test(match[2]);this.append(child);}}
  };
  if(tag==='dialog'){node.showModal=function(){this.open=true;};node.close=function(){this.open=false;};}return node;
 }
 doc.body=element('body');doc.activeElement=doc.body;doc.createElement=element;doc.getElementById=id=>nodes.get(id)??null;doc.querySelectorAll=()=>[];doc.querySelector=()=>element('button');
 doc.addEventListener=(type,fn)=>{if(!listeners.has(type))listeners.set(type,[]);listeners.get(type).push(fn);};doc.removeEventListener=(type,fn)=>listeners.set(type,(listeners.get(type)??[]).filter(item=>item!==fn));
 const record={name:'Trabalho anterior.ofcam',raw:backupRaw,savedAt:42,projectHandle:null,sourceHandle:{kind:'file',getFile(){throw Error('Recovery must use the embedded STL.');}}},store={latest:record};
 const c={fixtureManager:null,validateFixtures,document:doc,initStartupUI,pickLocalFileInput,TextEncoder,Date:class extends Date{static now(){return now;}},structuredClone,Math,Number,Array,Object,JSON,Set,Map,WeakMap,Error,Promise,rotateModel,selectedCavities,cutterLabel,updateSetupParameters,
  serializeProject:input=>serializeProject(structuredClone(input)),parseProject,validateLibraryTool:input=>validateLibraryTool(structuredClone(input)),
  entries:[],operation:'parallel',editingId:null,editingDirty:false,draftPending:false,draftNeedsAreaReview:false,selectedOperationId:null,nextOperationId:1,result:null,version:0,projectRestoring:false,projectDirty:false,projectIOBusy:false,projectIOVersion:0,worker:null,cavityWorker:null,recalculationRun:null,canPickSTL:()=>false,
  projectFileHandle:null,projectAutosaveEnabled:false,projectRevision:0,projectSessionVersion:0,projectAutosave:null,projectWriteTail:Promise.resolve(),projectRecovery:record,projectSaveMessage:'',startupUI:null,
  originalModel:structuredClone(model),model:structuredClone(model),appliedRotation:[0,0,0],rotationPending:false,projectSource:null,linkedSTLHandle:null,selectedFaces:new Set(),cavitySelections:[],pickingArea:false,simulationOutlines:new WeakMap(),recalculationProgress:null,
  yaw:-.65,pitch:.8,roll:0,zoom:1,panX:0,panY:0,projectDefaultParameters:{...base},projectDefaultView:{},
  ids:vm.runInNewContext(source.match(/,ids=(\[[^\n]*?\]);let model=/)[1]),rotationIds:['rotate-x','rotate-y','rotate-z'],setupIds:['originAxis','marginX','marginY','top','bottomMargin','originRef','originPoint','originZ','originX','originY','originZValue'],
  $(id){if(!nodes.has(id)){const n=element('input');n.id=id;doc.body.append(n);}return nodes.get(id);},
  window:{confirm(){calls.push('confirm');return true;}},refreshImportedAppSettings(){throw Error('Project startup must not import settings implicitly.');},
  status(message,kind='info'){messages.push({message,kind});},updateProjectUI(){},renderProgram(){},draw(){},clearSimulation(){},setZeroPicking(){},updateRotationUI(){},updateMeshUI(){},updateToolUI(){},updateOriginPreview(){},updateLimitsPreview(){},updateFacePreview(){},updateAreaUI(){},
  camWorkspace:{open(...args){calls.push(['workspace',...args]);},sync(){}},invalidate(){c.version++;c.result=null;},
  PROJECT_MAX_BYTES:40*1024*1024,canPickProjectOpen:()=>true,showProjectOpenPicker:async()=>{throw abort();},canPickProjectSave:()=>true,showProjectSavePicker:async()=>{throw abort();},writeProjectHandle,projectSuggestedFilename,projectWritePermission,
  saveProjectRecovery:async snapshot=>{recoveries.push(snapshot);store.latest=snapshot;return snapshot;},downloadProject(raw,name){downloads.push({raw,name});},
  setTimeout(callback,ms){const id=++timerId;timers.set(id,{at:now+ms,callback});return id;},clearTimeout(id){timers.delete(id);}
 };
 for(const [key,value] of Object.entries(base))if(c.ids.includes(key))c.$(key).value=value;
 c.$('smoothingTolerance').value='0.01'; // Match the optional field's HTML default.
 for(const key of ['shankDiameter','holderDiameter','holderLength'])c.$(key).value=''; // Optional assembly geometry starts unknown.
 for(const id of c.rotationIds)c.$(id).value=0;c.$('project-name').value='Projeto CAM';c.$('filename').textContent='Modelo de exemplo';c.$('operation-name').value='';c.$('tool-number').value=2;
 for(const [id,value] of [['sim-quality','detail'],['sim-view','stock'],['sim-speed','50'],['sim-lighting','studio'],['sim-light-angle','315'],['sim-contrast','60']])c.$(id).value=value;
 const functions=['rotationInputs','readParameters','captureProjectParameters','captureProjectDraft','projectToolKey','collectProjectTools','captureProjectState','operationParameters','projectMessage','markProjectChanged','projectSaveStatus','projectDocumentName','queueProjectWrite','showProjectRecovery','persistProjectSnapshot','projectSnapshot','savedProjectMessage','autosaveProject','saveProjectFile','resetProjectPersistence','requestProjectOpen','requestSTL','openProjectFile','recoverProject','applyProjectState','applyParameterInputs','updateModelLabels'];
 Object.assign(c,{translateText,defaultMachineProfile,validateMachineProfile,selectedMachine:defaultMachineProfile(),machineLibraryUI:null,selectedPostProcessor:'mach3',getPostProcessor,renderPostProcessorUI(){}});vm.createContext(c);vm.runInContext(['setProjectPostProcessor','currentModelName','setModelNameLabels',...functions].map(appFunction).join('\n'),c);
 c.projectAutosave=createProjectAutosave({save:token=>c.autosaveProject(token),setTimer:c.setTimeout,clearTimer:c.clearTimeout,now:()=>now});
 globalThis.document=doc;vm.runInContext(startupStatement,c);c.startupUI.setRecovery(record);
 async function tick(ms){const until=now+ms;for(;;){const due=[...timers].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;timers.delete(due[0]);now=due[1].at;due[1].callback();await settle();}now=until;await settle();}
 return {c,store,record,calls,messages,recoveries,downloads,n:id=>nodes.get('startup-'+id),submit(){return nodes.get('startup-create-form').onsubmit({preventDefault(){}});},tick,dispose(){c.startupUI.destroy();c.projectAutosave.stop();}};
}

// Cancel before choosing a destination: retain the popup/name and the prior
// recovery bytes. A failed startup attempt cannot silently arm autosave.
{
 const h=harness(),c=h.c;let picks=0;c.showProjectSavePicker=()=>{picks++;return Promise.reject(abort());};h.n('name').value='Cruz nova';const task=h.submit();assert.equal(picks,1,'native picker starts synchronously in startup click');await task;
 assert.equal(c.startupUI.isOpen(),true);assert.equal(h.n('name').value,'Cruz nova');assert.equal(c.projectAutosaveEnabled,false);assert.equal(c.projectIOBusy,false);assert.equal(c.projectFileHandle,null);
 assert.equal(h.store.latest,h.record);assert.equal(c.projectRecovery,h.record);assert.equal(h.recoveries.length,0);assert.equal(h.downloads.length,0);await h.tick(30000);assert.equal(h.recoveries.length,0);
 const previous=diskHandle('Anterior.ofcam');c.projectFileHandle=previous.handle;const outcome=await c.saveProjectFile({saveAs:true});assert.equal(outcome.ok,false);assert.equal(outcome.cancelled,true);assert.equal(c.projectFileHandle,previous.handle);assert.equal(previous.raw,null);assert.equal(h.store.latest.raw,backupRaw);assert.equal(c.startupUI.isOpen(),true);
 await h.n('continue').click();assert.equal(c.startupUI.isOpen(),false);assert.equal(c.projectAutosaveEnabled,false);assert.equal(h.store.latest,h.record);h.dispose();
}

// Committing a named project writes its embedded model, then activates serial
// autosave. The modal remains busy until the file and recovery operations end.
{
 const h=harness(),c=h.c,disk=diskHandle('Cruz.ofcam'),commit=deferred();let writes=0;c.showProjectSavePicker=()=>Promise.resolve(disk.handle);
 c.writeProjectHandle=async(...args)=>{writes++;if(writes===1)await commit.promise;return writeProjectHandle(...args);};
 h.n('name').value='Cruz de teste';const task=h.submit();await settle();assert.equal(c.startupUI.isOpen(),true);assert.equal(c.startupUI.isBusy(),true,JSON.stringify(h.messages));assert.equal(h.store.latest,h.record);assert.equal(disk.raw,null);
 commit.resolve();assert.equal(await task,true);assert.equal(c.startupUI.isOpen(),false);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectFileHandle,disk.handle);assert.equal(c.projectDirty,false);
 const saved=parseProject(disk.raw);assert.equal(saved.name,'Cruz de teste');assert.equal(c.$('project-name').value,'Cruz de teste');assert.deepEqual(saved.originalModel,model);assert.equal(saved.modelName,'Modelo de exemplo');assert.equal(saved.draft.parameters.feed,1800);assert.equal(JSON.parse(disk.raw).model.encoding,'triangles-f64le-base64');assert.equal(Object.hasOwn(JSON.parse(disk.raw),'originalModel'),false);assert.equal(h.store.latest.raw,disk.raw);
 c.$('feed').value=1950;c.markProjectChanged();await h.tick(3999);assert.equal(writes,1);await h.tick(1);assert.equal(writes,2);assert.equal(parseProject(disk.raw).draft.parameters.feed,1950);assert.deepEqual(parseProject(disk.raw).originalModel,model);assert.equal(c.projectDirty,false);h.dispose();
}

// A browser download still carries the portable snapshot. Backup creation is
// explicit here, and subsequent automatic saves never trigger more downloads.
{
 const h=harness(),c=h.c;c.canPickProjectSave=()=>false;h.n('name').value='Projeto por download';await h.submit();assert.equal(c.startupUI.isOpen(),false);assert.equal(h.downloads.length,1);assert.deepEqual(parseProject(h.downloads[0].raw).originalModel,model);assert.equal(c.projectAutosaveEnabled,true);
 c.$('feed').value=1700;c.markProjectChanged();await h.tick(4000);assert.equal(h.downloads.length,1);assert.equal(parseProject(h.store.latest.raw).draft.parameters.feed,1700);h.dispose();
}

// Recovery uses its saved mesh, orientation, draft and per-operation tool data;
// it neither reads the original STL nor writes a replacement recovery on open.
{
 const h=harness(),c=h.c;c.projectDirty=true;c.window.confirm=()=>false;assert.equal(await h.n('recover').click(),false);assert.equal(c.startupUI.isOpen(),true);assert.deepEqual(c.originalModel,model);assert.equal(h.store.latest,h.record);assert.equal(h.recoveries.length,0);
 c.window.confirm=()=>true;assert.equal(await h.n('recover').click(),true);assert.equal(c.startupUI.isOpen(),false);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectDirty,false);assert.deepEqual(c.originalModel,backupModel);assert.deepEqual(plain(c.model),rotateModel(backupModel,backupState.rotation));
 assert.deepEqual(plain(c.appliedRotation),backupState.rotation);assert.equal(c.$('project-name').value,backupState.name);assert.equal(c.$('operation-name').value,'Rascunho anterior');assert.equal(c.$('feed').value,'1100');assert.equal(c.$('marginX').value,'2');assert.equal(c.draftPending,true);
 assert.deepEqual(plain(c.entries.map(entry=>[entry.id,entry.name,entry.selected,entry.parameters.feed,entry.parameters.flutes])),[[4,'Desbaste anterior',false,1350,3],[7,'Acabamento anterior',true,1450,2]]);assert.ok(c.entries.every(entry=>entry.result===null));assert.deepEqual(plain(c.entries[1].parameters.areaFaces),[0]);assert.equal(c.linkedSTLHandle,h.record.sourceHandle);assert.equal(h.store.latest,h.record);assert.equal(h.recoveries.length,0);assert.equal(h.downloads.length,0);h.dispose();
}

// Opening the file through the startup callback uses its embedded STL and saved
// tool/operation snapshots, arming autosave without replacing recovery until an edit.
function portableFile(raw=backupRaw){return {name:'Anterior.ofcam',size:new TextEncoder().encode(raw).byteLength,text:async()=>raw};}
for(const native of [true,false]){
 const h=harness(),c=h.c,read=deferred(),file={...portableFile(),text:()=>read.promise},handle={kind:'file',name:file.name};let picks=0;
 c.canPickProjectOpen=()=>native;c.showProjectOpenPicker=()=>{picks++;return Promise.resolve({file,handle});};h.n('file').onclick=()=>{picks++;};
 const task=h.n('open').click();assert.equal(picks,1,'open picker starts synchronously');assert.equal(c.startupUI.isBusy(),true);
 if(!native){h.n('file').files=[file];h.n('file').listeners.change();assert.equal(Object.keys(h.n('file').listeners).length,0);assert.equal(h.n('file').value,'');}
 await settle();assert.equal(c.startupUI.isOpen(),true);assert.equal(c.projectIOBusy,true);assert.deepEqual(c.originalModel,model);assert.equal(h.store.latest,h.record);
 read.resolve(backupRaw);assert.equal(await task,true);assert.equal(c.startupUI.isOpen(),false);assert.equal(c.projectFileHandle,native?handle:null);assert.equal(c.projectAutosaveEnabled,true);assert.equal(c.projectDirty,false);
 assert.deepEqual(c.originalModel,backupModel);assert.deepEqual(plain(c.appliedRotation),backupState.rotation);assert.equal(c.$('project-name').value,backupState.name);assert.equal(c.entries.length,2);assert.equal(c.entries[1].parameters.feed,1450);assert.equal(c.entries[1].parameters.step,.1);assert.ok(c.entries.every(entry=>entry.result===null));
 assert.equal(h.store.latest,h.record);assert.equal(h.recoveries.length,0);assert.equal(h.downloads.length,0);
 c.$('feed').value=1200;c.markProjectChanged();await h.tick(4000);assert.equal(h.recoveries.length,1);assert.equal(parseProject(h.recoveries[0].raw).name,backupState.name);assert.equal(parseProject(h.recoveries[0].raw).draft.parameters.feed,1200);assert.equal(h.downloads.length,0);h.dispose();
}
// Dismissed native and fallback pickers retain the initial choices. Retrying
// the same file works because the input and temporary listeners are reset.
for(const native of [true,false]){
 const h=harness(),c=h.c;c.canPickProjectOpen=()=>native;h.n('name').value='Nome que permanece';let clicks=0;h.n('file').onclick=()=>clicks++;
 let task=h.n('open').click();if(!native){assert.equal(clicks,1);h.n('file').listeners.cancel({stopPropagation(){}});}assert.equal(await task,false);
 assert.equal(c.startupUI.isOpen(),true);assert.equal(c.startupUI.isBusy(),false);assert.match(h.n('message').textContent,/Abertura cancelada/);assert.equal(h.n('name').value,'Nome que permanece');assert.deepEqual(c.originalModel,model);assert.equal(h.store.latest,h.record);
 c.showProjectOpenPicker=async()=>({file:portableFile(),handle:null});task=h.n('open').click();if(!native){h.n('file').files=[portableFile()];h.n('file').listeners.change();}assert.equal(await task,true);h.dispose();
}
for(const native of [true,false])for(const failure of ['invalid','too-large','read','declined','changed']){
 const h=harness(),c=h.c;c.canPickProjectOpen=()=>native;
 let file=portableFile();if(failure==='invalid')file=portableFile('{"invalid":true}');if(failure==='too-large')file={...file,size:40*1024*1024+1};if(failure==='read')file={...file,text:async()=>{throw Error('Falha ao ler o arquivo.');}};
 if(failure==='declined'){c.projectDirty=true;c.window.confirm=()=>false;}
 c.showProjectOpenPicker=async()=>{if(failure==='changed')c.projectRevision++;return {file,handle:null};};
 const task=h.n('open').click();if(!native){if(failure==='changed')c.projectRevision++;h.n('file').files=[file];h.n('file').listeners.change();}
 assert.equal(await task,false);assert.equal(c.startupUI.isOpen(),true);assert.equal(c.projectIOBusy,false);assert.equal(c.startupUI.isBusy(),false);assert.equal(c.projectAutosaveEnabled,false);assert.deepEqual(c.originalModel,model);assert.equal(c.entries.length,0);assert.equal(h.store.latest,h.record);assert.equal(h.recoveries.length,0);assert.equal(c.projectFileHandle,null);
 assert.equal(h.n('message').dataset.kind,failure==='declined'?'info':'error');h.dispose();
}
// If the native API is restricted, the modal's own input provides the fallback,
// without relying on the inert page behind it or dismissing the modal early.
{
 const h=harness(),c=h.c;c.showProjectOpenPicker=async()=>{throw Object.assign(Error('Restrito'),{name:'SecurityError'});};let clicks=0;h.n('file').onclick=()=>clicks++;
 const task=h.n('open').click();await settle();assert.equal(clicks,1);assert.equal(c.startupUI.isBusy(),true);h.n('file').files=[portableFile()];h.n('file').listeners.change();assert.equal(await task,true);h.dispose();
}

for(const native of [true,false]){
 const h=harness(),c=h.c,input=h.n('model-file'),file={name:'Peça.dxf'},handle={kind:'file',name:file.name};
 let picks=0,imports=0,cancel=true;
 c.canPickSTL=()=>native;
 c.showSTLPicker=(env,options)=>{
  assert.equal(options.allFormats,true);picks++;
  return cancel?Promise.reject(abort()):Promise.resolve({file,handle});
 };
 input.onclick=()=>picks++;
 c.loadSTLFile=(chosen,sourceHandle,updating)=>{
  assert.equal(c.startupUI.isOpen(),false,'the DXF or OBJ import can open its own dialog');
  assert.equal(chosen,file);assert.equal(sourceHandle,native?handle:null);assert.equal(updating,false);imports++;
 };
 let task=h.n('model').click();
 assert.equal(picks,1,'the picker opens from the original click');
 assert.equal(h.n('open').disabled,true);
 if(!native)input.listeners.cancel({stopPropagation(){}});
 assert.equal(await task,false);assert.equal(c.startupUI.isOpen(),true);assert.equal(imports,0);
 assert.match(h.n('message').textContent,/Importação cancelada/);
 cancel=false;task=h.n('model').click();
 if(!native){input.files=[file];input.listeners.change();}
 assert.equal(await task,true);assert.equal(imports,1);assert.equal(c.startupUI.isOpen(),false);
 assert.equal(c.projectAutosaveEnabled,false);assert.equal(h.store.latest,h.record);h.dispose();
}

// Invalid recovery and total save failure are visible failures, never success
// acknowledgements that dismiss startup or destroy the last valid backup.
{
 const h=harness(),c=h.c,broken={...h.record,raw:'{"broken":true}'};c.startupUI.setRecovery(broken);await h.n('recover').click();assert.equal(c.startupUI.isOpen(),true);assert.equal(h.n('message').dataset.kind,'error');assert.deepEqual(c.originalModel,model);assert.equal(h.store.latest,h.record);assert.equal(c.projectAutosaveEnabled,false);h.dispose();
}
{
 const h=harness(),c=h.c,disk=diskHandle();c.showProjectSavePicker=async()=>disk.handle;c.writeProjectHandle=async()=>{throw Error('Sem permissão para gravar.');};c.saveProjectRecovery=async()=>{throw Error('Armazenamento indisponível.');};h.n('name').value='Nome preservado';await h.submit();
 assert.equal(c.startupUI.isOpen(),true);assert.equal(h.n('name').value,'Nome preservado');assert.equal(h.n('message').dataset.kind,'error');assert.equal(c.projectAutosaveEnabled,false);assert.equal(h.store.latest,h.record);assert.equal(disk.raw,null);h.dispose();
}
delete globalThis.document;
console.log('PASS: startup project creation and recovery preserve canceled backups, save embedded meshes before enabling autosave, retain errors and restore portable models, operations and drafts through real app callbacks.');
