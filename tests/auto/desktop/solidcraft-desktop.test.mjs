import assert from 'node:assert/strict';
import {createSolidCraftController,installSolidCraftUI} from '../../../src/desktop/solidcraft-desktop.js';
import {setLanguage} from '../../../src/i18n/i18n.js';

setLanguage('pt',{persist:false}); // This fixture checks authored Portuguese UI labels.

const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(overrides={}){
 const calls=[],states=[];let ctx={key:'project-1',busy:false,link:null},reply={connected:true,activeDocumentId:'doc-1',documents:[{id:'doc-1',name:'Part',revision:7,bodies:[{id:'feature-1:Body',name:'Body'}]}]},timer=null;
 const deps={status:async()=>{calls.push('status');return structuredClone(reply);},exportModel:async request=>{calls.push(['export',request]);return {...request,bytesBase64:'c3Rs',name:'Body.stl'};},getContext:()=>ctx,applyModel:async(output,{link,isCurrent})=>{assert.equal(isCurrent(),true);calls.push(['apply',output]);ctx={...ctx,link};return {applied:true};},setLink:link=>{ctx={...ctx,link};calls.push(['link',link]);},schedule:callback=>{timer=callback;return 1;},cancelSchedule:()=>{timer=null;},onChange:state=>states.push(state),...overrides};
 const controller=createSolidCraftController(deps);return {controller,calls,states,get ctx(){return ctx;},set ctx(value){ctx=value;},get reply(){return reply;},set reply(value){reply=value;},connect:()=>controller.connect('doc-1','feature-1:Body'),tick:async()=>{const callback=timer;timer=null;await callback?.();}};
}

// Legacy project links never bind to a similarly named design or contact CAD.
{
 const h=harness();h.ctx.link={documentId:'doc-old',bodyId:'old-body',documentName:'Part',bodyName:'Body',revision:1,automatic:true};h.controller.start();assert.deepEqual(h.calls,[]);assert.equal(h.controller.getState().mode,'reconnect');await h.tick();assert.deepEqual(h.calls,[]);assert.equal(await h.controller.updateNow(),false);h.controller.destroy();
}
{
 const h=harness();h.controller.start();await h.controller.refresh();assert.equal(h.controller.getState().mode,'ready');assert.equal(h.calls.length,1);assert.equal(await h.connect(),true);assert.equal(h.controller.getState().link.revision,7);
 await h.tick();assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='export').length,1,'an unchanged revision does not retessellate');
 h.reply.documents[0].revision=8;await h.tick();assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='export').length,2);assert.equal(h.ctx.link.revision,8);h.controller.destroy();
}

// Busy CAM state and unfinished CAD edits defer changes instead of resetting work.
{
 const h=harness();h.controller.start();await h.connect();h.reply.documents[0].revision=8;h.ctx.busy=true;const before=h.calls.length;await h.tick();assert.equal(h.calls.length,before);assert.equal(h.controller.getState().mode,'pending');h.ctx.busy=false;h.reply.documents[0].inProgress=true;await h.tick();assert.equal(h.controller.getState().mode,'pending');assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='apply').length,1);h.reply.documents[0].inProgress=false;await h.tick();assert.equal(h.ctx.link.revision,8);h.controller.destroy();
}
{
 const h=harness({applyModel:async(output,{link,isCurrent})=>{h.ctx.busy=true;assert.equal(isCurrent(),true,'app-owned IO busy flag does not invalidate atomic import');h.ctx={key:'project-new-model',busy:false,link};return {applied:true,unchanged:true};}});h.controller.start();await h.connect();assert.equal(h.controller.getState().mode,'unchanged');await h.tick();assert.ok(h.controller.getState().link,'successful import adopts its new model context');h.controller.destroy();
}

