import assert from 'node:assert/strict';
import {createSolidCraftController,installSolidCraftUI} from './dist/solidcraft-desktop.js';
import {setLanguage} from './dist/i18n.js';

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
 const nodes=new Map(),doc={activeElement:{focus(){}}};
 const element=tag=>({tag,attributes:{},children:[],dataset:{},hidden:false,disabled:false,listeners:new Map(),textContent:'',open:false,value:'',setAttribute(key,value){this.attributes[key]=String(value);},append(...children){this.children.push(...children);for(const child of children)if(child.id)nodes.set(child.id,child);},replaceChildren(...children){this.children=[];this.append(...children);},after(child){if(child.id)nodes.set(child.id,child);},addEventListener(name,fn){this.listeners.set(name,fn);},showModal(){this.open=true;},close(){this.open=false;this.listeners.get('close')?.();},focus(){doc.activeElement=this;},remove(){this.removed=true;}});
 doc.body=element('body');doc.createElement=element;doc.getElementById=id=>nodes.get(id);nodes.set('spacemouse-options',element('button'));let link=structuredClone(initialLink),registered=null;
 const desktop={solidcraftStatus:async()=>({activeDocumentId:'d',documents:[{id:'d',name:'Piece',revision:2,bodies:[{id:'b',name:'Part'}]}]}),solidcraftExport:async request=>({...request,bytesBase64:'c3Rs',name:'Part.stl'}),getSolidCraftHandlers:()=>({getContext:()=>({key:'k',busy:false,link}),applyModel:async(_,{link:next})=>{link=next;return {applied:true};},setLink:value=>{link=value;}}),setSolidCraftController:value=>{registered=value;}};
 const ui=installSolidCraftUI(desktop,{doc,schedule:()=>1,cancelSchedule:()=>{}});return {ui,nodes,desktop,get registered(){return registered;}};
}
assert.equal(installSolidCraftUI(null,{doc:{}}),null,'no UI or service on the web');
{
 const h=uiHarness({link:savedLink({automatic:false})});assert.equal(h.nodes.get('solidcraft-automatic').checked,false);const actions=h.ui.element.children.at(-1);assert.equal(actions.children.find(button=>button.textContent==='Atualizar agora').disabled,false,'saved file links can reconnect manually while automatic is off');assert.match(h.nodes.get('solidcraft-status').textContent,/desativada/);h.ui.destroy();
}
{
 const h=uiHarness();assert.ok(h.registered);assert.equal(h.ui.element.open,false);await h.nodes.get('solidcraft-connect').onclick();assert.equal(h.ui.element.open,true);assert.match(h.nodes.get('solidcraft-status').textContent,/Escolha o corpo/);assert.equal(h.nodes.get('solidcraft-body').value,'b');
 setLanguage('en',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Connect to SolidCraft');setLanguage('es',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Conectar con SolidCraft');setLanguage('pt',{persist:false});h.ui.destroy();assert.equal(h.registered,null);
}
console.log('PASS: SolidCraft desktop lifecycle, exact file/body reconnect across restarts, legacy migration, revision resets, wrong/ambiguous file rejection, busy/stale export guards, manual/automatic sync, PT/EN/ES UI and no browser connector.');
