import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {serializeProject,parseProject} from '../../../src/projects/project.js';
import {createSolidCraftController} from '../../../src/desktop/solidcraft-desktop.js';

const source=fs.readFileSync('src/app/app.js','utf8');
function appFunction(name){
 const match=new RegExp('(?:^|\\n)((?:async )?function '+name+'\\()').exec(source);assert.ok(match,name);
 const start=match.index+(source[match.index]==='\n'?1:0);
 for(let end=source.indexOf('\n',start);end>=0;end=source.indexOf('\n',end+1)){const text=source.slice(start,end);try{new vm.Script(text);return text;}catch{}}
 throw Error('Cannot isolate '+name);
}
const nodes=new Map(),calls=[],synced=[];
const node=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',value:'',disabled:false,hidden:false,dataset:{},click(){calls.push({action:'input',id});}});return nodes.get(id);};
let desktop=null,liveLink=null,showResult=true;
const controller={refreshContext(){calls.push({action:'context'});},getState:()=>({link:liveLink}),show(){calls.push({action:'show'});return showResult;},async updateNow(){calls.push({action:'update'});return true;}};
const desktopBridge={getSolidCraftController:()=>controller};
const c={
 $:node,getDesktop:()=>desktop,structuredClone,assembly:null,originalModel:{},rotaryExample:null,projectAutosaveEnabled:false,projectSource:null,projectFileHandle:null,projectSessionVersion:1,projectIOVersion:1,version:1,projectIOBusy:false,worker:null,cavityWorker:null,recalculationRun:null,entries:[],editingDirty:false,rotationPending:false,draftNeedsAreaReview:false,linkedSTLHandle:null,projectRecovery:null,
 projectMessage(message,kind){calls.push({action:'message',message,kind});},updateRecalculationProgress(){},
 markProjectChanged(){calls.push({action:'changed'});},
 camWorkspace:{sync(){synced.push(c.modelSourceContext());}},
 canPickSTL:()=>false,recallSTLHandle:async()=>null,readLinkedSTL:async handle=>({name:handle.name}),loadSTLFile:async(file,handle,updating)=>calls.push({action:'load',file,handle,updating}),
};
node('filename').textContent='Superfície de exemplo';vm.createContext(c);vm.runInContext(['currentModelName','modelSourceContext','openSolidCraftOptions','updateProjectUI','requestSTL','setSolidCraftLink'].map(appFunction).join('\n'),c);

// Saving an untouched demo does not turn the first real import into Configure.
assert.equal(c.modelSourceContext().kind,'none');assert.equal(c.modelSourceContext().desktop,false);assert.equal(c.modelSourceContext().canImport,true);
c.projectFileHandle={name:'First project.ofcam'};assert.equal(c.modelSourceContext().kind,'none');
desktop=desktopBridge;assert.equal(c.modelSourceContext().kind,'none');assert.equal(c.modelSourceContext().desktop,true);

// Older portable files need no source handle to expose their embedded model.
node('filename').textContent='Legacy part.stl';assert.equal(c.modelSourceContext().kind,'file');
c.projectSource={key:'actual-file',name:'Superfície de exemplo'};node('filename').textContent='Superfície de exemplo';assert.equal(c.modelSourceContext().kind,'file','an imported file named like the demo remains a real model');
const fileSource={key:'file-a',name:'A.stl'},cadSource={key:'cad-b',name:'B.stl',solidcraft:{documentId:'doc-b',bodyId:'body-b',documentName:'B',bodyName:'Body'}};
c.projectSource=fileSource;node('filename').textContent='A.stl';c.entries=[{id:1,result:{paths:[[]]}}];
assert.equal(c.modelSourceContext().kind,'file');assert.equal(c.modelSourceContext().canImport,false,'saved operations block replacement but do not change the model into an initial import');
for(const key of ['projectIOBusy','worker','cavityWorker','recalculationRun']){c[key]=true;assert.equal(c.modelSourceContext().busy,true);c[key]=false;}

// Refreshing workspace state resolves the currently restored project's source,
// not the source of whichever tab first constructed the shared model panel.
c.updateProjectUI();const fileContext=synced.at(-1);assert.equal(fileContext.kind,'file');
c.projectSource=cadSource;c.projectSessionVersion++;node('filename').textContent='B.stl';c.updateProjectUI();assert.equal(synced.at(-1).kind,'solidcraft');assert.notEqual(synced.at(-1).key,fileContext.key);
c.projectSource=fileSource;c.projectSessionVersion++;node('filename').textContent='A.stl';c.updateProjectUI();assert.equal(synced.at(-1).kind,'file');assert.notEqual(synced.at(-1).key,fileContext.key,'even returning to the same file resets the previous tab’s transient source choice');
c.projectSource=cadSource;desktop=null;c.updateProjectUI();assert.equal(synced.at(-1).kind,'file','web opens a linked project as its embedded mesh, without desktop connector controls');assert.match(node('project-source-label').textContent,/somente na versão desktop/);