// Wrong document/body/revision, including renamed/recreated bodies, never applies.
{
 const h=harness();h.controller.start();await h.connect();h.reply.busy=true;h.reply.documents[0].revision++;await h.tick();assert.equal(h.controller.getState().mode,'pending');assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='export').length,1,'native busy status defers before export');h.reply.busy=false;await h.tick();assert.equal(h.ctx.link.revision,8);h.controller.destroy();
}
{
 const h=harness({exportModel:async()=>{throw Object.assign(Error('Editing CAD'),{name:'BusyError'});}});assert.equal(await h.connect(),false);assert.equal(h.controller.getState().mode,'pending');assert.equal(h.controller.getState().error,null);h.controller.destroy();
}
for(const alter of [reply=>{reply.documentId='other';},reply=>{reply.bodyId='other';},reply=>{reply.revision++;},reply=>{reply.bytesBase64='';}]){
 const h=harness({exportModel:async request=>{const reply={...request,bytesBase64:'c3Rs'};alter(reply);return reply;}});assert.equal(await h.connect(),false);assert.equal(h.controller.getState().mode,'error');assert.equal(h.calls.some(value=>Array.isArray(value)&&value[0]==='apply'),false);h.controller.destroy();
}
{
 const h=harness();h.controller.start();await h.connect();h.reply.documents[0].bodies=[{id:'feature-2:Body',name:'Body'}];h.reply.documents[0].revision++;await h.tick();assert.equal(h.controller.getState().mode,'missing');assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='apply').length,1);h.reply.documents=[{id:'doc-new',name:'Part',revision:10,bodies:[{id:'feature-1:Body',name:'Body'}]}];h.reply.activeDocumentId='doc-new';await h.tick();assert.equal(h.controller.getState().mode,'missing');h.controller.destroy();
}
{
 const h=harness();h.controller.start();await h.connect();h.reply.activeDocumentId='doc-2';h.reply.documents[0].bodies=[];await h.tick();assert.equal(h.controller.getState().mode,'inactive');assert.equal(h.calls.filter(value=>Array.isArray(value)&&value[0]==='export').length,1);h.controller.destroy();
}

// Delayed exports cannot replace a subsequently opened project or new STL.
{
 const wait=deferred(),h=harness({exportModel:async request=>{h.calls.push('export');return {...request,...await wait.promise};}});h.controller.start();const promise=h.connect();await settle();assert.equal(await h.connect(),false);assert.equal(await h.controller.refresh(),false);h.ctx={key:'other-project',busy:false,link:null};wait.resolve({bytesBase64:'c3Rs'});assert.equal(await promise,false);assert.equal(h.calls.includes('apply'),false);assert.equal(h.controller.getState().mode,'idle');assert.equal(h.controller.getState().link,null);h.controller.destroy();
}
{
 const wait=deferred(),h=harness({exportModel:async request=>({...request,...await wait.promise})});const promise=h.connect();await settle();h.controller.disconnect();wait.resolve({bytesBase64:'c3Rs'});assert.equal(await promise,false);assert.equal(h.controller.getState().mode,'retained');assert.equal(h.ctx.link,null);assert.equal(h.calls.some(value=>Array.isArray(value)&&value[0]==='apply'),false);h.controller.destroy();
}
{
 const wait=deferred(),h=harness({exportModel:async request=>({...request,...await wait.promise})});const promise=h.connect();await settle();h.ctx.busy=true;wait.resolve({bytesBase64:'c3Rs'});assert.equal(await promise,false);assert.equal(h.controller.getState().mode,'pending');assert.equal(h.calls.some(value=>Array.isArray(value)&&value[0]==='apply'),false);h.controller.destroy();
}

// Offline retains the embedded model, then resumes the exact identity on return.
{
 let offline=false;const h=harness({status:async()=>{if(offline)throw Object.assign(Error('No running app'),{name:'NotFoundError'});return structuredClone(h.reply);}});h.controller.start();await h.connect();offline=true;await h.tick();assert.equal(h.controller.getState().mode,'offline');assert.ok(h.ctx.link);offline=false;h.reply.documents[0].revision++;await h.tick();assert.equal(h.ctx.link.revision,8);h.controller.setAutomatic(false);const count=h.calls.length;await h.tick();assert.equal(h.calls.length,count);await h.controller.updateNow();assert.equal(h.calls.length,count+2,'manual update remains available');h.controller.disconnect();assert.equal(h.ctx.link,null);h.controller.destroy();
}
{
 const h=harness();h.controller.start();await h.connect();h.ctx={key:'other',busy:false,link:null};await h.tick();assert.equal(h.controller.getState().link,null);assert.equal(h.controller.getState().mode,'idle');const n=h.calls.length;await h.tick();assert.equal(h.calls.length,n);h.controller.destroy();
}

