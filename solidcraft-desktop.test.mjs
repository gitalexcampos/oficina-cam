import assert from 'node:assert/strict';
import {createSolidCraftController,installSolidCraftUI} from './dist/solidcraft-desktop.js';
import {setLanguage} from './dist/i18n.js';

const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function harness(overrides={}){
 const calls=[],states=[];let ctx={key:'project-1',busy:false,link:null},reply={connected:true,activeDocumentId:'doc-1',documents:[{id:'doc-1',name:'Part',revision:7,bodies:[{id:'feature-1:Body',name:'Body'}]}]},timer=null;
 const deps={status:async()=>{calls.push('status');return structuredClone(reply);},exportModel:async request=>{calls.push(['export',request]);return {...request,bytesBase64:'c3Rs',name:'Body.stl'};},getContext:()=>ctx,applyModel:async(output,{link,isCurrent})=>{assert.equal(isCurrent(),true);calls.push(['apply',output]);ctx={...ctx,link};return {applied:true};},setLink:link=>{ctx={...ctx,link};calls.push(['link',link]);},schedule:callback=>{timer=callback;return 1;},cancelSchedule:()=>{timer=null;},onChange:state=>states.push(state),...overrides};
 const controller=createSolidCraftController(deps);return {controller,calls,states,get ctx(){return ctx;},set ctx(value){ctx=value;},get reply(){return reply;},set reply(value){reply=value;},connect:()=>controller.connect('doc-1','feature-1:Body'),tick:async()=>{const callback=timer;timer=null;await callback?.();}};
}

// Opening a CAM project never binds to a similarly named design or contacts CAD.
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

function uiHarness(){
 const nodes=new Map(),doc={activeElement:{focus(){}}};
 const element=tag=>({tag,attributes:{},children:[],dataset:{},hidden:false,disabled:false,listeners:new Map(),textContent:'',open:false,value:'',setAttribute(key,value){this.attributes[key]=String(value);},append(...children){this.children.push(...children);for(const child of children)if(child.id)nodes.set(child.id,child);},replaceChildren(...children){this.children=[];this.append(...children);},after(child){if(child.id)nodes.set(child.id,child);},addEventListener(name,fn){this.listeners.set(name,fn);},showModal(){this.open=true;},close(){this.open=false;this.listeners.get('close')?.();},focus(){doc.activeElement=this;},remove(){this.removed=true;}});
 doc.body=element('body');doc.createElement=element;doc.getElementById=id=>nodes.get(id);nodes.set('spacemouse-options',element('button'));let link=null,registered=null;
 const desktop={solidcraftStatus:async()=>({activeDocumentId:'d',documents:[{id:'d',name:'Piece',revision:2,bodies:[{id:'b',name:'Part'}]}]}),solidcraftExport:async request=>({...request,bytesBase64:'c3Rs',name:'Part.stl'}),getSolidCraftHandlers:()=>({getContext:()=>({key:'k',busy:false,link}),applyModel:async(_,{link:next})=>{link=next;return {applied:true};},setLink:value=>{link=value;}}),setSolidCraftController:value=>{registered=value;}};
 const ui=installSolidCraftUI(desktop,{doc,schedule:()=>1,cancelSchedule:()=>{}});return {ui,nodes,desktop,get registered(){return registered;}};
}
assert.equal(installSolidCraftUI(null,{doc:{}}),null,'no UI or service on the web');
{
 const h=uiHarness();assert.ok(h.registered);assert.equal(h.ui.element.open,false);await h.nodes.get('solidcraft-connect').onclick();assert.equal(h.ui.element.open,true);assert.match(h.nodes.get('solidcraft-status').textContent,/Escolha o corpo/);assert.equal(h.nodes.get('solidcraft-body').value,'b');
 setLanguage('en',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Connect to SolidCraft');setLanguage('es',{persist:false});assert.equal(h.nodes.get('solidcraft-title').textContent,'Conectar con SolidCraft');setLanguage('pt',{persist:false});h.ui.destroy();assert.equal(h.registered,null);
}
console.log('PASS: SolidCraft desktop lifecycle, explicit session binding, identity/revision guards, coalescing, busy and stale exports, offline resume, manual/automatic sync, PT/EN/ES UI and no browser connector.');