// Model refresh routes to the owning source and never invokes both paths.
desktop=desktopBridge;c.entries=[];calls.length=0;liveLink=cadSource.solidcraft;
await c.requestSTL(true);assert.deepEqual(calls.map(call=>call.action),['context','update']);
calls.length=0;liveLink=null;await c.requestSTL(true);assert.deepEqual(calls.map(call=>call.action),['context','show']);
c.projectSource=fileSource;c.linkedSTLHandle={name:'A.stl',path:'A'};calls.length=0;await c.requestSTL(true);assert.equal(calls.length,1);assert.equal(calls[0].action,'load');assert.equal(calls[0].handle,c.linkedSTLHandle);assert.equal(calls[0].updating,true);
c.projectSource=cadSource;desktop=null;c.linkedSTLHandle=null;calls.length=0;await c.requestSTL(true);assert.deepEqual(calls,[{action:'input',id:'stl-update-file'}],'a linked file opened on web uses only the ordinary STL refresh fallback');

// The workspace callback delegates the current desktop connector and propagates
// its rejected navigation result; it cannot instantiate a connector on the web.
calls.length=0;assert.equal(c.openSolidCraftOptions(),false);assert.equal(calls[0].action,'message');
desktop=desktopBridge;showResult=false;calls.length=0;assert.equal(c.openSolidCraftOptions(),false);assert.deepEqual(calls,[{action:'show'}]);
showResult=true;assert.equal(c.openSolidCraftOptions(),true);

// Unlinking retains CAD provenance, not the synchronization identity. The same
// embedded model remains reconnectable after a portable save/open round-trip.
{
 const metadata={key:'cad-origin',name:'Body.stl',lastModified:0,size:512},link={documentId:'cad-session',bodyId:'cad-body',documentName:'CAD project',bodyName:'Body',revision:3,automatic:true};
 c.projectSource={...metadata,solidcraft:link};desktop=desktopBridge;calls.length=0;c.setSolidCraftLink(null);
 assert.equal(c.projectSource.solidcraftOrigin,true,'legacy linked projects acquire provenance before their link is removed');assert.equal(Object.hasOwn(c.projectSource,'solidcraft'),false);assert.equal(c.modelSourceContext().kind,'solidcraft');assert.equal(synced.at(-1).kind,'solidcraft');assert.match(node('project-source-label').textContent,/reconectar/);
 const detached=structuredClone(c.projectSource),state={name:'Detached CAD',modelName:metadata.name,originalModel:{size:[1,1,1],triangles:[[0,0,-1,1,0,0,0,1,0]]},draft:{parameters:{operation:'parallel'},toolNumber:1},operations:[],tools:[],source:detached};
 const raw=serializeProject(state),reopened=parseProject(raw);assert.deepEqual(reopened.source,detached);assert.equal(Object.hasOwn(reopened.source,'solidcraft'),false);assert.equal(raw.includes('cad-session'),false,'unlinking does not retain an identity that can silently reconnect');assert.equal(serializeProject(reopened),raw);
 c.projectSource=reopened.source;c.projectSessionVersion++;calls.length=0;liveLink=link;await c.requestSTL(true);assert.deepEqual(calls.map(call=>call.action),['context','show'],'detached CAD refresh opens the reconnect panel even if stale runtime state exists');
 desktop=null;c.updateProjectUI();assert.equal(c.modelSourceContext().kind,'file');assert.match(node('project-source-label').textContent,/somente na versão desktop/);calls.length=0;await c.requestSTL(true);assert.deepEqual(calls,[{action:'input',id:'stl-update-file'}],'the browser keeps the ordinary embedded-STL path');
 desktop=desktopBridge;c.setSolidCraftLink(link);assert.equal(c.projectSource.solidcraftOrigin,true);assert.deepEqual(c.projectSource.solidcraft,link);assert.equal(parseProject(serializeProject({...state,source:structuredClone(c.projectSource)})).source.solidcraftOrigin,true);
 const legacy=parseProject(serializeProject({...state,source:{...metadata,solidcraft:link}}));c.projectSource=legacy.source;assert.equal(c.modelSourceContext().kind,'solidcraft','old linked metadata still implies CAD origin without adding required fields');
 for(const invalid of [null,1,'true',{},[]])assert.throws(()=>serializeProject({...state,source:{...detached,solidcraftOrigin:invalid}}),/Origem SolidCraft/);
 c.projectSource=structuredClone(metadata);c.setSolidCraftLink(null);assert.equal(Object.hasOwn(c.projectSource,'solidcraftOrigin'),false,'unlink is not a way to retag a computer STL');assert.equal(c.modelSourceContext().kind,'file');assert.deepEqual(parseProject(serializeProject({...state,source:structuredClone(c.projectSource)})).source,metadata);
 let callback=null,cadRequests=0;const reopenedController=createSolidCraftController({getContext:()=>({key:'reopened-detached',busy:false,link:reopened.source.solidcraft??null}),status:async()=>{cadRequests++;throw Error('Detached projects must not query CAD automatically');},exportModel:async()=>{throw Error('Detached projects must not export');},applyModel:async()=>{throw Error('Detached projects must not apply');},setLink(){},schedule:fn=>{callback=fn;return 1;},cancelSchedule(){callback=null;}});
 reopenedController.start();await callback();assert.equal(cadRequests,0);assert.equal(await reopenedController.updateNow(),false);assert.equal(reopenedController.getState().link,null);assert.equal(reopenedController.getState().mode,'idle');reopenedController.destroy();
}

console.log('PASS: actual app source routing preserves initial imports, source-aware panel and refresh, detached CAD provenance across save/reopen without automatic relinking, legacy metadata and unchanged PC/browser paths.');