const fileA='file-sha256:'+'a'.repeat(64),fileB='file-sha256:'+'b'.repeat(64);
const savedLink=(values={})=>({documentId:'doc-old',bodyId:'feature-1:Body',documentName:'Part',bodyName:'Body',revision:7,automatic:true,documentKey:fileA,...values});
const exportsOf=h=>h.calls.filter(value=>Array.isArray(value)&&value[0]==='export');
const appliesOf=h=>h.calls.filter(value=>Array.isArray(value)&&value[0]==='apply');

// A saved file survives CAD close/reopen and revision reset. Every new runtime
// identity is exported even when its revision happens to equal the last one.
{
 let offline=false;const h=harness({status:async()=>{if(offline)throw Object.assign(Error('closed'),{name:'NotFoundError'});return structuredClone(h.reply);}});h.reply.documents[0].documentKey=fileA;h.controller.start();await h.connect();assert.equal(h.ctx.link.documentKey,fileA);
 offline=true;await h.tick();assert.equal(h.controller.getState().mode,'offline');offline=false;h.reply.documents[0].id='reopened-1';h.reply.activeDocumentId='reopened-1';await h.tick();assert.equal(exportsOf(h).length,2);assert.equal(h.ctx.link.documentId,'reopened-1');assert.equal(exportsOf(h).at(-1)[1].documentKey,fileA);
 h.reply.documents[0].id='reopened-2';h.reply.documents[0].revision=0;h.reply.activeDocumentId='reopened-2';await h.tick();assert.equal(exportsOf(h).length,3);assert.equal(h.ctx.link.revision,0);h.controller.destroy();
}

// Restored projects resume only their unique file fingerprint and body. No
// saved revision is considered a verified current mesh until export succeeds.
for(const documentId of ['doc-old','different-session']){
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.reply.documents[0].id=documentId;h.reply.activeDocumentId=documentId;h.controller.start();assert.equal(h.controller.getState().mode,'reconnecting');assert.equal(h.calls.length,0);await h.tick();assert.equal(appliesOf(h).length,1);assert.equal(h.ctx.link.documentId,documentId);await h.tick();assert.equal(exportsOf(h).length,1);h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.controller.start();h.ctx.busy=true;await h.tick();assert.equal(h.calls.length,0);assert.equal(h.controller.getState().mode,'pending');h.ctx.busy=false;await h.tick();assert.equal(appliesOf(h).length,1);h.controller.destroy();
}

// Equal display names, or a reused runtime ID for a different file, are not a
// match. An ambiguous fingerprint cannot silently choose one open copy either.
for(const runtimeId of ['doc-old','doc-new']){
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].id=runtimeId;h.reply.activeDocumentId=runtimeId;h.reply.documents[0].documentKey=fileB;h.controller.start();await h.tick();assert.equal(h.controller.getState().mode,'missing');assert.equal(exportsOf(h).length,0);assert.equal(h.ctx.link.documentKey,fileA);h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.reply.documents.push({...structuredClone(h.reply.documents[0]),id:'doc-old'});h.controller.start();await h.tick();assert.equal(h.controller.getState().mode,'missing');assert.equal(exportsOf(h).length,0);h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.reply.documents[0].bodies=[{id:'new-feature:Body',name:'Body'}];h.controller.start();await h.tick();assert.equal(h.controller.getState().mode,'missing');assert.equal(exportsOf(h).length,0);h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.reply.documents[0].active=false;h.reply.activeDocumentId='another-doc';h.controller.start();await h.tick();assert.equal(h.controller.getState().mode,'inactive');assert.equal(exportsOf(h).length,0);h.controller.destroy();
}
{
 const h=harness();h.reply.documents[0].documentKey=fileA;h.controller.start();await h.connect();h.reply.documents[0].documentKey=fileB;await h.tick();assert.equal(h.controller.getState().mode,'missing','even a live runtime ID must keep the expected saved-file key');assert.equal(exportsOf(h).length,1);h.controller.destroy();
}

// Export must return precisely the fingerprint validated in the status query.
for(const outputKey of [undefined,fileB]){
 const h=harness({exportModel:async request=>{const output={...request,bytesBase64:'c3Rs'};if(outputKey)output.documentKey=outputKey;else delete output.documentKey;return output;}});h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.controller.start();await h.tick();assert.equal(h.controller.getState().mode,'error');assert.equal(appliesOf(h).length,0);assert.equal(h.ctx.link.documentId,'doc-old');h.controller.destroy();
}
{
 const h=harness({exportModel:async request=>({...request,documentKey:fileA,bytesBase64:'c3Rs'})});assert.equal(await h.connect(),false);assert.equal(h.controller.getState().mode,'error','a file saved between keyless status and export must be re-read');assert.equal(appliesOf(h).length,0);h.controller.destroy();
}

// Manual mode never polls on project restore or reconnect. Its explicit Update
// action can resolve the same stable file; opting in later enables auto updates.
{
 const h=harness();h.ctx.link=savedLink({automatic:false});h.reply.documents[0].documentKey=fileA;h.controller.start();await h.tick();assert.equal(h.calls.length,0);assert.equal(h.controller.getState().mode,'notAutomatic');assert.equal(await h.controller.updateNow(),true);assert.equal(h.ctx.link.automatic,false);h.reply.documents[0].revision++;const count=h.calls.length;await h.tick();assert.equal(h.calls.length,count);h.controller.setAutomatic(true);await h.tick();assert.equal(h.ctx.link.revision,8);h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink({automatic:false});h.reply.documents[0].documentKey=fileA;h.controller.start();assert.equal(h.controller.setAutomatic(true),true);await h.tick();assert.equal(appliesOf(h).length,1);h.controller.destroy();
}

// An already verified, keyless runtime can acquire the file key on its first
// save. A restored legacy link, even with the same runtime ID, cannot do so.
{
 const h=harness();h.controller.start();await h.connect();assert.equal(h.ctx.link.documentKey,undefined);h.reply.documents[0].documentKey=fileA;await h.tick();assert.equal(h.ctx.link.documentKey,fileA);assert.equal(exportsOf(h).length,2,'identity enrichment forces a guarded export despite equal revision');h.controller.destroy();
}
{
 const h=harness();h.ctx.link=savedLink({documentId:'doc-1',documentKey:undefined});h.reply.documents[0].documentKey=fileA;h.controller.start();await h.tick();assert.equal(h.calls.length,0);assert.equal(await h.controller.updateNow(),false);h.controller.destroy();
}

// A delayed automatic reconnect remains fenced to the CAM project that asked.
{
 const wait=deferred();let queries=0;const h=harness({status:async()=>++queries===1?structuredClone(h.reply):wait.promise});h.reply.documents[0].documentKey=fileA;h.controller.start();await h.connect();h.reply.documents[0].revision++;const syncing=h.tick();await settle();h.controller.setAutomatic(false);wait.resolve(structuredClone(h.reply));await syncing;assert.equal(exportsOf(h).length,1,'disabling automatic sync cancels a status query already in flight');assert.equal(h.ctx.link.automatic,false);assert.equal(h.controller.getState().mode,'notAutomatic');h.controller.destroy();
}
{
 const wait=deferred(),h=harness({exportModel:async request=>({...request,...await wait.promise})});h.ctx.link=savedLink();h.reply.documents[0].documentKey=fileA;h.controller.start();const syncing=h.tick();await settle();h.ctx={key:'new-project',busy:false,link:null};wait.resolve({bytesBase64:'c3Rs'});await syncing;assert.equal(appliesOf(h).length,0);assert.equal(h.controller.getState().link,null);assert.equal(h.controller.getState().mode,'idle');h.controller.destroy();
}

// A trusted, unsaved CAD document keeps its runtime binding while another CAM
// tab is active. Portable metadata alone still cannot recreate that trust.
{
 const h=harness();h.controller.start();assert.equal(h.controller.isBusy(),false);assert.equal(h.controller.captureBinding(),null);
 await h.connect();const projectA={...h.ctx},bindingA=h.controller.captureBinding();assert.equal(bindingA.documentKey,undefined);assert.equal(h.controller.isBusy(),false);
 h.ctx={key:'project-2',busy:false,link:null};h.controller.restoreBinding(null);
 assert.equal(h.controller.captureBinding(),null);assert.equal(h.controller.getState().mode,'idle');assert.equal(await h.controller.updateNow(),false);
 h.ctx=projectA;h.controller.restoreBinding(null);assert.equal(h.controller.getState().mode,'reconnect');assert.equal(await h.controller.updateNow(),false,'saved keyless metadata is not a trusted runtime');
 h.controller.restoreBinding(bindingA);assert.equal(h.controller.getState().mode,'linked');assert.deepEqual(h.controller.captureBinding(),bindingA);
 await h.tick();assert.equal(exportsOf(h).length,1,'returning to an unchanged tab does not retessellate its model');
 h.reply.documents[0].revision=8;await h.tick();assert.equal(h.ctx.link.revision,8);assert.equal(appliesOf(h).length,2,'the restored keyless binding resumes automatic updates');
 const latest=h.controller.captureBinding();h.ctx={...h.ctx,link:{...h.ctx.link,automatic:false}};h.controller.restoreBinding(latest);
 assert.equal(h.controller.getState().mode,'notAutomatic');assert.equal(h.controller.captureBinding().automatic,false,'current project preferences override the runtime snapshot');
 h.ctx={key:'project-2',busy:false,link:{...h.ctx.link,bodyId:'different-body'}};h.controller.restoreBinding(latest);
 assert.equal(h.controller.captureBinding(),null,'another body cannot adopt the previous project runtime');assert.equal(h.controller.getState().mode,'reconnect');h.controller.destroy();
}

// Every status/export reply is fenced by the binding generation as well as
// project identity. Leaving and returning to the same tab cannot revive it.
for(const phase of ['status','export'])for(const returnToA of [false,true]){
 const wait=deferred();let delayed=false;
 const h=harness({
  status:async()=>{h.calls.push('status');if(delayed&&phase==='status')return wait.promise;return structuredClone(h.reply);},
  exportModel:async request=>{h.calls.push(['export',request]);if(delayed&&phase==='export')await wait.promise;return {...request,bytesBase64:'c3Rs'};}
 });
 h.controller.start();await h.connect();const projectA={...h.ctx},bindingA=h.controller.captureBinding();delayed=true;h.reply.documents[0].revision++;
 const pending=h.controller.updateNow();assert.equal(h.controller.isBusy(),true);await settle();assert.equal(h.controller.isBusy(),true);
 h.ctx={key:'project-2',busy:false,link:null};h.controller.restoreBinding(null);
 if(returnToA){h.ctx=projectA;h.controller.restoreBinding(bindingA);}
 const before=appliesOf(h).length;wait.resolve(phase==='status'?structuredClone(h.reply):undefined);
 assert.equal(await pending,false,phase+' reply belongs to the old binding generation');assert.equal(h.controller.isBusy(),false);
 assert.equal(appliesOf(h).length,before,'a previous tab reply must never apply a model');assert.equal(exportsOf(h).length,phase==='status'?1:2);
 assert.equal(h.controller.getState().mode,returnToA?'linked':'idle');assert.deepEqual(h.ctx.link,returnToA?projectA.link:null);
 delayed=false;
 if(returnToA){assert.equal(await h.controller.updateNow(),true);assert.equal(h.ctx.link.revision,8,'a fresh request on the restored tab still works');}
 h.controller.destroy();
}

function uiHarness({link:initialLink=null}={}){
 const nodes=new Map(),created=[],doc={activeElement:{focus(){}}};
 const element=tag=>{created.push(tag);return {tag,attributes:{},children:[],dataset:{},hidden:false,disabled:false,listeners:new Map(),textContent:'',value:'',setAttribute(key,value){this.attributes[key]=String(value);},append(...children){this.children.push(...children);for(const child of children)if(child.id)nodes.set(child.id,child);},replaceChildren(...children){this.children=[];this.append(...children);},addEventListener(name,fn){this.listeners.set(name,fn);},focus(){doc.activeElement=this;},remove(){this.removed=true;}};};
 doc.body=element('body');doc.createElement=element;doc.getElementById=id=>nodes.get(id);const host=element('div');host.hidden=true;nodes.set('model-solidcraft-host',host);let link=structuredClone(initialLink),contextKey='k',registered=null,openRequests=0,statusRequests=0,allowOpen=true,reply={activeDocumentId:'d',documents:[{id:'d',name:'Piece',revision:2,bodies:[{id:'b',name:'Part'}]}]};
 const desktop={solidcraftStatus:async()=>{statusRequests++;return structuredClone(reply);},solidcraftExport:async request=>({...request,bytesBase64:'c3Rs',name:'Part.stl'}),getSolidCraftHandlers:()=>({getContext:()=>({key:contextKey,busy:false,link}),applyModel:async(_,{link:next})=>{link=next;return {applied:true};},setLink:value=>{link=value;},openModelOptions(){openRequests++;if(!allowOpen)return false;host.hidden=false;return true;}}),setSolidCraftController:value=>{registered=value;}};
 const ui=installSolidCraftUI(desktop,{doc,schedule:()=>1,cancelSchedule:()=>{}});return {ui,nodes,desktop,host,doc,created,get registered(){return registered;},get link(){return link;},get ctx(){return {key:contextKey,busy:false,link};},set ctx(value){contextKey=value.key;link=value.link;},get reply(){return reply;},set reply(value){reply=value;},get openRequests(){return openRequests;},get statusRequests(){return statusRequests;},set allowOpen(value){allowOpen=value;}};
}
assert.equal(installSolidCraftUI(null,{doc:{}}),null,'no UI or service on the web');
assert.equal(installSolidCraftUI({},{doc:{getElementById(){return null;}}}),null,'a desktop shell without the model host does not inject a header control');
{
 const h=uiHarness({link:savedLink({automatic:false})});assert.equal(h.nodes.get('solidcraft-automatic').checked,false);const actions=h.ui.element.children.at(-1);assert.equal(actions.children.find(button=>button.textContent==='Atualizar agora').disabled,false,'saved file links can reconnect manually while automatic is off');assert.match(h.nodes.get('solidcraft-status').textContent,/desativada/);h.ui.destroy();
}
{
 const h=uiHarness();assert.ok(h.registered);assert.equal(h.ui.element.tag,'section');assert.equal(h.ui.element.id,'solidcraft-panel');assert.equal(h.host.children.includes(h.ui.element),true);assert.equal(h.host.hidden,true,'the workspace owns panel visibility');
 assert.equal(h.nodes.has('solidcraft-connect'),false);assert.equal(h.nodes.has('solidcraft-dialog'),false);assert.equal(h.created.includes('dialog'),false);assert.equal(h.doc.body.children.length,0,'connector mounts entirely inside the model host');
 assert.equal(h.ui.element.children.at(-1).children.length,4,'shared inspector owns closing; connector only has its four actions');
 h.allowOpen=false;assert.equal(await h.registered.show(),false);assert.equal(h.host.hidden,true);assert.equal(h.statusRequests,0,'cancelled model navigation does not query CAD');
 h.allowOpen=true;assert.equal(await h.registered.show(),true);assert.equal(h.openRequests,2);assert.equal(h.host.hidden,false);assert.equal(h.doc.activeElement,h.ui.element);assert.equal(h.ui.element.attributes.tabindex,'-1');assert.match(h.nodes.get('solidcraft-status').textContent,/Escolha o corpo/);assert.equal(h.nodes.get('solidcraft-body').value,'b');
 assert.equal(await h.nodes.get('solidcraft-import').onclick(),true);assert.equal(h.link.bodyId,'b');assert.equal(h.ui.element.dataset.connected,'true');assert.equal(h.nodes.get('solidcraft-update').disabled,false);
 h.nodes.get('solidcraft-automatic').checked=false;h.nodes.get('solidcraft-automatic').onchange();assert.equal(h.link.automatic,false);assert.equal(await h.nodes.get('solidcraft-update').onclick(),true,'manual update remains available inline');
 h.nodes.get('solidcraft-unlink').onclick();assert.equal(h.link,null);assert.equal(h.ui.element.dataset.connected,'false');assert.equal(h.nodes.get('solidcraft-unlink').disabled,true);
 for(const [lang,command] of [['de','Importieren und verknüpfen'],['it','Importa e collega'],['fr','Importer et lier'],['ru','Импортировать и связать'],['tr','İçe aktar ve bağla']]){
  setLanguage(lang,{persist:false});assert.equal(h.nodes.get('solidcraft-import').textContent,command);
 }
 setLanguage('en',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Connect to SolidCraft');assert.equal(h.nodes.get('solidcraft-import').textContent,'Import and link');setLanguage('es',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Conectar con SolidCraft');assert.equal(h.nodes.get('solidcraft-refresh').textContent,'Buscar documentos');setLanguage('pt',{persist:false});h.ui.destroy();assert.equal(h.registered,null);assert.equal(h.ui.element.removed,true);assert.equal(h.host.children[0].removed,true);
}
// Same document lists can back different project bodies. Restore the project's
// source choice on a tab change, but preserve a deliberate pre-import choice.
{
 const linkA=savedLink({documentId:'d',bodyId:'body-1',documentKey:undefined}),linkB={...linkA,bodyId:'body-2'},h=uiHarness({link:linkA});
 h.reply.documents[0].bodies=[{id:'body-1',name:'First'},{id:'body-2',name:'Second'}];await h.registered.show();
 assert.equal(h.nodes.get('solidcraft-document').value,'d');assert.equal(h.nodes.get('solidcraft-body').value,'body-1','saved body is selected after the initial document query');
 await h.nodes.get('solidcraft-import').onclick();const projectA=h.ctx,bindingA=h.registered.captureBinding();
 h.ctx={key:'tab-B',busy:false,link:linkB};h.registered.restoreBinding(null);assert.equal(h.nodes.get('solidcraft-body').value,'body-2','B uses its body even when the document list did not change');
 await h.nodes.get('solidcraft-import').onclick();const projectB=h.ctx,bindingB=h.registered.captureBinding();
 h.ctx=projectA;h.registered.restoreBinding(bindingA);assert.equal(h.nodes.get('solidcraft-body').value,'body-1');
 const body=h.nodes.get('solidcraft-body');body.value='body-2';body.onchange();await h.registered.refresh();assert.equal(body.value,'body-2','polling does not overwrite an explicit body choice');
 h.reply.documents[0].bodies[1].name='Renamed second';await h.registered.refresh();assert.equal(body.value,'body-2','refreshed labels also preserve a pending import selection');
 h.ctx=projectB;h.registered.restoreBinding(bindingB);assert.equal(body.value,'body-2');h.ctx=projectA;h.registered.restoreBinding(bindingA);assert.equal(body.value,'body-1','return to A restores its bound body instead of its uncommitted choice');
 h.ctx={key:'missing-body-tab',busy:false,link:{...linkA,bodyId:'deleted'}};h.reply.documents[0].bodies=[{id:'body-2',name:'Only surviving body'}];h.registered.restoreBinding(null);await h.registered.refresh();assert.equal(body.value,'','a missing bound body cannot silently become the only remaining body');h.ui.destroy();
}
for(const active of [true,false]){
 const h=uiHarness();h.reply={activeDocumentId:active?'active-doc':'not-present',documents:[{id:'inactive-doc',name:'Inactive',revision:1,bodies:[{id:'wrong-body',name:'Do not preselect'}]},{id:'active-doc',name:'Active',revision:1,bodies:[{id:'right-body',name:'Body'}]}]};
 await h.registered.show();assert.equal(h.nodes.get('solidcraft-document').value,active?'active-doc':'');assert.equal(h.nodes.get('solidcraft-body').value,active?'right-body':'');assert.equal(h.nodes.get('solidcraft-import').disabled,!active);h.ui.destroy();
}
console.log('PASS: SolidCraft desktop lifecycle, exact file/body reconnect across restarts, legacy migration, revision resets, wrong/ambiguous file rejection, busy/stale export guards, manual/automatic sync, per-project source selection, inline model panel PT/EN/ES UI and no browser connector.');
